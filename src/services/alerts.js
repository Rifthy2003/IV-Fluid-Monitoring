import { ref, onValue, push, set } from "firebase/database";
import { db, isFirebaseConfigured } from "../firebase/config";
import { demoAlerts } from "../utils/demoData";

/**
 * Subscribe to /alerts in real time. Returns an array sorted newest-first.
 */
export function subscribeToAlerts(callback) {
  if (!isFirebaseConfigured) {
    callback(demoAlerts, true);
    return () => {};
  }

  const alertsRef = ref(db, "alerts");
  const unsubscribe = onValue(
    alertsRef,
    (snapshot) => {
      const data = snapshot.val() || {};
      const list = Object.entries(data).map(([id, value]) => ({ id, ...value }));
      list.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      callback(list, false);
    },
    (error) => {
      // eslint-disable-next-line no-console
      console.error("Failed to read alerts:", error);
      callback([], false, error);
    }
  );
  return () => unsubscribe();
}

/**
 * Create a new alert record in Firebase.
 * Callers are responsible for only invoking this on a NON-CRITICAL -> CRITICAL
 * transition (see hooks/useDevices.js) so duplicate alerts are never logged
 * for consecutive readings that remain critical.
 */
export async function logAlert({ deviceId, type, remainingPercentage, message }) {
  if (!isFirebaseConfigured) {
    // eslint-disable-next-line no-console
    console.warn("Demo mode: alert not persisted.", deviceId, type);
    return;
  }
  const alertsRef = ref(db, "alerts");
  const newRef = push(alertsRef);
  await set(newRef, {
    deviceId,
    type,
    remainingPercentage,
    message,
    timestamp: Date.now(),
    status: "ACTIVE",
  });
}
