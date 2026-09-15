import { ref, onValue, set, push } from "firebase/database";
import { db, isFirebaseConfigured } from "../firebase/config";
import { demoDevices, demoReadings } from "../utils/demoData";

// --------------------------------------------------------------------------
// ESP32 sensor data arrives at /Weight.
// Empty bottle weight is neglected.
// Baseline M represents initial total weight at the start of monitoring (100%).
// Percentage = clamp((currentWeight / M) * 100, 0, 100).
// When weight hits 10% of M (or alarmThreshold), status becomes CRITICAL.
// --------------------------------------------------------------------------

export const DEFAULT_DEVICE_ID = "ESP32_01";

/**
 * Calculate fluid percentage using Initial Weight M:
 * - Empty bottle weight is neglected (not subtracted).
 * - M is the initial weight at the start.
 * - Percentage = Math.round((currentWeight / M) * 100), clamped between 0 and 100.
 */
export function calculateWeightPercentage(currentWeight, initialWeightM) {
  if (currentWeight === null || currentWeight === undefined || isNaN(currentWeight)) {
    return null;
  }
  const cur = Number(currentWeight);
  const m = Number(initialWeightM);
  if (!m || isNaN(m) || m <= 0) {
    return null;
  }
  if (cur <= 0) {
    return 0;
  }
  const pct = Math.round((cur / m) * 100);
  return Math.max(0, Math.min(100, pct));
}

const autoPersistedBaselines = new Set();
const lastKnownWeightByDevice = {};

function autoPersistInitialWeight(deviceId, weightM) {
  if (!isFirebaseConfigured || !deviceId || !weightM || weightM <= 0) return;
  const rounded = Math.round(Number(weightM) * 10) / 10;
  autoPersistedBaselines.add(deviceId);

  const initialRef = ref(db, `devices/${deviceId}/initial_weight_g`);
  set(initialRef, rounded).catch((err) => {
    // eslint-disable-next-line no-console
    console.warn("Could not auto-persist initial weight baseline:", err);
  });
}

/**
 * Manually set or update initial weight M for a device (e.g. New Bag = 100%).
 */
export async function setDeviceInitialWeight(deviceId, weightM) {
  if (!isFirebaseConfigured) return;
  const targetId = deviceId || DEFAULT_DEVICE_ID;
  const num = Number(weightM);
  if (isNaN(num) || num <= 0) return;
  const rounded = Math.round(num * 10) / 10;
  autoPersistedBaselines.add(targetId);

  const initialRef = ref(db, `devices/${targetId}/initial_weight_g`);
  await set(initialRef, rounded);

  const configInitialRef = ref(db, `devices/${targetId}/configuration/initialWeight`);
  await set(configInitialRef, rounded);

  // Also sync hardware /Weight/initial if this is the active device
  if (targetId === DEFAULT_DEVICE_ID) {
    const hwInitialRef = ref(db, "Weight/initial");
    await set(hwInitialRef, rounded);
    const hwAlarmRef = ref(db, "Weight/alarmThreshold");
    await set(hwAlarmRef, Math.round(rounded * 0.1 * 10) / 10);
  }
}

/**
 * Reset initial weight baseline M (e.g. when hanging a new bag).
 * Next stable scale reading will become the new M (100%).
 */
export async function resetDeviceBaseline(deviceId) {
  if (!isFirebaseConfigured) return;
  const targetId = deviceId || DEFAULT_DEVICE_ID;
  autoPersistedBaselines.delete(targetId);
  delete lastKnownWeightByDevice[targetId];

  const initialRef = ref(db, `devices/${targetId}/initial_weight_g`);
  await set(initialRef, null);

  const configInitialRef = ref(db, `devices/${targetId}/configuration/initialWeight`);
  await set(configInitialRef, null);
}

/**
 * Enriches raw device data with weight, initial baseline M, and calculated percentage.
 */
export function enrichDeviceData(
  device,
  injectedWeight = null,
  fallbackDeviceId = DEFAULT_DEVICE_ID,
  weightSnapshot = {}
) {
  if (!device) return null;
  const id = device.deviceId || device.device_id || fallbackDeviceId;
  const current = { ...(device.current || {}) };
  const config = device.configuration || {};

  // Current weight: injected weight takes priority for live hardware stream,
  // else device.current?.weight, or top-level device.current_weight_g
  const weight =
    injectedWeight !== null
      ? injectedWeight
      : current.weight ?? (typeof device.current_weight_g === "number" && device.current_weight_g > 0 ? device.current_weight_g : null);

  const prevWeight = lastKnownWeightByDevice[id] ?? null;
  if (weight !== null) {
    lastKnownWeightByDevice[id] = Number(weight);
  }

  // 1. Hardware baseline from ESP32 (/Weight/initial and /Weight/alarmThreshold)
  const hwInitial = weightSnapshot?.initial ? Number(weightSnapshot.initial) : null;
  const hwAlarmThreshold = weightSnapshot?.alarmThreshold ? Number(weightSnapshot.alarmThreshold) : null;

  // 2. Device baseline M
  let initialM = null;
  if (hwInitial !== null && hwInitial > 10) {
    initialM = hwInitial;
  } else {
    initialM =
      device.initial_weight_g ??
      config.initialWeight ??
      config.initialFluidWeight ??
      null;
  }

  if (initialM !== null) {
    initialM = Number(initialM);
  }

  // 3. AUTO-DETECT NEW BAG:
  // If weight jumps up significantly (e.g. replaced a near-empty bottle with a new 400g bottle),
  // or if the current weight exceeds the old baseline by > 50g, update M to the new weight:
  const isNewBagDetected =
    weight !== null &&
    weight > 50 &&
    (
      (prevWeight !== null && prevWeight <= 45 && weight >= 80) ||
      (initialM !== null && weight > initialM + 50)
    );

  if (isNewBagDetected) {
    initialM = Math.round(Number(weight) * 10) / 10;
    autoPersistInitialWeight(id, initialM);
  }

  // If initial weight M is not yet set, but valid weight arrives at start:
  // take current weight as initial weight M and persist it
  if (initialM === null && weight !== null && Number(weight) > 10) {
    initialM = Math.round(Number(weight) * 10) / 10;
    autoPersistInitialWeight(id, initialM);
  }

  let remainingPercentage = calculateWeightPercentage(weight, initialM);

  const capacityMl =
    config.capacityMl ||
    device.total_volume_ml ||
    (initialM ? Math.round(initialM) : 500);

  const remainingMl =
    remainingPercentage !== null
      ? Math.round((remainingPercentage / 100) * capacityMl)
      : weight !== null
      ? Math.round(weight)
      : null;

  // Status calculation: hits CRITICAL at <= 10% (e.g. 40g for a 400g bag)
  const criticalWeight = hwAlarmThreshold || (initialM ? initialM * 0.10 : null);
  let status = "NORMAL";
  if (remainingPercentage !== null) {
    if (
      remainingPercentage <= 10 ||
      (weight !== null && criticalWeight !== null && weight <= criticalWeight && weight > 0)
    ) {
      status = "CRITICAL";
    } else if (remainingPercentage <= 20) {
      status = "WARNING";
    }
  }

  const now = Date.now();

  // Only consider the device as "just seen" if the weight value actually changed
  // from the previous reading. A stale /Weight in Firebase should NOT keep
  // refreshing lastSeen — that would make a disconnected device appear online forever.
  const weightActuallyChanged =
    weight !== null && prevWeight !== null && Math.abs(Number(weight) - prevWeight) > 0.01;
  const isFirstReading = weight !== null && prevWeight === null;
  const lastSeen =
    device.lastSeen && (weightActuallyChanged || isFirstReading)
      ? now
      : device.lastSeen || null;

  return {
    ...device,
    deviceId: id,
    name: device.name || device.patient_name || id,
    initial_weight_g: initialM,
    alarm_threshold_g: criticalWeight ? Math.round(criticalWeight * 10) / 10 : null,
    lastSeen,
    current: {
      ...current,
      weight,
      fluidWeight: weight, // empty bottle weight neglected
      remainingMl,
      remainingPercentage,
      status,
      timestamp: current.timestamp || lastSeen || now,
    },
  };
}

/**
 * Subscribe to /devices in real time, PLUS the raw ESP32 sensor path /Weight.
 * callback receives (devicesObject, isDemo, error).
 */
export function subscribeToDevices(callback) {
  if (!isFirebaseConfigured) {
    callback(demoDevices, true);
    return () => {};
  }

  let devicesData = {};
  let weightData = {};

  function emit() {
    const rawWeight = weightData.current ?? weightData.average ?? null;
    const merged = {};

    // First, process all devices present in /devices
    Object.entries(devicesData).forEach(([devId, dev]) => {
      const isTarget = devId === DEFAULT_DEVICE_ID;
      const injected = isTarget && rawWeight !== null ? rawWeight : null;
      merged[devId] = enrichDeviceData(dev, injected, devId, isTarget ? weightData : {});
    });

    // If DEFAULT_DEVICE_ID (ESP32_01) wasn't in /devices but /Weight is active, add it
    if (!merged[DEFAULT_DEVICE_ID] && rawWeight !== null) {
      merged[DEFAULT_DEVICE_ID] = enrichDeviceData(
        { deviceId: DEFAULT_DEVICE_ID, name: DEFAULT_DEVICE_ID },
        rawWeight,
        DEFAULT_DEVICE_ID,
        weightData
      );
    }

    callback(merged, false);
  }

  // 1. Listen to /devices
  const devicesRef = ref(db, "devices");
  const unsubDevices = onValue(
    devicesRef,
    (snapshot) => {
      devicesData = snapshot.val() || {};
      emit();
    },
    (error) => {
      // eslint-disable-next-line no-console
      console.error("Failed to read devices from Firebase:", error);
      callback({}, false, error);
    }
  );

  // 2. Listen to /Weight (raw ESP32 weight readings)
  const weightRef = ref(db, "Weight");
  const unsubWeight = onValue(
    weightRef,
    (snapshot) => {
      weightData = snapshot.val() || {};
      emit();
    },
    (error) => {
      // eslint-disable-next-line no-console
      console.warn("Failed to read /Weight from Firebase:", error);
    }
  );

  return () => {
    unsubDevices();
    unsubWeight();
  };
}

/**
 * Subscribe to a single device at /devices/{deviceId}.
 * Also merges live /Weight if this is the active hardware device.
 */
export function subscribeToDevice(deviceId, callback) {
  if (!isFirebaseConfigured) {
    callback(demoDevices[deviceId] || null, true);
    return () => {};
  }

  const targetId = deviceId || DEFAULT_DEVICE_ID;
  const deviceRef = ref(db, `devices/${targetId}`);
  let deviceVal = null;
  let weightVal = null;

  function emitSingle() {
    if (!deviceVal && !weightVal) {
      callback(null, false);
      return;
    }
    const dev = deviceVal || { deviceId: targetId, name: targetId };
    const rawWeight = weightVal?.current ?? weightVal?.average ?? null;
    const injected = (targetId === DEFAULT_DEVICE_ID || !dev.current?.weight) ? rawWeight : null;
    const enriched = enrichDeviceData(dev, injected, targetId, weightVal || {});
    callback(enriched, false);
  }

  const unsubDevice = onValue(
    deviceRef,
    (snapshot) => {
      deviceVal = snapshot.val();
      emitSingle();
    },
    (error) => {
      // eslint-disable-next-line no-console
      console.error(`Failed to read device ${targetId}:`, error);
      callback(null, false, error);
    }
  );

  let unsubWeight = () => {};
  if (targetId === DEFAULT_DEVICE_ID) {
    const weightRef = ref(db, "Weight");
    unsubWeight = onValue(
      weightRef,
      (snapshot) => {
        weightVal = snapshot.val();
        emitSingle();
      },
      (err) => {
        // eslint-disable-next-line no-console
        console.warn("Failed to read /Weight:", err);
      }
    );
  }

  return () => {
    unsubDevice();
    unsubWeight();
  };
}

/**
 * Subscribe to historical readings at /readings/{deviceId}.
 */
export function subscribeToReadings(deviceId, callback) {
  if (!isFirebaseConfigured) {
    callback(demoReadings[deviceId] || {}, true);
    return () => {};
  }

  const readingsRef = ref(db, `readings/${deviceId}`);
  const unsubscribe = onValue(
    readingsRef,
    (snapshot) => {
      callback(snapshot.val() || {}, false);
    },
    (error) => {
      // eslint-disable-next-line no-console
      console.error(`Failed to read readings for ${deviceId}:`, error);
      callback({}, false, error);
    }
  );
  return () => unsubscribe();
}

/**
 * Write a new device configuration (used by New Monitoring page).
 */
export async function createDeviceConfiguration(deviceId, config) {
  if (!isFirebaseConfigured) {
    // eslint-disable-next-line no-console
    console.warn("Demo mode: configuration not persisted.", deviceId, config);
    return { demo: true };
  }
  const configRef = ref(db, `devices/${deviceId}/configuration`);
  await set(configRef, config);

  const deviceMetaRef = ref(db, `devices/${deviceId}`);
  await set(deviceMetaRef, {
    deviceId,
    name: config.name || deviceId,
    status: "NORMAL",
    lastSeen: Date.now(),
    configuration: config,
    initial_weight_g: config.initialWeight || null,
  });
  return { demo: false };
}

/**
 * Push a new monitoring session record under /monitoringSessions.
 */
export async function createMonitoringSession(session) {
  if (!isFirebaseConfigured) {
    // eslint-disable-next-line no-console
    console.warn("Demo mode: monitoring session not persisted.", session);
    return { demo: true };
  }
  const sessionsRef = ref(db, "monitoringSessions");
  const newRef = push(sessionsRef);
  await set(newRef, { ...session, startedAt: Date.now(), endedAt: null });
  return { demo: false, id: newRef.key };
}
