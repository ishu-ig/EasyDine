import React, { useEffect, useState, useMemo } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { getProduct } from "../Redux/ActionCreators/ProductActionCreators";
import {
  createCart,
  deleteCart,
  getCart,
} from "../Redux/ActionCreators/CartActionCreators";
import {
  createWishlist,
  getWishlist,
} from "../Redux/ActionCreators/WishlistActionCreators";
import { getResturent } from "../Redux/ActionCreators/ResturentActionCreators";
import NotLoggedInModal from "../Components/NoLoggedInModel";
import CategorySlider from "../Components/CategorySlider";

const SERVER = process.env.REACT_APP_BACKEND_SERVER;

/*
 * ── Variant helper ──────────────────────────────────────────────────
 * Product schema no longer carries flat `basePrice` / `finalPrice`
 * fields — price now lives per-variant (`Half` / `Full`), each with
 * its own `price`, `finalPrice` and `available` flag, plus one shared
 * `discount` on the product itself.
 *
 * Default display rule: prefer "Half" if it exists and is available,
 * otherwise fall back to "Full". If neither is available, fall back to
 * whichever variant exists so the UI still has a price to show.
 */
function getDefaultVariant(product) {
  if (!product?.variants?.length) return null;
  const half = product.variants.find((v) => v.name === "Half");
  const full = product.variants.find((v) => v.name === "Full");
  if (half && half.available) return half;
  if (full && full.available) return full;
  return half || full || product.variants[0] || null;
}

/*
 * Reads the restaurant's open/closed state. This has been named
 * inconsistently across the app: the booking/reservation pages
 * (Resturent listing, ResturentDetailPage) use a `status` boolean,
 * while the menu/product side of the app has used `isOpen` / `isopen`.
 * A restaurant marked closed via ANY of these fields must be treated as
 * closed here too. A field that's simply absent (undefined/null)
 * doesn't count against it.
 */
function isRestaurantOpen(r) {
  if (!r) return true;
  const flags = [r.status, r.isOpen, r.isopen].filter(
    (v) => v !== undefined && v !== null,
  );
  if (flags.length === 0) return true; // no flag set on this record → assume open
  return flags.every((v) => v !== false);
}

/* ─── inline styles ─────────────────────────────────────── */
const styles = {
  pageWrapper: { background: "var(--light)", minHeight: "100vh" },
  breadcrumbBar: {
    background: "#fff",
    borderBottom: "1px solid var(--border)",
    padding: "16px 0",
  },
  breadcrumbInner: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    fontSize: "0.82rem",
    color: "var(--gray)",
  },
  breadcrumbLink: {
    color: "var(--gray)",
    textDecoration: "none",
    transition: "color 0.15s",
  },
  breadcrumbCurrent: {
    color: "var(--primary)",
    fontWeight: 600,
    maxWidth: 320,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  section: { padding: "40px 0 80px" },
  galleryWrapper: {
    position: "sticky",
    top: "100px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  mainImageContainer: {
    position: "relative",
    borderRadius: "var(--radius)",
    overflow: "hidden",
    background: "#fff",
    boxShadow: "var(--shadow-lg)",
    cursor: "zoom-in",
    aspectRatio: "4/3",
  },
  mainImage: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
    transition: "transform 0.5s cubic-bezier(0.4,0,0.2,1)",
  },
  badgeStrip: {
    position: "absolute",
    top: "16px",
    left: "16px",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    zIndex: 3,
  },
  availBadge: (available) => ({
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "6px 14px",
    borderRadius: "50px",
    fontSize: "0.75rem",
    fontWeight: 700,
    letterSpacing: "0.04em",
    backdropFilter: "blur(10px)",
    background: available ? "rgba(22,163,74,0.85)" : "rgba(239,68,68,0.85)",
    color: "#fff",
    boxShadow: "0 2px 12px rgba(0,0,0,0.15)",
  }),
  dot: (available) => ({
    width: 7,
    height: 7,
    borderRadius: "50%",
    background: "#fff",
    animation: available ? "pulse 2s infinite" : "none",
    flexShrink: 0,
  }),
  discountFloatBadge: {
    display: "inline-flex",
    alignItems: "center",
    padding: "6px 14px",
    borderRadius: "50px",
    background: "linear-gradient(135deg, var(--primary), var(--secondary))",
    color: "#fff",
    fontSize: "0.75rem",
    fontWeight: 800,
    letterSpacing: "0.05em",
    boxShadow: "0 2px 12px rgba(200,64,10,0.35)",
  },
  zoomOverlay: {
    position: "absolute",
    bottom: "14px",
    right: "14px",
    width: "38px",
    height: "38px",
    borderRadius: "50%",
    background: "rgba(255,255,255,0.9)",
    backdropFilter: "blur(8px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "var(--primary)",
    fontSize: "0.85rem",
    boxShadow: "0 2px 12px rgba(0,0,0,0.12)",
    zIndex: 3,
    transition: "transform 0.2s, background 0.2s",
    cursor: "pointer",
  },
  imageGradient: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: "80px",
    background: "linear-gradient(to top, rgba(28,16,9,0.18), transparent)",
    pointerEvents: "none",
    zIndex: 2,
  },
  thumbRow: { display: "flex", gap: "10px" },
  thumb: (active) => ({
    flex: 1,
    aspectRatio: "1/1",
    borderRadius: "10px",
    overflow: "hidden",
    cursor: "pointer",
    border: active ? "2.5px solid var(--primary)" : "2.5px solid transparent",
    boxShadow: active ? "0 0 0 3px rgba(200,64,10,0.15)" : "var(--shadow-sm)",
    transition: "border 0.2s, box-shadow 0.2s, transform 0.2s",
    transform: active ? "translateY(-2px)" : "none",
    background: "#fff",
  }),
  thumbImg: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
    transition: "transform 0.35s ease",
  },
  infoStrip: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "14px 18px",
    borderRadius: "12px",
    background: "#fff",
    border: "1px solid var(--border)",
    boxShadow: "var(--shadow-sm)",
  },
  infoStripIcon: {
    color: "var(--primary)",
    fontSize: "0.85rem",
    width: "18px",
    flexShrink: 0,
  },
  infoStripText: { fontSize: "0.82rem", color: "var(--gray)", fontWeight: 500 },
  lightbox: {
    position: "fixed",
    inset: 0,
    zIndex: 9999,
    background: "rgba(10,5,3,0.92)",
    backdropFilter: "blur(16px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "zoom-out",
  },
  lightboxImg: {
    maxWidth: "88vw",
    maxHeight: "88vh",
    objectFit: "contain",
    borderRadius: "12px",
    boxShadow: "0 32px 80px rgba(0,0,0,0.6)",
  },
  lightboxClose: {
    position: "fixed",
    top: "24px",
    right: "28px",
    width: "44px",
    height: "44px",
    borderRadius: "50%",
    background: "rgba(255,255,255,0.12)",
    border: "1px solid rgba(255,255,255,0.2)",
    color: "#fff",
    fontSize: "1.1rem",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    transition: "background 0.2s",
  },
  detailCard: {
    background: "#fff",
    borderRadius: "var(--radius)",
    boxShadow: "var(--shadow-md)",
    padding: "40px",
  },
  dishName: {
    fontFamily: "'Playfair Display', serif",
    fontWeight: 900,
    fontSize: "2.2rem",
    lineHeight: 1.15,
    color: "var(--dark)",
    marginBottom: "6px",
  },
  restaurantLine: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    color: "var(--gray)",
    fontSize: "0.88rem",
    marginBottom: "24px",
    flexWrap: "wrap",
  },
  restaurantIcon: { color: "var(--primary)", fontSize: "0.85rem" },
  closedTag: {
    display: "inline-flex",
    alignItems: "center",
    gap: 5,
    padding: "3px 10px",
    borderRadius: 50,
    background: "rgba(239,68,68,0.1)",
    border: "1px solid rgba(239,68,68,0.3)",
    color: "#ef4444",
    fontSize: "0.7rem",
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.04em",
  },
  closedNotice: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "12px 16px",
    borderRadius: "var(--radius-sm)",
    background: "rgba(239,68,68,0.07)",
    border: "1px solid rgba(239,68,68,0.25)",
    color: "#ef4444",
    fontSize: "0.85rem",
    fontWeight: 600,
    marginBottom: 24,
  },
  divider: { height: 1, background: "var(--border)", margin: "24px 0" },
  pillRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
    marginBottom: "24px",
  },
  pill: {
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    padding: "5px 14px",
    borderRadius: "50px",
    fontSize: "0.78rem",
    fontWeight: 600,
    background: "rgba(200,64,10,0.07)",
    color: "var(--primary)",
    border: "1px solid rgba(200,64,10,0.15)",
  },
  priceBlock: {
    display: "flex",
    alignItems: "baseline",
    gap: "12px",
    marginBottom: "28px",
  },
  finalPrice: {
    fontFamily: "'Playfair Display', serif",
    fontSize: "2.2rem",
    fontWeight: 900,
    color: "var(--primary)",
    lineHeight: 1,
  },
  basePrice: {
    fontSize: "1rem",
    color: "var(--gray)",
    textDecoration: "line-through",
  },
  discountBadge: {
    padding: "4px 12px",
    borderRadius: "50px",
    background: "linear-gradient(135deg, var(--primary), var(--secondary))",
    color: "#fff",
    fontSize: "0.78rem",
    fontWeight: 800,
    letterSpacing: "0.04em",
  },
  actionRow: {
    display: "flex",
    gap: "12px",
    alignItems: "center",
    flexWrap: "wrap",
    marginBottom: "28px",
  },
  qtyBox: {
    display: "flex",
    alignItems: "center",
    border: "2px solid var(--border)",
    borderRadius: "50px",
    overflow: "hidden",
    background: "var(--light)",
  },
  qtyBtn: {
    width: 40,
    height: 44,
    border: "none",
    background: "transparent",
    cursor: "pointer",
    fontSize: "1rem",
    color: "var(--primary)",
    fontWeight: 700,
    transition: "background 0.2s",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  qtyValue: {
    minWidth: 36,
    textAlign: "center",
    fontWeight: 700,
    fontSize: "1rem",
    color: "var(--dark)",
  },
  cartBtn: {
    flex: 1,
    minWidth: 160,
    padding: "12px 28px",
    borderRadius: "50px",
    border: "none",
    background: "var(--primary)",
    color: "#fff",
    fontWeight: 700,
    fontSize: "0.92rem",
    letterSpacing: "0.03em",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    transition: "var(--transition)",
    boxShadow: "0 4px 20px rgba(200,64,10,0.3)",
  },
  wishBtn: {
    width: 48,
    height: 48,
    borderRadius: "50%",
    border: "2px solid var(--border)",
    background: "#fff",
    color: "var(--primary)",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "1rem",
    transition: "var(--transition)",
    flexShrink: 0,
  },
  descLabel: {
    fontWeight: 700,
    fontSize: "0.78rem",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "var(--gray)",
    marginBottom: "10px",
  },
  descText: { color: "var(--gray)", lineHeight: 1.75, fontSize: "0.92rem" },
  infoRow: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
    marginTop: "24px",
    paddingTop: "24px",
    borderTop: "1px solid var(--border)",
  },
  infoChip: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    padding: "7px 14px",
    borderRadius: "50px",
    background: "var(--light)",
    fontSize: "0.8rem",
    fontWeight: 600,
    color: "var(--dark)",
    border: "1px solid var(--border)",
  },
  infoChipIcon: { color: "var(--primary)", fontSize: "0.82rem" },
};

/* ─── Star Rating Picker ─────────────────────────────────── */
function StarPicker({ value, onChange }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div style={{ display: "flex", gap: 4 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <i
          key={n}
          className={`fa${(hovered || value) >= n ? "" : "-regular"} fa-star`}
          style={{
            color: "#F4A044",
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

/* ─── Star Display ───────────────────────────────────────── */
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

/* ─── Breadcrumb header (replaces HeroSection) ───────────── */
// function ProductBreadcrumb({ dishName }) {
//   return (
//     <div style={styles.breadcrumbBar}>
//       <div className="container-xxl">
//         <div style={styles.breadcrumbInner}>
//           <Link to="/" style={styles.breadcrumbLink} className="pdp-crumb-link">Home</Link>
//           <i className="fa fa-chevron-right" style={{ fontSize: '0.6rem' }} />
//           <Link to="/product" style={styles.breadcrumbLink} className="pdp-crumb-link">Products</Link>
//           <i className="fa fa-chevron-right" style={{ fontSize: '0.6rem' }} />
//           <span style={styles.breadcrumbCurrent}>{dishName || 'Loading…'}</span>
//         </div>
//       </div>
//     </div>
//   )
// }

/* ─── Main Component ─────────────────────────────────────── */
export default function ProductDetailPage() {
  const { _id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const ProductStateData = useSelector((s) => s.ProductStateData);
  const CartStateData = useSelector((s) => s.CartStateData);
  const WishlistStateData = useSelector((s) => s.WishlistStateData);
  const ResturentStateData = useSelector((s) => s.ResturentStateData);

  // ── Product & gallery state
  const [data, setData] = useState({});
  const [relatedProduct, setRelated] = useState([]);
  const [qty, setQty] = useState(1);
  const [selectedVariantName, setSelectedVariantName] = useState(null);
  const [activeThumb, setActiveThumb] = useState(0);
  const [lightboxOpen, setLightbox] = useState(false);
  const [cartLoading, setCartLoading] = useState(false);
  const [loginModal, setLoginModal] = useState({ visible: false, message: "" });

  // ── share state
  const [shareCopied, setShareCopied] = useState(false);

  // ── review state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState("");



  /* ── Load product list (cached seed) & fresh single record (with reviews) ── */
  useEffect(() => {
    if (ProductStateData.length === 0) {
      dispatch(getProduct());
    }
  }, [dispatch, ProductStateData.length]);

  useEffect(() => {
    setQty(1);
    setActiveThumb(0);
    setReviewError("");
    setReviewSuccess("");

    if (ProductStateData.length) {
      const item = ProductStateData.find((x) => x._id === _id);
      if (item) {
        setData((prev) => (prev?._id === item._id ? { ...item, ...prev } : item));
        setSelectedVariantName(getDefaultVariant(item)?.name || null);
      }
      setRelated(
        ProductStateData.filter(
          (x) =>
            x.active &&
            x.maincategory?.name === item?.maincategory?.name &&
            x._id !== _id,
        ),
      );
    }
  }, [ProductStateData, _id]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const headers = {};
        const token = localStorage.getItem("token");
        if (token) headers.authorization = token;

        const res = await fetch(`${SERVER}/api/product/${_id}`, { headers });
        if (!res.ok) return;
        const json = await res.json();
        if (active && json?.result === "Done" && json.data) {
          setData(json.data);
          setSelectedVariantName((prev) => prev || getDefaultVariant(json.data)?.name || null);
        }
      } catch (err) {
        console.error("Failed to fetch product detail:", err);
      }
    })();
    return () => {
      active = false;
    };
  }, [_id]);

  /* ── Load cart & wishlist (only when logged in) ────────── */
  useEffect(() => {
    if (localStorage.getItem("userid") && localStorage.getItem("token")) {
      dispatch(getCart());
      dispatch(getWishlist());
    }
  }, [dispatch]);

  /*
   * ── Load full restaurant list ──────────────────────────────────────
   * `data.resturent` (as populated on the product) may only carry
   * `{ _id, name }`, without `status` / `isOpen` — relying on it alone
   * would silently treat every restaurant as open. ResturentStateData
   * holds the FULL restaurant records, so we fetch it here and look the
   * dish's restaurant up by id below.
   */
  useEffect(() => {
    if (ResturentStateData.length === 0) {
      dispatch(getResturent());
    }
  }, [dispatch, ResturentStateData.length]);

  /* ── Submit review ─────────────────────────────────────── */
  const submitReview = async () => {
    setReviewError('')
  setReviewSuccess('')
  if (!localStorage.getItem('token')) {
    setLoginModal({ visible: true, message: 'Log in to submit a review.' });
    return
  }
    if (!reviewComment.trim()) {
      setReviewError("Comment cannot be empty.");
      return;
    }
    setReviewLoading(true);
    try {
      const res = await fetch(
        `${process.env.REACT_APP_BACKEND_SERVER}/api/product/${_id}/review`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            authorization: localStorage.getItem("token"),
          },
          body: JSON.stringify({
            user: localStorage.getItem("userid"),
            name: localStorage.getItem("name") || "Anonymous",
            rating: reviewRating,
            comment: reviewComment.trim(),
          }),
        },
      );
      const json = await res.json();
      if (json.result === "Done") {
        setData((prev) => ({
          ...prev,
          reviews: json.reviews ?? json.data ?? prev.reviews,
          rating: json.averageRating ?? prev.rating,
        }));
        setReviewComment("");
        setReviewRating(5);
        setReviewSuccess("Your review has been submitted!");
      } else {
        setReviewError(json.reason || "Something went wrong.");
      }
    } catch {
      setReviewError("Could not connect to server.");
    } finally {
      setReviewLoading(false);
    }
  };

  /* ── Restaurant open/closed state for this dish ─────────────────── */
  const fullRestaurant = useMemo(() => {
    const rid = data?.resturent?._id || data?.resturent;
    if (!rid || !ResturentStateData?.length) return null;
    return ResturentStateData.find((r) => r._id === rid) || null;
  }, [data, ResturentStateData]);

  // Prefer the full record from ResturentStateData; fall back to
  // whatever's on data.resturent if the full list hasn't loaded yet.
  const isRestaurantClosed = !isRestaurantOpen(
    fullRestaurant || data?.resturent,
  );

  /* ── Cart & Wishlist helpers ───────────────────────────── */

  /*
   * FIX: `x.product._id` was accessed without optional chaining. If any
   * cart item has an unpopulated / deleted product reference, this threw
   * "Cannot read properties of undefined (reading '_id')" and silently
   * killed the click handler before dispatch(createCart(...)) ever ran.
   *
   * FIX: dispatch(createCart(...)) wasn't awaited, so navigate('/cart')
   * fired regardless of whether the request actually succeeded — a failed
   * create would still land you on an unchanged cart page, looking like
   * "add to cart does nothing."
   *
   * FIX: guarded against clicking before the product has finished loading
   * (data._id undefined), which would have created a cart entry with an
   * undefined product.
   *
   * FIX: guarded against ordering from a closed restaurant — the button
   * is disabled in the UI, but this blocks the action even if it's
   * triggered some other way (e.g. stale click, keyboard, etc).
   */
  async function addToCart() {
    if (!data?._id) return;
    if (isRestaurantClosed) {
      alert("This restaurant is currently closed and not accepting orders.");
      return;
    }
    const hasVariants = Array.isArray(data?.variants) && data.variants.length > 0;
    if (hasVariants && (!activeVariant || activeVariant.available === false)) {
      alert("This option is currently unavailable.");
      return;
    }

    if (!localStorage.getItem("login")) {
      setLoginModal({
        visible: true,
        message: "Log in to add items to your cart.",
      });
      return;
    }

    const userId = localStorage.getItem("userid");

    // Only logged-in user's cart
    const userCart = CartStateData.filter(
      (item) => String(item.user?._id || item.user) === String(userId),
    );

    // Check same product
    const productExists = userCart.some(
      (item) => String(item.product?._id || item.product) === String(data._id),
    );

    if (productExists) {
      navigate("/cart");
      return;
    }

    // Current product restaurant name
    const currentRestaurantName = data.resturent?.name;

    // Existing cart restaurant name
    const existingRestaurantName = userCart[0]?.product?.resturent?.name;

    setCartLoading(true);

    try {
      // Cart has products from DIFFERENT restaurant
      if (
        userCart.length > 0 &&
        existingRestaurantName !== currentRestaurantName
      ) {
        // Delete all existing cart products
        for (const item of userCart) {
          await dispatch(
            deleteCart({
              _id: item._id,
            }),
          );
        }
      }

      // Add new product
      const unitPrice = activeVariant?.finalPrice ?? data?.finalPrice ?? data?.basePrice ?? 0;
      await dispatch(
        createCart({
          user: userId,
          product: data._id,
          variant: activeVariant?.name || "Full",
          qty,
          total: unitPrice * qty,
        }),
      );

      navigate("/cart");
    } catch (error) {
      console.error("Add to cart error:", error);
      alert("Could not add this item to your cart.");
    } finally {
      setCartLoading(false);
    }
  }

  function addToWishlist() {
    if (localStorage.getItem("login")) {
      const exists = WishlistStateData.find(
        (x) =>
          x.product?._id === _id &&
          x.user?._id === localStorage.getItem("userid"),
      );
      if (!exists) {
        dispatch(
          createWishlist({
            user: localStorage.getItem("userid"),
            product: data?._id,
          }),
        );
      }
      navigate("/wishlist");
    } else {
      setLoginModal({
        visible: true,
        message: "Log in to save items to your wishlist.",
      });
    }
  }

  /*
   * ── Share ──────────────────────────────────────────────────────────
   * Uses the Web Share API where available (mobile browsers, some
   * desktop browsers) to open the native share sheet. Falls back to
   * copying the link to the clipboard, with a small "Link copied!"
   * tooltip shown for 2s. If the clipboard API itself is unavailable
   * (older browser / non-HTTPS context), falls back once more to a
   * plain prompt() so the link is still obtainable.
   *
   * Uses window.location.origin (the frontend's own domain) rather than
   * REACT_APP_BACKEND_SERVER, since that env var points at the API host —
   * ⚠️ if the frontend is ever deployed on a different domain than the
   * canonical share domain, swap this for that fixed value instead.
   */
  async function shareProduct() {
    const shareUrl = `${window.location.origin}/product/${_id}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: data?.name || "Check out this dish",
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

  /* ── Derived image data ────────────────────────────────── */
  const mainPicUrl = data?.pic
    ? data.pic.startsWith("http")
      ? data.pic
      : `${SERVER}/${data.pic}`
    : "/img/noimage.jpg";

  const images = (() => {
    if (Array.isArray(data?.images) && data.images.length > 0) {
      return data.images.map((i) =>
        i.startsWith("http") ? i : `${SERVER}/${i}`,
      );
    }

    if (data?.pic) {
      return [mainPicUrl];
    }

    return ["/img/noimage.jpg"];
  })();
  const activeImage = images[activeThumb] || mainPicUrl;
  const hasMultiple = images.length > 1;

  const activeVariant =
    data?.variants?.find((v) => v.name === selectedVariantName) ||
    getDefaultVariant(data);

  const displayFinalPrice =
    activeVariant?.finalPrice ?? data?.finalPrice ?? data?.basePrice ?? 0;
  const displayBasePrice =
    activeVariant?.price ?? data?.basePrice ?? displayFinalPrice;

  const comments = data?.reviews || [];

  /* ── Average rating ────────────────────────────────────── */
  const avgRating = comments.length
    ? (comments.reduce((s, c) => s + c.rating, 0) / comments.length).toFixed(1)
    : null;

  /* ── Render ────────────────────────────────────────────── */
  return (
    <>
      <style>{`
        @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(1.3)} }
        @keyframes lightboxIn { from{opacity:0;transform:scale(0.94)} to{opacity:1;transform:scale(1)} }
        .pdp-cart-btn:hover  { background:var(--accent)!important; transform:translateY(-2px); box-shadow:0 8px 28px rgba(28,16,9,0.22)!important }
        .pdp-cart-btn:disabled { opacity:0.65; cursor:not-allowed; transform:none!important }
        .pdp-wish-btn:hover  { background:rgba(200,64,10,0.08)!important; border-color:var(--primary)!important; transform:scale(1.08) }
        .pdp-qty-btn:hover   { background:rgba(200,64,10,0.08)!important }
        .pdp-qty-btn:disabled { opacity:0.4; cursor:not-allowed }
        .pdp-thumb:hover img { transform:scale(1.08) }
        .pdp-zoom-btn:hover  { background:var(--primary)!important; color:#fff!important; transform:scale(1.1) }
        .pdp-main-img:hover  { transform:scale(1.04) }
        .pdp-lightbox-img    { animation:lightboxIn 0.3s cubic-bezier(0.4,0,0.2,1) }
        .pdp-close-btn:hover { background:rgba(255,255,255,0.22)!important }
        .pdp-crumb-link:hover{ color:var(--primary)!important }
        .comment-card        { transition:transform 0.2s, box-shadow 0.2s }
        .comment-card:hover  { transform:translateY(-3px); box-shadow:var(--shadow-md)!important }
        .review-submit-btn:hover { background:var(--accent)!important; transform:translateY(-1px) }
        @media(max-width:768px){
          .pdp-detail-card  { padding:20px!important }
          .pdp-dish-name    { font-size:1.7rem!important }
          .pdp-final-price  { font-size:1.7rem!important }
          .pdp-action-row   { gap:10px!important }
          .pdp-qty-box      { width:100%!important; justify-content:space-between!important }
          .pdp-qty-btn      { width:48px!important; height:46px!important }
          .pdp-cart-btn     { min-width:0!important; flex:1 1 auto!important; padding:12px 18px!important }
        }
      `}</style>

       <NotLoggedInModal
      visible={loginModal.visible}
      message={loginModal.message}
      navigate={navigate}
      onClose={() => setLoginModal({ visible: false, message: '' })}
    />

      {/* ── Lightbox ── */}
      {lightboxOpen && (
        <div style={styles.lightbox} onClick={() => setLightbox(false)}>
          <button
            style={styles.lightboxClose}
            className="pdp-close-btn"
            onClick={() => setLightbox(false)}
            aria-label="Close lightbox"
          >
            <i className="fa fa-times" />
          </button>
          <img
            src={activeImage}
            alt={data?.name}
            style={styles.lightboxImg}
            className="pdp-lightbox-img"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* <ProductBreadcrumb dishName={data?.name} /> */}

      <div style={styles.pageWrapper}>
        <div style={styles.section}>
          <div className="container-xxl">
            <div className="row g-5 align-items-start">
              {/* ── Gallery column ── */}
              <div className="col-lg-5">
                <div style={styles.galleryWrapper}>
                  <div
                    style={{
                      ...styles.mainImageContainer,
                      filter: isRestaurantClosed ? "grayscale(0.5)" : "none",
                    }}
                    onClick={() => setLightbox(true)}
                  >
                    <img
                      src={activeImage}
                      alt={data?.name || "Dish"}
                      style={styles.mainImage}
                      className="pdp-main-img"
                    />
                    <div style={styles.imageGradient} />
                    <div style={styles.badgeStrip}>
                      <span
                        style={styles.availBadge(
                          data?.availability && !isRestaurantClosed,
                        )}
                      >
                        <span
                          style={styles.dot(
                            data?.availability && !isRestaurantClosed,
                          )}
                        />
                        {isRestaurantClosed
                          ? "Restaurant Closed"
                          : data?.availability
                            ? "Available Now"
                            : "Unavailable"}
                      </span>
                      {data?.discount > 0 && !isRestaurantClosed && (
                        <span style={styles.discountFloatBadge}>
                          <i
                            className="fa fa-tag me-1"
                            style={{ fontSize: "0.7rem" }}
                          />
                          {data.discount}% OFF
                        </span>
                      )}
                    </div>
                    <div style={styles.zoomOverlay} className="pdp-zoom-btn">
                      <i className="fa fa-expand-alt" />
                    </div>
                  </div>

                  {hasMultiple && (
                    <div style={styles.thumbRow}>
                      {images.map((imgSrc, idx) => (
                        <div
                          key={idx}
                          className="pdp-thumb"
                          style={styles.thumb(activeThumb === idx)}
                          onClick={() => setActiveThumb(idx)}
                        >
                          <img
                            src={imgSrc}
                            alt={`${data?.name} view ${idx + 1}`}
                            style={styles.thumbImg}
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  <div style={styles.infoStrip}>
                    <i className="fa fa-camera" style={styles.infoStripIcon} />
                    <span style={styles.infoStripText}>
                      Tap to zoom
                      {hasMultiple ? ` · ${images.length} photos` : ""}
                    </span>
                    {hasMultiple && (
                      <>
                        <i
                          className="fa fa-chevron-left ms-auto"
                          style={{
                            ...styles.infoStripIcon,
                            cursor: "pointer",
                            opacity: activeThumb === 0 ? 0.3 : 1,
                          }}
                          onClick={() =>
                            setActiveThumb((p) => Math.max(0, p - 1))
                          }
                        />
                        <i
                          className="fa fa-chevron-right"
                          style={{
                            ...styles.infoStripIcon,
                            cursor: "pointer",
                            opacity:
                              activeThumb === images.length - 1 ? 0.3 : 1,
                          }}
                          onClick={() =>
                            setActiveThumb((p) =>
                              Math.min(images.length - 1, p + 1),
                            )
                          }
                        />
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* ── Details column ── */}
              <div className="col-lg-7">
                <div style={styles.detailCard} className="pdp-detail-card">
                  <h1 style={styles.dishName} className="pdp-dish-name">
                    {data?.name || "Loading…"}
                  </h1>

                  <div style={styles.restaurantLine}>
                    <i className="fa fa-store" style={styles.restaurantIcon} />
                    <span>{data?.resturent?.name || "Restaurant"}</span>
                    {isRestaurantClosed && (
                      <span style={styles.closedTag}>
                        <i
                          className="fa fa-clock"
                          style={{ fontSize: "0.65rem" }}
                        />
                        Closed
                      </span>
                    )}
                    {avgRating && (
                      <span
                        style={{
                          marginLeft: "auto",
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <StarDisplay value={Math.round(Number(avgRating))} />
                        <span
                          style={{ fontSize: "0.82rem", color: "var(--gray)" }}
                        >
                          {avgRating} ({comments.length})
                        </span>
                      </span>
                    )}
                  </div>

                  {isRestaurantClosed && (
                    <div style={styles.closedNotice}>
                      <i
                        className="fa fa-circle-exclamation"
                        style={{ fontSize: "1rem" }}
                      />
                      This restaurant is currently closed. You can still view
                      the dish, but ordering is unavailable right now.
                    </div>
                  )}

                  <div style={styles.pillRow}>
                    {data?.maincategory?.name && (
                      <span style={styles.pill}>
                        <i
                          className="fa fa-tag"
                          style={{ fontSize: "0.72rem" }}
                        />
                        {data.maincategory.name}
                      </span>
                    )}
                    {data?.subcategory?.name && (
                      <span style={styles.pill}>
                        <i
                          className="fa fa-layer-group"
                          style={{ fontSize: "0.72rem" }}
                        />
                        {data.subcategory.name}
                      </span>
                    )}
                  </div>

                  <div style={styles.divider} />

                  {data?.variants?.length > 1 && (
                    <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
                      {data.variants.map((v) => (
                        <button
                          key={v.name}
                          type="button"
                          disabled={v.available === false || isRestaurantClosed}
                          onClick={() => setSelectedVariantName(v.name)}
                          style={{
                            padding: "6px 16px",
                            borderRadius: 50,
                            fontSize: "0.82rem",
                            fontWeight: 700,
                            cursor:
                              v.available === false || isRestaurantClosed
                                ? "not-allowed"
                                : "pointer",
                            opacity:
                              v.available === false || isRestaurantClosed
                                ? 0.45
                                : 1,
                            border:
                              selectedVariantName === v.name
                                ? "2px solid var(--primary)"
                                : "2px solid var(--border)",
                            background:
                              selectedVariantName === v.name
                                ? "rgba(200,64,10,0.08)"
                                : "#fff",
                            color:
                              selectedVariantName === v.name
                                ? "var(--primary)"
                                : "var(--dark)",
                          }}
                        >
                          {v.name}
                          {v.available === false ? " (Unavailable)" : ""}
                        </button>
                      ))}
                    </div>
                  )}

                  <div style={styles.priceBlock}>
                    <span style={styles.finalPrice} className="pdp-final-price">
                      &#8377;{displayFinalPrice}
                    </span>
                    {displayBasePrice !== displayFinalPrice && (
                      <span style={styles.basePrice}>
                        &#8377;{displayBasePrice}
                      </span>
                    )}
                    {data?.discount > 0 && (
                      <span style={styles.discountBadge}>
                        {data.discount}% OFF
                      </span>
                    )}
                  </div>

                  <div
                    className="pdp-action-row"
                    style={{
                      ...styles.actionRow,
                      opacity: isRestaurantClosed ? 0.7 : 1,
                    }}
                  >
                    <div className="pdp-qty-box" style={styles.qtyBox}>
                      <button
                        className="pdp-qty-btn"
                        style={styles.qtyBtn}
                        onClick={() => setQty((p) => Math.max(1, p - 1))}
                        aria-label="Decrease quantity"
                        disabled={isRestaurantClosed}
                      >
                        <i
                          className="fa fa-minus"
                          style={{ fontSize: "0.8rem" }}
                        />
                      </button>
                      <span style={styles.qtyValue}>{qty}</span>
                      <button
                        className="pdp-qty-btn"
                        style={styles.qtyBtn}
                        onClick={() => setQty((p) => p + 1)}
                        aria-label="Increase quantity"
                        disabled={isRestaurantClosed}
                      >
                        <i
                          className="fa fa-plus"
                          style={{ fontSize: "0.8rem" }}
                        />
                      </button>
                    </div>

                    <button
                      className="pdp-cart-btn"
                      style={styles.cartBtn}
                      onClick={addToCart}
                      disabled={cartLoading || !data?._id || isRestaurantClosed}
                      title={
                        isRestaurantClosed
                          ? "Restaurant is currently closed"
                          : undefined
                      }
                    >
                      {cartLoading ? (
                        <i className="fa fa-spinner fa-spin" />
                      ) : (
                        <i
                          className={`fa ${isRestaurantClosed ? "fa-store-slash" : "fa-shopping-cart"}`}
                        />
                      )}
                      {cartLoading
                        ? "Adding…"
                        : isRestaurantClosed
                          ? "Restaurant Closed"
                          : "Add to Cart"}
                      {!cartLoading && !isRestaurantClosed && qty > 1 && (
                        <span
                          style={{
                            background: "rgba(255,255,255,0.25)",
                            borderRadius: "50px",
                            padding: "1px 10px",
                            fontSize: "0.8rem",
                          }}
                        >
                          × {qty}
                        </span>
                      )}
                    </button>

                    <button
                      className="pdp-wish-btn"
                      style={styles.wishBtn}
                      onClick={addToWishlist}
                      aria-label="Add to wishlist"
                      title="Save to Wishlist"
                    >
                      <i className="fa fa-heart" />
                    </button>

                    <button
                      className="pdp-wish-btn"
                      style={{ ...styles.wishBtn, position: "relative" }}
                      onClick={shareProduct}
                      aria-label="Share this dish"
                      title="Share"
                    >
                      <i
                        className={`fa ${shareCopied ? "fa-check" : "fa-share-alt"}`}
                      />
                      {shareCopied && (
                        <span
                          style={{
                            position: "absolute",
                            bottom: "-26px",
                            left: "50%",
                            transform: "translateX(-50%)",
                            background: "var(--dark)",
                            color: "#fff",
                            fontSize: "0.68rem",
                            fontWeight: 600,
                            padding: "3px 10px",
                            borderRadius: 6,
                            whiteSpace: "nowrap",
                          }}
                        >
                          Link copied!
                        </span>
                      )}
                    </button>
                  </div>

                  <div style={styles.divider} />

                  {data?.description && (
                    <>
                      <p style={styles.descLabel}>About this dish</p>
                      <div
                        style={styles.descText}
                        dangerouslySetInnerHTML={{ __html: data.description }}
                      />
                    </>
                  )}

                  <div style={styles.infoRow}>
                    <span style={styles.infoChip}>
                      <i
                        className="fa fa-shield-alt"
                        style={styles.infoChipIcon}
                      />
                      Fresh Ingredients
                    </span>
                    <span style={styles.infoChip}>
                      <i className="fa fa-clock" style={styles.infoChipIcon} />
                      30–45 min delivery
                    </span>
                    <span style={styles.infoChip}>
                      <i className="fa fa-undo" style={styles.infoChipIcon} />
                      Easy Returns
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* ══════════════ REVIEWS SECTION ══════════════ */}
            <div
              style={{
                marginTop: 64,
                borderTop: "1px solid var(--border)",
                paddingTop: 56,
              }}
            >
              <div className="row g-4">
                {/* LEFT: existing reviews */}
                <div className="col-lg-7">
                  <h3
                    style={{
                      fontFamily: "'Playfair Display',serif",
                      fontSize: "1.6rem",
                      fontWeight: 900,
                      color: "var(--dark)",
                      marginBottom: 24,
                    }}
                  >
                    <i
                      className="fa fa-comments me-2"
                      style={{ color: "var(--primary)", fontSize: "1.4rem" }}
                    />
                    Customer Reviews
                    {comments.length > 0 && (
                      <span
                        style={{
                          fontSize: "0.9rem",
                          fontFamily: "DM Sans,sans-serif",
                          fontWeight: 400,
                          color: "var(--gray)",
                          marginLeft: 10,
                        }}
                      >
                        ({comments.length})
                      </span>
                    )}
                  </h3>

                  {comments.length === 0 ? (
                    <div
                      style={{
                        padding: "40px 32px",
                        textAlign: "center",
                        borderRadius: "var(--radius)",
                        border: "1px dashed rgba(200,64,10,0.2)",
                        color: "var(--gray)",
                      }}
                    >
                      <i
                        className="fa fa-star"
                        style={{
                          fontSize: "2.5rem",
                          color: "var(--border)",
                          display: "block",
                          marginBottom: 12,
                        }}
                      />
                      No reviews yet — be the first to share your experience!
                    </div>
                  ) : (
                    comments.map((r, i) => (
                      <div
                        key={r._id || i}
                        className="comment-card"
                        style={{
                          background: "#fff",
                          borderRadius: "var(--radius-sm)",
                          border: "1px solid var(--border)",
                          boxShadow: "var(--shadow-sm)",
                          padding: "18px 22px",
                          marginBottom: 14,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "flex-start",
                            marginBottom: 8,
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
                                width: 38,
                                height: 38,
                                borderRadius: "50%",
                                background: "var(--primary)",
                                color: "#fff",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontFamily: "'Playfair Display',serif",
                                fontWeight: 700,
                                fontSize: "1rem",
                                flexShrink: 0,
                              }}
                            >
                              {(r.user?.name || r.name || "U")[0].toUpperCase()}
                            </div>
                            <div>
                              <div
                                style={{
                                  fontFamily: "'Playfair Display',serif",
                                  fontWeight: 700,
                                  fontSize: "0.95rem",
                                  color: "var(--dark)",
                                }}
                              >
                                {r.user?.name || r.name || "Anonymous"}
                              </div>
                              <div
                                style={{
                                  fontSize: "0.72rem",
                                  color: "var(--gray)",
                                }}
                              >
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
                        <p
                          style={{
                            fontSize: "0.88rem",
                            color: "var(--gray)",
                            lineHeight: 1.7,
                            margin: 0,
                          }}
                        >
                          {r.comment}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                {/* RIGHT: review form */}
                <div className="col-lg-5">
                  <div
                    style={{
                      background: "#fff",
                      borderRadius: "var(--radius)",
                      border: "1px solid var(--border)",
                      boxShadow: "var(--shadow-sm)",
                      padding: "28px",
                    }}
                  >
                    <h5
                      style={{
                        fontFamily: "'Playfair Display',serif",
                        fontSize: "1.1rem",
                        fontWeight: 700,
                        color: "var(--dark)",
                        marginBottom: 20,
                      }}
                    >
                      <i
                        className="fa fa-pen me-2"
                        style={{ color: "var(--primary)" }}
                      />
                      Write a Review
                    </h5>

                    {reviewSuccess && (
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
                        <i className="fa fa-check-circle me-2" />
                        {reviewSuccess}
                      </div>
                    )}
                    {reviewError && (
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
                        <i className="fa fa-exclamation-circle me-2" />
                        {reviewError}
                      </div>
                    )}

                    <div style={{ marginBottom: 16 }}>
                      <label
                        style={{
                          display: "block",
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          textTransform: "uppercase",
                          letterSpacing: "0.06em",
                          color: "var(--gray)",
                          marginBottom: 8,
                        }}
                      >
                        Your Rating
                      </label>
                      <StarPicker
                        value={reviewRating}
                        onChange={setReviewRating}
                      />
                    </div>

                    <div style={{ marginBottom: 16 }}>
                      <label
                        style={{
                          display: "block",
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          textTransform: "uppercase",
                          letterSpacing: "0.06em",
                          color: "var(--gray)",
                          marginBottom: 8,
                        }}
                      >
                        Your Review
                      </label>
                      <textarea
                        value={reviewComment}
                        onChange={(e) => {
                          setReviewComment(e.target.value);
                          setReviewError("");
                        }}
                        placeholder="Share your experience with this dish…"
                        rows={4}
                        style={{
                          width: "100%",
                          padding: "10px 14px",
                          borderRadius: "var(--radius-sm)",
                          border: "1.5px solid var(--border)",
                          fontSize: "0.88rem",
                          color: "var(--dark)",
                          background: "var(--light)",
                          outline: "none",
                          fontFamily: "DM Sans,sans-serif",
                          resize: "vertical",
                          boxSizing: "border-box",
                        }}
                      />
                    </div>

                    <button
                      className="review-submit-btn"
                      onClick={submitReview}
                      disabled={reviewLoading}
                      style={{
                        padding: "11px 28px",
                        borderRadius: 50,
                        border: "none",
                        background: "var(--accent)",
                        color: "#fff",
                        fontWeight: 700,
                        fontSize: "0.88rem",
                        cursor: reviewLoading ? "not-allowed" : "pointer",
                        opacity: reviewLoading ? 0.7 : 1,
                        transition: "all 0.25s",
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      {reviewLoading ? (
                        <>
                          <i className="fa fa-spinner fa-spin" /> Posting…
                        </>
                      ) : (
                        <>
                          <i className="fa fa-paper-plane" /> Submit Review
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ paddingBottom: "40px" }}>
        {relatedProduct.length > 0 ? (
          <CategorySlider title="You Might Also Like" data={relatedProduct} />
        ) : (
          <p className="text-center text-muted py-4">No related dishes found</p>
        )}
      </div>
    </>
  );
}
