// Central place for tunable constants. Change the offline timeout here only.

// A device is considered OFFLINE if its lastSeen timestamp is older than this.
export const OFFLINE_TIMEOUT_MS = 15 * 1000; // 15 seconds

// Alert thresholds (percentage of remaining fluid)
export const WARNING_THRESHOLD = 20; // <= 20% and > 10% => WARNING
export const CRITICAL_THRESHOLD = 10; // <= 10% => CRITICAL

// Application name shown in Settings / header
export const APP_NAME = "IV Fluid Monitor";
