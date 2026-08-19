import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { updateBooking } from "../Redux/ActionCreators/BookingActionCreators";
import {
  getResturent,
  updateResturent,
} from "../Redux/ActionCreators/ResturentActionCreators";
import { updateCheckout } from "../Redux/ActionCreators/CheckoutActionCreators";

const C = {
  primary: "var(--primary)",
  primaryLight: "rgba(200,64,10,0.07)",
  primaryBorder: "rgba(200,64,10,0.16)",
  secondary: "var(--secondary)",
  accent: "var(--accent)",
  dark: "var(--dark)",
  gray: "var(--gray)",
  light: "var(--light)",
  border: "var(--border)",
  cardBg: "var(--card-bg)",
  radius: "var(--radius)",
  radiusSm: "var(--radius-sm)",
  shadowSm: "var(--shadow-sm)",
  shadowMd: "var(--shadow-md)",
  transition: "var(--transition)",
};

const S = {
  page: { background: C.light, minHeight: "100vh", padding: "48px 0 80px" },
  pageTitle: {
    fontFamily: "'Playfair Display', serif",
    fontSize: "2rem",
    fontWeight: 900,
    color: C.dark,
    marginBottom: 6,
  },
  pageSub: { fontSize: "0.88rem", color: C.gray, marginBottom: 20 },
  filterBar: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 10,
    marginBottom: 28,
  },
  filterGroup: {
    display: "flex",
    flexWrap: "wrap",
    gap: 8,
  },
  filterPill: (active) => ({
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "8px 18px",
    borderRadius: 50,
    border: `1.5px solid ${active ? C.primary : C.border}`,
    background: active ? C.primary : "#fff",
    color: active ? "#fff" : C.gray,
    fontWeight: 700,
    fontSize: "0.8rem",
    cursor: "pointer",
    transition: C.transition,
    boxShadow: active ? "0 4px 14px rgba(200,64,10,0.25)" : "none",
  }),
  filterDivider: {
    width: 1,
    alignSelf: "stretch",
    minHeight: 24,
    background: C.border,
  },
  card: {
    background: "#fff",
    borderRadius: C.radius,
    boxShadow: C.shadowSm,
    border: `1px solid ${C.border}`,
    overflow: "hidden",
    marginBottom: 24,
    transition: "box-shadow 0.3s ease, transform 0.3s ease",
  },
  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    flexWrap: "wrap",
    gap: 12,
    padding: "18px 24px",
    borderBottom: `1px solid ${C.border}`,
    background: C.cardBg,
  },
  idLabel: {
    fontSize: "0.7rem",
    fontWeight: 700,
    color: C.gray,
    letterSpacing: "0.07em",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  idValue: {
    fontFamily: "monospace",
    fontSize: "0.82rem",
    fontWeight: 600,
    color: C.dark,
    background: C.primaryLight,
    border: `1px solid ${C.primaryBorder}`,
    padding: "3px 10px",
    borderRadius: 6,
    display: "inline-block",
  },
  createdAt: {
    fontSize: "0.78rem",
    color: C.gray,
    marginTop: 6,
    display: "flex",
    alignItems: "center",
    gap: 6,
  },
  statusPill: (ok) => ({
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "5px 14px",
    borderRadius: 50,
    fontSize: "0.75rem",
    fontWeight: 700,
    letterSpacing: "0.04em",
    background: ok ? "rgba(22,163,74,0.1)" : "rgba(239,68,68,0.1)",
    color: ok ? "#16a34a" : "#ef4444",
    border: ok
      ? "1px solid rgba(22,163,74,0.25)"
      : "1px solid rgba(239,68,68,0.25)",
  }),
  statusDot: (ok) => ({
    width: 7,
    height: 7,
    borderRadius: "50%",
    background: ok ? "#16a34a" : "#ef4444",
    animation: ok ? "pulse 2s infinite" : "none",
    flexShrink: 0,
  }),
  cardBody: { padding: "0 24px" },
  itemRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 12,
    padding: "16px 0",
    borderBottom: `1px solid ${C.border}`,
  },
  itemName: {
    fontFamily: "'Playfair Display', serif",
    fontWeight: 700,
    fontSize: "0.95rem",
    color: C.dark,
    flex: "1 1 160px",
  },
  itemMeta: { fontSize: "0.78rem", color: C.gray, marginTop: 3 },
  itemBadge: (color) => ({
    display: "inline-flex",
    alignItems: "center",
    gap: 5,
    padding: "4px 12px",
    borderRadius: 50,
    fontSize: "0.75rem",
    fontWeight: 600,
    background: color === "orange" ? C.primaryLight : "rgba(100,116,139,0.08)",
    color: color === "orange" ? C.primary : C.gray,
    border: `1px solid ${color === "orange" ? C.primaryBorder : C.border}`,
  }),
  itemTotal: {
    fontFamily: "'Playfair Display', serif",
    fontWeight: 900,
    fontSize: "1rem",
    color: C.primary,
    textAlign: "right",
    flexShrink: 0,
  },
  bookingRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: 12,
    padding: "16px 0",
    borderBottom: `1px solid ${C.border}`,
  },
  bookingChip: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "10px 16px",
    borderRadius: C.radiusSm,
    background: C.light,
    border: `1px solid ${C.border}`,
    flex: "1 1 140px",
  },
  bookingChipIcon: { color: C.primary, fontSize: "0.88rem", flexShrink: 0 },
  bookingChipLabel: {
    fontSize: "0.68rem",
    color: C.gray,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.05em",
  },
  bookingChipVal: { fontSize: "0.85rem", fontWeight: 700, color: C.dark },
  cardFooter: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 12,
    padding: "16px 24px",
    background: C.cardBg,
    borderTop: `1px solid ${C.border}`,
  },
  paymentInfo: { display: "flex", flexWrap: "wrap", gap: 16 },
  payLabel: {
    fontSize: "0.7rem",
    color: C.gray,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.06em",
    marginBottom: 3,
  },
  payValue: { fontSize: "0.88rem", fontWeight: 600, color: C.dark },
  payStatus: (pending) => ({
    fontSize: "0.82rem",
    fontWeight: 700,
    color: pending ? "#ef4444" : "#16a34a",
    display: "flex",
    alignItems: "center",
    gap: 5,
  }),
  totalAmt: {
    fontFamily: "'Playfair Display', serif",
    fontSize: "1.3rem",
    fontWeight: 900,
    color: C.primary,
  },
  totalLabel: {
    fontSize: "0.7rem",
    color: C.gray,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.06em",
    marginBottom: 2,
  },
  btnRow: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" },
  cancelBtn: {
    padding: "8px 20px",
    borderRadius: 50,
    border: "1.5px solid rgba(239,68,68,0.5)",
    background: "rgba(239,68,68,0.06)",
    color: "#ef4444",
    fontWeight: 700,
    fontSize: "0.82rem",
    cursor: "pointer",
    transition: C.transition,
    display: "flex",
    alignItems: "center",
    gap: 6,
  },
  disabledBtn: {
    padding: "8px 20px",
    borderRadius: 50,
    border: `1.5px solid ${C.border}`,
    background: C.light,
    color: C.gray,
    fontWeight: 600,
    fontSize: "0.82rem",
    cursor: "not-allowed",
    opacity: 0.6,
    display: "flex",
    alignItems: "center",
    gap: 6,
  },
  viewBtn: {
    padding: "8px 20px",
    borderRadius: 50,
    border: `1.5px solid ${C.primaryBorder}`,
    background: C.primaryLight,
    color: C.primary,
    fontWeight: 700,
    fontSize: "0.82rem",
    textDecoration: "none",
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    transition: C.transition,
  },
  empty: {
    padding: "64px 24px",
    textAlign: "center",
    background: "#fff",
    borderRadius: C.radius,
    border: `1px dashed ${C.primaryBorder}`,
    boxShadow: C.shadowSm,
  },
  emptyIcon: {
    fontSize: "3.5rem",
    color: C.border,
    display: "block",
    marginBottom: 16,
  },
  emptyTitle: {
    fontFamily: "'Playfair Display', serif",
    fontSize: "1.4rem",
    fontWeight: 900,
    color: C.dark,
    marginBottom: 8,
  },
  emptyText: { fontSize: "0.88rem", color: C.gray, marginBottom: 24 },
  shopBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    padding: "12px 28px",
    borderRadius: 50,
    background: C.primary,
    color: "#fff",
    fontWeight: 700,
    fontSize: "0.92rem",
    textDecoration: "none",
    boxShadow: "0 4px 20px rgba(200,64,10,0.3)",
    transition: C.transition,
  },
};

// ── Non-cancellable order statuses ────────────────────────────────────────────
const NON_CANCELLABLE_ORDER_STATUSES = [
  "Cancelled",
  "Delivered",
  "Out for Delivery",
];

/**
 * ORDER cancel rules:
 *   - Hide if order is Cancelled, Delivered, or Out for Delivery
 *   - COD  + paymentStatus Pending  → allow cancel
 *   - Online + paymentStatus Done   → allow cancel (refund path)
 *   - COD  + paymentStatus Done     → disallow (cash already collected)
 *   - Online + paymentStatus Pending → disallow
 */
function canCancelOrder(item) {
  if (!item) return false;

  if (NON_CANCELLABLE_ORDER_STATUSES.includes(item.orderStatus)) return false;

  const mode = (item.paymentMode || "").trim().toUpperCase();
  const status = (item.paymentStatus || "").trim().toLowerCase();
  const isPaid = status === "done";
  const isPending = status === "pending";

  if (mode === "COD") return isPending;
  return isPaid; // Online payment — allow cancel for refund
}

/**
 * BOOKING cancel rules:
 *   - bookingStatus must be 'true' (active)
 *   - Same payment conditions as order rules
 *   - Must be within the 5-hour cancellation window
 *   Returns { eligible, windowOpen }
 */
function canCancelBooking(item, cancelStatus) {
  if (!item) return { eligible: false, windowOpen: false };
  if (item.bookingStatus !== "true")
    return { eligible: false, windowOpen: false };

  const mode = (item.paymentMode || "").trim().toUpperCase();
  const status = (item.paymentStatus || "").trim().toLowerCase();
  const isPaid = status === "done";
  const isPending = status === "pending";

  let paymentAllows = false;
  if (mode === "COD") {
    paymentAllows = isPending;
  } else {
    paymentAllows = isPaid;
  }

  if (!paymentAllows) return { eligible: false, windowOpen: false };

  const windowOpen = !!cancelStatus[item._id];
  return { eligible: true, windowOpen };
}

// ── Order status filter buckets ───────────────────────────────────────────────
// "pending" = anything not yet delivered and not cancelled (Ordered, Packed,
// Shipped, Out for Delivery, ...) — i.e. still in flight.
function matchesOrderStatusFilter(item, filter) {
  if (filter === "all") return true;
  if (filter === "delivered") return item?.orderStatus === "Delivered";
  if (filter === "cancelled") return item?.orderStatus === "Cancelled";
  if (filter === "pending") {
    return (
      item?.orderStatus !== "Delivered" && item?.orderStatus !== "Cancelled"
    );
  }
  return true;
}

// ── Booking status filter buckets ─────────────────────────────────────────────
function matchesBookingStatusFilter(item, filter) {
  if (filter === "all") return true;
  if (filter === "confirmed") return item?.bookingStatus === "true";
  if (filter === "cancelled") return item?.bookingStatus === "false";
  return true;
}

// ── Booking date filter buckets ───────────────────────────────────────────────
// item.date is stored as a plain date string (see the "Date" chip below), so
// compare calendar days rather than exact timestamps.
function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
function matchesBookingDateFilter(item, filter) {
  if (filter === "all") return true;
  if (!item?.date) return false;
  const bookingDay = startOfDay(item.date).getTime();
  const today = startOfDay(new Date()).getTime();
  if (filter === "today") return bookingDay === today;
  if (filter === "upcoming") return bookingDay > today;
  return true;
}

// ─────────────────────────────────────────────────────────────────────────────

export default function Order({ title, data = [] }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [cancelStatus, setCancelStatus] = useState({});
  const ResturentStateData = useSelector((state) => state.ResturentStateData);
  const isOrder = title === "Order";

  // Status filter: for orders → all/pending/delivered/cancelled.
  // For bookings → all/confirmed/cancelled.
  const [statusFilter, setStatusFilter] = useState("all");
  // Date filter: bookings only → all/today/upcoming. Defaults to "today"
  // since that's what most people land on this page looking for.
  const [dateFilter, setDateFilter] = useState(isOrder ? "all" : "today");

  // Compute 5-hour cancellation window for each booking
  useEffect(() => {
    const updated = {};
    data.forEach((item) => {
      const hoursElapsed =
        (Date.now() - new Date(item.createdAt).getTime()) / 3_600_000;
      updated[item._id] = hoursElapsed <= 5;
    });
    setCancelStatus(updated);
  }, [data]);

  // ✅ Fixed: added [dispatch] dependency so this only runs once
  useEffect(() => {
    dispatch(getResturent());
  }, [dispatch]);

  function updateStatus(_id) {
    const item = data.find((x) => x._id === _id);
    const { eligible, windowOpen } = canCancelBooking(item, cancelStatus);
    if (!eligible || !windowOpen) {
      alert("Cancellation is only allowed within 5 hours of booking.");
      return;
    }
    if (!window.confirm("Are you sure you want to cancel your booking?"))
      return;
    if (item) {
      dispatch(updateBooking({ ...item, bookingStatus: false }));
      setCancelStatus((p) => ({ ...p, [_id]: false }));
      const rest = ResturentStateData.find((x) => x._id === item.resturent._id);
      if (rest)
        dispatch(
          updateResturent({
            ...rest,
            seatAvailable: rest.seatAvailable + item.seats,
          }),
        );
    }
    navigate(0);
  }

  function updateOrder(_id) {
    if (!window.confirm("Are you sure you want to cancel your order?")) return;
    const item = data.find((x) => x._id === _id);
    if (item) dispatch(updateCheckout({ ...item, orderStatus: "Cancelled" }));
  }

  const isActive = (item) =>
    isOrder
      ? item?.orderStatus !== "Cancelled"
      : item?.bookingStatus === "true";

  const filteredData = Array.isArray(data)
    ? data.filter((item) =>
        isOrder
          ? matchesOrderStatusFilter(item, statusFilter)
          : matchesBookingStatusFilter(item, statusFilter) &&
            matchesBookingDateFilter(item, dateFilter),
      )
    : [];

  // "Filtered" for messaging purposes means the filters actually narrowed
  // something down — not just that a filter happens to be set to its
  // (non-"all") default, like bookings defaulting to "Today".
  const hasAnyData = data.length > 0;
  const isNarrowed = hasAnyData && filteredData.length !== data.length;
  const isFiltered = isNarrowed;

  return (
    <>
      <style>{`
        @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(1.35)} }
        .ord-card:hover  { box-shadow: var(--shadow-md) !important; transform: translateY(-2px); }
        .ord-cancel:hover{ background: rgba(239,68,68,0.12) !important; border-color: #ef4444 !important; }
        .ord-view:hover  { background: rgba(200,64,10,0.13) !important; }
        .ord-shop:hover  { background: var(--accent) !important; transform: translateY(-2px); box-shadow: 0 8px 28px rgba(28,16,9,0.2) !important; }
        .ord-filter:hover:not([data-active="true"]) { border-color: var(--primary) !important; color: var(--primary) !important; }

        /* ── Mobile filter bar redesign ──
           Below 576px, stack each filter group on its own line and turn
           each group into a horizontally-scrollable pill strip instead of
           letting pills wrap awkwardly across multiple rows. */
        @media (max-width: 575.98px) {
          .ord-filter-bar {
            flex-direction: column;
            align-items: stretch;
            gap: 14px;
            margin-bottom: 22px;
          }
          .ord-filter-divider {
            display: none;
          }
          .ord-filter-group-wrap {
            position: relative;
          }
          .ord-filter-group-label {
            font-size: 0.68rem;
            font-weight: 700;
            color: var(--gray);
            text-transform: uppercase;
            letter-spacing: 0.06em;
            margin-bottom: 6px;
            display: block;
          }
          .ord-filter-group {
            flex-wrap: nowrap;
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
            scrollbar-width: none;
            margin: 0 -16px;
            padding: 0 16px 4px;
            scroll-snap-type: x proximity;
          }
          .ord-filter-group::-webkit-scrollbar {
            display: none;
          }
          .ord-filter-group button {
            flex: 0 0 auto;
            white-space: nowrap;
            scroll-snap-align: start;
          }
          /* Edge fade to hint the row scrolls */
          .ord-filter-group-wrap::after {
            content: '';
            position: absolute;
            top: 22px; right: 0; bottom: 4px;
            width: 28px;
            background: linear-gradient(90deg, transparent, var(--light));
            pointer-events: none;
          }
        }

        /* ── Mobile card footer redesign ──
           Below 576px, the footer used to let paymentInfo / total / buttons
           wrap freely, which put "Total Amount" and "View Details" in
           unpredictable positions relative to Payment Mode/Status. Stack
           everything into clean, full-width rows instead. */
        @media (max-width: 575.98px) {
          .ord-footer {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 16px !important;
            padding: 16px 18px !important;
          }

          /* Payment Mode + Payment Status side by side, evenly spaced */
          .ord-payment-info {
            width: 100%;
            justify-content: space-between !important;
            gap: 12px !important;
          }
          .ord-payment-info > div {
            flex: 1 1 0;
          }

          /* Total on the left, buttons on the right, same row */
          .ord-total-actions {
            width: 100%;
            justify-content: space-between !important;
            align-items: center !important;
            flex-wrap: nowrap !important;
            gap: 12px !important;
          }
          .ord-total-block {
            text-align: left !important;
            flex-shrink: 0;
          }

          /* Buttons stack full-width below if there isn't room, but try to
             stay inline first; each button grows evenly */
          .ord-btn-row {
            flex: 1 1 auto;
            justify-content: flex-end;
            flex-wrap: wrap;
          }
          .ord-btn-row button,
          .ord-btn-row a {
            flex: 1 1 auto;
            justify-content: center;
            text-align: center;
          }
        }

        /* Extra-narrow phones: buttons drop to their own full-width row
           below the total, so nothing gets squeezed. */
        @media (max-width: 380px) {
          .ord-total-actions {
            flex-wrap: wrap !important;
          }
          .ord-btn-row {
            width: 100%;
          }
          .ord-btn-row button,
          .ord-btn-row a {
            flex: 1 1 0;
          }
        }
      `}</style>

      <div style={S.page}>
        <div className="container-xxl">
          {/* Page heading */}
          <div className="mb-2">
            <h1 style={S.pageTitle}>
              <i
                className={`fa ${isOrder ? "fa-shopping-bag" : "fa-calendar-check"} me-3`}
                style={{ color: "var(--primary)", fontSize: "1.6rem" }}
              ></i>
              {isOrder ? "Your Orders" : "Your Bookings"}
            </h1>
            <p style={S.pageSub}>
              {isFiltered
                ? `${filteredData.length} of ${data.length} ${isOrder ? "order" : "booking"}${data.length !== 1 ? "s" : ""} shown`
                : isOrder
                  ? `${data.length} order${data.length !== 1 ? "s" : ""} placed`
                  : `${data.length} booking${data.length !== 1 ? "s" : ""} made`}
            </p>
          </div>

          {/* ── Filter bar ── */}
          <div style={S.filterBar} className="ord-filter-bar">
            {isOrder ? (
              <div className="ord-filter-group-wrap">
                <div
                  style={S.filterGroup}
                  className="ord-filter-group"
                  role="group"
                  aria-label="Filter orders by status"
                >
                  {[
                    { key: "all", label: "All", icon: "fa-layer-group" },
                    { key: "pending", label: "In Progress", icon: "fa-truck" },
                    {
                      key: "delivered",
                      label: "Delivered",
                      icon: "fa-check-circle",
                    },
                    { key: "cancelled", label: "Cancelled", icon: "fa-ban" },
                  ].map(({ key, label, icon }) => (
                    <button
                      key={key}
                      type="button"
                      className="ord-filter"
                      data-active={statusFilter === key}
                      style={S.filterPill(statusFilter === key)}
                      onClick={() => setStatusFilter(key)}
                    >
                      <i
                        className={`fa ${icon}`}
                        style={{ fontSize: "0.75rem" }}
                      ></i>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="ord-filter-group-wrap">
                  <div
                    style={S.filterGroup}
                    className="ord-filter-group"
                    role="group"
                    aria-label="Filter bookings by status"
                  >
                    {[
                      { key: "all", label: "All", icon: "fa-layer-group" },
                      {
                        key: "confirmed",
                        label: "Confirmed",
                        icon: "fa-check-circle",
                      },
                      { key: "cancelled", label: "Cancelled", icon: "fa-ban" },
                    ].map(({ key, label, icon }) => (
                      <button
                        key={key}
                        type="button"
                        className="ord-filter"
                        data-active={statusFilter === key}
                        style={S.filterPill(statusFilter === key)}
                        onClick={() => setStatusFilter(key)}
                      >
                        <i
                          className={`fa ${icon}`}
                          style={{ fontSize: "0.75rem" }}
                        ></i>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div
                  style={S.filterDivider}
                  className="ord-filter-divider"
                ></div>

                <div className="ord-filter-group-wrap">
                  <div
                    style={S.filterGroup}
                    className="ord-filter-group"
                    role="group"
                    aria-label="Filter bookings by date"
                  >
                    {[
                      { key: "all", label: "All Dates", icon: "fa-calendar" },
                      { key: "today", label: "Today", icon: "fa-calendar-day" },
                      {
                        key: "upcoming",
                        label: "Upcoming",
                        icon: "fa-calendar-plus",
                      },
                    ].map(({ key, label, icon }) => (
                      <button
                        key={key}
                        type="button"
                        className="ord-filter"
                        data-active={dateFilter === key}
                        style={S.filterPill(dateFilter === key)}
                        onClick={() => setDateFilter(key)}
                      >
                        <i
                          className={`fa ${icon}`}
                          style={{ fontSize: "0.75rem" }}
                        ></i>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {filteredData.length ? (
            filteredData.map((item) => (
              <div key={item?._id} style={S.card} className="ord-card">
                {/* ── Card Header ── */}
                <div style={S.cardHeader}>
                  <div>
                    <div style={S.idLabel}>
                      {isOrder ? "Order ID" : "Booking ID"}
                    </div>
                    <div style={S.idValue}>{item?._id}</div>
                    <div style={S.createdAt}>
                      <i
                        className="fa fa-clock"
                        style={{ color: "var(--primary)", fontSize: "0.75rem" }}
                      ></i>
                      {new Date(item?.createdAt).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </div>
                  </div>
                  <span style={S.statusPill(isActive(item))}>
                    <span style={S.statusDot(isActive(item))} />
                    {isOrder
                      ? item?.orderStatus || "Placed"
                      : item?.bookingStatus === "true"
                        ? "Confirmed"
                        : "Cancelled"}
                  </span>
                </div>

                {/* ── Card Body ── */}
                <div style={S.cardBody}>
                  {isOrder ? (
                    item?.products?.map((prod) => {
                      const unitPrice =
                        prod?.product?.finalPrice ?? prod?.finalPrice ?? 0;
                      const lineTotal = prod?.total ?? prod?.qty * unitPrice;
                      return (
                        <div key={prod._id} style={S.itemRow}>
                          <div style={{ flex: "1 1 180px" }}>
                            <div style={S.itemName}>
                              {prod.qty} x {prod?.product?.name || "Item"}
                            </div>
                          </div>
                          <div style={S.itemTotal}>₹{lineTotal}</div>
                        </div>
                      );
                    })
                  ) : (
                    <div style={S.bookingRow}>
                      <div style={S.bookingChip}>
                        <i
                          className="fa fa-store"
                          style={S.bookingChipIcon}
                        ></i>
                        <div>
                          <div style={S.bookingChipLabel}>Restaurant</div>
                          <div style={S.bookingChipVal}>
                            {item?.resturent?.name || "—"}
                          </div>
                        </div>
                      </div>
                      <div style={S.bookingChip}>
                        <i
                          className="fa fa-calendar"
                          style={S.bookingChipIcon}
                        ></i>
                        <div>
                          <div style={S.bookingChipLabel}>Date</div>
                          <div style={S.bookingChipVal}>
                            {item?.date || "—"}
                          </div>
                        </div>
                      </div>
                      <div style={S.bookingChip}>
                        <i
                          className="fa fa-clock"
                          style={S.bookingChipIcon}
                        ></i>
                        <div>
                          <div style={S.bookingChipLabel}>Time Slot</div>
                          <div style={S.bookingChipVal}>
                            {item?.time || "—"}
                          </div>
                        </div>
                      </div>
                      <div style={S.bookingChip}>
                        <i
                          className="fa fa-chair"
                          style={S.bookingChipIcon}
                        ></i>
                        <div>
                          <div style={S.bookingChipLabel}>Seats</div>
                          <div style={S.bookingChipVal}>{item?.seats}</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* ── Card Footer ── */}
                <div style={S.cardFooter} className="ord-footer">
                  {/* Payment info */}
                  <div style={S.paymentInfo} className="ord-payment-info">
                    <div>
                      <div style={S.payLabel}>Payment Mode</div>
                      <div style={S.payValue}>
                        <i
                          className={`fa ${item?.paymentMode === "COD" ? "fa-money-bill-wave" : "fa-university"} me-1`}
                          style={{
                            color: "var(--primary)",
                            fontSize: "0.8rem",
                          }}
                        ></i>
                        {item?.paymentMode || "N/A"}
                      </div>
                    </div>
                    <div>
                      <div style={S.payLabel}>Payment Status</div>
                      <div
                        style={S.payStatus(item?.paymentStatus === "Pending")}
                      >
                        <i
                          className={`fa ${item?.paymentStatus === "Pending" ? "fa-hourglass-half" : "fa-check-circle"}`}
                          style={{ fontSize: "0.8rem" }}
                        ></i>
                        {item?.paymentStatus || "N/A"}
                      </div>
                    </div>
                  </div>

                  {/* Total + Actions */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 16,
                      flexWrap: "wrap",
                    }}
                    className="ord-total-actions"
                  >
                    <div
                      style={{ textAlign: "right" }}
                      className="ord-total-block"
                    >
                      <div style={S.totalLabel}>Total Amount</div>
                      <div style={S.totalAmt}>₹{item?.total}</div>
                    </div>

                    <div style={S.btnRow} className="ord-btn-row">
                      {/* ── ORDER cancel logic ── */}
                      {isOrder ? (
                        <>
                          {/* ✅ Fixed: use item?.orderStatus, check array correctly */}
                          {canCancelOrder(item) && (
                            <button
                              onClick={() => updateOrder(item?._id)}
                              style={S.cancelBtn}
                              className="ord-cancel"
                            >
                              <i
                                className="fa fa-times-circle"
                                style={{ fontSize: "0.8rem" }}
                              ></i>
                              Cancel
                            </button>
                          )}
                          <Link
                            to={`/order-detail/${item?._id}`}
                            style={S.viewBtn}
                            className="ord-view"
                          >
                            <i
                              className="fa fa-eye"
                              style={{ fontSize: "0.8rem" }}
                            ></i>
                            View Details
                          </Link>
                        </>
                      ) : (
                        /* ── BOOKING cancel logic ── */
                        (() => {
                          const { eligible, windowOpen } = canCancelBooking(
                            item,
                            cancelStatus,
                          );
                          return (
                            <>
                              {item.bookingStatus === "false" ? (
                                // Already cancelled — show static badge
                                <span style={S.disabledBtn}>
                                  <i
                                    className="fa fa-ban"
                                    style={{ fontSize: "0.8rem" }}
                                  ></i>
                                  Cancelled
                                </span>
                              ) : eligible && windowOpen ? (
                                // Payment allows + within window → active cancel button
                                <button
                                  onClick={() => updateStatus(item?._id)}
                                  style={S.cancelBtn}
                                  className="ord-cancel"
                                >
                                  <i
                                    className="fa fa-times-circle"
                                    style={{ fontSize: "0.8rem" }}
                                  ></i>
                                  Cancel Booking
                                </button>
                              ) : eligible && !windowOpen ? (
                                // Payment allows but window expired → disabled button
                                <span
                                  style={{
                                    ...S.disabledBtn,
                                    border: "1.5px solid rgba(200,64,10,0.2)",
                                    background: "rgba(200,64,10,0.04)",
                                    color: "var(--gray)",
                                  }}
                                >
                                  <i
                                    className="fa fa-clock"
                                    style={{
                                      fontSize: "0.78rem",
                                      color: "var(--primary)",
                                      opacity: 0.6,
                                    }}
                                  ></i>
                                  Window Expired
                                </span>
                              ) : null}

                              <Link
                                to={`/booking-detail/${item?._id}`}
                                style={S.viewBtn}
                                className="ord-view"
                              >
                                <i
                                  className="fa fa-eye"
                                  style={{ fontSize: "0.8rem" }}
                                ></i>
                                View Details
                              </Link>
                            </>
                          );
                        })()
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div style={S.empty}>
              <i
                className={`fa ${isOrder ? "fa-shopping-bag" : "fa-calendar-times"}`}
                style={S.emptyIcon}
              ></i>
              {localStorage.getItem("islogin") ? (
                <div style={S.emptyTitle}>
                  {isFiltered
                    ? `No ${isOrder ? "Orders" : "Bookings"} Match This Filter`
                    : `No ${isOrder ? "Orders" : "Bookings"} Yet`}
                </div>
              ) : (
                <div style={S.emptyTitle}>Not Logged In Yet</div>
              )}
              <p style={S.emptyText}>
  {!localStorage.getItem("islogin")
    ? isOrder
      ? "Log in to view your orders."
      : "Log in to view your bookings."
    : isFiltered
      ? "Try a different filter to see more results."
      : isOrder
        ? "You haven't placed any orders. Explore our menu and find something delicious!"
        : "You haven't made any restaurant bookings. Reserve your table today!"}
</p>
              {isFiltered ? (
                <button
                  type="button"
                  className="ord-shop"
                  style={{ ...S.shopBtn, border: "none", cursor: "pointer" }}
                  onClick={() => {
                    setStatusFilter("all");
                    setDateFilter("all");
                  }}
                >
                  <i className="fa fa-rotate-left"></i>
                  Clear Filters
                </button>
              ) : (
                <Link
                  to={
                    localStorage.getItem("islogin")
                      ? isOrder
                        ? "/product"
                        : "/resturent"
                      : "/login"
                  }
                  style={S.shopBtn}
                  className="ord-shop"
                >
                  <i
                    className={`fa ${isOrder ? "fa-utensils" : "fa-store"}`}
                  ></i>
                  {localStorage.getItem("islogin") ? (
                    <>{isOrder ? "Browse Menu" : "Find Restaurants"}</>
                  ) : (
                    <>Login</>
                  )}
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
