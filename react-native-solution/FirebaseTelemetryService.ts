import { ref, onValue, set } from 'firebase/database';
// @ts-ignore - Assuming standard firebase config exists
import { db } from './firebaseConfig';
import { isValidBaseline, useDeviceStore } from './useDeviceStore';
import * as Speech from 'expo-speech';

function parseWeight(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

class FirebaseTelemetryService {
  private deviceId: string | null = null;
  private telemetryUnsubscribe: (() => void) | null = null;
  private initialWeightUnsubscribe: (() => void) | null = null;
  private cachedRemoteInitial: number | null = null;
  private writingBaseline = false;

  startListening(deviceId: string) {
    this.stopListening();
    this.deviceId = deviceId;
    useDeviceStore.getState().setDeviceId(deviceId);

    const telemetryRef = ref(db, `/devices/${deviceId}/telemetry/current_weight_g`);
    const initialWeightRef = ref(db, `/devices/${deviceId}/initial_weight_g`);

    // Hydrate locked baseline from Firebase so a refresh keeps the same bag session.
    this.initialWeightUnsubscribe = onValue(initialWeightRef, (snapshot) => {
      const parsed = parseWeight(snapshot.val());
      this.cachedRemoteInitial = isValidBaseline(parsed) ? parsed : null;

      if (this.writingBaseline) return;

      const store = useDeviceStore.getState();

      if (this.cachedRemoteInitial !== null) {
        store.hydrateBaseline(this.cachedRemoteInitial);
        return;
      }

      // Remote cleared by another client / New Bag — only then drop a local lock.
      if (store.initial_weight_g !== null) {
        store.resetBag();
      }
    });

    // Every ESP32 tick: evaluate baseline, compute remaining %, maybe persist, maybe speak.
    this.telemetryUnsubscribe = onValue(telemetryRef, async (snapshot) => {
      const current_weight_g = parseWeight(snapshot.val());
      if (current_weight_g === null) return;

      const store = useDeviceStore.getState();
      const { persistInitial, clearRemoteInitial } = store.applyWeightSample(
        current_weight_g,
        this.cachedRemoteInitial
      );

      const next = useDeviceStore.getState();

      if (persistInitial && next.initial_weight_g !== null) {
        this.cachedRemoteInitial = next.initial_weight_g;
        this.writingBaseline = true;
        try {
          await set(initialWeightRef, next.initial_weight_g);
        } finally {
          this.writingBaseline = false;
        }
      } else if (clearRemoteInitial) {
        this.cachedRemoteInitial = null;
        this.writingBaseline = true;
        try {
          await set(initialWeightRef, null);
        } finally {
          this.writingBaseline = false;
        }
      }

      this.maybeSpeakCritical();
    });
  }

  stopListening() {
    if (this.telemetryUnsubscribe) {
      this.telemetryUnsubscribe();
      this.telemetryUnsubscribe = null;
    }
    if (this.initialWeightUnsubscribe) {
      this.initialWeightUnsubscribe();
      this.initialWeightUnsubscribe = null;
    }
    this.deviceId = null;
    this.cachedRemoteInitial = null;
    this.writingBaseline = false;
  }

  async resetBaseline() {
    if (!this.deviceId) return;
    this.writingBaseline = true;
    try {
      const initialWeightRef = ref(db, `/devices/${this.deviceId}/initial_weight_g`);
      await set(initialWeightRef, null);
      this.cachedRemoteInitial = null;
      useDeviceStore.getState().resetBag();
    } finally {
      this.writingBaseline = false;
    }
  }

  private maybeSpeakCritical() {
    const store = useDeviceStore.getState();
    if (store.status !== 'CRITICAL' || store.hasAlertedCritical) return;

    store.setAlertedCritical(true);
    Speech.speak('Warning! IV Fluid level is critical. Please check the patient.', {
      language: 'en',
      pitch: 1.0,
      rate: 0.9,
    });
  }
}

export const telemetryService = new FirebaseTelemetryService();
