import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import { useAuth } from "../hooks/useAuth";
import { APP_NAME } from "../utils/appConfig";

export default function AppLayout() {
  const [navOpen, setNavOpen] = useState(false);
  const { isDemo } = useAuth();

  return (
    <div>
      {isDemo && (
        <div className="demo-banner">
          DEMO MODE — Firebase is not configured. Showing sample data. Add credentials to .env.local to go live.
        </div>
      )}
      <div className="app-shell">
        <Sidebar open={navOpen} onNavigate={() => setNavOpen(false)} />
        <div className={`sidebar-overlay ${navOpen ? "open" : ""}`} onClick={() => setNavOpen(false)} />
        <div className="main-area">
          <div className="mobile-topbar">
            <div className="sidebar-brand" style={{ padding: 0 }}>
              <span className="sidebar-brand-icon">💧</span>
              {APP_NAME}
            </div>
            <button className="icon-btn" onClick={() => setNavOpen((o) => !o)} aria-label="Toggle menu">
              ☰
            </button>
          </div>
          <div className="page-content">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
