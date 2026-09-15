import { ref, onValue } from "firebase/database";
import { db, isFirebaseConfigured } from "../firebase/config";
import { demoSessions } from "../utils/demoData";

/**
 * Subscribe to /monitoringSessions in real time. Returns an array,
 * newest-started first.
 */
export function subscribeToSessions(callback) {
  if (!isFirebaseConfigured) {
    callback(demoSessions, true);
    return () => {};
  }

  const sessionsRef = ref(db, "monitoringSessions");
  const unsubscribe = onValue(
    sessionsRef,
    (snapshot) => {
      const data = snapshot.val() || {};
      const list = Object.entries(data).map(([id, value]) => ({ id, ...value }));
      list.sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0));
      callback(list, false);
    },
    (error) => {
      // eslint-disable-next-line no-console
      console.error("Failed to read monitoring sessions:", error);
      callback([], false, error);
    }
  );
  return () => unsubscribe();
}
