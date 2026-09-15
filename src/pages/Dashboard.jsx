import { PageHeader, UserBadge } from "../components/Header";
import { useAuth } from "../hooks/useAuth";
import { useDevices } from "../hooks/useDevices";
import SummaryCard from "../components/SummaryCard";
import DeviceCard from "../components/DeviceCard";
import AlertBanner from "../components/AlertBanner";

export default function Dashboard() {
  const { user } = useAuth();
  const { devices, summary, loading } = useDevices();

  const criticalDevices = devices.filter((d) => d.displayStatus === "CRITICAL");

  return (
    <div>
      <PageHeader
        title="Nurse Dashboard"
        subtitle="Real-time overview of all IV monitoring devices"
        right={<UserBadge email={user?.email} />}
      />

      {criticalDevices.length > 0 && (
        <div className="alert-stack">
          {criticalDevices.map((d) => (
            <AlertBanner
              key={d.deviceId}
              alert={{ deviceId: d.deviceId, remainingPercentage: d.remainingPercentage }}
            />
          ))}
        </div>
      )}

      <div className="summary-grid">
        <SummaryCard label="Total Devices" value={summary.total} variant="total" />
        <SummaryCard label="Online" value={summary.online} variant="online" />
        <SummaryCard label="Warning" value={summary.warning} variant="warning" />
        <SummaryCard label="Critical" value={summary.critical} variant="critical" />
      </div>

      <h2 className="section-title">IV Devices</h2>

      {loading ? (
        <div className="spinner-wrap">Loading devices…</div>
      ) : devices.length === 0 ? (
        <div className="card empty-state">
          No devices found. Add one from the "New Monitoring" page once your ESP32 devices start reporting.
        </div>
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
