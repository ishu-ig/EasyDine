import React, { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { getCart } from "../Redux/ActionCreators/CartActionCreators";

export default function Navbar() {
  const [data, setData] = useState([]);
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const CartStateData = useSelector((state) => state.CartStateData) || [];

  const cartCount = Array.isArray(CartStateData) ? CartStateData.length : 0;

  useEffect(() => {
    if (localStorage.getItem("userid") && localStorage.getItem("token")) {
      dispatch(getCart());
    }
  }, [dispatch]);

useEffect(() => {
  const userId = localStorage.getItem("userid");
  const token = localStorage.getItem("token");

  if (!userId || !token) return; // not logged in — skip the fetch entirely

  (async () => {
    try {
      let response = await fetch(
        `${process.env.REACT_APP_BACKEND_SERVER}/api/user/${userId}`,
        {
          method: "GET",
          headers: {
            "content-type": "application/json",
            authorization: token,
          },
        },
      );
      response = await response.json();
      setData(response.data);
    } catch (error) {
      console.error("Error fetching user data:", error);
    }
  })();
}, []);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Lock body scroll when drawer is open
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  // Close the search modal on Escape
  useEffect(() => {
    if (!searchOpen) return;
    const handleKey = (e) => {
      if (e.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [searchOpen]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    if (q) navigate(`/product?search=${encodeURIComponent(q)}`);
  }

  function logout() {
    localStorage.clear();
    navigate("/login");
    setDrawerOpen(false);
  }

  const navLinks = [
    { to: "/", label: "Home" },
    { to: "/about", label: "About Us" },
    { to: "/product", label: "Products" },
    { to: "/resturentProduct", label: "Restaurants Product" },
    { to: "/dining", label: "Dining Out" },
    { to: "/feature", label: "Features" },
    // { to: "/testimonial", label: "Testimonial" },
    { to: "/contactus", label: "Contact Us" },
  ];

  const accountLinks = [
    { to: "/profile", icon: "user", label: "Profile" },
    { to: "/address", icon: "user", label: "Address" },
    { to: "/order", icon: "shopping-bag", label: "Orders" },
    { to: "/booking", icon: "hotel", label: "Bookings" },
    { to: "/wishlist", icon: "heart", label: "Wishlist" },
    // { to: "/testimonial", icon: "comment-alt", label: "Testimonial" },
  ];

  return (
    <>
      <style>{`
        /* ── Drawer ── */
        .sk-drawer-overlay {
          position: fixed;
          inset: 0;
          background: rgba(13, 27, 42, 0.55);
          backdrop-filter: blur(3px);
          z-index: 1055;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.3s ease;
        }
        .sk-drawer-overlay.open {
          opacity: 1;
          pointer-events: all;
        }
        .sk-drawer {
          position: fixed;
          top: 0; right: 0;
          width: 82%; max-width: 320px;
          height: 100%;
          background: #fff;
          z-index: 1060;
          display: flex;
          flex-direction: column;
          transform: translateX(100%);
          transition: transform 0.35s cubic-bezier(0.25, 0.8, 0.25, 1);
          box-shadow: -8px 0 40px rgba(13,27,42,0.18);
          overflow-y: auto;
        }
        .sk-drawer.open {
          transform: translateX(0);
        }

        /* ── Drawer Header ── */
        .sk-drawer-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 18px 20px;
          border-bottom: 1px solid rgba(200,64,10,0.1);
          background: #fdf6ee;
          flex-shrink: 0;
        }
        .sk-drawer-brand {
          font-family: 'Playfair Display', serif;
          font-size: 1.4rem;
          font-weight: 700;
          text-decoration: none;
          line-height: 1;
        }
        .sk-drawer-close {
          background: rgba(200,64,10,0.08);
          border: none;
          border-radius: 50%;
          width: 36px; height: 36px;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer;
          font-size: 18px;
          color: var(--dark);
          transition: background 0.2s;
          flex-shrink: 0;
        }
        .sk-drawer-close:hover { background: rgba(200,64,10,0.18); }

        /* ── Drawer User Card ── */
        .sk-drawer-user {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 16px 20px;
          background: var(--primary, #c84010);
          color: #fff;
          flex-shrink: 0;
        }
        .sk-drawer-user img {
          width: 46px; height: 46px;
          border-radius: 50%;
          object-fit: cover;
          border: 2px solid rgba(255,255,255,0.3);
          flex-shrink: 0;
        }
        .sk-drawer-user-name {
          font-family: 'Playfair Display', serif;
          font-weight: 700;
          font-size: 0.95rem;
          line-height: 1.2;
        }
        .sk-drawer-user-sub {
          font-size: 0.73rem;
          opacity: 0.75;
          margin-top: 2px;
        }

        /* ── Drawer Nav Links ── */
        .sk-drawer-section-title {
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 2px;
          text-transform: uppercase;
          color: #aaa;
          padding: 16px 20px 6px;
        }
        .sk-drawer-link {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 20px;
          font-family: 'DM Sans', sans-serif;
          font-size: 0.9rem;
          font-weight: 500;
          color: var(--dark, #1c1009);
          text-decoration: none;
          border-left: 3px solid transparent;
          transition: all 0.2s;
        }
        .sk-drawer-link:hover,
        .sk-drawer-link.active {
          color: var(--primary, #c84010);
          background: rgba(200,64,10,0.05);
          border-left-color: var(--primary, #c84010);
        }
        .sk-drawer-link i {
          width: 18px;
          text-align: center;
          color: var(--primary, #c84010);
          font-size: 0.85rem;
          flex-shrink: 0;
        }

        /* ── Drawer Footer ── */
        .sk-drawer-footer {
          margin-top: auto;
          padding: 16px 20px;
          border-top: 1px solid rgba(200,64,10,0.08);
          flex-shrink: 0;
        }
        .sk-drawer-logout {
          display: flex;
          align-items: center;
          gap: 10px;
          width: 100%;
          padding: 11px 16px;
          background: rgba(220,53,69,0.08);
          border: 1px solid rgba(220,53,69,0.2);
          border-radius: 10px;
          color: #dc3545;
          font-size: 0.88rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          text-align: left;
        }
        .sk-drawer-logout:hover {
          background: rgba(220,53,69,0.15);
        }
        .sk-drawer-login {
          display: flex;
          align-items: center;
          gap: 10px;
          width: 100%;
          padding: 11px 16px;
          background: var(--primary, #c84010);
          border: none;
          border-radius: 10px;
          color: #fff;
          font-size: 0.88rem;
          font-weight: 600;
          cursor: pointer;
          text-decoration: none;
          transition: all 0.2s;
        }
        .sk-drawer-login:hover { opacity: 0.9; color: #fff; }

        /* ── Divider ── */
        .sk-drawer-divider {
          height: 1px;
          background: rgba(200,64,10,0.08);
          margin: 4px 20px;
        }

        /* ── Hamburger button ── */
        .sk-toggler {
          background: none;
          border: 1.5px solid rgba(200,64,10,0.2);
          border-radius: 10px;
          width: 40px; height: 40px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 5px;
          cursor: pointer;
          padding: 0;
          transition: border-color 0.2s;
        }
        .sk-toggler:hover { border-color: var(--primary, #c84010); }
        .sk-toggler span {
          display: block;
          width: 20px; height: 2px;
          background: var(--dark, #1c1009);
          border-radius: 2px;
          transition: background 0.2s;
        }
        .sk-toggler:hover span { background: var(--primary, #c84010); }

        /* ── Fixed Navbar wrapper ── */
        .sk-navbar-fixed {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          z-index: 9999;
        }

        /* ── Chat launcher button ── */
        .sk-chat-fab {
          position: fixed;
          bottom: 24px;
          right: 24px;
          width: 56px;
          height: 56px;
          border-radius: 50%;
          background: var(--primary, #c84010);
          color: #fff;
          border: none;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.3rem;
          cursor: pointer;
          box-shadow: 0 8px 24px rgba(200,64,10,0.35);
          z-index: 1070;
          transition: transform 0.2s ease, background 0.2s ease;
        }
        .sk-chat-fab:hover {
          transform: translateY(-3px);
          background: var(--accent, #1c1009);
        }
        .sk-chat-fab .fa-times {
          font-size: 1.1rem;
        }

        /* ── Chat popup window ── */
        .sk-chat-window {
          position: fixed;
          bottom: 92px;
          right: 24px;
          width: 320px;
          max-width: calc(100vw - 32px);
          background: #fff;
          border-radius: var(--radius, 16px);
          box-shadow: 0 20px 60px rgba(13,27,42,0.25);
          border: 1px solid rgba(200,64,10,0.12);
          overflow: hidden;
          z-index: 1069;
          opacity: 0;
          transform: translateY(16px) scale(0.97);
          pointer-events: none;
          transition: opacity 0.25s ease, transform 0.25s ease;
        }
        .sk-chat-window.open {
          opacity: 1;
          transform: translateY(0) scale(1);
          pointer-events: all;
        }
        .sk-chat-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 14px 16px;
          background: var(--primary, #c84010);
          color: #fff;
        }
        .sk-chat-header-title {
          display: flex;
          align-items: center;
          gap: 10px;
          font-family: 'Playfair Display', serif;
          font-weight: 700;
          font-size: 0.98rem;
        }
        .sk-chat-header-close {
          background: rgba(255,255,255,0.15);
          border: none;
          border-radius: 50%;
          width: 26px; height: 26px;
          display: flex; align-items: center; justify-content: center;
          color: #fff;
          cursor: pointer;
          font-size: 14px;
          flex-shrink: 0;
        }
        .sk-chat-header-close:hover { background: rgba(255,255,255,0.28); }
        .sk-chat-body {
          padding: 24px 20px;
          text-align: center;
        }
        .sk-chat-body i {
          font-size: 2.2rem;
          color: var(--primary, #c84010);
          margin-bottom: 12px;
          display: inline-block;
        }
        .sk-chat-body h6 {
          font-family: 'Playfair Display', serif;
          font-weight: 700;
          font-size: 1rem;
          color: var(--dark, #1c1009);
          margin-bottom: 6px;
        }
        .sk-chat-body p {
          font-size: 0.85rem;
          color: var(--gray, #6b7280);
          margin: 0;
          line-height: 1.5;
        }

        /* ── Search modal ── */
        .sk-search-overlay {
          position: fixed;
          inset: 0;
          z-index: 1080;
          background: rgba(10,5,3,0.55);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: flex-start;
          justify-content: center;
          padding: 96px 16px 16px;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.25s ease;
        }
        .sk-search-overlay.open {
          opacity: 1;
          pointer-events: all;
        }
        .sk-search-box {
          width: 100%;
          max-width: 560px;
          background: #fff;
          border-radius: var(--radius, 16px);
          box-shadow: 0 20px 60px rgba(13,27,42,0.3);
          transform: translateY(-16px);
          opacity: 0;
          transition: transform 0.25s ease, opacity 0.25s ease;
        }
        .sk-search-box.open {
          transform: translateY(0);
          opacity: 1;
        }
        .sk-search-form {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 18px;
        }
        .sk-search-input {
          flex: 1;
          border: none;
          outline: none;
          font-size: 0.95rem;
          font-family: 'DM Sans', sans-serif;
          color: var(--dark, #1c1009);
          background: transparent;
        }
        .sk-search-input::placeholder {
          color: var(--gray, #9ca3af);
        }
        .sk-search-close {
          background: rgba(200,64,10,0.08);
          border: none;
          border-radius: 50%;
          width: 28px; height: 28px;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer;
          font-size: 16px;
          color: var(--dark, #1c1009);
          flex-shrink: 0;
          transition: background 0.2s;
        }
        .sk-search-close:hover { background: rgba(200,64,10,0.18); }
      `}</style>

      {/* ── Fixed Navbar Wrapper ── */}
      <div className="sk-navbar-fixed">
        {/* ── Top Bar ── */}
        <div
          className="top-bar row gx-0 align-items-center d-none d-lg-flex px-5"
          style={{ background: "var(--accent)" }}
        >
          <div className="col-lg-6 text-start">
            <Link
              to="mailto:info@example.com"
              className="text-white-50 text-decoration-none me-1"
              style={{ fontSize: "0.82rem" }}
            >
              <i
                className="fa fa-envelope me-2"
                style={{ color: "var(--secondary)" }}
              ></i>
              info@example.com
            </Link>
            <Link
              to="tel:+91-856935475"
              className="text-white-50 text-decoration-none ms-4"
              style={{ fontSize: "0.82rem" }}
            >
              <i
                className="fa fa-phone me-2"
                style={{ color: "var(--secondary)" }}
              ></i>
              +91-856935475
            </Link>
            <Link
              to="https://wa.me/856935475"
              className="text-white-50 text-decoration-none ms-4"
              style={{ fontSize: "0.82rem" }}
            >
              <i
                className="bi bi-whatsapp me-2"
                style={{ color: "var(--secondary)" }}
              ></i>
              +91-856935475
            </Link>
          </div>
          <div className="col-lg-6 text-end" style={{ fontSize: "0.82rem" }}>
            <span className="text-white-50 me-2">Follow us:</span>
            {["facebook-f", "twitter", "linkedin-in", "instagram"].map(
              (icon) => (
                <Link
                  key={icon}
                  className="ms-3 text-white-50"
                  style={{ transition: "color 0.2s" }}
                  onMouseEnter={(e) =>
                    (e.target.style.color = "var(--secondary)")
                  }
                  onMouseLeave={(e) => (e.target.style.color = "")}
                  to=""
                >
                  <i className={`fab fa-${icon}`}></i>
                </Link>
              ),
            )}
          </div>
        </div>

        {/* ── Main Navbar ── */}
        <div
          className="container-fluid px-0"
          style={{
            background: "rgba(253,246,238,0.97)",
            backdropFilter: "blur(12px)",
            borderBottom: "1px solid rgba(200,64,10,0.1)",
            boxShadow: scrolled ? "0 4px 20px rgba(28,16,9,0.1)" : "none",
            transition: "box-shadow 0.35s ease",
          }}
        >
          <nav className="navbar navbar-expand-lg py-2 px-4 px-lg-5">
            {/* Brand */}
            <Link to="/" className="navbar-brand me-lg-4">
              <h1
                className="fw-bold m-0"
                style={{
                  fontFamily: "Playfair Display, serif",
                  fontSize: "1.65rem",
                  letterSpacing: "-0.01em",
                }}
              >
                <span style={{ color: "var(--primary)" }}>Eazy</span>
                <span style={{ color: "var(--accent)" }}>Dine</span>
              </h1>
            </Link>

            {/* Mobile right: search + cart + hamburger */}
            <div className="d-flex d-lg-none align-items-center gap-2 ms-auto">
              <button
                onClick={() => setSearchOpen(true)}
                aria-label="Open search"
                style={{
                  background: "white",
                  border: "1px solid rgba(200,64,10,0.12)",
                  borderRadius: "50%",
                  width: 38,
                  height: 38,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  color: "var(--dark)",
                }}
              >
                <i className="fa fa-search" style={{ fontSize: "0.82rem" }}></i>
              </button>
              <Link
                to="/cart"
                style={{
                  background: "linear-gradient(135deg, var(--primary), var(--primary-light))",
                  border: "none",
                  borderRadius: "50%",
                  width: 38,
                  height: 38,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "white",
                  textDecoration: "none",
                  position: "relative",
                  boxShadow: "0 4px 12px rgba(200,64,10,0.3)",
                }}
              >
                <i
                  className="fa fa-shopping-cart"
                  style={{ fontSize: "0.82rem" }}
                ></i>
                {cartCount > 0 && (
                  <span
                    style={{
                      position: "absolute",
                      top: -4,
                      right: -4,
                      background: "#1A1A2E",
                      color: "#fff",
                      borderRadius: "50%",
                      width: 18,
                      height: 18,
                      fontSize: "0.68rem",
                      fontWeight: 800,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: "1.5px solid #fff",
                    }}
                    className="badge-bounce"
                  >
                    {cartCount}
                  </span>
                )}
              </Link>
              <button
                className="sk-toggler"
                onClick={() => setDrawerOpen((prev) => !prev)}
                aria-label={drawerOpen ? "Close menu" : "Open menu"}
              >
                <span />
                <span />
                <span />
              </button>
            </div>

            {/* Desktop nav links */}
            <div className="collapse navbar-collapse" id="navbarCollapse">
              <div className="navbar-nav ms-auto p-4 p-lg-0 gap-lg-1">
                {navLinks.map(({ to, label }) => (
                  <NavLink
                    key={to}
                    to={to}
                    className="nav-item nav-link"
                    style={{
                      fontFamily: "DM Sans, sans-serif",
                      fontWeight: 500,
                      fontSize: "0.9rem",
                    }}
                  >
                    {label}
                  </NavLink>
                ))}
              </div>

              {/* Desktop icons */}
              <div className="d-none d-lg-flex align-items-center ms-3 gap-2">
                <button
                  className="btn-sm-square"
                  onClick={() => setSearchOpen(true)}
                  aria-label="Open search"
                  style={{
                    background: "white",
                    border: "1px solid rgba(200,64,10,0.12)",
                    borderRadius: "50%",
                    width: 36,
                    height: 36,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    transition: "all 0.25s",
                    color: "var(--dark)",
                  }}
                >
                  <i
                    className="fa fa-search"
                    style={{ fontSize: "0.8rem" }}
                  ></i>
                </button>

                <Link
                  to="/cart"
                  style={{
                    background: "linear-gradient(135deg, var(--primary), var(--primary-light))",
                    border: "none",
                    borderRadius: "50%",
                    width: 36,
                    height: 36,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "white",
                    textDecoration: "none",
                    transition: "all 0.25s",
                    position: "relative",
                    flexShrink: 0,
                    boxShadow: "0 4px 12px rgba(200,64,10,0.25)",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = "var(--accent)")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = "linear-gradient(135deg, var(--primary), var(--primary-light))")
                  }
                >
                  <i
                    className="fa fa-shopping-cart"
                    style={{ fontSize: "0.8rem" }}
                  ></i>
                  {cartCount > 0 && (
                    <span
                      style={{
                        position: "absolute",
                        top: -5,
                        right: -5,
                        background: "#1A1A2E",
                        color: "#fff",
                        borderRadius: "50%",
                        width: 18,
                        height: 18,
                        fontSize: "0.65rem",
                        fontWeight: 800,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        border: "1.5px solid #fff",
                      }}
                      className="badge-bounce"
                    >
                      {cartCount}
                    </span>
                  )}
                </Link>

                {/* Desktop Profile Dropdown */}
                <div className="nav-item dropdown">
                  <span
                    className="nav-link"
                    data-bs-toggle="dropdown"
                    style={{
                      background: "white",
                      border: "1px solid rgba(200,64,10,0.12)",
                      borderRadius: "50%",
                      width: 36,
                      height: 36,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      transition: "all 0.25s",
                    }}
                  >
                    <i
                      className="fa fa-user"
                      style={{ fontSize: "0.8rem", color: "var(--dark)" }}
                    ></i>
                  </span>
                  <div
                    className="dropdown-menu shadow-lg border-0 p-2"
                    style={{
                      borderRadius: "var(--radius)",
                      minWidth: 220,
                      left: "auto",
                      right: "0",
                    }}
                  >
                    <Link to="/profile" className="text-decoration-none">
                      <div
                        className="d-flex align-items-center gap-3 px-3 py-2 mb-2"
                        style={{
                          borderBottom: "1px solid rgba(200,64,10,0.1)",
                        }}
                      >
                        <img
                          src={
                            data?.pic && localStorage.getItem("login")
                              ? data.pic
                              : "/img/noimage.jpg"
                          }
                          alt="User"
                          className="rounded-circle"
                          style={{
                            width: 42,
                            height: 42,
                            objectFit: "cover",
                            border: "2px solid rgba(200,64,10,0.2)",
                          }}
                        />
                        <div>
                          <div
                            style={{
                              fontFamily: "Playfair Display, serif",
                              fontWeight: 700,
                              fontSize: "0.9rem",
                              color: "var(--dark)",
                            }}
                          >
                            {localStorage.getItem("name") || "Guest"}
                          </div>
                          <div
                            style={{
                              fontSize: "0.75rem",
                              color: "var(--gray)",
                            }}
                          >
                            View profile
                          </div>
                        </div>
                      </div>
                    </Link>

                    {!localStorage.getItem("login") && (
                      <NavLink to="/login" className="dropdown-item rounded-2">
                        <i
                          className="fa fa-sign-in-alt me-2"
                          style={{ color: "var(--primary)" }}
                        ></i>
                        Login
                      </NavLink>
                    )}
                    {accountLinks.map(({ to, icon, label }) => (
                      <NavLink
                        key={to}
                        to={to}
                        className="dropdown-item rounded-2"
                      >
                        <i
                          className={`fa fa-${icon} me-2`}
                          style={{ color: "var(--primary)" }}
                        ></i>
                        {label}
                      </NavLink>
                    ))}
                    {localStorage.getItem("login") && (
                      <>
                        <hr
                          className="my-2"
                          style={{ borderColor: "rgba(200,64,10,0.1)" }}
                        />
                        <button
                          onClick={logout}
                          className="dropdown-item rounded-2 text-danger w-100 text-start border-0 bg-transparent"
                        >
                          <i className="fa fa-sign-out-alt me-2"></i>Logout
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </nav>
        </div>
      </div>
      {/* end sk-navbar-fixed */}

      {/* ── Spacer to prevent content hiding under fixed navbar ── */}
      {/* Adjust height to match your top-bar + navbar combined height */}
      <div className="d-none d-lg-block" style={{ height: "100px" }} />
      <div className="d-block d-lg-none" style={{ height: "62px" }} />

      {/* ── Mobile Drawer Overlay ── */}
      <div
        className={`sk-drawer-overlay ${drawerOpen ? "open" : ""}`}
        onClick={() => setDrawerOpen(false)}
      />

      {/* ── Mobile Drawer ── */}
      <div className={`sk-drawer ${drawerOpen ? "open" : ""}`}>
        {/* Drawer Header */}
        <div className="sk-drawer-head">
          <Link
            to="/"
            className="sk-drawer-brand"
            onClick={() => setDrawerOpen(false)}
          >
            <span style={{ color: "var(--primary)" }}>Eazy</span>
            <span style={{ color: "var(--accent)" }}>Dine</span>
          </Link>
          <button
            className="sk-drawer-close"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close menu"
          >
            &times;
          </button>
        </div>

        {/* User card */}
        <div className="sk-drawer-user">
          <img
            src={
              data?.pic && localStorage.getItem("login")
                ? data.pic
                : "/img/noimage.jpg"
            }
            alt="User"
          />
          <div>
            <div className="sk-drawer-user-name">
              {localStorage.getItem("name") || "Guest User"}
            </div>
            <div className="sk-drawer-user-sub">
              {localStorage.getItem("login") ? "Logged in" : "Not logged in"}
            </div>
          </div>
        </div>

        {/* Nav links */}
        <div className="sk-drawer-section-title">Navigation</div>
        {navLinks.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            className="sk-drawer-link"
            onClick={() => setDrawerOpen(false)}
          >
            <i className="fa fa-chevron-right" style={{ fontSize: 9 }} />
            {label}
          </NavLink>
        ))}

        <div className="sk-drawer-divider" />

        {/* Account links */}
        <div className="sk-drawer-section-title">Account</div>
        {accountLinks.map(({ to, icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className="sk-drawer-link"
            onClick={() => setDrawerOpen(false)}
          >
            <i className={`fa fa-${icon}`} />
            {label}
          </NavLink>
        ))}

        {/* Footer */}
        <div className="sk-drawer-footer">
          {localStorage.getItem("login") ? (
            <button className="sk-drawer-logout" onClick={logout}>
              <i className="fa fa-sign-out-alt" /> Logout
            </button>
          ) : (
            <Link
              to="/login"
              className="sk-drawer-login"
              onClick={() => setDrawerOpen(false)}
            >
              <i className="fa fa-sign-in-alt" /> Login to your account
            </Link>
          )}
        </div>
      </div>

      {/* ── Search modal ── */}
      <div
        className={`sk-search-overlay ${searchOpen ? "open" : ""}`}
        onClick={() => setSearchOpen(false)}
      >
        <div
          className={`sk-search-box ${searchOpen ? "open" : ""}`}
          onClick={(e) => e.stopPropagation()}
        >
          <form onSubmit={handleSearchSubmit} className="sk-search-form">
            <i className="fa fa-search" style={{ color: "var(--gray)" }}></i>
            <input
              type="text"
              autoFocus={searchOpen}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dishes, restaurants, categories…"
              className="sk-search-input"
            />
            <button
              type="button"
              className="sk-search-close"
              onClick={() => setSearchOpen(false)}
              aria-label="Close search"
            >
              &times;
            </button>
          </form>
        </div>
      </div>

      {/* ── Chat popup window ── */}
      <div className={`sk-chat-window ${chatOpen ? "open" : ""}`}>
        <div className="sk-chat-header">
          <div className="sk-chat-header-title">
            <i className="fa fa-comments"></i>
            Chat Support
          </div>
          <button
            className="sk-chat-header-close"
            onClick={() => setChatOpen(false)}
            aria-label="Close chat"
          >
            &times;
          </button>
        </div>
        <div className="sk-chat-body">
          <i className="fa fa-clock"></i>
          <h6>Coming Soon</h6>
          <p>
            Live chat support isn't available just yet. Please reach us via
            email or phone in the meantime — we'll be here to chat soon!
          </p>
        </div>
      </div>

      {/* ── Chat launcher button ── */}
      <button
        className="sk-chat-fab"
        onClick={() => setChatOpen((prev) => !prev)}
        aria-label={chatOpen ? "Close chat" : "Open chat"}
      >
        <i className={`fa ${chatOpen ? "fa-times" : "fa-comment-dots"}`}></i>
      </button>
    </>
  );
}