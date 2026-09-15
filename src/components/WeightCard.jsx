export default function WeightCard({ weight, fluidWeight, remainingMl }) {
  return (
    <div className="weight-row">
      <span>
        Weight: <strong>{weight !== undefined && weight !== null ? `${weight} g` : "—"}</strong>
      </span>
      <span>
        Volume: <strong>{remainingMl !== undefined && remainingMl !== null ? `${remainingMl} mL` : "—"}</strong>
      </span>
    </div>
  );
}
