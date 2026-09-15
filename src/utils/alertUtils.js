import { WARNING_THRESHOLD, CRITICAL_THRESHOLD, OFFLINE_TIMEOUT_MS } from "./appConfig";

/**
 * Determine fluid status from remaining percentage.
 * > 20%        => NORMAL
 * 10% - 20%    => WARNING
 * <= 10%       => CRITICAL
 */
export function getFluidStatus(remainingPercentage) {
  if (remainingPercentage === null || remainingPercentage === undefined || Number.isNaN(remainingPercentage)) {
    return "UNKNOWN";
  }
  if (remainingPercentage <= CRITICAL_THRESHOLD) return "CRITICAL";
  if (remainingPercentage <= WARNING_THRESHOLD) return "WARNING";
  return "NORMAL";
}

/**
 * Determine whether a device is online based on its lastSeen timestamp (ms).
 */
export function isDeviceOnline(lastSeen) {
  if (!lastSeen) return false;
  return Date.now() - Number(lastSeen) <= OFFLINE_TIMEOUT_MS;
}

/**
 * Human-friendly "X seconds/minutes ago" formatting.
 */
export function timeAgo(timestamp) {
  if (!timestamp) return "Never";
  const diffMs = Date.now() - Number(timestamp);
  if (diffMs < 0) return "just now";
  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds} seconds ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export function formatDateTime(timestamp) {
  if (!timestamp) return "—";
  const d = new Date(Number(timestamp));
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export const STATUS_COLORS = {
  NORMAL: { bg: "#e6f7f1", text: "#0f9d6b", border: "#a8ebd4" },
  WARNING: { bg: "#fff8e6", text: "#b8860b", border: "#f5dea0" },
  CRITICAL: { bg: "#fdecec", text: "#d1362f", border: "#f7bcb9" },
  UNKNOWN: { bg: "#f1f3f5", text: "#6c757d", border: "#dee2e6" },
  OFFLINE: { bg: "#f1f3f5", text: "#6c757d", border: "#dee2e6" },
};
