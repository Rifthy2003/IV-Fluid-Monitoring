import { useState } from "react";
import { PageHeader } from "../components/Header";
import { createDeviceConfiguration, createMonitoringSession, setDeviceInitialWeight } from "../services/devices";

const initialForm = {
  deviceId: "",
  capacityMl: "500",
  fluidType: "Normal Saline",
  initialWeightM: "",
};

export default function NewMonitoring() {
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);

  function handleChange(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      const initialM = form.initialWeightM ? Number(form.initialWeightM) : null;
      const config = {
        capacityMl: Number(form.capacityMl) || 500,
        fluidType: form.fluidType,
        emptyContainerWeight: 0, // neglected per requirement
        initialWeight: initialM,
        initialFluidWeight: initialM,
        lowThreshold: 20,
        warningThreshold: 10,
      };
      await createDeviceConfiguration(form.deviceId, config);
      if (initialM) {
        await setDeviceInitialWeight(form.deviceId, initialM);
      }
      await createMonitoringSession({
        deviceId: form.deviceId,
        fluidType: form.fluidType,
        capacityMl: config.capacityMl,
        initialFluidWeight: initialM,
      });
      setMessage({
        type: "success",
        text: `Monitoring started for ${form.deviceId}.${initialM ? ` Initial weight M set to ${initialM}g.` : " Initial weight M will auto-capture from first sensor reading."}`,
      });
      setForm(initialForm);
    } catch (err) {
      setMessage({ type: "error", text: "Failed to start monitoring. Please try again." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <PageHeader title="New Monitoring" subtitle="Configure and start monitoring a new IV device" />

      <div className="card" style={{ padding: 24, maxWidth: 520 }}>
        {message && (
          <div
            className="form-error"
            style={
              message.type === "success"
                ? { background: "#e6f7f1", color: "#0f9d6b", border: "1px solid #a8ebd4" }
                : undefined
            }
          >
            {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="deviceId">Device ID</label>
            <input
              id="deviceId"
              required
              placeholder="e.g. ESP32_01 or IV005"
              value={form.deviceId}
              onChange={(e) => handleChange("deviceId", e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="fluidType">Fluid Type</label>
            <input
              id="fluidType"
              required
              value={form.fluidType}
              onChange={(e) => handleChange("fluidType", e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="capacityMl">IV Capacity (mL)</label>
            <input
              id="capacityMl"
              type="number"
              required
              min="0"
              value={form.capacityMl}
              onChange={(e) => handleChange("capacityMl", e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="initialWeightM">Initial Weight M (g)</label>
            <input
              id="initialWeightM"
              type="number"
              min="0"
              step="any"
              placeholder="e.g. 500 (leave blank to auto-capture at start)"
              value={form.initialWeightM}
              onChange={(e) => handleChange("initialWeightM", e.target.value)}
            />
            <small style={{ color: "#64748b", marginTop: 4, display: "block" }}>
              Bottle tare weight is neglected. Starting weight M is used as 100% baseline. If left blank, it will automatically lock to the first weight reading from the scale.
            </small>
          </div>

          <button className="btn btn-primary" type="submit" disabled={submitting}>
            {submitting ? "Starting…" : "START MONITORING"}
          </button>
        </form>
      </div>
    </div>
  );
}
