
import { useEffect, useState } from "react";

import Sidebar from "./components/Sidebar.jsx";
import Topbar from "./components/Topbar.jsx";
import Dashboard from "./components/Dashboard.jsx";
import Placeholder from "./components/Placeholder.jsx";

import StudentsPage from "./pages/StudentsPage.jsx";
import TeachersPage from "./pages/TeachersPage.jsx";
import ClassesPage from "./pages/ClassesPage.jsx";
import SettingsPage from "./pages/SettingsPage.jsx";

import Login from "./components/Login.jsx";
import logo from "./assets/logo3.png";

import { NAV_ITEMS } from "./data/stats.js";
import api from "./api.js";

const TOKEN_KEY = "btss_token";
const USER_KEY = "btss_user";

export default function App() {
  const [page, setPage] = useState("dashboard");
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [loggedOut, setLoggedOut] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  // Restore login session after refreshing the browser.
  useEffect(() => {
    try {
      const token = sessionStorage.getItem(TOKEN_KEY);
      const savedUser = sessionStorage.getItem(USER_KEY);

      if (token && savedUser) {
        const parsedUser = JSON.parse(savedUser);

        if (parsedUser && typeof parsedUser === "object") {
          api.defaults.headers.common.Authorization = `Bearer ${token}`;
          setUser(parsedUser);
        } else {
          sessionStorage.removeItem(TOKEN_KEY);
          sessionStorage.removeItem(USER_KEY);
        }
      } else {
        sessionStorage.removeItem(TOKEN_KEY);
        sessionStorage.removeItem(USER_KEY);
      }
    } catch (error) {
      console.error("Unable to restore login session:", error);

      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(USER_KEY);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  // Adjust sidebar when browser is resized.
  useEffect(() => {
    const handleResize = () => {
      setOpen(window.innerWidth > 800);
    };

    handleResize();

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  // Handle successful login.
  const handleLogin = (data) => {
    if (!data?.token || !data?.user) {
      console.error("Invalid login response.");
      return;
    }

    try {
      sessionStorage.setItem(TOKEN_KEY, data.token);
      sessionStorage.setItem(USER_KEY, JSON.stringify(data.user));

      api.defaults.headers.common.Authorization = `Bearer ${data.token}`;

      setUser(data.user);
      setLoggedOut(false);
      setPage("dashboard");
    } catch (error) {
      console.error("Unable to save login session:", error);
      delete api.defaults.headers.common.Authorization;
    }
  };

  // Handle logout.
  const handleLogout = () => {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);

    delete api.defaults.headers.common.Authorization;

    setUser(null);
    setLoggedOut(true);
    setPage("dashboard");
  };

  // Navigate between pages.
  const navigate = (key) => {
    setPage(key);

    if (window.innerWidth <= 800) {
      setOpen(false);
    }
  };

  // Display authentication loading screen.
  if (authLoading) {
    return (
      <div className="content">
        <p className="empty">
          Loading Bulinga TSS Management System...
        </p>
      </div>
    );
  }

  // Display logout confirmation.
  if (loggedOut) {
    return (
      <div
        className="content"
        style={{ margin: "10vh auto", maxWidth: 480 }}
      >
        <div className="panel" style={{ textAlign: "center" }}>
          <img
            className="out-logo"
            src={logo}
            alt="Bulinga TSS crest"
          />

          <h2 style={{ marginTop: 14 }}>
            You have been logged out
          </h2>

          <p>
            Thank you for using the Bulinga TSS dashboard.
          </p>

          <button
            type="button"
            className="btn"
            onClick={() => setLoggedOut(false)}
          >
            Log in again
          </button>
        </div>
      </div>
    );
  }

  // Display login page when user is not authenticated.
  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  // Get current page title.
  const title = NAV_ITEMS.find(
    (item) => item.key === page
  )?.label;

  // Application pages.
  const views = {
    dashboard: <Dashboard onNavigate={navigate} />,
    students: <StudentsPage />,
    teachers: <TeachersPage />,
    classes: <ClassesPage user={user} />,
    settings: <SettingsPage user={user} />,
  };

  return (
    <div className="app">
      <Sidebar
        open={open}
        page={page}
        onNavigate={navigate}
        onLogout={handleLogout}
        onClose={() => setOpen(false)}
      />

      <div className="main">
        <Topbar
          onToggle={() => setOpen((previous) => !previous)}
          user={user}
        />

        <main className="content">
          {views[page] || (
            <Placeholder title={title || "Page"} />
          )}
        </main>
      </div>
    </div>
  );
}
