import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { APP_NAME } from "../utils/appConfig";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: "📊" },
  { to: "/devices", label: "Devices", icon: "💧" },
  { to: "/alerts", label: "Alerts", icon: "🚨" },
  { to: "/history", label: "History", icon: "🕒" },
  { to: "/new-monitoring", label: "New Monitoring", icon: "➕" },
  { to: "/settings", label: "Settings", icon: "⚙️" },
];

export default function Sidebar({ open, onNavigate }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await logout();
    navigate("/login");
  }

  return (
    <aside className={`sidebar ${open ? "open" : ""}`}>
      <div className="sidebar-brand">
        <span className="sidebar-brand-icon">💧</span>
        {APP_NAME}
      </div>
      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
            onClick={onNavigate}
          >
            <span>{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        <button className="sidebar-signout" onClick={handleSignOut}>
          <span>🚪</span>
          Sign Out
        </button>
      </div>
    </aside>
  );
}
