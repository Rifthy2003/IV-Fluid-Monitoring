import { useEffect, useState } from "react";
import { PageHeader } from "../components/Header";
import { subscribeToAlerts } from "../services/alerts";
import StatusBadge from "../components/StatusBadge";
import { formatDateTime } from "../utils/alertUtils";

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribeToAlerts((data) => {
      setAlerts(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  return (
    <div>
      <PageHeader title="Alerts" subtitle="Log of critical and warning events across all devices" />

      <div className="card table-wrap">
        {loading ? (
          <div className="spinner-wrap">Loading alerts…</div>
        ) : alerts.length === 0 ? (
          <div className="empty-state">No alerts logged yet.</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Device ID</th>
                <th>Remaining</th>
                <th>Message</th>
                <th>Timestamp</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {alerts.map((alert) => (
                <tr key={alert.id}>
                  <td>
                    <StatusBadge status={alert.type} />
                  </td>
                  <td>{alert.deviceId}</td>
                  <td>{alert.remainingPercentage}%</td>
                  <td>{alert.message}</td>
                  <td>{formatDateTime(alert.timestamp)}</td>
                  <td>{alert.status || "ACTIVE"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
