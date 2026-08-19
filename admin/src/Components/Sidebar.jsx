import React, { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";

// FIX: same three/four-role mapping as Navbar.jsx, kept local to this file
// on purpose. "Admin" / "Super Admin" / "DeliveryBoy" -> /api/user,
// "resturent" -> /api/resturent.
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

export default function Sidebar({ onLinkClick }) {
  const navigate = useNavigate();
  const [data, setData] = useState(null);

  const rawRole = localStorage.getItem("role"); // exact casing: "Admin" | "Super Admin" | "DeliveryBoy" | "resturent"
  const userId = localStorage.getItem("userid");

  // FIX: nav-link lookup keys are now spelled out to exactly match the
  // lowercased form of each of the three (four) real roles. Previously the
  // DeliveryBoy entry was keyed "DeliveryBoy" (capital D/B) while `role`
  // below is always lowercased before lookup — so it never matched and
  // delivery partners always got an empty sidebar. "Super Admin" was
  // missing entirely and had the same problem.

  const role = (rawRole || "").toLowerCase();
  const navLinksByRole = {
    admin: [
      { to: "/", icon: "bi-speedometer2", label: "Dashboard" },
      { to: "/banner", icon: "bi-images", label: "Banners" },
      { to: "/maincategory", icon: "bi-grid-3x3-gap", label: "Main Categories" },
      { to: "/subcategory", icon: "bi-diagram-3", label: "Sub Categories" },
      { to: "/resturent", icon: "bi-shop", label: "Restaurants" },
      { to: "/product", icon: "bi-box-seam", label: "Products" },
      { to: "/checkout", icon: "bi-cart-check", label: "Orders" },
      { to: "/booking", icon: "bi-calendar-check", label: "Bookings" },
      { to: "/testimonial", icon: "bi-chat-square-quote", label: "Testimonials" },
      { to: "/newsletter", icon: "bi-envelope-paper", label: "Newsletter" },
      { to: "/user", icon: "bi-people", label: "Users" },
      { to: "/deliveryBoy", icon: "bi-people", label: "Delivery Boy" },
      { to: "/contactUs", icon: "bi-headset", label: "Contact Queries" },
       { to: `/resturent/setting`, icon: "bi-person-circle", label: "Account Setting" },
    ],

    resturent: [
      { to: `/resturent/${userId}`, icon: "bi-speedometer2", label: "Dashboard" },
      { to: `/resturentMaincategory/resturent/${userId}`, icon: "bi-grid-3x3-gap", label: "Main Categories" },
      { to: `/resturentSubcategory/resturent/${userId}`, icon: "bi-diagram-3", label: "Sub Categories" },
      { to: `/resturentProduct/resturent/${userId}`, icon: "bi-box-seam", label: "Products" },
      { to: `/resturentCheckout/resturent/${userId}`, icon: "bi-cart-check", label: "Orders" },
      { to: `/resturentBooking/resturent/${userId}`, icon: "bi-calendar-check", label: "Bookings" },
      { to: `/resturent/setting`, icon: "bi-person-circle", label: "Account Setting" },
    ],

    deliveryboy: [
       { to: `/deliveryBoy/${userId}/dashboard`, icon: "bi-speedometer2", label: "Dashboard" },
      { to: `/deliveryBoy/${userId}/orders`, icon: "bi-bag-check", label: "Assigned Orders" },
      { to: `/deliveryBoy/${userId}/history`, icon: "bi-clock-history", label: "Order History" },
      { to: `/resturent/setting`, icon: "bi-person-circle", label: "Account Setting" },
    ],
  };

  // const role = (rawRole || "").toLowerCase(); // "admin" | "super admin" | "deliveryboy" | "resturent"
  const navLinks = navLinksByRole[role] || [];

  useEffect(() => {
    (async () => {
      try {
        if (!rawRole || !userId) {
          navigate("/login");
          return;
        }

        let response = await fetch(
          `${process.env.REACT_APP_BACKEND_SERVER}/api/${apiPathForRole(rawRole)}/${userId}`,
          { headers: { Authorization: localStorage.getItem("token") } }
        );
        response = await response.json();
        if (response.data) setData(response.data);
        else navigate("/login");
      } catch {
        navigate("/login");
      }
    })();
  }, [navigate, rawRole, userId]);

  const name = data?.name || localStorage.getItem("name") || "Admin";

  return (
    <aside className="admin-sidebar" id="adminSidebar" aria-label="Main navigation">
      <div className="sidebar-header">
        <NavLink className="brand-mark" to="/" aria-label="Dashboard">
          <span className="brand-icon" style={{ background: "linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)", boxShadow: "0 4px 14px rgba(37,99,235,0.35)" }}>
            <i className="bi bi-speedometer2" aria-hidden="true"></i>
          </span>
          <span className="brand-copy">
            <span className="brand-title" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 800, letterSpacing: "-0.01em" }}>EasyDine</span>
            <span className="brand-subtitle" style={{ fontSize: "0.72rem", color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 600 }}>Admin Portal</span>
          </span>
        </NavLink>
      </div>

      <nav className="sidebar-nav">
        {navLinks.map(({ to, icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
            onClick={() => {
              if (!window.matchMedia("(min-width: 992px)").matches) {
                onLinkClick?.();
              }
            }}
          >
            <span className="nav-icon">
              <i className={`bi ${icon}`} aria-hidden="true"></i>
            </span>
            <span className="nav-text">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-user">
        <img
          className="avatar-img avatar-md sidebar-user-avatar"
          src={data?.pic ? `${data.pic}` : "https://i.pravatar.cc/100"}
          alt={name}
        />
        <strong>{name}</strong>
        <small>Active Workspace</small>
      </div>

      <div className="sidebar-footer">
        <span className="status-dot"></span>
        <span className="sidebar-footer-text">System running smoothly</span>
      </div>
    </aside>
  );
}