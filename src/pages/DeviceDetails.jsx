import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useDevice } from "../hooks/useDevice";
import StatusBadge from "../components/StatusBadge";
import { formatDateTime, timeAgo } from "../utils/alertUtils";
import { setDeviceInitialWeight, resetDeviceBaseline } from "../services/devices";

export default function DeviceDetails() {
  const { deviceId } = useParams();
  const { device, readings, loading } = useDevice(deviceId);

  const [customM, setCustomM] = useState("");
  const [actionMsg, setActionMsg] = useState(null);
  const [submitting, setSubmitting] = useState(false);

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
  const initialM = device.initial_weight_g || config.initialWeight || config.initialFluidWeight || null;

  const chartData = readings.map((r) => ({
    time: new Date(r.timestamp).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
    percentage: r.percentage,
  }));

  async function handleSetCurrentAsM() {
    if (current.weight === undefined || current.weight === null) return;
    setSubmitting(true);
    setActionMsg(null);
    try {
      await setDeviceInitialWeight(deviceId, current.weight);
      setActionMsg({ type: "success", text: `Baseline M set to ${current.weight}g (100%).` });
      setTimeout(() => setActionMsg(null), 4000);
    } catch (err) {
      setActionMsg({ type: "error", text: "Failed to set baseline M." });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResetM() {
    setSubmitting(true);
    setActionMsg(null);
    try {
      await resetDeviceBaseline(deviceId);
      setActionMsg({ type: "success", text: "Baseline M cleared. Next scale reading will become M." });
      setTimeout(() => setActionMsg(null), 4000);
    } catch (err) {
      setActionMsg({ type: "error", text: "Failed to reset baseline M." });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSetCustomM(e) {
    e.preventDefault();
    const val = Number(customM);
    if (!val || isNaN(val) || val <= 0) return;
    setSubmitting(true);
    setActionMsg(null);
    try {
      await setDeviceInitialWeight(deviceId, val);
      setActionMsg({ type: "success", text: `Initial weight M updated to ${val}g.` });
      setCustomM("");
      setTimeout(() => setActionMsg(null), 4000);
    } catch (err) {
      setActionMsg({ type: "error", text: "Failed to update M." });
    } finally {
      setSubmitting(false);
    }
  }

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
          <Stat
            label="Initial Weight (M)"
            value={initialM ? `${initialM} g` : "Auto-detecting from scale…"}
          />
          <Stat
            label="Current Weight (m)"
            value={current.weight !== undefined && current.weight !== null ? `${current.weight} g` : "—"}
          />
          <Stat
            label="Remaining Volume"
            value={current.remainingMl !== undefined && current.remainingMl !== null ? `${current.remainingMl} mL` : "—"}
          />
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

      {/* Bag / Baseline M Calibration Controls */}
      <div className="card" style={{ marginTop: 24, padding: 20 }}>
        <h3 className="section-title" style={{ marginTop: 0 }}>Baseline Initial Weight (M) Management</h3>
        <p style={{ color: "#64748b", fontSize: "0.9rem", marginBottom: 16 }}>
          Empty bottle weight is neglected. Percentage is computed as <code>(Current Weight / M) × 100</code>.
          When hanging a new bag, lock the current scale reading as M (100%) or reset to auto-capture.
        </p>

        {actionMsg && (
          <div
            className="form-error"
            style={{
              marginBottom: 16,
              background: actionMsg.type === "success" ? "#e6f7f1" : undefined,
              color: actionMsg.type === "success" ? "#0f9d6b" : undefined,
              border: actionMsg.type === "success" ? "1px solid #a8ebd4" : undefined,
            }}
          >
            {actionMsg.text}
          </div>
        )}

        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
          <button
            className="btn btn-primary"
            onClick={handleSetCurrentAsM}
            disabled={submitting || current.weight === undefined || current.weight === null}
          >
            Set Current Weight ({current.weight ?? "—"}g) as M
          </button>

          <button
            className="btn btn-secondary"
            onClick={handleResetM}
            disabled={submitting}
          >
            Reset M (New Bag Auto-Capture)
          </button>

          <form onSubmit={handleSetCustomM} style={{ display: "flex", gap: 8, marginLeft: "auto" }}>
            <input
              type="number"
              step="any"
              min="0"
              placeholder="Custom M (g)"
              value={customM}
              onChange={(e) => setCustomM(e.target.value)}
              style={{ width: 140, padding: "6px 10px", borderRadius: 6, border: "1px solid #cbd5e1" }}
            />
            <button className="btn btn-secondary" type="submit" disabled={submitting || !customM}>
              Save M
            </button>
          </form>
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
