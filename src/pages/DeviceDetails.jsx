import { useParams, Link } from "react-router-dom";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useDevice } from "../hooks/useDevice";
import StatusBadge from "../components/StatusBadge";
import { formatDateTime, timeAgo } from "../utils/alertUtils";

export default function DeviceDetails() {
  const { deviceId } = useParams();
  const { device, readings, loading } = useDevice(deviceId);

  if (loading) {
    return <div className="spinner-wrap">Loading device…</div>;
  }

  if (!device) {
    return (
      <div>
        <Link to="/devices" className="back-link">
          ← Back to Devices
        </Link>
        <div className="card empty-state">Device "{deviceId}" was not found.</div>
      </div>
    );
  }

  const config = device.configuration || {};
  const current = device.current || {};

  const chartData = readings.map((r) => ({
    time: new Date(r.timestamp).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
    percentage: r.percentage,
  }));

  return (
    <div>
      <Link to="/devices" className="back-link">
        ← Back to Devices
      </Link>

      <div className="page-header">
        <div>
          <h1>{device.deviceId} — {device.name || "IV Monitor"}</h1>
          <p>Fluid type: {config.fluidType || "—"}</p>
        </div>
        <StatusBadge status={device.displayStatus} />
      </div>

      <div className="detail-grid">
        <div className="card detail-stat-grid">
          <Stat label="Fluid Type" value={config.fluidType || "—"} />
          <Stat label="Capacity" value={config.capacityMl ? `${config.capacityMl} mL` : "—"} />
          <Stat label="Current Weight" value={current.weight !== undefined ? `${current.weight} g` : "—"} />
          <Stat label="Fluid Weight" value={current.fluidWeight !== undefined ? `${current.fluidWeight} g` : "—"} />
          <Stat label="Remaining Volume" value={current.remainingMl !== undefined ? `${current.remainingMl} mL` : "—"} />
          <Stat
            label="Remaining %"
            value={device.remainingPercentage !== null ? `${device.remainingPercentage}%` : "—"}
          />
          <Stat label="Status" value={<StatusBadge status={device.displayStatus} />} />
          <Stat
            label="Device"
            value={
              <span className={`online-pill ${device.online ? "online" : "offline"}`}>
                <span className="dot" />
                {device.online ? "ONLINE" : "OFFLINE"}
              </span>
            }
          />
          <Stat label="Last Updated" value={timeAgo(current.timestamp || device.lastSeen)} />
          <Stat label="Last Seen (exact)" value={formatDateTime(device.lastSeen)} />
        </div>

        <div className="card chart-card">
          <h3 className="section-title">Historical Readings</h3>
          {chartData.length === 0 ? (
            <div className="empty-state">No historical readings yet.</div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={chartData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e3e8ee" />
                <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                <Tooltip formatter={(value) => [`${value}%`, "Remaining"]} />
                <Line type="monotone" dataKey="percentage" stroke="#0f7a8c" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="detail-stat">
      <span className="label">{label}</span>
      <span className="value">{value}</span>
    </div>
  );
}
