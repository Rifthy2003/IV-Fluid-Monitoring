// Demo data used ONLY when Firebase env vars are missing.
// Clearly labeled as DEMO in the UI. Firebase remains the primary data source
// whenever it is configured (see firebase/config.js -> isFirebaseConfigured).

const now = Date.now();

export const demoDevices = {
  IV001: {
    deviceId: "IV001",
    name: "IV Monitor 001",
    status: "NORMAL",
    lastSeen: now - 4000,
    current: {
      weight: 865,
      fluidWeight: 340,
      remainingMl: 340,
      remainingPercentage: 68,
      status: "NORMAL",
      timestamp: now - 4000,
    },
    configuration: {
      emptyContainerWeight: 525,
      initialFluidWeight: 500,
      capacityMl: 500,
      fluidType: "Normal Saline",
      lowThreshold: 20,
      warningThreshold: 10,
    },
  },
  IV002: {
    deviceId: "IV002",
    name: "IV Monitor 002",
    status: "CRITICAL",
    lastSeen: now - 6000,
    current: {
      weight: 565,
      fluidWeight: 40,
      remainingMl: 40,
      remainingPercentage: 8,
      status: "CRITICAL",
      timestamp: now - 6000,
    },
    configuration: {
      emptyContainerWeight: 525,
      initialFluidWeight: 500,
      capacityMl: 500,
      fluidType: "Dextrose 5%",
      lowThreshold: 20,
      warningThreshold: 10,
    },
  },
  IV003: {
    deviceId: "IV003",
    name: "IV Monitor 003",
    status: "WARNING",
    lastSeen: now - 3000,
    current: {
      weight: 610,
      fluidWeight: 85,
      remainingMl: 85,
      remainingPercentage: 17,
      status: "WARNING",
      timestamp: now - 3000,
    },
    configuration: {
      emptyContainerWeight: 525,
      initialFluidWeight: 500,
      capacityMl: 500,
      fluidType: "Ringer's Lactate",
      lowThreshold: 20,
      warningThreshold: 10,
    },
  },
  IV004: {
    deviceId: "IV004",
    name: "IV Monitor 004",
    status: "NORMAL",
    lastSeen: now - 90000,
    current: {
      weight: 900,
      fluidWeight: 375,
      remainingMl: 375,
      remainingPercentage: 75,
      status: "NORMAL",
      timestamp: now - 90000,
    },
    configuration: {
      emptyContainerWeight: 525,
      initialFluidWeight: 500,
      capacityMl: 500,
      fluidType: "Normal Saline",
      lowThreshold: 20,
      warningThreshold: 10,
    },
  },
};

export const demoReadings = {
  IV001: buildSeries(68),
  IV002: buildSeries(8),
  IV003: buildSeries(17),
  IV004: buildSeries(75),
};

export const demoAlerts = [
  {
    id: "demo-alert-1",
    deviceId: "IV002",
    type: "CRITICAL",
    remainingPercentage: 8,
    message: "IV fluid level below 10%",
    timestamp: now - 60000,
    status: "ACTIVE",
  },
];

export const demoSessions = [
  {
    id: "demo-session-1",
    deviceId: "IV001",
    fluidType: "Normal Saline",
    capacityMl: 500,
    startedAt: now - 3600 * 1000 * 3,
    endedAt: null,
    initialFluidWeight: 500,
  },
  {
    id: "demo-session-2",
    deviceId: "IV004",
    fluidType: "Normal Saline",
    capacityMl: 500,
    startedAt: now - 3600 * 1000 * 8,
    endedAt: now - 3600 * 1000 * 1,
    initialFluidWeight: 500,
  },
];

function buildSeries(endPct) {
  const points = 12;
  const series = {};
  for (let i = 0; i < points; i++) {
    const t = now - (points - i) * 10 * 60 * 1000;
    const pct = Math.max(0, Math.min(100, endPct + (points - i) * 1.5));
    series[t] = {
      weight: 525 + (pct / 100) * 500,
      percentage: Math.round(pct * 10) / 10,
      remainingMl: Math.round((pct / 100) * 500),
    };
  }
  return series;
}
