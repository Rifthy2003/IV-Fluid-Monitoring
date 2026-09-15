import { PageHeader } from "../components/Header";
import { useDevices } from "../hooks/useDevices";
import DeviceCard from "../components/DeviceCard";

export default function Devices() {
  const { devices, loading } = useDevices();

  return (
    <div>
      <PageHeader title="Devices" subtitle="All registered IV monitoring devices" />

      {loading ? (
        <div className="spinner-wrap">Loading devices…</div>
      ) : devices.length === 0 ? (
        <div className="card empty-state">No devices registered yet.</div>
      ) : (
        <div className="device-grid">
          {devices.map((device) => (
            <DeviceCard key={device.deviceId} device={device} />
          ))}
        </div>
      )}
    </div>
  );
}
