export default function StatusBadge({ status }) {
  const label = status || "UNKNOWN";
  return (
    <span className={`status-badge status-${label}`}>
      <span className="dot" />
      {label}
    </span>
  );
}
