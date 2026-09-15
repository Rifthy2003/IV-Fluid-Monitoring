import { useNavigate } from "react-router-dom";
import StatusBadge from "./StatusBadge";
import FluidLevel from "./FluidLevel";
import WeightCard from "./WeightCard";
import { timeAgo } from "../utils/alertUtils";

export default function DeviceCard({ device }) {
  const navigate = useNavigate();
  const config = device.configuration || {};
  const current = device.current || {};
  const status = device.displayStatus || "UNKNOWN";

  return (
    <div
      className={`card device-card status-${status}`}
      onClick={() => navigate(`/devices/${device.deviceId}`)}
      role="button"
      tabIndex={0}
    >
      <div className="device-card-top">
        <h3>{device.deviceId}</h3>
        <StatusBadge status={status} />
      </div>

      <div className="device-meta">
        <span>{config.fluidType || "Fluid type not set"}</span>
        <span>Capacity: {config.capacityMl ? `${config.capacityMl} mL` : "—"}</span>
      </div>

      <FluidLevel percentage={device.remainingPercentage} status={status} />

      <WeightCard weight={current.weight} fluidWeight={current.fluidWeight} remainingMl={current.remainingMl} />

      <div className="device-card-footer">
        <span className={`online-pill ${device.online ? "online" : "offline"}`}>
          <span className="dot" />
          {device.online ? "ONLINE" : "OFFLINE"}
        </span>
        <span>Updated {timeAgo(current.timestamp || device.lastSeen)}</span>
      </div>
    </div>
  );
}
