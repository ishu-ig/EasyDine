import React, { useEffect, useMemo, useState } from "react";
import Products from "../Components/Products";
import { getProduct } from "../Redux/ActionCreators/ProductActionCreators";
import { getMaincategory } from "../Redux/ActionCreators/MaincategoryActionCreators";
import { getSubcategory } from "../Redux/ActionCreators/SubcategoryActionCreators";
import { getResturent } from "../Redux/ActionCreators/ResturentActionCreators";
import { useDispatch, useSelector } from "react-redux";
import { Link, useSearchParams } from "react-router-dom";

/*
 * Product schema stores price per-variant (Half / Full), each with its
 * own price / finalPrice / available flag, rather than flat basePrice /
 * finalPrice fields on the product. Default display & filter price =
 * Half's price if Half exists and is available, else Full's price.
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
 * would still show its dishes as orderable on the menu side. A field
 * that's simply absent (undefined/null) doesn't count against it.
 */
function isRestaurantOpen(r) {
  if (!r) return true;
  const flags = [r.status, r.isOpen, r.isOpen].filter(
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

const ROUTE = "/resturentProduct/product";

/* ─── Page header — now scoped to a single restaurant ─────── */
function RestaurantMenuHeader({ restaurantName, resultCount, isClosed }) {
  return (
    <div
      style={{
        background: `linear-gradient(135deg, var(--accent) 0%, #2d2d4e 100%)`,
        padding: "48px 0 40px",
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
                flexWrap: "wrap",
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
              <Link
                to="/resturentProduct"
                style={{
                  color: "rgba(255,255,255,0.55)",
                  textDecoration: "none",
                }}
              >
                Restaurants
              </Link>
              <i
                className="fa fa-chevron-right"
                style={{ fontSize: "0.6rem" }}
              ></i>
              <span style={{ color: "var(--secondary)", fontWeight: 600 }}>
                {restaurantName || "Menu"}
              </span>
            </div>

            {/* Title */}
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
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
                  className="fa fa-store"
                  style={{ color: "var(--secondary)", fontSize: "1.1rem" }}
                ></i>
              </div>
              <div>
                <h1
                  style={{
                    fontFamily: "'Playfair Display', serif",
                    fontWeight: 800,
                    fontSize: "1.9rem",
                    color: "#fff",
                    margin: 0,
                    letterSpacing: "-0.01em",
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  {restaurantName || "Restaurant Menu"}
                  {isClosed && (
                    <span
                      style={{
                        fontSize: "0.68rem",
                        fontWeight: 800,
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                        padding: "3px 10px",
                        borderRadius: 50,
                        background: "rgba(239,68,68,0.18)",
                        border: "1px solid rgba(239,68,68,0.4)",
                        color: "#ff9b9b",
                      }}
                    >
                      Closed
                    </span>
                  )}
                </h1>
                <p
                  style={{
                    color: "rgba(255,255,255,0.6)",
                    fontSize: "0.88rem",
                    margin: "4px 0 0",
                  }}
                >
                  {isClosed
                    ? "Currently not accepting orders"
                    : "Full menu, dish by dish"}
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
                padding: "10px 18px",
              }}
            >
              <i
                className="fa fa-fire"
                style={{ color: "var(--secondary)", fontSize: "0.85rem" }}
              ></i>
              <span
                style={{ color: "#fff", fontSize: "0.85rem", fontWeight: 600 }}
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
function FilterPill({ to, active, label }) {
  return (
    <Link
      to={to}
      style={{
        display: "block",
        padding: "8px 14px",
        fontSize: "0.82rem",
        fontWeight: active ? 700 : 500,
        color: active ? "var(--primary)" : "var(--dark)",
        background: active ? "rgba(200,64,10,0.08)" : "transparent",
        borderLeft: active
          ? "3px solid var(--primary)"
          : "3px solid transparent",
        textDecoration: "none",
        transition: "var(--transition)",
        borderRadius: "0 var(--radius-sm) var(--radius-sm) 0",
      }}
      className="pp-pill"
    >
      {label}
    </Link>
  );
}

/* ─── Empty state ──────────────────────────────────────────── */
function EmptyState({ onClear, backHref, message }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center",
        padding: "72px 24px",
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
        {message || "No dishes match those filters"}
      </h3>
      <p
        style={{
          color: C.gray,
          fontSize: "0.88rem",
          margin: "0 0 20px",
          maxWidth: 360,
        }}
      >
        Try widening your price range or clearing a filter to see more of this
        menu.
      </p>
      <Link
        to={backHref}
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
        Clear filters
      </Link>
    </div>
  );
}

/* ─── Helper: build a lookup set of category keys (id + name) that a
   single restaurant's own maincategory/subcategory arrays reference ── */
function restaurantCategoryKeySet(restaurant, field) {
  const set = new Set();
  (restaurant?.[field] || []).forEach((entry) => {
    if (!entry) return;
    if (typeof entry === "string") {
      set.add(entry); // raw ObjectId string
    } else {
      if (entry._id) set.add(String(entry._id));
      if (entry.name) set.add(entry.name);
    }
  });
  return set;
}

export default function ResturentProductShowPage({ show }) {
  const [data, setData] = useState([]);
  const [mc, setMc] = useState("All");
  const [sc, setSc] = useState("All");
  const [search, setSearch] = useState("");
  const [min, setMin] = useState(0);
  const [max, setMax] = useState(1000);
  const [mobileOpen, setMobileOpen] = useState(false);

  const [searchParams] = useSearchParams();
  const dispatch = useDispatch();

  const ProductStateData = useSelector((s) => s.ProductStateData);
  const MaincategoryStateData = useSelector((s) => s.MaincategoryStateData);
  const SubcategoryStateData = useSelector((s) => s.SubcategoryStateData);
  const ResturentStateData = useSelector((s) => s.ResturentStateData);

  const rn = searchParams.get("rn") ?? "";

  useEffect(() => {
    dispatch(getMaincategory());
    dispatch(getSubcategory());
    dispatch(getResturent());
    dispatch(getProduct());
  }, [dispatch]);

  useEffect(() => {
    const mcP = searchParams.get("mc") ?? "All";
    const scP = searchParams.get("sc") ?? "All";
    setMc(mcP);
    setSc(scP);
    if (ProductStateData.length)
      applyFilters(mcP, scP, Number(min), Number(max), search);
  }, [ProductStateData.length, searchParams, min, max, search]);

  function applyFilters(mc, sc, minP, maxP, kw = "") {
    const ch = kw.toLowerCase();
    setData(
      ProductStateData.filter(
        (p) =>
          p.active &&
          (!rn || p.resturent?.name === rn) &&
          (mc === "All" || p.maincategory?.name === mc) &&
          (sc === "All" || p.subcategory?.name === sc) &&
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

  /* Clear all filters — keeps the restaurant (rn), resets everything else */
  function clearAll() {
    setMin(0);
    setMax(1000);
    setSearch("");
  }

  const activeCount = [mc !== "All", sc !== "All"].filter(Boolean).length;

  const restaurant = useMemo(
    () => ResturentStateData.find((r) => r.name === rn),
    [ResturentStateData, rn],
  );

  // Restaurant "closed" state — drives the header badge and disables
  // ordering for every dish on this page (passed down to <Products>).
  const isClosed = restaurant ? !isRestaurantOpen(restaurant) : false;

  /* ── Category/Subcategory options scoped to THIS restaurant only ── */
  const mainCategoryKeys = useMemo(
    () => restaurantCategoryKeySet(restaurant, "maincategory"),
    [restaurant],
  );
  const subCategoryKeys = useMemo(
    () => restaurantCategoryKeySet(restaurant, "subcategory"),
    [restaurant],
  );

  const scopedMainCategories = useMemo(
    () =>
      MaincategoryStateData.filter(
        (m) =>
          mainCategoryKeys.has(String(m._id)) || mainCategoryKeys.has(m.name),
      ),
    [MaincategoryStateData, mainCategoryKeys],
  );
  const scopedSubCategories = useMemo(() => {
    const deduped = [
      ...new Map(SubcategoryStateData.map((s) => [s.name, s])),
    ].map((x) => x[1]);
    return deduped.filter(
      (s) => subCategoryKeys.has(String(s._id)) || subCategoryKeys.has(s.name),
    );
  }, [SubcategoryStateData, subCategoryKeys]);

  const baseUrl = `${ROUTE}?rn=${encodeURIComponent(rn)}`;

  /* ── Reusable filter group ── */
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
          to={`${baseUrl}&mc=${paramKey === "mc" ? "All" : mc}&sc=${paramKey === "sc" ? "All" : sc}`}
          active={current === "All"}
          label="All"
        />
        {items
          .filter((x) => x.active)
          .map((item) => (
            <FilterPill
              key={item._id}
              to={`${baseUrl}&mc=${paramKey === "mc" ? item.name : mc}&sc=${paramKey === "sc" ? item.name : sc}`}
              active={current === item.name}
              label={item.name}
            />
          ))}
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
          onClick={() => applyFilters(mc, sc, Number(min), Number(max), search)}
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
        items={scopedMainCategories}
        paramKey="mc"
      />
      <FilterGroup
        title="Subcategory"
        icon="fa-list"
        current={sc}
        items={scopedSubCategories}
        paramKey="sc"
      />
      <PriceFilter />

      {/* Clear all — keeps rn, resets everything else */}
      {activeCount > 0 && (
        <Link
          to={baseUrl}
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

  const hasActiveFilters = mc !== "All" || sc !== "All" || search;

  /* No restaurant in the URL at all — this page only makes sense scoped to one */
  if (!rn) {
    return (
      <>
        <RestaurantMenuHeader restaurantName={null} resultCount={undefined} />
        <div
          style={{
            background: "var(--light)",
            minHeight: "60vh",
            padding: "48px 0",
          }}
        >
          <div className="container-xxl">
            <EmptyState
              onClear={() => {}}
              backHref="/resturentProduct"
              message="No restaurant selected"
            />
          </div>
        </div>
      </>
    );
  }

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

        a:focus-visible, button:focus-visible, input:focus-visible, select:focus-visible, span[role="button"]:focus-visible {
          outline: 2px solid var(--primary) !important;
          outline-offset: 2px;
        }

        /* ── Mobile / Tablet drawer ── */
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

        @media (prefers-reduced-motion: reduce) {
          .pp-drawer, .pp-drawer-backdrop { transition: none !important; }
        }
      `}</style>

      <RestaurantMenuHeader
        restaurantName={rn}
        resultCount={data.length}
        isClosed={isClosed}
      />

      <div
        style={{
          background: "var(--light)",
          minHeight: "100vh",
          padding: "32px 0 80px",
        }}
      >
        <div className="container-xxl">
          <div className="row g-4">
            {/* ── Desktop Sidebar ── */}
            <div className="col-md-3 col-lg-2 d-none d-md-block">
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

            {/* ── Main Content ── */}
            <div className="col-md-9 col-lg-10">
              {/* ── Toolbar ── */}
              <div
                style={{
                  display: "flex",
                  gap: 10,
                  flexWrap: "wrap",
                  alignItems: "center",
                  marginBottom: 20,
                }}
              >
                {/* Mobile filter toggle */}
                <button
                  className="d-md-none pp-mobile-toggle"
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
                  style={{
                    display: "flex",
                    flex: "1 1 220px",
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
                    placeholder={`Search ${rn}'s menu…`}
                    value={search}
                    aria-label="Search this restaurant's dishes"
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === "Enter" &&
                      applyFilters(mc, sc, min, max, search)
                    }
                    className="pp-search"
                    style={{
                      flex: 1,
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
                      onClick={() => {
                        setSearch("");
                        applyFilters(mc, sc, Number(min), Number(max), "");
                      }}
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
                    onClick={() => applyFilters(mc, sc, min, max, search)}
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
                    }}
                  >
                    <i className="fa fa-search"></i>
                  </button>
                </div>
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
                    <Link to={`${baseUrl}&mc=All&sc=${sc}`} style={chipStyle}>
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
                    <Link to={`${baseUrl}&mc=${mc}&sc=All`} style={chipStyle}>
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

                  {/* ── Search keyword chip ── */}
                  {search && (
                    <span
                      className="pp-chip-btn"
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setSearch("");
                        applyFilters(mc, sc, Number(min), Number(max), "");
                      }}
                      onKeyDown={(e) =>
                        (e.key === "Enter" || e.key === " ") &&
                        (setSearch(""),
                        applyFilters(mc, sc, Number(min), Number(max), ""))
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

                  {/* Clear all — inline, next to the chips (keeps rn) */}
                  {(activeCount > 0 || search) && (
                    <Link
                      to={baseUrl}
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
                Showing <strong style={{ color: C.dark }}>{data.length}</strong>{" "}
                dish{data.length !== 1 ? "es" : ""}
                {mc !== "All" ? ` in "${mc}"` : ""} from{" "}
                <strong style={{ color: C.dark }}>{rn}</strong>
              </div>

              {/* Mobile / Tablet — Drawer + Backdrop */}
              <div
                className={`pp-drawer-backdrop d-md-none${mobileOpen ? " open" : ""}`}
                onClick={() => setMobileOpen(false)}
              />
              <div
                className={`pp-drawer d-md-none${mobileOpen ? " open" : ""}`}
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

              {/* Flat grid — a single restaurant's menu doesn't need restaurant
                  grouping, so this uses the same card grid as the old /product
                  page instead of the multi-restaurant slider. `disableOrdering`
                  tells <Products> to grey out cards and block Add-to-Cart when
                  this restaurant is closed. */}
              {data.length === 0 ? (
                <EmptyState onClear={clearAll} backHref={baseUrl} />
              ) : (
                <Products data={data} show="false" disableOrdering={isClosed} />
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}