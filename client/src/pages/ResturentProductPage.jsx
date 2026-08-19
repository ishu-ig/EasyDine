import React, { useEffect, useMemo, useState } from "react";
import RestaurantMenuSlider from "../Components/ResturentMenuSlider";
import { getProduct } from "../Redux/ActionCreators/ProductActionCreators";
import { getMaincategory } from "../Redux/ActionCreators/MaincategoryActionCreators";
import { getSubcategory } from "../Redux/ActionCreators/SubcategoryActionCreators";
import { getResturent } from "../Redux/ActionCreators/ResturentActionCreators";
import { useDispatch, useSelector } from "react-redux";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import NotLoggedInModal from "../Components/NoLoggedInModel";

/*
 * Product schema stores price per-variant (Half / Full), each with its
 * own price / finalPrice / available flag, rather than flat basePrice /
 * finalPrice fields on the product. Default display & sort/filter price
 * = Half's price if Half exists and is available, else Full's price.
 */
function getDefaultVariant(product) {
  if (!product?.variants?.length) return null;
  const half = product.variants.find((v) => v.name === "Half");
  const full = product.variants.find((v) => v.name === "Full");
  if (half && half.available) return half;
  if (full && full.available) return full;
  return half || full || product.variants[0] || null;
}

function getDisplayPrice(product) {
  return getDefaultVariant(product)?.finalPrice ?? 0;
}

/*
 * Reads the restaurant's open/closed state. This has been named
 * inconsistently across the app: the booking/reservation pages
 * (Resturent listing, ResturentDetailPage) use a `status` boolean,
 * while this menu/product side of the app has used `isOpen` / `isopen`.
 * A restaurant marked closed via ANY of these fields must be treated as
 * closed here too — otherwise a restaurant closed from the booking side
 * would still show up as selectable on the menu side. A field that's
 * simply absent (undefined/null) doesn't count against it.
 */
function isRestaurantOpen(r) {
  if (!r) return true;
  const flags = [r.status, r.isOpen, r.isopen].filter(
    (v) => v !== undefined && v !== null,
  );
  if (flags.length === 0) return true; // no flag set on this record → assume open
  return flags.every((v) => v !== false);
}

/* ─── Shared style tokens ─────────────────────────────────── */
const C = {
  primary: "var(--primary)",
  primaryLight: "rgba(200,64,10,0.07)",
  primaryBorder: "rgba(200,64,10,0.18)",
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

/* ─── Page header (replaces HeroSection) ──────────────────── */
function ProductPageHeader({ resultCount }) {
  return (
    <div
      style={{
        background: `linear-gradient(135deg, var(--accent) 0%, #2d2d4e 100%)`,
        padding: "clamp(28px, 6vw, 48px) 0 clamp(22px, 5vw, 40px)",
      }}
    >
      <div className="container-xxl">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div>
            {/* Breadcrumb */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontSize: "0.8rem",
                color: "rgba(255,255,255,0.55)",
                marginBottom: 10,
              }}
            >
              <Link
                to="/"
                style={{
                  color: "rgba(255,255,255,0.55)",
                  textDecoration: "none",
                }}
              >
                Home
              </Link>
              <i
                className="fa fa-chevron-right"
                style={{ fontSize: "0.6rem" }}
              ></i>
              <span style={{ color: "var(--secondary)", fontWeight: 600 }}>
                Products
              </span>
            </div>

            {/* Title */}
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div
                style={{
                  width: "clamp(36px, 8vw, 44px)",
                  height: "clamp(36px, 8vw, 44px)",
                  borderRadius: "var(--radius-sm)",
                  background: "rgba(200,64,10,0.18)",
                  border: "1px solid rgba(200,64,10,0.35)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <i
                  className="fa fa-utensils"
                  style={{ color: "var(--secondary)", fontSize: "1.1rem" }}
                ></i>
              </div>
              <div>
                <h1
                  style={{
                    fontFamily: "'Playfair Display', serif",
                    fontWeight: 800,
                    fontSize: "clamp(1.4rem, 4.5vw, 1.9rem)",
                    color: "#fff",
                    margin: 0,
                    letterSpacing: "-0.01em",
                    position: "relative",
                    display: "inline-block",
                  }}
                >
                  Explore Our Menu
                  <span className="pp-title-underline" aria-hidden="true" />
                </h1>
                <p
                  style={{
                    color: "rgba(255,255,255,0.6)",
                    fontSize: "clamp(0.8rem, 2vw, 0.88rem)",
                    margin: "4px 0 0",
                  }}
                >
                  Handpicked dishes from restaurants near you
                </p>
              </div>
            </div>
          </div>

          {/* Result count badge */}
          {typeof resultCount === "number" && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.15)",
                borderRadius: 50,
                padding: "clamp(8px, 2vw, 10px) clamp(12px, 3vw, 18px)",
              }}
            >
              <i
                className="fa fa-fire pp-fire-icon d-sm-none"
                style={{ color: "var(--secondary)", fontSize: "0.85rem" }}
              ></i>
              <span
                className="pp-dish-badge-text"
                style={{
                  color: "#fff",
                  fontSize: "clamp(0.78rem, 2vw, 0.85rem)",
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                }}
              >
                {resultCount} dish{resultCount !== 1 ? "es" : ""} available
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── Filter section heading ──────────────────────────────── */
function FilterHeader({ icon, label }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "10px 14px",
        borderRadius: "var(--radius-sm) var(--radius-sm) 0 0",
        background: `linear-gradient(135deg, var(--accent) 0%, #2d2d4e 100%)`,
        marginBottom: 0,
      }}
    >
      <i
        className={`fa ${icon}`}
        style={{ color: "var(--secondary)", fontSize: "0.82rem" }}
      ></i>
      <span
        style={{
          fontFamily: "'Playfair Display', serif",
          fontWeight: 700,
          fontSize: "0.82rem",
          color: "#fff",
          letterSpacing: "0.03em",
        }}
      >
        {label}
      </span>
    </div>
  );
}

/* ─── Single filter pill link ─────────────────────────────── */
/*
 * `disabled` is used for closed restaurants in the Restaurant filter
 * group: the pill still renders (restaurant stays visible in the list)
 * but the link is inert and a small "Closed" tag is shown so it's clear
 * why it can't be selected.
 */
function FilterPill({ to, active, label, disabled }) {
  return (
    <Link
      to={disabled ? "#" : to}
      onClick={(e) => disabled && e.preventDefault()}
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
        padding: "8px 14px",
        fontSize: "0.82rem",
        fontWeight: active ? 700 : 500,
        color: disabled
          ? "var(--gray)"
          : active
            ? "var(--primary)"
            : "var(--dark)",
        background: active ? "rgba(200,64,10,0.08)" : "transparent",
        borderLeft: active
          ? "3px solid var(--primary)"
          : "3px solid transparent",
        textDecoration: "none",
        transition: "var(--transition)",
        borderRadius: "0 var(--radius-sm) var(--radius-sm) 0",
        opacity: disabled ? 0.55 : 1,
        pointerEvents: disabled ? "none" : "auto",
        cursor: disabled ? "not-allowed" : "pointer",
      }}
      className="pp-pill"
    >
      <span
        style={{
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </span>
      {disabled && (
        <span
          style={{
            flexShrink: 0,
            fontSize: "0.6rem",
            fontWeight: 800,
            textTransform: "uppercase",
            letterSpacing: "0.04em",
            color: "#ef4444",
            background: "rgba(239,68,68,0.1)",
            border: "1px solid rgba(239,68,68,0.3)",
            borderRadius: 50,
            padding: "1px 7px",
            whiteSpace: "nowrap",
          }}
        >
          Closed
        </span>
      )}
    </Link>
  );
}

/* ─── Empty state ──────────────────────────────────────────── */
function EmptyState({ onClear }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center",
        padding: "clamp(40px, 10vw, 72px) 20px",
        background: "#fff",
        borderRadius: "var(--radius)",
        border: `1px dashed var(--border)`,
      }}
    >
      <div
        style={{
          width: 64,
          height: 64,
          borderRadius: "50%",
          background: "rgba(200,64,10,0.08)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 18,
        }}
      >
        <i
          className="fa fa-utensils"
          style={{ color: C.primary, fontSize: "1.4rem", opacity: 0.7 }}
        ></i>
      </div>
      <h3
        style={{
          fontFamily: "'Playfair Display', serif",
          fontWeight: 800,
          fontSize: "1.15rem",
          color: C.dark,
          margin: "0 0 6px",
        }}
      >
        No dishes match those filters
      </h3>
      <p
        style={{
          color: C.gray,
          fontSize: "0.88rem",
          margin: "0 0 20px",
          maxWidth: 360,
        }}
      >
        Try widening your price range or clearing a filter to see more of the
        menu.
      </p>
      <Link
        to="/resturentProduct"
        onClick={onClear}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 7,
          padding: "10px 22px",
          borderRadius: 50,
          background: C.primary,
          color: "#fff",
          fontWeight: 700,
          fontSize: "0.85rem",
          textDecoration: "none",
          transition: C.transition,
        }}
        className="pp-apply-btn"
      >
        <i className="fa fa-times-circle" style={{ fontSize: "0.8rem" }}></i>
        Clear all filters
      </Link>
    </div>
  );
}

/* ─── Loading skeleton ────────────────────────────────────── */
function LoadingSkeleton() {
  return (
    <div aria-hidden="true" aria-busy="true">
      {[0, 1].map((row) => (
        <div key={row} style={{ marginBottom: 28 }}>
          <div
            className="pp-skel"
            style={{
              width: 180,
              height: 22,
              borderRadius: 6,
              marginBottom: 14,
            }}
          />
          <div style={{ display: "flex", gap: 16, overflow: "hidden" }}>
            {[0, 1, 2, 3].map((card) => (
              <div key={card} style={{ flex: "0 0 clamp(150px, 42vw, 220px)" }}>
                <div
                  className="pp-skel"
                  style={{
                    width: "100%",
                    height: "clamp(100px, 26vw, 140px)",
                    borderRadius: "var(--radius-sm)",
                    marginBottom: 10,
                  }}
                />
                <div
                  className="pp-skel"
                  style={{
                    width: "80%",
                    height: 14,
                    borderRadius: 4,
                    marginBottom: 8,
                  }}
                />
                <div
                  className="pp-skel"
                  style={{ width: "50%", height: 14, borderRadius: 4 }}
                />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ResturentProductPage({ show }) {
  const [data, setData] = useState([]);
  const [mc, setMc] = useState("All");
  const [sc, setSc] = useState("All");
  const [rn, setRn] = useState("All");
  const [search, setSearch] = useState("");
  const [min, setMin] = useState(0);
  const [max, setMax] = useState(1000);
  const [mobileOpen, setMobileOpen] = useState(false);

  // ── Logged-in user's city (used for "Nearest to You" restaurant sort) ──
  const [userCity, setUserCity] = useState("");
  const [loginModal, setLoginModal] = useState({ visible: false, message: "" });

  // ── Single sort control, shared by dish ordering and restaurant-section
  // ordering. See `sortedData` / `resturentOrder` below for how one value
  // drives both. "rating_high" only affects restaurant order — dishes
  // don't carry a rating field.
  const [sortOption, setSortOption] = useState("latest");

  const [searchParams] = useSearchParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const ProductStateData = useSelector((s) => s.ProductStateData);
  const MaincategoryStateData = useSelector((s) => s.MaincategoryStateData);
  const SubcategoryStateData = useSelector((s) => s.SubcategoryStateData);
  const ResturentStateData = useSelector((s) => s.ResturentStateData);

  useEffect(() => {
    dispatch(getMaincategory());
    dispatch(getSubcategory());
    dispatch(getResturent());
    dispatch(getProduct());
  }, [dispatch]);

  // ── Fetch logged-in user, extract city for "nearest" restaurant sort ──
  useEffect(() => {
    const userId = localStorage.getItem("userid");
    const token = localStorage.getItem("token");
    const isLogin = localStorage.getItem("login");

    if (!isLogin || !userId || !token) {
      setLoginModal({
        visible: true,
        message: "Please log in to view restaurant menus.",
      });
      return;
    }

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
        if (response.data) {
          const city =
            response.data.defaultAddress?.city ||
            response.data.permanentLocation?.city ||
            "";
          setUserCity(city);
        } else {
          setLoginModal({
            visible: true,
            message: "Your session has expired. Please log in again.",
          });
        }
      } catch (err) {
        console.error("Failed to fetch user:", err);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const mcP = searchParams.get("mc") ?? "All";
    const scP = searchParams.get("sc") ?? "All";
    const rnP = searchParams.get("rn") ?? "All";
    setMc(mcP);
    setSc(scP);
    setRn(rnP);
    if (ProductStateData.length)
      applyFilters(mcP, scP, rnP, Number(min), Number(max), search);
  }, [ProductStateData.length, searchParams, min, max, search]);

  function applyFilters(mc, sc, rn, minP, maxP, kw = "") {
    const ch = kw.toLowerCase();
    setData(
      ProductStateData.filter(
        (p) =>
          p.active &&
          (mc === "All" || p.maincategory?.name === mc) &&
          (sc === "All" || p.subcategory?.name === sc) &&
          (rn === "All" || p.resturent?.name === rn) &&
          (minP === -1 || getDisplayPrice(p) >= minP) &&
          (maxP === -1 || getDisplayPrice(p) <= maxP) &&
          (!ch ||
            p.name?.toLowerCase().includes(ch) ||
            p.maincategory?.name?.toLowerCase().includes(ch) ||
            p.subcategory?.name?.toLowerCase().includes(ch) ||
            p.description?.toLowerCase().includes(ch)),
      ),
    );
  }

  /* ── Unified sort options — drives both dish order and restaurant-
   * section order from a single selection. ── */
  const combinedSortOptions = [
    { value: "latest", label: "Latest" },
    { value: "rating_high", label: "Rating: High → Low" },
    { value: "price_low", label: "Price: Low → High" },
    { value: "price_high", label: "Price: High → Low" },
    { value: "discount_high", label: "Discount: High → Low" },
    { value: "discount_low", label: "Discount: Low → High" },
  ];

  /* Dish-level sort, derived so it survives filter/search changes instead
   * of being clobbered the next time `applyFilters` re-runs `setData`. */
  const sortedData = useMemo(() => {
    const arr = [...data];
    switch (sortOption) {
      case "latest":
        arr.sort((a, b) => b._id.localeCompare(a._id));
        break;
      case "price_high":
        arr.sort((a, b) => getDisplayPrice(b) - getDisplayPrice(a));
        break;
      case "price_low":
        arr.sort((a, b) => getDisplayPrice(a) - getDisplayPrice(b));
        break;
      case "discount_high":
        arr.sort((a, b) => (b.discount || 0) - (a.discount || 0));
        break;
      case "discount_low":
        arr.sort((a, b) => (a.discount || 0) - (b.discount || 0));
        break;
      case "rating_high":
        // Dishes don't carry a rating field — leave dish order as-is;
        // the restaurant grouping order below still reflects the rating
        // sort.
        break;
      default:
        break;
    }
    return arr;
  }, [data, sortOption]);

  /*
   * ── Restaurant open/closed lookup, keyed by _id ──
   * Products in ProductStateData often carry only a thin `resturent`
   * object (e.g. { _id, name }) without `status` / `isOpen`, so deriving
   * open/closed from the product itself silently treats everything as
   * open. ResturentStateData holds the FULL restaurant records (with
   * `status` and/or `isOpen`), so we build the lookup from there and
   * hand it to RestaurantMenuSlider, which prefers it over whatever it
   * finds on product.resturent.
   */
  const restaurantStatusMap = useMemo(
    () =>
      Object.fromEntries(
        ResturentStateData.map((r) => [r._id, isRestaurantOpen(r)]),
      ),
    [ResturentStateData],
  );

  /*
   * ── Restaurant order, keyed by _id (NOT name) ──
   * Sorting the flat product array by resturent.name was unreliable —
   * if the populated resturent object's name didn't line up exactly
   * (or resturent came through as a bare id on some products), every
   * lookup fell through to Infinity and nothing visibly reordered.
   * Instead we compute an explicit ordered list of restaurant _ids and
   * hand it to RestaurantMenuSlider, which uses it to order the rows
   * directly — no dependency on name-matching or array order.
   */
  const resturentOrder = useMemo(() => {
    const ordered = [...ResturentStateData].sort((a, b) => {
      if (sortOption === "rating_high")
        return (b.rating || 0) - (a.rating || 0);
      if (sortOption === "price_low")
        return (
          (a.finalPrice ?? a.reservationPrice ?? 0) -
          (b.finalPrice ?? b.reservationPrice ?? 0)
        );
      if (sortOption === "price_high")
        return (
          (b.finalPrice ?? b.reservationPrice ?? 0) -
          (a.finalPrice ?? a.reservationPrice ?? 0)
        );
      if (sortOption === "discount_high")
        return (b.discount || 0) - (a.discount || 0);
      if (sortOption === "discount_low")
        return (a.discount || 0) - (b.discount || 0);
      if (sortOption === "latest") return b._id.localeCompare(a._id);
      return 0;
    });

    return ordered.map((r) => r._id);
  }, [ResturentStateData, sortOption]);

  // ── "My City Only" filter toggle ──────────────────────────────────────
  // Defaults to ON: as soon as the page loads (and the user's city has
  // resolved) the menu is scoped to restaurants in the user's own city.
  // The person can still switch it off via the toggle button or the
  // active-filter chip below. `visibleData` already guards against
  // hiding everything while `userCity` is still loading.
  const [cityOnly, setCityOnly] = useState(true);

  /*
   * Set of restaurant _ids whose permanentLocation.city matches userCity.
   * Both sides are trimmed + lowercased, and BOTH must be non-empty for a
   * match — this is the fix for the earlier bug where an empty userCity
   * ("" while the user fetch hadn't resolved yet) matched every restaurant
   * whose city also defaults to "", making unrelated restaurants jump to
   * the top / into the filtered results.
   */
  const cityMatchedResturentIds = useMemo(() => {
    const uc = (userCity || "").trim().toLowerCase();
    if (!uc) return new Set();
    return new Set(
      ResturentStateData.filter((r) => {
        const rc = (r?.permanentLocation?.city || "").trim().toLowerCase();
        return rc && rc === uc;
      }).map((r) => r._id),
    );
  }, [ResturentStateData, userCity]);

  // Products belonging to a restaurant in the user's city, applied on top
  // of the sorted + filtered dish list.
  const visibleData = useMemo(() => {
    if (!cityOnly) return sortedData;
    if (!userCity) return sortedData; // don't hide everything while city is still loading
    return sortedData.filter((p) => {
      const rid = p.resturent?._id || p.resturent;
      return cityMatchedResturentIds.has(rid);
    });
  }, [sortedData, cityOnly, userCity, cityMatchedResturentIds]);

  /* Clear all filters */
  function clearAll() {
    setMin(0);
    setMax(1000);
    setSearch("");
    setCityOnly(false);
  }

  function clearSearch() {
    setSearch("");
    applyFilters(mc, sc, rn, Number(min), Number(max), "");
  }

  const activeCount = [mc !== "All", sc !== "All", rn !== "All"].filter(
    Boolean,
  ).length;
  const isLoading = ProductStateData.length === 0;

  /* ── Reusable filter group ── */
  /*
   * For the Restaurant group only (`paramKey === "rn"`), items come
   * straight from ResturentStateData and are checked with
   * isRestaurantOpen(), which treats a restaurant as closed if EITHER
   * its `status` or its `isOpen`/`isopen` field is false (the two sides
   * of the app use different field names for the same thing). A closed
   * restaurant still shows up in the list (so nothing silently
   * disappears) but its pill is rendered disabled + tagged "Closed" via
   * FilterPill, and clicking it does nothing.
   */
  const FilterGroup = ({ title, icon, current, items, paramKey }) => (
    <div style={{ marginBottom: 4 }}>
      <FilterHeader icon={icon} label={title} />
      <div
        style={{
          background: "#fff",
          border: `1px solid var(--border)`,
          borderTop: "none",
          borderRadius: `0 0 var(--radius-sm) var(--radius-sm)`,
          overflow: "hidden",
          marginBottom: 12,
        }}
      >
        <FilterPill
          to={`/resturentProduct?mc=${paramKey === "mc" ? "All" : mc}&sc=${paramKey === "sc" ? "All" : sc}&rn=${paramKey === "rn" ? "All" : rn}`}
          active={current === "All"}
          label="All"
        />
        {items
          .filter((x) => x.active)
          .map((item) => {
            const closed = paramKey === "rn" && !isRestaurantOpen(item);
            return (
              <FilterPill
                key={item._id}
                to={`/resturentProduct?mc=${paramKey === "mc" ? item.name : mc}&sc=${paramKey === "sc" ? item.name : sc}&rn=${paramKey === "rn" ? item.name : rn}`}
                active={current === item.name}
                label={item.name}
                disabled={closed}
              />
            );
          })}
      </div>
    </div>
  );

  /* ── Price filter ── */
  const PriceFilter = () => (
    <div style={{ marginBottom: 4 }}>
      <FilterHeader icon="fa-tag" label="Price Range" />
      <div
        style={{
          background: "#fff",
          border: `1px solid var(--border)`,
          borderTop: "none",
          borderRadius: `0 0 var(--radius-sm) var(--radius-sm)`,
          padding: "16px 14px",
          marginBottom: 12,
        }}
      >
        {/* Range visual */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: 8,
          }}
        >
          <span style={{ fontSize: "0.72rem", color: C.gray }}>₹{min}</span>
          <span style={{ fontSize: "0.72rem", color: C.gray }}>₹{max}</span>
        </div>
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          <div style={{ flex: 1 }}>
            <label
              htmlFor="pp-min-price"
              style={{
                fontSize: "0.68rem",
                color: C.gray,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                display: "block",
                marginBottom: 4,
              }}
            >
              Min ₹
            </label>
            <input
              id="pp-min-price"
              type="number"
              value={min}
              onChange={(e) => setMin(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 10px",
                border: `1.5px solid var(--border)`,
                borderRadius: "var(--radius-sm)",
                fontSize: "0.85rem",
                color: C.dark,
                background: C.light,
                outline: "none",
                fontFamily: "DM Sans, sans-serif",
              }}
              className="pp-input"
            />
          </div>
          <div style={{ flex: 1 }}>
            <label
              htmlFor="pp-max-price"
              style={{
                fontSize: "0.68rem",
                color: C.gray,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                display: "block",
                marginBottom: 4,
              }}
            >
              Max ₹
            </label>
            <input
              id="pp-max-price"
              type="number"
              value={max}
              onChange={(e) => setMax(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 10px",
                border: `1.5px solid var(--border)`,
                borderRadius: "var(--radius-sm)",
                fontSize: "0.85rem",
                color: C.dark,
                background: C.light,
                outline: "none",
                fontFamily: "DM Sans, sans-serif",
              }}
              className="pp-input"
            />
          </div>
        </div>
        <button
          onClick={() =>
            applyFilters(mc, sc, rn, Number(min), Number(max), search)
          }
          style={{
            width: "100%",
            padding: "9px",
            borderRadius: 50,
            border: "none",
            background: "var(--primary)",
            color: "#fff",
            fontWeight: 700,
            fontSize: "0.82rem",
            cursor: "pointer",
            transition: C.transition,
          }}
          className="pp-apply-btn"
        >
          <i className="fa fa-check me-1" style={{ fontSize: "0.75rem" }}></i>
          Apply
        </button>
      </div>
    </div>
  );

  const Filters = () => (
    <div>
      <FilterGroup
        title="Category"
        icon="fa-layer-group"
        current={mc}
        items={MaincategoryStateData}
        paramKey="mc"
      />
      <FilterGroup
        title="Subcategory"
        icon="fa-list"
        current={sc}
        items={[...new Map(SubcategoryStateData.map((s) => [s.name, s]))].map(
          (x) => x[1],
        )}
        paramKey="sc"
      />
      <FilterGroup
        title="Restaurant"
        icon="fa-store"
        current={rn}
        items={ResturentStateData}
        paramKey="rn"
      />
      <PriceFilter />

      {/* Clear all */}
      {activeCount > 0 && (
        <Link
          to="/resturentProduct"
          onClick={clearAll}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            padding: "9px",
            borderRadius: 50,
            border: `1.5px solid rgba(239,68,68,0.35)`,
            background: "rgba(239,68,68,0.06)",
            color: "#ef4444",
            fontWeight: 700,
            fontSize: "0.8rem",
            textDecoration: "none",
            transition: C.transition,
          }}
          className="pp-clear-btn"
        >
          <i className="fa fa-times-circle" style={{ fontSize: "0.78rem" }}></i>
          Clear All Filters
        </Link>
      )}
    </div>
  );

  /* ── Shared chip style ── */
  const chipStyle = {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "5px 12px",
    borderRadius: 50,
    background: "rgba(200,64,10,0.09)",
    border: "1px solid rgba(200,64,10,0.2)",
    color: C.primary,
    fontSize: "0.78rem",
    fontWeight: 600,
    textDecoration: "none",
  };

  const hasActiveFilters =
    mc !== "All" || sc !== "All" || rn !== "All" || search || cityOnly;

  return (
    <>
      <style>{`
        .pp-pill:hover   { background: rgba(200,64,10,0.06) !important; color: var(--primary) !important; border-left-color: rgba(200,64,10,0.4) !important; }
        .pp-apply-btn:hover { background: var(--accent) !important; }
        .pp-clear-btn:hover { background: rgba(239,68,68,0.12) !important; }
        .pp-input:focus  { border-color: var(--primary) !important; box-shadow: 0 0 0 3px rgba(200,64,10,0.12); }
        .pp-search:focus { border-color: var(--primary) !important; box-shadow: 0 0 0 3px rgba(200,64,10,0.1); outline:none; }
        .pp-sort:focus   { border-color: var(--primary) !important; outline:none; }
        .pp-mobile-toggle:hover { background: var(--accent) !important; }
        .pp-chip-btn { cursor: pointer; background: rgba(200,64,10,0.09); border: 1px solid rgba(200,64,10,0.2); }
        .pp-chip-btn:hover { background: rgba(200,64,10,0.16) !important; }
        .pp-clear-icon-btn { cursor: pointer; }
        .pp-clear-icon-btn:hover { background: rgba(239,68,68,0.14) !important; }

        /* Accessible focus rings everywhere */
        a:focus-visible, button:focus-visible, input:focus-visible, select:focus-visible, span[role="button"]:focus-visible {
          outline: 2px solid var(--primary) !important;
          outline-offset: 2px;
        }

        /* Signature: animated underline beneath the page title */
        .pp-title-underline {
          position: absolute; left: 0; bottom: -6px;
          height: 3px; width: 46px; border-radius: 2px;
          background: var(--secondary);
          transform-origin: left center;
          animation: pp-underline-grow 0.6s cubic-bezier(0.4,0,0.2,1) 0.15s both;
        }
        @keyframes pp-underline-grow {
          from { transform: scaleX(0); opacity: 0; }
          to   { transform: scaleX(1); opacity: 1; }
        }
        .pp-fire-icon { animation: pp-flicker 2.4s ease-in-out infinite; }
        @keyframes pp-flicker {
          0%, 100% { transform: scale(1); opacity: 1; }
          50%      { transform: scale(1.12); opacity: 0.82; }
        }

        /* Active-count badge pop */
        .pp-count-badge { animation: pp-pop 0.28s cubic-bezier(0.34,1.56,0.64,1); }
        @keyframes pp-pop {
          0%   { transform: scale(0.6); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }

        /* Skeleton shimmer */
        .pp-skel {
          background: linear-gradient(90deg, var(--border) 25%, rgba(0,0,0,0.04) 37%, var(--border) 63%);
          background-size: 400% 100%;
          animation: pp-shimmer 1.4s ease infinite;
        }
        @keyframes pp-shimmer {
          0%   { background-position: 100% 50%; }
          100% { background-position: 0 50%; }
        }

        @media (prefers-reduced-motion: reduce) {
          .pp-title-underline, .pp-fire-icon, .pp-count-badge, .pp-skel, .pp-drawer, .pp-drawer-backdrop {
            animation: none !important;
            transition: none !important;
          }
        }

        /* ── Mobile / Tablet drawer (now covers phones AND tablets — the
           persistent sidebar only kicks in at lg/992px and up) ── */
        .pp-drawer-backdrop {
          display: none;
          position: fixed; inset: 0;
          background: rgba(0,0,0,0.45);
          z-index: 1040;
          opacity: 0;
          transition: opacity 0.3s ease;
        }
        .pp-drawer-backdrop.open {
          display: block;
          opacity: 1;
        }
        .pp-drawer {
          position: fixed;
          top: 0; left: 0;
          height: 100%;
          width: min(320px, 85vw);
          background: #fff;
          z-index: 1050;
          transform: translateX(-100%);
          transition: transform 0.32s cubic-bezier(0.4,0,0.2,1);
          overflow-y: auto;
          padding: 0 0 32px;
          box-shadow: 4px 0 24px rgba(0,0,0,0.18);
        }
        .pp-drawer.open {
          transform: translateX(0);
        }
        .pp-drawer-header {
          position: sticky; top: 0; z-index: 2;
          display: flex; align-items: center; justify-content: space-between;
          padding: 16px 18px;
          background: linear-gradient(135deg, var(--accent) 0%, #2d2d4e 100%);
        }
        .pp-drawer-close {
          background: rgba(255,255,255,0.15);
          border: none; cursor: pointer;
          color: #fff; border-radius: 50%;
          width: 32px; height: 32px;
          display: flex; align-items: center; justify-content: center;
          font-size: 0.9rem;
          transition: background 0.2s;
        }
        .pp-drawer-close:hover { background: rgba(255,255,255,0.3); }
        .pp-drawer-body { padding: 18px 16px 0; }

        /* ── Toolbar: search / sort / city-only control group ──
           Default (laptop, ≥992px): one row, natural widths.
           Tablet (576–991px): still one wrapping row, slightly
           narrower select. Phone (<576px): every control goes
           full-width and stacks, so nothing gets clipped. */
        .pp-toolbar {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          align-items: center;
          margin-bottom: 20px;
        }
        .pp-search-wrap { flex: 1 1 240px; min-width: 180px; }
        .pp-sort-wrap select { min-width: 200px; }
        .pp-city-btn { flex-shrink: 0; }

        @media (max-width: 991.98px) {
          .pp-sort-wrap select { min-width: 170px; }
        }

        @media (max-width: 575.98px) {
          .pp-toolbar { flex-direction: column; align-items: stretch; }
          .pp-mobile-toggle { width: 100%; justify-content: center; }
          .pp-search-wrap { width: 100% !important; flex: 1 1 auto !important; }
          .pp-sort-wrap { width: 100%; }
          .pp-sort-wrap select { width: 100%; min-width: 0 !important; }
          .pp-city-btn { width: 100%; justify-content: center !important; }
          /* Header dish-count badge: hidden on phones, still shown on tablet+ */
          .pp-dish-badge-text { display: none; }
        }
      `}</style>

      <NotLoggedInModal
        visible={loginModal.visible}
        message={loginModal.message}
        navigate={navigate}
        onClose={() => setLoginModal({ visible: false, message: "" })}
      />

      <ProductPageHeader resultCount={visibleData.length} />

      <div
        style={{
          background: "var(--light)",
          minHeight: "100vh",
          padding: "clamp(20px, 5vw, 32px) 0 clamp(48px, 10vw, 80px)",
        }}
      >
        <div className="container-xxl">
          <div className="row g-4">
            {/* ── Persistent sidebar: laptop and up only (≥992px) ── */}
            <div className="col-lg-3 col-xl-2 d-none d-lg-block">
              <div style={{ position: "sticky", top: 90 }}>
                {/* Sidebar header */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 14,
                  }}
                >
                  <div
                    style={{
                      fontFamily: "'Playfair Display', serif",
                      fontWeight: 800,
                      fontSize: "1rem",
                      color: C.dark,
                      display: "flex",
                      alignItems: "center",
                      gap: 7,
                    }}
                  >
                    <i
                      className="fa fa-sliders-h"
                      style={{ color: C.primary, fontSize: "0.9rem" }}
                    ></i>
                    Filters
                  </div>
                  {activeCount > 0 && (
                    <span
                      className="pp-count-badge"
                      style={{
                        background: C.primary,
                        color: "#fff",
                        borderRadius: 50,
                        fontSize: "0.68rem",
                        fontWeight: 800,
                        padding: "2px 8px",
                      }}
                    >
                      {activeCount}
                    </span>
                  )}
                </div>
                <Filters />
              </div>
            </div>

            {/* ── Main Content: full width on phone/tablet, else shares row with sidebar ── */}
            <div className="col-lg-9 col-xl-10">
              {/* ── Toolbar ── */}
              <div className="pp-toolbar">
                {/* Filter drawer toggle — phones AND tablets (<992px) */}
                <button
                  className="d-lg-none pp-mobile-toggle"
                  onClick={() => setMobileOpen((o) => !o)}
                  aria-label="Open filters"
                  aria-expanded={mobileOpen}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                    padding: "10px 18px",
                    borderRadius: 50,
                    border: "none",
                    background: C.primary,
                    color: "#fff",
                    fontWeight: 700,
                    fontSize: "0.85rem",
                    cursor: "pointer",
                    transition: C.transition,
                    position: "relative",
                  }}
                >
                  <i
                    className="fa fa-sliders-h"
                    style={{ fontSize: "0.82rem" }}
                  ></i>
                  Filters
                  {activeCount > 0 && (
                    <span
                      className="pp-count-badge"
                      style={{
                        background: "#fff",
                        color: C.primary,
                        borderRadius: 50,
                        fontSize: "0.65rem",
                        fontWeight: 900,
                        padding: "1px 6px",
                      }}
                    >
                      {activeCount}
                    </span>
                  )}
                </button>

                {/* Search */}
                <div
                  className="pp-search-wrap"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    border: `1.5px solid var(--border)`,
                    borderRadius: 50,
                    overflow: "hidden",
                    background: "#fff",
                    boxShadow: "var(--shadow-sm)",
                  }}
                >
                  <input
                    type="search"
                    placeholder="Search dishes, categories, restaurants…"
                    value={search}
                    aria-label="Search dishes, categories, restaurants"
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === "Enter" &&
                      applyFilters(mc, sc, rn, min, max, search)
                    }
                    className="pp-search"
                    style={{
                      flex: 1,
                      minWidth: 0,
                      padding: "10px 6px 10px 18px",
                      border: "none",
                      background: "transparent",
                      fontSize: "0.88rem",
                      color: C.dark,
                      fontFamily: "DM Sans, sans-serif",
                    }}
                  />
                  {search && (
                    <button
                      onClick={clearSearch}
                      aria-label="Clear search"
                      style={{
                        border: "none",
                        background: "transparent",
                        color: C.gray,
                        cursor: "pointer",
                        padding: "6px 8px",
                        display: "flex",
                        alignItems: "center",
                        fontSize: "0.8rem",
                      }}
                    >
                      <i className="fa fa-times"></i>
                    </button>
                  )}
                  <button
                    onClick={() => applyFilters(mc, sc, rn, min, max, search)}
                    aria-label="Search"
                    style={{
                      padding: "10px 18px",
                      border: "none",
                      background: C.primary,
                      color: "#fff",
                      cursor: "pointer",
                      transition: C.transition,
                      display: "flex",
                      alignItems: "center",
                      fontSize: "0.85rem",
                      flexShrink: 0,
                    }}
                  >
                    <i className="fa fa-search"></i>
                  </button>
                </div>

                {/* Sort — single control, drives both dish order and
                    restaurant-section order */}
                <div
                  className="pp-sort-wrap"
                  style={{ position: "relative", flexShrink: 0 }}
                >
                  <i
                    className="fa fa-sort-amount-down"
                    style={{
                      position: "absolute",
                      left: 14,
                      top: "50%",
                      transform: "translateY(-50%)",
                      color: C.primary,
                      fontSize: "0.8rem",
                      pointerEvents: "none",
                      zIndex: 1,
                    }}
                  ></i>
                  <select
                    value={sortOption}
                    onChange={(e) => setSortOption(e.target.value)}
                    className="pp-sort"
                    aria-label="Sort"
                    style={{
                      padding: "10px 14px 10px 36px",
                      borderRadius: 50,
                      border: `1.5px solid var(--border)`,
                      background: "#fff",
                      fontSize: "0.85rem",
                      color: C.dark,
                      fontFamily: "DM Sans, sans-serif",
                      cursor: "pointer",
                      boxShadow: "var(--shadow-sm)",
                      appearance: "none",
                    }}
                  >
                    {combinedSortOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* My City Only toggle — on by default; user can switch it off */}
                <button
                  type="button"
                  className="pp-city-btn"
                  onClick={() => setCityOnly((v) => !v)}
                  disabled={!userCity}
                  aria-pressed={cityOnly}
                  title={!userCity ? "Detecting your city…" : undefined}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 7,
                    padding: "10px 16px",
                    borderRadius: 50,
                    border: `1.5px solid ${cityOnly ? C.primary : "var(--border)"}`,
                    background: cityOnly ? C.primary : "#fff",
                    color: cityOnly ? "#fff" : C.dark,
                    fontWeight: 700,
                    fontSize: "0.85rem",
                    cursor: userCity ? "pointer" : "not-allowed",
                    opacity: userCity ? 1 : 0.6,
                    transition: C.transition,
                    boxShadow: "var(--shadow-sm)",
                    whiteSpace: "nowrap",
                  }}
                >
                  <i
                    className="fa fa-location-dot"
                    style={{ fontSize: "0.8rem" }}
                  ></i>
                  {userCity ? `Only ${userCity}` : "My City Only"}
                </button>
              </div>

              {/* ── Active filter chips row ── */}
              {hasActiveFilters && (
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 16,
                  }}
                >
                  {/* Category chip */}
                  {mc !== "All" && (
                    <Link
                      to={`/resturentProduct?mc=All&sc=${sc}&rn=${rn}`}
                      style={chipStyle}
                    >
                      <i
                        className="fa fa-layer-group"
                        style={{ fontSize: "0.7rem" }}
                      ></i>
                      {mc}
                      <i
                        className="fa fa-times"
                        style={{ fontSize: "0.65rem", opacity: 0.7 }}
                      ></i>
                    </Link>
                  )}

                  {/* Subcategory chip */}
                  {sc !== "All" && (
                    <Link
                      to={`/resturentProduct?mc=${mc}&sc=All&rn=${rn}`}
                      style={chipStyle}
                    >
                      <i
                        className="fa fa-list"
                        style={{ fontSize: "0.7rem" }}
                      ></i>
                      {sc}
                      <i
                        className="fa fa-times"
                        style={{ fontSize: "0.65rem", opacity: 0.7 }}
                      ></i>
                    </Link>
                  )}

                  {/* Restaurant chip */}
                  {rn !== "All" && (
                    <Link
                      to={`/resturentProduct?mc=${mc}&sc=${sc}&rn=All`}
                      style={chipStyle}
                    >
                      <i
                        className="fa fa-store"
                        style={{ fontSize: "0.7rem" }}
                      ></i>
                      {rn}
                      <i
                        className="fa fa-times"
                        style={{ fontSize: "0.65rem", opacity: 0.7 }}
                      ></i>
                    </Link>
                  )}

                  {/* City-only chip */}
                  {cityOnly && (
                    <span
                      className="pp-chip-btn"
                      role="button"
                      tabIndex={0}
                      onClick={() => setCityOnly(false)}
                      onKeyDown={(e) =>
                        (e.key === "Enter" || e.key === " ") &&
                        setCityOnly(false)
                      }
                      style={{ ...chipStyle, cursor: "pointer" }}
                    >
                      <i
                        className="fa fa-location-dot"
                        style={{ fontSize: "0.7rem" }}
                      ></i>
                      {userCity || "My City"}
                      <i
                        className="fa fa-times"
                        style={{ fontSize: "0.65rem", opacity: 0.7 }}
                      ></i>
                    </span>
                  )}

                  {/* ── Search keyword chip ── */}
                  {search && (
                    <span
                      className="pp-chip-btn"
                      role="button"
                      tabIndex={0}
                      onClick={clearSearch}
                      onKeyDown={(e) =>
                        (e.key === "Enter" || e.key === " ") && clearSearch()
                      }
                      style={{
                        ...chipStyle,
                        cursor: "pointer",
                      }}
                    >
                      <i
                        className="fa fa-search"
                        style={{ fontSize: "0.7rem" }}
                      ></i>
                      "{search}"
                      <i
                        className="fa fa-times"
                        style={{ fontSize: "0.65rem", opacity: 0.7 }}
                      ></i>
                    </span>
                  )}

                  {/* Clear all — inline, next to the chips */}
                  {(activeCount > 0 || search) && (
                    <Link
                      to="/resturentProduct"
                      onClick={clearAll}
                      className="pp-clear-icon-btn"
                      aria-label="Clear all filters"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 5,
                        padding: "5px 10px",
                        borderRadius: 50,
                        color: C.gray,
                        fontSize: "0.76rem",
                        fontWeight: 600,
                        textDecoration: "none",
                        transition: C.transition,
                      }}
                    >
                      <i
                        className="fa fa-times-circle"
                        style={{ fontSize: "0.72rem" }}
                      ></i>
                      Clear all
                    </Link>
                  )}
                </div>
              )}

              {/* Result count */}
              <div
                style={{
                  fontSize: "0.82rem",
                  color: C.gray,
                  marginBottom: 16,
                  fontWeight: 500,
                }}
              >
                <i
                  className="fa fa-fire me-1"
                  style={{ color: C.primary, fontSize: "0.78rem" }}
                ></i>
                Showing{" "}
                <strong style={{ color: C.dark }}>{visibleData.length}</strong>{" "}
                dish{visibleData.length !== 1 ? "es" : ""}
                {mc !== "All" ? ` in "${mc}"` : ""}
                {cityOnly && userCity ? ` in ${userCity}` : ""}
              </div>

              {/* Phone / Tablet — Drawer + Backdrop (covers <992px now) */}
              <div
                className={`pp-drawer-backdrop d-lg-none${mobileOpen ? " open" : ""}`}
                onClick={() => setMobileOpen(false)}
              />
              <div
                className={`pp-drawer d-lg-none${mobileOpen ? " open" : ""}`}
              >
                <div className="pp-drawer-header">
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 8 }}
                  >
                    <i
                      className="fa fa-sliders-h"
                      style={{ color: "var(--secondary)", fontSize: "0.9rem" }}
                    ></i>
                    <span
                      style={{
                        fontFamily: "'Playfair Display',serif",
                        fontWeight: 800,
                        fontSize: "1rem",
                        color: "#fff",
                      }}
                    >
                      Filters
                    </span>
                    {activeCount > 0 && (
                      <span
                        className="pp-count-badge"
                        style={{
                          background: "var(--primary)",
                          color: "#fff",
                          borderRadius: 50,
                          fontSize: "0.65rem",
                          fontWeight: 900,
                          padding: "2px 7px",
                        }}
                      >
                        {activeCount}
                      </span>
                    )}
                  </div>
                  <button
                    className="pp-drawer-close"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close filters"
                  >
                    <i className="fa fa-times"></i>
                  </button>
                </div>
                <div className="pp-drawer-body">
                  <Filters />
                </div>
              </div>

              {/*
                Restaurant-grouped sliders — replaces the flat product grid.
                Uses `visibleData`, which is the sorted + filtered dish
                list further narrowed by the "My City Only" toggle when
                enabled (on by default).
              */}
              {isLoading ? (
                <LoadingSkeleton />
              ) : visibleData.length === 0 ? (
                <EmptyState
                  onClear={cityOnly ? () => setCityOnly(false) : clearAll}
                />
              ) : (
                <RestaurantMenuSlider
                  data={visibleData}
                  restaurantOrder={resturentOrder}
                  restaurantStatusMap={restaurantStatusMap}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
