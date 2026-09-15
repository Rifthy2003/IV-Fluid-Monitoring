import { useNavigate } from "react-router-dom";
import { PageHeader } from "../components/Header";
import { useAuth } from "../hooks/useAuth";
import { APP_NAME } from "../utils/appConfig";

export default function Settings() {
  const { user, logout, isDemo } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await logout();
    navigate("/login");
  }

  return (
    <div>
      <PageHeader title="Settings" subtitle="Account and application information" />

      <div className="card settings-list" style={{ maxWidth: 520, marginBottom: 20 }}>
        <div className="settings-row">
          <span className="label">Logged-in Email</span>
          <span className="value">{user?.email}</span>
        </div>
        <div className="settings-row">
          <span className="label">Application Name</span>
          <span className="value">{APP_NAME}</span>
        </div>
        <div className="settings-row">
          <span className="label">Data Source</span>
          <span className="value">{isDemo ? "Demo Data" : "Firebase Realtime Database"}</span>
        </div>
      </div>

      <button className="btn btn-secondary" onClick={handleSignOut}>
        Sign Out
      </button>
    </div>
  );
}
