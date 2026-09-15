export default function FluidLevel({ percentage, status }) {
  const pct = percentage === null || percentage === undefined ? 0 : Math.max(0, Math.min(100, percentage));
  return (
    <div>
      <div className="remaining-pct">{percentage === null || percentage === undefined ? "—" : `${pct}%`}</div>
      <div className="fluid-level-bar">
        <div className={`fluid-level-fill status-${status}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
