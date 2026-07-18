import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const notifications = [
  { to: "/users",    title: "New user registered",       time: "4 minutes ago"  },
  { to: "/charts",   title: "Revenue target reached",    time: "32 minutes ago" },
  { to: "/settings", title: "Security review completed", time: "1 hour ago"     },
];

const THEME_KEY = "adminHMD.colorTheme";

function getPreferredTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "dark" || saved === "light") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.setAttribute("data-bs-theme", theme);
  localStorage.setItem(THEME_KEY, theme);
}

// FIX: There are exactly three roles in this system:
//   "Admin"       -> lives in /api/user
//   "Super Admin" -> lives in /api/user
//   "DeliveryBoy" -> lives in /api/user
//   "resturent"   -> lives in /api/resturent (its own collection)
// Previously this fetched `/api/${role}/${id}` using the raw stored role
// ("Admin", "DeliveryBoy", etc.) directly as the path segment, which only
// ever matched the accidental case of "resturent". Every other role hit a
// route that doesn't exist, got no `data` back, and fell into the
// `else navigate("/login")` branch — bouncing the user straight back to
// login right after a successful sign-in.
function apiPathForRole(role) {
  switch (role) {
    case "Admin":
      return "user";
    case "DeliveryBoy":
      return "deliveryBoy";

    case "resturent":
      return "resturent";

    default:
      return null;
  }
}

export default function Navbar({ toggleSidebar }) {
  const navigate = useNavigate();
  const [data, setData] = useState(null);

  useEffect(() => {
  (async () => {
    try {
      const role = localStorage.getItem("role");
      const userId = localStorage.getItem("userid");
      const token = localStorage.getItem("token");

      if (!role || !userId || !token) {
        navigate("/login");
        return;
      }

      const apiPath = apiPathForRole(role);

      if (!apiPath) {
        console.error("Invalid role:", role);
        localStorage.clear();
        navigate("/login");
        return;
      }

      const response = await fetch(
        `${process.env.REACT_APP_BACKEND_SERVER}/api/${apiPath}/${userId}`,
        {
          headers: {
            Authorization: token,
          },
        }
      );

      const result = await response.json();

      if (response.ok && result.result === "Done" && result.data) {
        setData(result.data);
      } else {
        navigate("/login");
      }
    } catch (error) {
      console.error("Navbar profile fetch error:", error);
      navigate("/login");
    }
  })();
}, [navigate]);

  useEffect(() => {
    applyTheme(getPreferredTheme());
  }, []);

  function handleThemeToggle() {
    const current = document.documentElement.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
  }

  function logout() {
    localStorage.clear();
    navigate("/login");
  }

  return (
    <nav className="navbar admin-navbar navbar-expand bg-white">
      <div className="container-fluid px-3 px-lg-4">

        <button
          className="sidebar-toggle"
          type="button"
          onClick={toggleSidebar}
          aria-controls="adminSidebar"
          aria-label="Toggle sidebar"
        >
          <span /><span /><span />
        </button>

        <form className="d-none d-md-flex ms-3 flex-grow-1" role="search">
          <input
            className="form-control search-input"
            type="search"
            placeholder="Search users, orders, reports"
            aria-label="Search"
          />
        </form>

        <div className="navbar-actions ms-auto">

          <button
            className="icon-button theme-toggle"
            type="button"
            onClick={handleThemeToggle}
            aria-label="Switch color theme"
            title="Switch color theme"
          >
            <ThemeIcon />
          </button>

          <div className="dropdown">
            <button
              className="icon-button"
              type="button"
              data-bs-toggle="dropdown"
              aria-expanded="false"
              aria-label="Notifications"
            >
              <span className="notification-dot"></span>
              <i className="bi bi-bell" aria-hidden="true"></i>
            </button>
            <div className="dropdown-menu dropdown-menu-end notification-menu">
              <div className="dropdown-header fw-bold text-body">Notifications</div>
              {notifications.map(({ to, title, time }) => (
                <Link key={title} className="dropdown-item" to={to}>
                  <span className="notification-title">{title}</span>
                  <span className="notification-time">{time}</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="dropdown">
            <button
              className="profile-button dropdown-toggle"
              type="button"
              data-bs-toggle="dropdown"
              aria-expanded="false"
            >
              <img
                className="avatar-img avatar-sm"
                src={data?.pic ? `${data.pic}` : "https://i.pravatar.cc/100"}
                alt="Admin"
              />
              <span className="profile-name d-none d-sm-inline">
                {localStorage.getItem("name") || "Admin Hasan"}
              </span>
            </button>
            <ul className="dropdown-menu dropdown-menu-end">
              {/* FIX: added leading slash so this resolves from root, not
                  relative to whatever page you're currently on */}
              <li><Link className="dropdown-item" to={`/${localStorage.getItem("role")}/${localStorage.getItem("userid")}/profile`}>Profile</Link></li>
              <li><Link className="dropdown-item" to="/settings">Account settings</Link></li>
              <li><hr className="dropdown-divider" /></li>
              <li>
                <button
                  className="dropdown-item text-danger w-100 text-start border-0 bg-transparent"
                  onClick={logout}
                >
                  Sign out
                </button>
              </li>
            </ul>
          </div>

        </div>
      </div>
    </nav>
  );
}

function ThemeIcon() {
  const [theme, setTheme] = React.useState(
    () => document.documentElement.getAttribute("data-theme") || "light"
  );

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setTheme(document.documentElement.getAttribute("data-theme") || "light");
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  return (
    <i
      className={theme === "dark" ? "bi bi-sun" : "bi bi-moon-stars"}
      aria-hidden="true"
    />
  );
}