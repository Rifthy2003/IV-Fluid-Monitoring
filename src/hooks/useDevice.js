import { useEffect, useMemo, useState } from "react";
import { subscribeToDevice, subscribeToReadings } from "../services/devices";
import { getFluidStatus, isDeviceOnline } from "../utils/alertUtils";

export function useDevice(deviceId) {
  const [device, setDevice] = useState(null);
  const [readings, setReadings] = useState({});
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!deviceId) return undefined;
    setLoading(true);
    const unsubscribe = subscribeToDevice(deviceId, (data, demo) => {
      setDevice(data);
      setIsDemo(demo);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [deviceId]);

  useEffect(() => {
    if (!deviceId) return undefined;
    const unsubscribe = subscribeToReadings(deviceId, (data) => {
      setReadings(data || {});
    });
    return () => unsubscribe();
  }, [deviceId]);

  const enriched = useMemo(() => {
    if (!device) return null;
    const current = device.current || {};
    const remainingPercentage =
      current.remainingPercentage !== undefined && current.remainingPercentage !== null
        ? Number(current.remainingPercentage)
        : null;
    const online = isDeviceOnline(device.lastSeen);
    const fluidStatus = getFluidStatus(remainingPercentage);
    return {
      ...device,
      deviceId: device.deviceId || deviceId,
      remainingPercentage,
      fluidStatus,
      online,
      displayStatus: online ? fluidStatus : "OFFLINE",
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [device, deviceId, tick]);

  const readingsSeries = useMemo(() => {
    return Object.entries(readings || {})
      .map(([timestamp, value]) => ({
        timestamp: Number(timestamp),
        percentage: value?.percentage ?? value?.remainingPercentage ?? null,
        remainingMl: value?.remainingMl ?? null,
        weight: value?.weight ?? null,
      }))
      .filter((r) => r.percentage !== null)
      .sort((a, b) => a.timestamp - b.timestamp);
  }, [readings]);

  return { device: enriched, readings: readingsSeries, loading, isDemo };
}
