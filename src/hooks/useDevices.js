import { useEffect, useMemo, useRef, useState } from "react";
import { subscribeToDevices } from "../services/devices";
import { logAlert } from "../services/alerts";
import { getFluidStatus, isDeviceOnline } from "../utils/alertUtils";
import { triggerCriticalAlert } from "../utils/soundAlert";

/**
 * Subscribes to all devices and derives, per device:
 *  - remainingPercentage
 *  - fluidStatus (NORMAL / WARNING / CRITICAL) based on current reading
 *  - online (boolean, based on lastSeen + OFFLINE_TIMEOUT_MS)
 *  - displayStatus (fluidStatus, or OFFLINE if the device hasn't checked in)
 *
 * Also logs a new alert exactly once per NON-CRITICAL -> CRITICAL transition,
 * tracked in a ref so bursts of consecutive critical readings (e.g. 9.9%,
 * 9.8%, 9.7%...) only ever produce a single alert.
 */
export function useDevices() {
  const [rawData, setRawData] = useState({});
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);
  const [error, setError] = useState(null);
  const [tick, setTick] = useState(0);
  const previousStatusRef = useRef({});

  // Re-derive online/offline + "time ago" text periodically even when no new
  // Firebase data has arrived — a device can silently go offline over time.
  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToDevices((data, demo, err) => {
      if (err) setError(err);
      setIsDemo(demo);
      setRawData(data || {});
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const devicesById = useMemo(() => {
    const enriched = {};
    Object.entries(rawData || {}).forEach(([deviceId, device]) => {
      const current = device?.current || {};
      const remainingPercentage =
        current.remainingPercentage !== undefined && current.remainingPercentage !== null
          ? Number(current.remainingPercentage)
          : null;
      const online = isDeviceOnline(device?.lastSeen);
      const fluidStatus = getFluidStatus(remainingPercentage);
      // If offline, don't present a stale NORMAL/WARNING/CRITICAL as current.
      const displayStatus = online ? fluidStatus : "OFFLINE";

      enriched[deviceId] = {
        ...device,
        deviceId: device?.deviceId || deviceId,
        remainingPercentage,
        fluidStatus,
        online,
        displayStatus,
      };

      // Alert-on-transition: log only when the device newly becomes CRITICAL
      // while online (previous recorded status was not CRITICAL).
      const prev = previousStatusRef.current[deviceId];
      if (fluidStatus === "CRITICAL" && prev !== "CRITICAL") {
        triggerCriticalAlert(device?.deviceId || deviceId, remainingPercentage);
        if (online) {
          logAlert({
            deviceId: device?.deviceId || deviceId,
            type: "CRITICAL",
            remainingPercentage,
            message: `${device?.deviceId || deviceId} fluid level is at or below 10% (Remaining: ${remainingPercentage}%). Please check the IV.`,
          });
        }
      }
      previousStatusRef.current[deviceId] = fluidStatus;
    });
    return enriched;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawData, tick]);

  const list = useMemo(() => Object.values(devicesById), [devicesById]);

  const summary = useMemo(
    () => ({
      total: list.length,
      online: list.filter((d) => d.online).length,
      warning: list.filter((d) => d.displayStatus === "WARNING").length,
      critical: list.filter((d) => d.displayStatus === "CRITICAL").length,
    }),
    [list]
  );

  return { devices: list, devicesById, summary, loading, isDemo, error };
}
