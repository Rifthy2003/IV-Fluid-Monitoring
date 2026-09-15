import { useNavigate } from "react-router-dom";
import StatusBadge from "./StatusBadge";
import FluidLevel from "./FluidLevel";
import WeightCard from "./WeightCard";
import { timeAgo } from "../utils/alertUtils";
import { setDeviceInitialWeight } from "../services/devices";

export default function DeviceCard({ device }) {
  const navigate = useNavigate();
  const config = device.configuration || {};
  const current = device.current || {};
  const status = device.displayStatus || "UNKNOWN";

  async function handleQuickNewBag(e) {
    e.stopPropagation();
    if (current.weight !== undefined && current.weight !== null && Number(current.weight) > 0) {
      await setDeviceInitialWeight(device.deviceId, current.weight);
    }
  }

  return (
    <div
      className={`card device-card status-${status}`}
      onClick={() => navigate(`/devices/${device.deviceId}`)}
      role="button"
      tabIndex={0}
      style={status === "CRITICAL" ? { borderColor: "#d1362f", boxShadow: "0 0 0 2px rgba(209, 54, 47, 0.2)" } : undefined}
    >
      <div className="device-card-top">
        <h3>{device.deviceId}</h3>
        <StatusBadge status={status} />
      </div>

      <div className="device-meta">
        <span>{config.fluidType || "Fluid type not set"}</span>
        <span>Capacity: {config.capacityMl ? `${config.capacityMl} mL` : "—"}</span>
      </div>

      {status === "CRITICAL" && (
        <div
          style={{
            background: "#fdecec",
            color: "#d1362f",
            padding: "6px 10px",
            borderRadius: 6,
            fontSize: "0.82rem",
            fontWeight: 600,
            marginBottom: 8,
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <span>🚨</span> Fluid at or below 10%! Check IV immediately.
        </div>
      )}

      <FluidLevel percentage={device.remainingPercentage} status={status} />

      <WeightCard
        weight={current.weight}
        fluidWeight={current.fluidWeight}
        remainingMl={current.remainingMl}
        initialWeightM={device.initial_weight_g || config.initialWeight || config.initialFluidWeight}
      />

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginTop: 10,
          paddingTop: 8,
          borderTop: "1px solid #f1f5f9",
        }}
      >
        <button
          className="btn btn-secondary"
          style={{ fontSize: "0.78rem", padding: "4px 8px" }}
          onClick={handleQuickNewBag}
          title="Set current weight as 100% baseline M for this bag"
          disabled={current.weight === undefined || current.weight === null}
        >
          🔄 New Bag ({current.weight !== undefined && current.weight !== null ? `${current.weight}g` : "—"} = 100%)
        </button>
        <span style={{ fontSize: "0.78rem", color: "#64748b" }}>Details →</span>
      </div>

      <div className="device-card-footer" style={{ marginTop: 8 }}>
        <span className={`online-pill ${device.online ? "online" : "offline"}`}>
          <span className="dot" />
          {device.online ? "ONLINE" : "OFFLINE"}
        </span>
        <span>Updated {timeAgo(current.timestamp || device.lastSeen)}</span>
      </div>
    </div>
  );
}
