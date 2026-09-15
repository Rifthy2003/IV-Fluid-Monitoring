import { create } from 'zustand';

export type DeviceStatus = 'NORMAL' | 'CAUTION' | 'CRITICAL' | 'DETECTING';

export const MIN_VALID_BAG_G = 150;
export const NEAR_ZERO_THRESHOLD_G = 20;
export const NEAR_ZERO_COUNT_TO_RESET = 3;
export const STABLE_SAMPLE_COUNT = 3;
export const STABLE_VARIANCE_G = 8;

export type TelemetryApplyResult = {
  persistInitial: boolean;
  clearRemoteInitial: boolean;
};

interface DeviceState {
  deviceId: string | null;
  current_weight_g: number;
  initial_weight_g: number | null;
  percentage: number;
  status: DeviceStatus;
  hasAlertedCritical: boolean;
  nearZeroReadingsCount: number;
  candidateWeights: number[];

  setDeviceId: (id: string) => void;
  hydrateBaseline: (remoteInitialWeight: number) => void;
  applyWeightSample: (
    weight: number,
    remoteInitialWeight: number | null
  ) => TelemetryApplyResult;
  setAlertedCritical: (alerted: boolean) => void;
  resetBag: () => void;
}

export function isValidBaseline(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= MIN_VALID_BAG_G;
}

export function clampRemainingPercentage(currentWeightG: number, initialWeightG: number): number {
  if (!Number.isFinite(currentWeightG) || !Number.isFinite(initialWeightG) || initialWeightG <= 0) {
    return 100;
  }
  return Math.max(0, Math.min(100, (currentWeightG / initialWeightG) * 100));
}

export function deriveStatus(percentage: number, hasBaseline: boolean): DeviceStatus {
  if (!hasBaseline) return 'DETECTING';
  if (percentage > 25) return 'NORMAL';
  if (percentage > 10) return 'CAUTION';
  return 'CRITICAL';
}

function detectingSnapshot(weight: number, nearZeroReadingsCount: number, candidateWeights: number[]) {
  return {
    current_weight_g: weight,
    initial_weight_g: null as number | null,
    percentage: 100,
    status: 'DETECTING' as DeviceStatus,
    hasAlertedCritical: false,
    nearZeroReadingsCount,
    candidateWeights,
  };
}

export const useDeviceStore = create<DeviceState>((set, get) => ({
  deviceId: null,
  current_weight_g: 0,
  initial_weight_g: null,
  percentage: 100,
  status: 'DETECTING',
  hasAlertedCritical: false,
  nearZeroReadingsCount: 0,
  candidateWeights: [],

  setDeviceId: (id) => set({ deviceId: id }),

  hydrateBaseline: (remoteInitialWeight) => {
    if (!isValidBaseline(remoteInitialWeight)) return;

    const { current_weight_g, initial_weight_g } = get();
    if (initial_weight_g !== null) return;

    const percentage = clampRemainingPercentage(current_weight_g, remoteInitialWeight);
    const status = deriveStatus(percentage, true);

    set({
      initial_weight_g: remoteInitialWeight,
      percentage,
      status,
      candidateWeights: [],
    });
  },

  applyWeightSample: (weight, remoteInitialWeight) => {
    if (typeof weight !== 'number' || !Number.isFinite(weight) || weight < 0) {
      return { persistInitial: false, clearRemoteInitial: false };
    }

    const state = get();
    const noWrite = { persistInitial: false, clearRemoteInitial: false };

    let nearZeroReadingsCount = state.nearZeroReadingsCount;
    if (weight <= NEAR_ZERO_THRESHOLD_G) {
      nearZeroReadingsCount += 1;
    } else {
      nearZeroReadingsCount = 0;
    }

    if (nearZeroReadingsCount >= NEAR_ZERO_COUNT_TO_RESET) {
      const hadBaseline = state.initial_weight_g !== null || isValidBaseline(remoteInitialWeight);
      set(detectingSnapshot(weight, nearZeroReadingsCount, []));
      return { persistInitial: false, clearRemoteInitial: hadBaseline };
    }

    // Persistence source of truth: a previously locked Firebase baseline.
    // Never replace a locked baseline with a later (lower) infusion reading.
    let lockedInitial: number | null = state.initial_weight_g;
    if (lockedInitial === null && isValidBaseline(remoteInitialWeight)) {
      lockedInitial = remoteInitialWeight;
    }

    if (lockedInitial !== null) {
      const percentage = clampRemainingPercentage(weight, lockedInitial);
      const status = deriveStatus(percentage, true);
      const hasAlertedCritical = status === 'CRITICAL' ? state.hasAlertedCritical : false;

      set({
        current_weight_g: weight,
        initial_weight_g: lockedInitial,
        percentage,
        status,
        hasAlertedCritical,
        nearZeroReadingsCount,
        candidateWeights: [],
      });
      return noWrite;
    }

    if (weight < MIN_VALID_BAG_G) {
      set(detectingSnapshot(weight, nearZeroReadingsCount, []));
      return noWrite;
    }

    const candidateWeights = [...state.candidateWeights, weight].slice(-STABLE_SAMPLE_COUNT);
    const isStable =
      candidateWeights.length >= STABLE_SAMPLE_COUNT &&
      Math.max(...candidateWeights) - Math.min(...candidateWeights) <= STABLE_VARIANCE_G;

    if (!isStable) {
      set({
        ...detectingSnapshot(weight, nearZeroReadingsCount, candidateWeights),
      });
      return noWrite;
    }

    // Lock the heaviest stable sample so a slightly decreasing drip does not
    // under-report remaining percentage for the rest of the session.
    const locked = Math.max(...candidateWeights);
    const percentage = clampRemainingPercentage(weight, locked);
    const status = deriveStatus(percentage, true);

    set({
      current_weight_g: weight,
      initial_weight_g: locked,
      percentage,
      status,
      hasAlertedCritical: false,
      nearZeroReadingsCount,
      candidateWeights: [],
    });

    return { persistInitial: true, clearRemoteInitial: false };
  },

  setAlertedCritical: (alerted) => set({ hasAlertedCritical: alerted }),

  resetBag: () => {
    set({
      initial_weight_g: null,
      percentage: 100,
      status: 'DETECTING',
      hasAlertedCritical: false,
      nearZeroReadingsCount: 0,
      candidateWeights: [],
    });
  },
}));
