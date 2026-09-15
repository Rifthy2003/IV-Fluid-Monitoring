import { ref, onValue, set, push } from "firebase/database";
import { db, isFirebaseConfigured } from "../firebase/config";
import { demoDevices, demoReadings } from "../utils/demoData";

// --------------------------------------------------------------------------
// ESP32 sensor data arrives at /Weight and /LoadCell (not under /devices).
// subscribeToDevices listens to BOTH the canonical /devices path AND the raw
// sensor paths, then merges them so the dashboard always shows live data.
// --------------------------------------------------------------------------

const DEVICE_ID = "ESP32_01"; // key used by the ESP32 when writing raw paths

/**
 * Subscribe to /devices in real time, PLUS the raw ESP32 sensor paths
 * (/Weight and /LoadCell).  The raw data is mapped into the
 * devices/{DEVICE_ID}/current shape that the rest of the app expects.
 *
 * callback receives (devicesObject, isDemo, error).
 * Returns an unsubscribe function.
 */
export function subscribeToDevices(callback) {
  if (!isFirebaseConfigured) {
    callback(demoDevices, true);
    return () => {};
  }

  // Shared mutable state – we merge snapshots from multiple listeners.
  let devicesData = {};
  let weightData = {};
  let loadCellData = {};

  /**
   * Re-build the merged devices object and fire the callback.
   * The raw sensor values from /Weight and /LoadCell are injected into
   * the ESP32_01 slot so that the dashboard components find them under
   * device.current.weight / .remainingPercentage etc.
   */
  function emit() {
    const merged = { ...devicesData };

    // Only inject if the sensor is actually sending data
    const rawWeight = weightData.current ?? weightData.average ?? null;
    const rawPercent = loadCellData.percent ?? null;

    if (rawWeight !== null || rawPercent !== null) {
      const now = Date.now();
      const existing = merged[DEVICE_ID] || {};
      const existingConfig = existing.configuration || {};

      const capacityMl = existingConfig.capacityMl || 500;
      const remainingPercentage = rawPercent !== null ? rawPercent : null;
      const remainingMl =
        remainingPercentage !== null
          ? Math.round((remainingPercentage / 100) * capacityMl)
          : null;

      // Derive a status string from percentage
      let status = "NORMAL";
      if (remainingPercentage !== null) {
        if (remainingPercentage <= 10) status = "CRITICAL";
        else if (remainingPercentage <= 20) status = "WARNING";
      }

      merged[DEVICE_ID] = {
        deviceId: DEVICE_ID,
        name: existing.name || DEVICE_ID,
        ...existing,
        lastSeen: now,
        current: {
          weight: rawWeight,
          fluidWeight: rawWeight,
          remainingMl,
          remainingPercentage,
          status,
          timestamp: now,
        },
      };
    }

    callback(merged, false);
  }

  // 1. Listen to /devices (canonical path – includes config, name, etc.)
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

  // 3. Listen to /LoadCell (raw ESP32 percent/alert readings)
  const loadCellRef = ref(db, "LoadCell");
  const unsubLoadCell = onValue(
    loadCellRef,
    (snapshot) => {
      loadCellData = snapshot.val() || {};
      emit();
    },
    (error) => {
      // eslint-disable-next-line no-console
      console.warn("Failed to read /LoadCell from Firebase:", error);
    }
  );

  return () => {
    unsubDevices();
    unsubWeight();
    unsubLoadCell();
  };
}

/**
 * Subscribe to a single device at /devices/{deviceId}.
 */
export function subscribeToDevice(deviceId, callback) {
  if (!isFirebaseConfigured) {
    callback(demoDevices[deviceId] || null, true);
    return () => {};
  }

  const deviceRef = ref(db, `devices/${deviceId}`);
  const unsubscribe = onValue(
    deviceRef,
    (snapshot) => {
      callback(snapshot.val(), false);
    },
    (error) => {
      // eslint-disable-next-line no-console
      console.error(`Failed to read device ${deviceId}:`, error);
      callback(null, false, error);
    }
  );
  return () => unsubscribe();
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
