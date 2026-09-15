export default function SummaryCard({ label, value, variant }) {
  return (
    <div className={`card summary-card ${variant}`}>
      <span className="label">{label}</span>
      <span className="value">{value}</span>
    </div>
  );
}
