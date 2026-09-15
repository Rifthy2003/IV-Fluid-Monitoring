export default function WeightCard({ weight, fluidWeight, remainingMl, initialWeightM }) {
  return (
    <div className="weight-row">
      <span>
        Weight: <strong>{weight !== undefined && weight !== null ? `${weight} g` : "—"}</strong>
        {initialWeightM ? (
          <span style={{ fontSize: "0.82em", color: "#64748b", marginLeft: 4 }}>
            / M: {initialWeightM}g
          </span>
        ) : null}
      </span>
      <span>
        Volume: <strong>{remainingMl !== undefined && remainingMl !== null ? `${remainingMl} mL` : "—"}</strong>
      </span>
    </div>
  );
}
