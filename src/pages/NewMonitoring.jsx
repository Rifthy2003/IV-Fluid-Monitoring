import { useState } from "react";
import { PageHeader } from "../components/Header";
import { createDeviceConfiguration, createMonitoringSession } from "../services/devices";

const initialForm = {
  deviceId: "",
  capacityMl: "",
  fluidType: "Normal Saline",
  emptyContainerWeight: "",
  initialFluidWeight: "",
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
      const config = {
        capacityMl: Number(form.capacityMl),
        fluidType: form.fluidType,
        emptyContainerWeight: Number(form.emptyContainerWeight),
        initialFluidWeight: Number(form.initialFluidWeight),
        lowThreshold: 20,
        warningThreshold: 10,
      };
      await createDeviceConfiguration(form.deviceId, config);
      await createMonitoringSession({
        deviceId: form.deviceId,
        fluidType: form.fluidType,
        capacityMl: config.capacityMl,
        initialFluidWeight: config.initialFluidWeight,
      });
      setMessage({ type: "success", text: `Monitoring started for ${form.deviceId}.` });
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
              placeholder="e.g. IV005"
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
            <label htmlFor="emptyContainerWeight">Empty Container Weight (g)</label>
            <input
              id="emptyContainerWeight"
              type="number"
              required
              min="0"
              value={form.emptyContainerWeight}
              onChange={(e) => handleChange("emptyContainerWeight", e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="initialFluidWeight">Initial Fluid Weight (g)</label>
            <input
              id="initialFluidWeight"
              type="number"
              required
              min="0"
              value={form.initialFluidWeight}
              onChange={(e) => handleChange("initialFluidWeight", e.target.value)}
            />
          </div>

          <button className="btn btn-primary" type="submit" disabled={submitting}>
            {submitting ? "Starting…" : "START MONITORING"}
          </button>
        </form>
      </div>
    </div>
  );
}
