import React, { useEffect, useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { getProduct } from "../Redux/ActionCreators/ProductActionCreators";
import { getResturent } from "../Redux/ActionCreators/ResturentActionCreators";
import Products from "../Components/Products";
import { FaTimes } from "react-icons/fa";
import NotLoggedInModal from "../Components/NoLoggedInModel";

const SERVER = process.env.REACT_APP_BACKEND_SERVER;

/* ─── Design tokens ─────────────────────────────────────── */
const C = {
  primary: "var(--primary)",
  primaryLight: "rgba(200,64,10,0.08)",
  primaryBorder: "rgba(200,64,10,0.18)",
  secondary: "var(--secondary)",
  accent: "var(--accent)",
  dark: "var(--dark)",
  gray: "var(--gray)",
  light: "var(--light)",
  border: "var(--border)",
  cardBg: "var(--card-bg)",
  shadowSm: "var(--shadow-sm)",
  shadowMd: "var(--shadow-md)",
  shadowLg: "var(--shadow-lg)",
  radius: "var(--radius)",
  radiusSm: "var(--radius-sm)",
  transition: "var(--transition)",
};

const S = {
  page: { background: C.light, minHeight: "100vh", paddingBottom: 80 },
  heroPanel: {
    position: "relative",
    borderRadius: C.radius,
    overflow: "hidden",
    boxShadow: C.shadowLg,
    aspectRatio: "4/3",
    background: "#111",
  },
  heroImg: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
    transition: "transform 0.5s ease",
  },
  heroGradient: {
    position: "absolute",
    inset: 0,
    background:
      "linear-gradient(to top, rgba(10,5,3,0.72) 0%, rgba(10,5,3,0.1) 55%, transparent 100%)",
    pointerEvents: "none",
  },
  heroMeta: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: "24px 28px",
    zIndex: 2,
  },
  heroName: {
    fontFamily: "'Playfair Display', serif",
    fontSize: "2rem",
    fontWeight: 900,
    color: "#fff",
    marginBottom: 8,
    lineHeight: 1.15,
    textShadow: "0 2px 12px rgba(0,0,0,0.4)",
  },
  heroBadgeRow: { display: "flex", flexWrap: "wrap", gap: 8 },
  statusBadge: (open) => ({
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "5px 14px",
    borderRadius: 50,
    fontSize: "0.75rem",
    fontWeight: 700,
    letterSpacing: "0.04em",
    backdropFilter: "blur(10px)",
    background: open ? "rgba(22,163,74,0.85)" : "rgba(239,68,68,0.85)",
    color: "#fff",
    boxShadow: "0 2px 10px rgba(0,0,0,0.2)",
  }),
  heroPill: {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "5px 14px",
    borderRadius: 50,
    fontSize: "0.75rem",
    fontWeight: 600,
    backdropFilter: "blur(10px)",
    background: "rgba(255,255,255,0.18)",
    color: "#fff",
    border: "1px solid rgba(255,255,255,0.25)",
  },
  /*
   * ── Share button ──
   * Small icon-only circle in the top-right corner of the hero image,
   * matching the same frosted-glass treatment used elsewhere on this
   * card (heroPill / statusBadge use backdropFilter blur + translucent
   * background) so it reads as part of the existing design rather than
   * a bolted-on control.
   */
  shareBtn: {
    position: "absolute",
    top: 16,
    right: 16,
    zIndex: 3,
    width: 38,
    height: 38,
    borderRadius: "50%",
    border: "1px solid rgba(255,255,255,0.25)",
    background: "rgba(255,255,255,0.18)",
    backdropFilter: "blur(10px)",
    color: "#fff",
    fontSize: "0.9rem",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    transition: C.transition,
  },
  shareTooltip: {
    position: "absolute",
    top: 46,
    right: 0,
    background: C.dark,
    color: "#fff",
    fontSize: "0.68rem",
    fontWeight: 600,
    padding: "3px 10px",
    borderRadius: 6,
    whiteSpace: "nowrap",
  },
  chipRow: { display: "flex", flexWrap: "wrap", gap: 10, marginTop: 14 },
  chip: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "10px 16px",
    borderRadius: C.radiusSm,
    background: "#fff",
    border: `1px solid ${C.border}`,
    boxShadow: C.shadowSm,
    flex: "1 1 140px",
  },
  chipIcon: { color: C.primary, fontSize: "0.9rem", flexShrink: 0 },
  chipLabel: {
    fontSize: "0.7rem",
    color: C.gray,
    fontWeight: 600,
    textTransform: "uppercase",
    letterSpacing: "0.05em",
  },
  chipValue: { fontSize: "0.85rem", fontWeight: 700, color: C.dark },
  priceBanner: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "16px 20px",
    borderRadius: C.radiusSm,
    background: C.primaryLight,
    border: `1px solid ${C.primaryBorder}`,
    marginTop: 14,
    flexWrap: "wrap",
  },
  finalPrice: {
    fontFamily: "'Playfair Display', serif",
    fontSize: "1.9rem",
    fontWeight: 900,
    color: C.primary,
    lineHeight: 1,
  },
  basePrice: {
    fontSize: "1rem",
    color: C.gray,
    textDecoration: "line-through",
  },
  discountPill: {
    padding: "4px 12px",
    borderRadius: 50,
    background: `linear-gradient(135deg, ${C.primary}, ${C.secondary})`,
    color: "#fff",
    fontSize: "0.75rem",
    fontWeight: 800,
    letterSpacing: "0.04em",
  },
  bookingCard: {
    background: "#fff",
    borderRadius: C.radius,
    boxShadow: C.shadowMd,
    overflow: "hidden",
  },
  bookingHeader: {
    padding: "20px 28px",
    background: `linear-gradient(135deg, ${C.accent} 0%, #2d2d4e 100%)`,
    borderBottom: `1px solid ${C.border}`,
  },
  bookingTitle: {
    fontFamily: "'Playfair Display', serif",
    fontSize: "1.2rem",
    fontWeight: 700,
    color: "#fff",
    margin: 0,
  },
  bookingSubtitle: {
    fontSize: "0.78rem",
    color: "rgba(255,255,255,0.55)",
    marginTop: 2,
  },
  bookingBody: { padding: "28px" },
  closedNotice: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "14px 18px",
    borderRadius: C.radiusSm,
    background: "rgba(239,68,68,0.08)",
    border: "1px solid rgba(239,68,68,0.25)",
    color: "#b91c1c",
    fontSize: "0.85rem",
    fontWeight: 600,
    marginBottom: 22,
  },
  fieldGroup: { marginBottom: 20 },
  fieldLabel: {
    display: "flex",
    alignItems: "center",
    gap: 7,
    fontSize: "0.75rem",
    fontWeight: 700,
    color: C.gray,
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    marginBottom: 8,
  },
  fieldLabelIcon: { color: C.primary, fontSize: "0.8rem" },
  select: {
    width: "100%",
    padding: "10px 14px",
    borderRadius: C.radiusSm,
    border: `1.5px solid ${C.border}`,
    background: C.light,
    fontSize: "0.88rem",
    color: C.dark,
    outline: "none",
    fontFamily: "DM Sans, sans-serif",
    appearance: "none",
    cursor: "pointer",
    transition: "border 0.2s",
  },
  dateInput: {
    width: "100%",
    padding: "10px 14px",
    borderRadius: C.radiusSm,
    border: `1.5px solid ${C.border}`,
    background: C.light,
    fontSize: "0.88rem",
    color: C.dark,
    outline: "none",
    fontFamily: "DM Sans, sans-serif",
  },
  addSlotRow: { display: "flex", gap: 8, alignItems: "center" },
  addSlotBtn: {
    padding: "10px 18px",
    borderRadius: C.radiusSm,
    border: "none",
    background: C.primary,
    color: "#fff",
    fontWeight: 700,
    fontSize: "0.82rem",
    cursor: "pointer",
    whiteSpace: "nowrap",
    flexShrink: 0,
    transition: C.transition,
    display: "flex",
    alignItems: "center",
    gap: 6,
  },
  slotChip: {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "5px 12px",
    borderRadius: 50,
    background: C.primaryLight,
    border: `1px solid ${C.primaryBorder}`,
    color: C.primary,
    fontSize: "0.78rem",
    fontWeight: 600,
  },
  slotRemove: {
    cursor: "pointer",
    fontSize: "0.7rem",
    color: C.primary,
    opacity: 0.7,
  },
  qtyRow: {
    display: "inline-flex",
    alignItems: "center",
    border: `2px solid ${C.border}`,
    borderRadius: 50,
    overflow: "hidden",
    background: C.light,
  },
  qtyBtn: {
    width: 38,
    height: 42,
    border: "none",
    background: "transparent",
    cursor: "pointer",
    color: C.primary,
    fontWeight: 700,
    fontSize: "1rem",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "background 0.2s",
  },
  qtyVal: {
    minWidth: 40,
    textAlign: "center",
    fontWeight: 700,
    fontSize: "0.95rem",
    color: C.dark,
  },
  payChips: { display: "flex", gap: 8, flexWrap: "wrap" },
  payChip: (active) => ({
    flex: "1 1 120px",
    padding: "10px 14px",
    borderRadius: C.radiusSm,
    cursor: "pointer",
    border: active ? `2px solid ${C.primary}` : `2px solid ${C.border}`,
    background: active ? C.primaryLight : "#fff",
    color: active ? C.primary : C.gray,
    fontWeight: active ? 700 : 500,
    fontSize: "0.82rem",
    textAlign: "center",
    transition: "all 0.2s",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  }),
  divider: { height: 1, background: C.border, margin: "20px 0" },
  summaryRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    padding: "14px 16px",
    borderRadius: C.radiusSm,
    background: C.light,
    border: `1px solid ${C.border}`,
  },
  summaryLabel: { fontSize: "0.82rem", color: C.gray, fontWeight: 500 },
  summaryVal: {
    fontFamily: "'Playfair Display', serif",
    fontSize: "1.2rem",
    fontWeight: 900,
    color: C.primary,
  },
  bookBtn: {
    width: "100%",
    padding: "14px",
    borderRadius: 50,
    border: "none",
    background: `linear-gradient(135deg, ${C.primary} 0%, #e05a20 100%)`,
    color: "#fff",
    fontWeight: 700,
    fontSize: "1rem",
    letterSpacing: "0.03em",
    cursor: "pointer",
    boxShadow: "0 6px 24px rgba(200,64,10,0.35)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    transition: C.transition,
  },
  bookBtnDisabled: {
    width: "100%",
    padding: "14px",
    borderRadius: 50,
    border: "none",
    background: "#d1d5db",
    color: "#6b7280",
    fontWeight: 700,
    fontSize: "1rem",
    letterSpacing: "0.03em",
    cursor: "not-allowed",
    boxShadow: "none",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  err: { fontSize: "0.75rem", color: "#ef4444", marginTop: 4 },
  reviewsSection: { padding: "60px 0 0" },
  reviewsTitle: {
    fontFamily: "'Playfair Display', serif",
    fontSize: "1.6rem",
    fontWeight: 900,
    color: C.dark,
    marginBottom: 24,
  },
  reviewCard: {
    background: "#fff",
    borderRadius: C.radiusSm,
    border: `1px solid ${C.border}`,
    boxShadow: C.shadowSm,
    padding: "18px 22px",
    marginBottom: 14,
    transition: C.transition,
  },
  reviewUser: {
    fontFamily: "'Playfair Display', serif",
    fontWeight: 700,
    fontSize: "0.95rem",
    color: C.dark,
  },
  reviewComment: {
    fontSize: "0.88rem",
    color: C.gray,
    lineHeight: 1.7,
    marginTop: 6,
  },
  reviewFormCard: {
    background: "#fff",
    borderRadius: C.radius,
    border: `1px solid ${C.border}`,
    boxShadow: C.shadowSm,
    padding: "28px",
    marginTop: 28,
  },
  reviewFormTitle: {
    fontFamily: "'Playfair Display', serif",
    fontSize: "1.1rem",
    fontWeight: 700,
    color: C.dark,
    marginBottom: 18,
  },
  input: {
    width: "100%",
    padding: "10px 14px",
    borderRadius: C.radiusSm,
    border: `1.5px solid ${C.border}`,
    fontSize: "0.88rem",
    color: C.dark,
    background: C.light,
    outline: "none",
    fontFamily: "DM Sans, sans-serif",
    marginBottom: 12,
    boxSizing: "border-box",
  },
  textarea: {
    width: "100%",
    padding: "10px 14px",
    borderRadius: C.radiusSm,
    border: `1.5px solid ${C.border}`,
    fontSize: "0.88rem",
    color: C.dark,
    background: C.light,
    outline: "none",
    fontFamily: "DM Sans, sans-serif",
    resize: "vertical",
    minHeight: 90,
    marginBottom: 12,
    boxSizing: "border-box",
  },
  submitReviewBtn: {
    padding: "10px 28px",
    borderRadius: 50,
    border: "none",
    background: C.accent,
    color: "#fff",
    fontWeight: 700,
    fontSize: "0.88rem",
    cursor: "pointer",
    transition: C.transition,
    display: "flex",
    alignItems: "center",
    gap: 8,
  },
};

/* ── Same-day time-slot validation ──────────────────────────────────
 * Generated slots are strings like "13:00 - 14:00" (24-hr). To know
 * whether a slot has already started/passed *today*, pull out its
 * start "HH:MM" and compare in minutes-since-midnight against the
 * current clock time. */
function getTodayStr() {
  return new Date().toISOString().split("T")[0];
}

function slotStartToMinutes(slot) {
  const match = slot.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const hh = parseInt(match[1], 10);
  const mm = parseInt(match[2], 10);
  return hh * 60 + mm;
}

/* Filters a full day's generated slots down to only those still
 * bookable for the given date: every slot if the date isn't today,
 * or only slots that start later than the current time if it is. */
function filterSlotsForDate(allSlots, dateStr) {
  if (!dateStr || dateStr !== getTodayStr()) return allSlots;
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return allSlots.filter((slot) => {
    const mins = slotStartToMinutes(slot);
    return mins !== null && mins > nowMinutes;
  });
}

function StarPicker({ value, onChange }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div style={{ display: "flex", gap: 4, marginBottom: 12 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <i
          key={n}
          className="fa fa-star"
          style={{
            color: (hovered || value) >= n ? "#F4A044" : "#d1d5db",
            fontSize: "1.2rem",
            cursor: "pointer",
            transition: "transform 0.15s",
          }}
          onMouseEnter={() => setHovered(n)}
          onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(n)}
        />
      ))}
    </div>
  );
}

function StarDisplay({ value }) {
  return (
    <span style={{ display: "inline-flex", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <i
          key={n}
          className="fa fa-star"
          style={{
            color: n <= value ? "#F4A044" : "#e0d4c8",
            fontSize: "0.78rem",
          }}
        />
      ))}
    </span>
  );
}

export default function ResturentDetailPage() {
  const { _id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const ProductStateData = useSelector((state) => state.ProductStateData);
  const ResturentStateData = useSelector((state) => state.ResturentStateData);

  const [data, setData] = useState({
    name: "",
    pic: "",
    phone: "",
    status: true,
    discount: "",
    seatAvailable: "",
    reservationPrice: "",
    finalPrice: "",
    address: "",
    rating: 0,
    active: true,
    openTime: "",
    closeTime: "",
    timeSlots: [],
    reservationDate: "",
  });
  const [errorMessage, setErrorMessage] = useState({
    reservationDate: "Date field is mandatory",
    timeSlots: "Time Slot field is mandatory",
  });
  const [relatedProduct, setRelated] = useState([]);
  const [qty, setQty] = useState(1);
  const [mode, setMode] = useState("COD");
  const [show, setShow] = useState(false);

  // ── share state
  const [shareCopied, setShareCopied] = useState(false);

  // ── Comment state
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [commentRating, setRating] = useState(5);
  const [submitting, setSubmitting] = useState(false);
  const [commentError, setCommentError] = useState("");
  const [commentSuccess, setSuccess] = useState("");
  const [loginModal, setLoginModal] = useState({ visible: false, message: "" });

  useEffect(() => {
    dispatch(getResturent());
    if (ResturentStateData.length > 0) {
      const item = ResturentStateData.find((x) => x._id === _id);
      if (item) setData({ ...item });
    }
  }, [ResturentStateData.length]);

  useEffect(() => {
    dispatch(getProduct());
  }, [dispatch]);
  useEffect(() => {
    if (ProductStateData.length > 0)
      setRelated(ProductStateData.filter((x) => x.resturent === data.name));
  }, [ProductStateData, data.name]);

  const fetchComments = useCallback(async () => {
    try {
      const res = await fetch(
        `${process.env.REACT_APP_BACKEND_SERVER}/api/resturent/${_id}/review`,
      );
      const json = await res.json();

      console.log("Review API:", json); // debug

      if (json.result === "Done") {
        setComments(json.reviews); // ✅ FIXED
      }
    } catch (error) {
      console.log(error);
    }
  }, [_id]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  async function submitComment(e) {
   if (!localStorage.getItem("login")) {
    setLoginModal({
      visible: true,
      message: "Log in to write a review.",
    });
    return;
  }
  if (!commentText.trim()) {
    setCommentError("Please write a comment.");
    return;
  }
    setSubmitting(true);
    setCommentError("");
    setSuccess("");
    try {
      const res = await fetch(
        `${process.env.REACT_APP_BACKEND_SERVER}/api/resturent/${_id}/review`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: localStorage.getItem("token"),
          },
          body: JSON.stringify({
            user: localStorage.getItem("userid"),
            resturent: _id,
            comment: commentText,
            rating: commentRating,
          }),
        },
      );
      const json = await res.json();
      if (json.result === "Done") {
        setCommentText("");
        setRating(5);
        setSuccess("Your review was posted!");
        fetchComments();
      } else {
        setCommentError("Failed to post. Please try again.");
      }
    } catch (_) {
      setCommentError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function generateTimeSlots(openTime, closeTime) {
    if (!openTime || !closeTime) return [];
    const slots = [];
    let start = new Date(`1970-01-01T${openTime}:00`);
    const end = new Date(`1970-01-01T${closeTime}:00`);
    const fmt = (t) => t.toString().padStart(2, "0");
    while (start < end) {
      const next = new Date(start);
      next.setMinutes(start.getMinutes() + 60);
      slots.push(
        `${fmt(start.getHours())}:${fmt(start.getMinutes())} - ${fmt(next.getHours())}:${fmt(next.getMinutes())}`,
      );
      start = next;
    }
    return slots;
  }

  function addTimeSlot() {
    const selectedTime = document.getElementById("timeSlot").value;
    if (!selectedTime) return;
    setData((prev) => {
      const updated = prev.timeSlots || [];
      if (updated.length >= 2) {
        alert("You can only select up to 2 time slots.");
        return prev;
      }
      if (updated.includes(selectedTime)) return prev;
      return { ...prev, timeSlots: [...updated, selectedTime] };
    });
    setErrorMessage((prev) => ({ ...prev, timeSlots: "" }));
  }

  function removeTimeSlot(index) {
    setData((prev) => ({
      ...prev,
      timeSlots: prev.timeSlots.filter((_, i) => i !== index),
    }));
  }

  function getInputData(e) {
    const { name, value } = e.target;
    setData((prev) => ({ ...prev, [name]: value }));
    setErrorMessage((prev) => ({ ...prev, [name]: "" }));

    // If the date changes, drop any already-picked time slots that no
    // longer qualify for the newly-selected date (e.g. switching back
    // to "today" after slots have passed, or a slot that's since
    // expired while the picker sat open).
    if (name === "reservationDate") {
      setData((prev) => {
        const validSlots = filterSlotsForDate(
          generateTimeSlots(prev.openTime, prev.closeTime),
          value,
        );
        return {
          ...prev,
          reservationDate: value,
          timeSlots: (prev.timeSlots || []).filter((s) => validSlots.includes(s)),
        };
      });
    }
  }

async function postData(e) {
  e.preventDefault();
  setShow(true);

  // Restaurant must be open to accept any booking at all.
  if (!data.status) {
    alert("This restaurant is currently closed and not accepting bookings.");
    return;
  }

  // ── Check login before anything else ──
  // Checked early so the person isn't asked to fill out date/slots/seats
  // only to discover at the very end that they need to log in — which
  // would also blow away everything they'd just entered, since
  // navigate("/login") unmounts this page.
  if (!localStorage.getItem("login")) {
    setLoginModal({
      visible: true,
      message: "Log in to reserve a table.",
    });
    return;
  }

  if (!data.reservationDate) {
    setErrorMessage((prev) => ({
      ...prev,
      reservationDate: "Date field is mandatory",
    }));
    return;
  }
  const selDate = new Date(data.reservationDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (selDate < today) {
    setErrorMessage((prev) => ({
      ...prev,
      reservationDate: "Backdate not allowed",
    }));
    return;
  }
  if (!Array.isArray(data.timeSlots) || data.timeSlots.length === 0) {
    setErrorMessage((prev) => ({
      ...prev,
      timeSlots: "Selecting at least one time slot is mandatory",
    }));
    return;
  }

  // Guard against a slot that was valid when added but has since
  // passed (e.g. reservationDate is today and the clock moved on
  // while the form sat open).
  const validSlotsNow = filterSlotsForDate(
    generateTimeSlots(data.openTime, data.closeTime),
    data.reservationDate,
  );
  const stillValidSlots = data.timeSlots.filter((s) => validSlotsNow.includes(s));
  if (stillValidSlots.length === 0) {
    setErrorMessage((prev) => ({
      ...prev,
      timeSlots: "Your selected time slot(s) have already passed. Please choose another.",
    }));
    setData((prev) => ({ ...prev, timeSlots: [] }));
    return;
  }

  if (data.seatAvailable <= 0) {
    alert("No Seats Are Available");
    setQty(0);
    return;
  }

  // Login already confirmed above — no need to re-check here.
  if (!window.confirm("Are you sure you want to make a booking?")) {
    return;
  }

  try {
    // ✅ Step 1: Create booking (status = pending for Net Banking)
    let bookingRes = await fetch(`${SERVER}/api/booking`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: localStorage.getItem("token"),
      },
      body: JSON.stringify({
        user: localStorage.getItem("userid"),
        bookingStatus: mode === "COD", // true only for COD
        paymentStatus: "Pending",
        paymentMode: mode,
        seats: qty,
        total: data.finalPrice * qty,
        resturent: _id,
        date: data.reservationDate,
        time: stillValidSlots.join(", "),
      }),
    });
    bookingRes = await bookingRes.json();

    if (bookingRes.result !== "Done") {
      alert(bookingRes.reason || "Could not create your booking. Please try again.");
      return;
    }

    const bookingId = bookingRes.data._id;

    if (mode === "COD") {
      // ✅ COD: reduce seats immediately and confirm
      let updRes = await fetch(`${SERVER}/api/resturent/user/${_id}`, {
        method: "PUT",
        headers: {
          "content-type": "application/json",
          authorization: localStorage.getItem("token"),
        },
        body: JSON.stringify({
          ...data,
          seatAvailable: data.seatAvailable - qty,
        }),
      });
      updRes = await updRes.json();

      if (updRes.result !== "Done") {
        console.error("Seat update failed after booking was created:", updRes);
        // Booking already exists at this point — still route the user
        // forward rather than stranding them, but this is worth
        // surfacing/logging server-side for reconciliation.
      }

      navigate(`/confirmationBooking/${bookingId}`);
    } else {
      // ✅ Net Banking: go to payment — seats reduced only after payment verified
      navigate(`/payment/booking/${bookingId}`);
    }
  } catch (error) {
    console.error("Booking error:", error);
    alert("Something went wrong while creating your booking. Please try again.");
  }
}

  /*
   * ── Share ──────────────────────────────────────────────────────────
   * Same pattern as ProductDetailPage: Web Share API where supported,
   * clipboard copy + small tooltip otherwise, plain prompt() as a last
   * resort. Uses window.location.origin rather than
   * REACT_APP_BACKEND_SERVER (that env var points at the API host, not
   * necessarily the frontend's own domain).
   */
  async function shareResturent() {
    const shareUrl = `${window.location.origin}/resturent/${_id}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: data?.name || "Check out this restaurant",
          url: shareUrl,
        });
      } catch (err) {
        // user cancelled the native share sheet — no-op
      }
      return;
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch (err) {
      window.prompt("Copy this link:", shareUrl);
    }
  }

  const allSlots = generateTimeSlots(data.openTime, data.closeTime);
  // Only slots that are still bookable for the currently-selected date —
  // if the date is today, anything at or before the current time is
  // excluded from the picker.
  const slots = filterSlotsForDate(allSlots, data.reservationDate || getTodayStr());
  const noSlotsForSelectedDate =
    (data.reservationDate || getTodayStr()) === getTodayStr() && slots.length === 0;

  const totalCost = data.finalPrice * qty;
  const avgRating = comments.length
    ? (comments.reduce((s, c) => s + c.rating, 0) / comments.length).toFixed(1)
    : null;

  const canBook = !!data.status && data.seatAvailable > 0;

  return (
    <>
      <style>{`
        @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(1.35)} }
        .rdp-book-btn:hover   { transform:translateY(-2px); box-shadow:0 10px 32px rgba(200,64,10,0.45)!important }
        .rdp-add-slot:hover   { background:var(--accent)!important }
        .rdp-qty-btn:hover    { background:rgba(200,64,10,0.1)!important }
        .rdp-review-card:hover{ transform:translateY(-3px); box-shadow:var(--shadow-md)!important }
        .rdp-submit-btn:hover { background:var(--primary)!important; transform:translateY(-1px) }
        .rdp-hero-img:hover   { transform:scale(1.03) }
        .rdp-share-btn:hover  { background:rgba(255,255,255,0.32)!important; transform:scale(1.08) }
        select:focus, input:focus, textarea:focus { border-color:var(--primary)!important; box-shadow:0 0 0 3px rgba(200,64,10,0.12) }
      `}</style>

      <NotLoggedInModal
      visible={loginModal.visible}
      message={loginModal.message}
      navigate={navigate}
      onClose={() => setLoginModal({ visible: false, message: "" })}
    />

      <div style={S.page}>
        <div className="container-xxl py-5">
          <div className="row g-4 align-items-start">
            {/* LEFT: Image + info */}
            <div className="col-lg-5">
              <div style={S.heroPanel}>
                <img
                  src={data.pic}
                  alt={data.name}
                  style={S.heroImg}
                  className="rdp-hero-img"
                />
                <div style={S.heroGradient} />

                <button
                  type="button"
                  className="rdp-share-btn"
                  style={S.shareBtn}
                  onClick={shareResturent}
                  aria-label="Share this restaurant"
                  title="Share"
                >
                  <i className={`fa ${shareCopied ? "fa-check" : "fa-share-alt"}`} />
                  {shareCopied && (
                    <span style={S.shareTooltip}>Link copied!</span>
                  )}
                </button>

                <div style={S.heroMeta}>
                  <div style={S.heroName}>{data.name}</div>
                  {avgRating && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        marginBottom: 8,
                      }}
                    >
                      <StarDisplay value={Math.round(avgRating)} />
                      <span
                        style={{
                          fontSize: "0.78rem",
                          color: "rgba(255,255,255,0.8)",
                        }}
                      >
                        {avgRating} ({comments.length} reviews)
                      </span>
                    </div>
                  )}
                  <div style={S.heroBadgeRow}>
                    <span style={S.statusBadge(data.status)}>
                      <span
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: "50%",
                          background: "#fff",
                          flexShrink: 0,
                          animation: data.status ? "pulse 2s infinite" : "none",
                        }}
                      />
                      {data.status ? "Open Now" : "Closed"}
                    </span>
                    {data.openTime && (
                      <span style={S.heroPill}>
                        <i
                          className="fa fa-clock"
                          style={{ fontSize: "0.75rem" }}
                        ></i>
                        {data.openTime} – {data.closeTime}
                      </span>
                    )}
                    {data.discount > 0 && (
                      <span
                        style={{
                          ...S.heroPill,
                          background: "rgba(200,64,10,0.75)",
                          border: "none",
                        }}
                      >
                        <i
                          className="fa fa-tag"
                          style={{ fontSize: "0.72rem" }}
                        ></i>
                        {data.discount}% OFF
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div style={S.chipRow}>
                <div style={S.chip}>
                  <i className="fa fa-phone" style={S.chipIcon}></i>
                  <div>
                    <div style={S.chipLabel}>Contact</div>
                    <div style={S.chipValue}>{data.phone || "—"}</div>
                  </div>
                </div>
                <div style={S.chip}>
                  <i className="fa fa-chair" style={S.chipIcon}></i>
                  <div>
                    <div style={S.chipLabel}>Seats Available</div>
                    <div
                      style={{
                        ...S.chipValue,
                        color: data.seatAvailable > 0 ? "#16a34a" : "#ef4444",
                      }}
                    >
                      {data.seatAvailable > 0 ? data.seatAvailable : "Full"}
                    </div>
                  </div>
                </div>
                <div style={{ ...S.chip, flex: "1 1 100%" }}>
                  <i className="fa fa-map-marker-alt" style={S.chipIcon}></i>
                  <div>
                    <div style={S.chipLabel}>Address</div>
                    <div style={S.chipValue}>{data.address || "—"}</div>
                  </div>
                </div>
              </div>

              <div style={S.priceBanner}>
                <div>
                  <div
                    style={{
                      fontSize: "0.7rem",
                      color: C.gray,
                      fontWeight: 600,
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                      marginBottom: 4,
                    }}
                  >
                    Reservation Price / Seat
                  </div>
                  <div
                    style={{ display: "flex", alignItems: "baseline", gap: 10 }}
                  >
                    <span style={S.finalPrice}>&#8377;{data.finalPrice}</span>
                    {data.reservationPrice !== data.finalPrice && (
                      <span style={S.basePrice}>
                        &#8377;{data.reservationPrice}
                      </span>
                    )}
                  </div>
                </div>
                {data.discount > 0 && (
                  <span style={S.discountPill}>{data.discount}% OFF</span>
                )}
              </div>
            </div>

            {/* RIGHT: Booking card */}
            <div className="col-lg-7">
              <div style={S.bookingCard}>
                <div style={S.bookingHeader}>
                  <div style={S.bookingTitle}>
                    <i
                      className="fa fa-calendar-check me-2"
                      style={{ color: "var(--secondary)" }}
                    ></i>
                    Reserve Your Table
                  </div>
                  <div style={S.bookingSubtitle}>
                    Fill in the details below to complete your booking
                  </div>
                </div>
                <div style={S.bookingBody}>

                  {!data.status && (
                    <div style={S.closedNotice}>
                      <i className="fa fa-exclamation-triangle"></i>
                      This restaurant is currently closed and not accepting new bookings.
                    </div>
                  )}

                  {/* Time slot */}
                  <div style={S.fieldGroup}>
                    <div style={S.fieldLabel}>
                      <i className="fa fa-clock" style={S.fieldLabelIcon}></i>
                      Select Time Slot{" "}
                      <span style={{ color: "#ef4444" }}>*</span>
                    </div>
                    {noSlotsForSelectedDate ? (
                      <p style={{ fontSize: "0.85rem", color: C.gray, margin: 0 }}>
                        <i className="fa fa-clock me-1"></i>
                        All of today's slots have already passed. Please pick another date.
                      </p>
                    ) : (
                      <div style={S.addSlotRow}>
                        <select style={S.select} id="timeSlot" disabled={!canBook}>
                          {slots.length > 0 ? (
                            slots.map((slot, i) => (
                              <option key={i} value={slot}>
                                {slot}
                              </option>
                            ))
                          ) : (
                            <option>No slots available</option>
                          )}
                        </select>
                        <button
                          type="button"
                          style={{
                            ...S.addSlotBtn,
                            opacity: canBook ? 1 : 0.6,
                            cursor: canBook ? "pointer" : "not-allowed",
                          }}
                          className="rdp-add-slot"
                          onClick={addTimeSlot}
                          disabled={!canBook}
                        >
                          <i
                            className="fa fa-plus"
                            style={{ fontSize: "0.75rem" }}
                          ></i>
                          Add
                        </button>
                      </div>
                    )}
                    {(data.timeSlots || []).length > 0 && (
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: 8,
                          marginTop: 10,
                        }}
                      >
                        {data.timeSlots.map((slot, i) => (
                          <span key={i} style={S.slotChip}>
                            <i
                              className="fa fa-clock"
                              style={{ fontSize: "0.7rem" }}
                            ></i>
                            {slot}
                            <FaTimes
                              style={S.slotRemove}
                              onClick={() => removeTimeSlot(i)}
                            />
                          </span>
                        ))}
                      </div>
                    )}
                    {show && errorMessage.timeSlots && (
                      <div style={S.err}>
                        <i className="fa fa-exclamation-circle me-1"></i>
                        {errorMessage.timeSlots}
                      </div>
                    )}
                  </div>

                  {/* Date */}
                  <div style={S.fieldGroup}>
                    <div style={S.fieldLabel}>
                      <i
                        className="fa fa-calendar"
                        style={S.fieldLabelIcon}
                      ></i>
                      Reservation Date{" "}
                      <span style={{ color: "#ef4444" }}>*</span>
                    </div>
                    <input
                      type="date"
                      name="reservationDate"
                      min={new Date().toISOString().split("T")[0]}
                      disabled={!canBook}
                      style={{
                        ...S.dateInput,
                        borderColor:
                          show && errorMessage.reservationDate
                            ? "#ef4444"
                            : "var(--border)",
                      }}
                      onChange={getInputData}
                    />
                    {show && errorMessage.reservationDate && (
                      <div style={S.err}>
                        <i className="fa fa-exclamation-circle me-1"></i>
                        {errorMessage.reservationDate}
                      </div>
                    )}
                  </div>

                  {/* Seats */}
                  <div style={S.fieldGroup}>
                    <div style={S.fieldLabel}>
                      <i className="fa fa-users" style={S.fieldLabelIcon}></i>
                      Number of Seats
                    </div>
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 16 }}
                    >
                      <div style={S.qtyRow}>
                        <button
                          className="rdp-qty-btn"
                          style={S.qtyBtn}
                          onClick={() => setQty((p) => Math.max(1, p - 1))}
                          type="button"
                          disabled={!canBook}
                        >
                          <i
                            className="fa fa-minus"
                            style={{ fontSize: "0.75rem" }}
                          ></i>
                        </button>
                        <span style={S.qtyVal}>{qty}</span>
                        <button
                          className="rdp-qty-btn"
                          style={S.qtyBtn}
                          onClick={() =>
                            setQty((p) =>
                              Math.min(data.seatAvailable || 1, p + 1),
                            )
                          }
                          type="button"
                          disabled={!canBook}
                        >
                          <i
                            className="fa fa-plus"
                            style={{ fontSize: "0.75rem" }}
                          ></i>
                        </button>
                      </div>
                      <span style={{ fontSize: "0.82rem", color: C.gray }}>
                        Max: {data.seatAvailable > 0 ? data.seatAvailable : 0}{" "}
                        seats
                      </span>
                    </div>
                  </div>

                  {/* Payment */}
                  <div style={S.fieldGroup}>
                    <div style={S.fieldLabel}>
                      <i
                        className="fa fa-credit-card"
                        style={S.fieldLabelIcon}
                      ></i>
                      Payment Mode
                    </div>
                    <div style={S.payChips}>
                      <div
                        style={{
                          ...S.payChip(mode === "COD"),
                          opacity: canBook ? 1 : 0.6,
                          cursor: canBook ? "pointer" : "not-allowed",
                        }}
                        onClick={() => canBook && setMode("COD")}
                      >
                        <i
                          className="fa fa-money-bill-wave"
                          style={{ fontSize: "0.85rem" }}
                        ></i>
                        Cash on Delivery
                      </div>
                      <div
                        style={{
                          ...S.payChip(mode === "Net Banking"),
                          opacity: canBook ? 1 : 0.6,
                          cursor: canBook ? "pointer" : "not-allowed",
                        }}
                        onClick={() => canBook && setMode("Net Banking")}
                      >
                        <i
                          className="fa fa-university"
                          style={{ fontSize: "0.85rem" }}
                        ></i>
                        UPI / Net Banking
                      </div>
                    </div>
                  </div>

                  <div style={S.divider} />

                  <div style={S.summaryRow}>
                    <div>
                      <div style={S.summaryLabel}>Total Payable</div>
                      <div
                        style={{
                          fontSize: "0.75rem",
                          color: C.gray,
                          marginTop: 2,
                        }}
                      >
                        &#8377;{data.finalPrice} × {qty} seat
                        {qty > 1 ? "s" : ""}
                      </div>
                    </div>
                    <div style={S.summaryVal}>&#8377;{totalCost || 0}</div>
                  </div>

                  <button
                    type="button"
                    style={canBook ? S.bookBtn : S.bookBtnDisabled}
                    className={canBook ? "rdp-book-btn" : ""}
                    onClick={postData}
                    disabled={!canBook}
                    title={
                      !data.status
                        ? "This restaurant is currently closed"
                        : data.seatAvailable <= 0
                        ? "No seats available"
                        : undefined
                    }
                  >
                    <i className="fa fa-calendar-check"></i>
                    {!data.status
                      ? "Restaurant Closed"
                      : data.seatAvailable <= 0
                      ? "Fully Booked"
                      : "Confirm Booking"}
                    {canBook && totalCost > 0 && (
                      <span
                        style={{
                          background: "rgba(255,255,255,0.2)",
                          borderRadius: 50,
                          padding: "2px 12px",
                          fontSize: "0.85rem",
                        }}
                      >
                        &#8377;{totalCost}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* ══════════════ REVIEWS ══════════════ */}
          <div style={S.reviewsSection}>
            <div style={S.divider} />
            <div className="row g-4">
              {/* Existing reviews */}
              <div className="col-lg-7">
                <div style={S.reviewsTitle}>
                  <i
                    className="fa fa-comments me-2"
                    style={{ color: C.primary, fontSize: "1.4rem" }}
                  ></i>
                  Guest Reviews
                  {comments.length > 0 && (
                    <span
                      style={{
                        fontSize: "0.9rem",
                        fontFamily: "DM Sans,sans-serif",
                        fontWeight: 400,
                        color: C.gray,
                        marginLeft: 10,
                      }}
                    >
                      ({comments.length})
                    </span>
                  )}
                </div>

                {comments.length === 0 ? (
                  <div
                    style={{
                      padding: "32px",
                      textAlign: "center",
                      borderRadius: "var(--radius)",
                      border: `1px dashed ${C.primaryBorder}`,
                      color: C.gray,
                    }}
                  >
                    <i
                      className="fa fa-star"
                      style={{
                        fontSize: "2rem",
                        color: C.border,
                        display: "block",
                        marginBottom: 10,
                      }}
                    ></i>
                    No reviews yet — be the first!
                  </div>
                ) : (
                  comments.map((r, i) => (
                    <div
                      key={r._id || i}
                      style={S.reviewCard}
                      className="rdp-review-card"
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: 6,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                          }}
                        >
                          <div
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: "50%",
                              background: "var(--primary)",
                              color: "#fff",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontFamily: "'Playfair Display',serif",
                              fontWeight: 700,
                              fontSize: "0.95rem",
                              flexShrink: 0,
                            }}
                          >
                            {(r.user?.name || "U")[0].toUpperCase()}
                          </div>
                          <div>
                            <div style={S.reviewUser}>
                              {r.user?.name || "Anonymous"}
                            </div>
                            <div style={{ fontSize: "0.72rem", color: C.gray }}>
                              {new Date(r.createdAt).toLocaleDateString(
                                "en-IN",
                                {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                },
                              )}
                            </div>
                          </div>
                        </div>
                        <StarDisplay value={r.rating} />
                      </div>
                      <div style={S.reviewComment}>{r.comment}</div>
                    </div>
                  ))
                )}
              </div>

              {/* Review form */}
              <div className="col-lg-5">
                <div style={S.reviewFormCard}>
                  <div style={S.reviewFormTitle}>
                    <i
                      className="fa fa-pen me-2"
                      style={{ color: C.primary }}
                    ></i>
                    Write a Review
                  </div>

                  {commentSuccess && (
                    <div
                      style={{
                        background: "rgba(22,163,74,0.1)",
                        border: "1px solid rgba(22,163,74,0.25)",
                        borderRadius: 8,
                        padding: "10px 14px",
                        fontSize: "0.85rem",
                        color: "#16a34a",
                        marginBottom: 16,
                      }}
                    >
                      <i className="fa fa-check-circle me-2"></i>
                      {commentSuccess}
                    </div>
                  )}
                  {commentError && (
                    <div
                      style={{
                        background: "rgba(239,68,68,0.08)",
                        border: "1px solid rgba(239,68,68,0.2)",
                        borderRadius: 8,
                        padding: "10px 14px",
                        fontSize: "0.85rem",
                        color: "#ef4444",
                        marginBottom: 16,
                      }}
                    >
                      <i className="fa fa-exclamation-circle me-2"></i>
                      {commentError}
                    </div>
                  )}

                  <div style={{ marginBottom: 4 }}>
                    <label
                      style={{
                        display: "block",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.06em",
                        color: C.gray,
                        marginBottom: 8,
                      }}
                    >
                      Your Rating
                    </label>
                    <StarPicker value={commentRating} onChange={setRating} />
                  </div>

                  <textarea
                    value={commentText}
                    onChange={(e) => {
                      setCommentText(e.target.value);
                      setCommentError("");
                    }}
                    placeholder="Share your dining experience…"
                    style={S.textarea}
                  />

                  <button
                    className="rdp-submit-btn"
                    onClick={submitComment}
                    disabled={submitting}
                    style={{
                      ...S.submitReviewBtn,
                      opacity: submitting ? 0.7 : 1,
                      cursor: submitting ? "not-allowed" : "pointer",
                    }}
                  >
                    {submitting ? (
                      <>
                        <i className="fa fa-spinner fa-spin"></i>Posting…
                      </>
                    ) : (
                      <>
                        <i className="fa fa-paper-plane"></i>Submit Review
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {relatedProduct.length > 0 && (
        <Products title="Dishes From This Restaurant" data={relatedProduct} />
      )}
    </>
  );
}