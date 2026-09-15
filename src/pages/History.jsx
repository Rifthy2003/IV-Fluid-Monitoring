import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "../components/Header";
import { subscribeToSessions } from "../services/monitoring";
import { formatDateTime } from "../utils/alertUtils";

export default function History() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deviceFilter, setDeviceFilter] = useState("ALL");

  useEffect(() => {
    const unsubscribe = subscribeToSessions((data) => {
      setSessions(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const deviceIds = useMemo(() => {
    const ids = new Set(sessions.map((s) => s.deviceId).filter(Boolean));
    return Array.from(ids);
  }, [sessions]);

  const filtered =
    deviceFilter === "ALL" ? sessions : sessions.filter((s) => s.deviceId === deviceFilter);

  return (
    <div>
      <PageHeader
        title="History"
        subtitle="Previous monitoring sessions and readings"
        right={
          <div className="form-field" style={{ marginBottom: 0, minWidth: 200 }}>
            <select value={deviceFilter} onChange={(e) => setDeviceFilter(e.target.value)}>
              <option value="ALL">All Devices</option>
              {deviceIds.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
          </div>
        }
      />

      <div className="card table-wrap">
        {loading ? (
          <div className="spinner-wrap">Loading history…</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">No monitoring sessions recorded yet.</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Device</th>
                <th>Fluid Type</th>
                <th>Capacity</th>
                <th>Initial Weight</th>
                <th>Started At</th>
                <th>Ended At</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((session) => (
                <tr key={session.id}>
                  <td>{session.deviceId}</td>
                  <td>{session.fluidType || "—"}</td>
                  <td>{session.capacityMl ? `${session.capacityMl} mL` : "—"}</td>
                  <td>{session.initialFluidWeight ? `${session.initialFluidWeight} g` : "—"}</td>
                  <td>{formatDateTime(session.startedAt)}</td>
                  <td>{session.endedAt ? formatDateTime(session.endedAt) : "In progress"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
