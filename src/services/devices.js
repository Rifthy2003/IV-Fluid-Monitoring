import { ref, onValue, set, push } from "firebase/database";
import { db, isFirebaseConfigured } from "../firebase/config";
import { demoDevices, demoReadings } from "../utils/demoData";

/**
 * Subscribe to /devices in real time.
 * callback receives an object keyed by deviceId.
 * Returns an unsubscribe function.
 */
export function subscribeToDevices(callback) {
  if (!isFirebaseConfigured) {
    // Demo mode: emit once, no live updates needed for a static prototype view.
    callback(demoDevices, true);
    return () => {};
  }

  const devicesRef = ref(db, "devices");
  const unsubscribe = onValue(
    devicesRef,
    (snapshot) => {
      const data = snapshot.val() || {};
      callback(data, false);
    },
    (error) => {
      // eslint-disable-next-line no-console
      console.error("Failed to read devices from Firebase:", error);
      callback({}, false, error);
    }
  );
  return () => unsubscribe();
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
