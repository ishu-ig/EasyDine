import React, { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";

/*
 * RestaurantMenuSlider
 * ────────────────────
 * Groups a flat product list by restaurant and renders one horizontally
 * scrollable "row" per restaurant — the layout you see on Zomato/Swiggy
 * home feeds ("Top picks from Restaurant X →").
 *
 * Usage (full listing page, paginated):
 *   <RestaurantMenuSlider data={ProductStateData} restaurantOrder={order} restaurantStatusMap={statusMap} />
 *
 * Usage (homepage teaser, capped, no pagination):
 *   <RestaurantMenuSlider data={ProductStateData} maxRestaurants={3} />
 *
 * Expects each product to look like the shape used elsewhere in this app:
 *   { _id, name, pic, discount, variants: [{ name, price, finalPrice, available }], resturent: { _id, name, isOpen } }
 *
 * Restaurants are ordered by however they first appear in `data`, unless
 * `restaurantOrder` (array of restaurant _ids) is supplied.
 *
 * Closed restaurants are still shown, but the whole row is visually
 * disabled and every card / "Full Menu" link inside it is non-interactive.
 * Each card also carries its own "Closed" overlay badge (matching the
 * treatment used by <Products>), so a card still reads as closed even
 * if it's glanced at outside the context of its row header.
 *
 * IMPORTANT: this relies on `product.resturent` being the *populated*
 * restaurant object (with `isOpen` on it), not a bare ObjectId string.
 * If the backend product endpoint doesn't populate `resturent`, every
 * restaurant here silently defaults to "open" — see isRestaurantOpen().
 */

const CARD_WIDTH = 208;
const ROWS_PER_PAGE = 4;

/*
 * Product schema stores price per-variant (Half / Full), each with its
 * own price / finalPrice / available flag, rather than flat basePrice /
 * finalPrice fields on the product. Default display price = Half's
 * price if Half exists and is available, else Full's price.
 */
function getDefaultVariant(product) {
  if (!product?.variants?.length) return null;
  const half = product.variants.find(v => v.name === "Half");
  const full = product.variants.find(v => v.name === "Full");
  if (half && half.available) return half;
  if (full && full.available) return full;
  return half || full || product.variants[0] || null;
}

function resolveImageUrl(pic) {
  if (!pic) return "/img/noimage.jpg";
  if (/^https?:\/\//i.test(pic)) return pic;
  return `${process.env.REACT_APP_BACKEND_SERVER}/${pic}`;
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
  const flags = [r.status, r.isOpen, r.isopen].filter(
    (v) => v !== undefined && v !== null,
  );
  if (flags.length === 0) return true; // no flag set on this record → assume open
  return flags.every((v) => v !== false);
}

/*
 * `explicitOrder` is an optional array of restaurant _ids (e.g. from a
 * "sort restaurants by rating/price/nearest" control) — when provided,
 * group order follows it exactly instead of falling back to "order
 * restaurants first appear in `products`". Any restaurant present in the
 * data but missing from explicitOrder (edge case — e.g. state not loaded
 * yet) is appended at the end, in its original first-appearance order,
 * so nothing silently vanishes.
 *
 * `statusMap` is an optional { [restaurantId]: boolean } lookup — pass
 * this whenever it's available. `product.resturent` as populated by the
 * product API often only carries `{ _id, name }` and NOT `status` /
 * `isOpen`, so relying on it alone silently treats every restaurant as
 * open. `statusMap` should be built from the full restaurant records
 * (e.g. Redux `ResturentStateData`, which does carry those fields) and
 * takes priority; `product.resturent`'s own fields are only used as a
 * fallback when a restaurant's id isn't present in the map.
 */
function groupByRestaurant(products, explicitOrder, statusMap) {
  const order = [];
  const groups = new Map();

  for (const p of products) {
    if (p.active === false) continue;
    const rid = p.resturent?._id || p.resturent;
    const rname = p.resturent?.name || "Restaurant";
    const rOpen =
      statusMap && Object.prototype.hasOwnProperty.call(statusMap, rid)
        ? statusMap[rid]
        : isRestaurantOpen(p.resturent);
    if (!rid) continue;

    if (!groups.has(rid)) {
      groups.set(rid, { id: rid, name: rname, isOpen: rOpen, products: [] });
      order.push(rid);
    }
    groups.get(rid).products.push(p);
  }

  if (!explicitOrder || explicitOrder.length === 0) {
    return order.map((id) => groups.get(id));
  }

  const rank = new Map(explicitOrder.map((id, i) => [String(id), i]));
  const sortedIds = [...order].sort((a, b) => {
    const ra = rank.has(String(a)) ? rank.get(String(a)) : Infinity;
    const rb = rank.has(String(b)) ? rank.get(String(b)) : Infinity;
    return ra - rb;
  });

  return sortedIds.map((id) => groups.get(id));
}

/* ─── One product card inside a slider row ─────────────────────────── */
function SliderCard({ item, disabled }) {
  const [hovered, setHovered] = useState(false);
  const variant = getDefaultVariant(item);
  const finalPrice = variant?.finalPrice ?? 0;
  const basePrice = variant?.price ?? 0;

  return (
    <Link
      to={disabled ? "#" : `/product/${item._id}`}
      onClick={(e) => disabled && e.preventDefault()}
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled}
      onMouseEnter={() => !disabled && setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        flex: `0 0 ${CARD_WIDTH}px`,
        scrollSnapAlign: "start",
        background: "#fff",
        borderRadius: "var(--radius-sm)",
        border: "1px solid var(--border)",
        boxShadow: hovered ? "var(--shadow-md)" : "var(--shadow-sm)",
        transform: hovered ? "translateY(-4px)" : "none",
        transition: "transform 0.25s ease, box-shadow 0.25s ease",
        textDecoration: "none",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        opacity: disabled ? 0.55 : 1,
        filter: disabled ? "grayscale(0.6)" : "none",
        pointerEvents: disabled ? "none" : "auto",
        cursor: disabled ? "not-allowed" : "pointer",
      }}
    >
      <div style={{ position: "relative", height: 130, overflow: "hidden" }}>
        <img
          src={resolveImageUrl(item.pic)}
          alt={item.name}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: hovered ? "scale(1.06)" : "scale(1)",
            transition: "transform 0.4s ease",
          }}
        />
        {item.discount > 0 && !disabled && (
          <span
            style={{
              position: "absolute",
              top: 8,
              left: 8,
              background: "linear-gradient(135deg, var(--primary), var(--secondary))",
              color: "#fff",
              fontSize: "0.66rem",
              fontWeight: 800,
              letterSpacing: "0.03em",
              padding: "3px 9px",
              borderRadius: 50,
            }}
          >
            {item.discount}% OFF
          </span>
        )}

        {/* Closed overlay — matches <Products> card treatment, so a
            single card reads as closed on its own, independent of the
            row header's badge. */}
        {disabled && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "rgba(10,5,3,0.38)",
            }}
          >
            <span
              style={{
                background: "rgba(239,68,68,0.92)",
                color: "#fff",
                fontSize: "0.68rem",
                fontWeight: 800,
                letterSpacing: "0.05em",
                textTransform: "uppercase",
                padding: "4px 12px",
                borderRadius: 50,
                boxShadow: "0 4px 14px rgba(0,0,0,0.25)",
              }}
            >
              Closed
            </span>
          </div>
        )}
      </div>

      <div style={{ padding: "10px 12px 12px", flex: 1, display: "flex", flexDirection: "column" }}>
        <span
          style={{
            fontFamily: "'Playfair Display', serif",
            fontWeight: 700,
            fontSize: "0.86rem",
            color: "var(--dark)",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            marginBottom: 4,
          }}
        >
          {item.name}
        </span>
        <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: "auto" }}>
          <span style={{ color: "var(--primary)", fontWeight: 700, fontSize: "0.92rem" }}>
            ₹{finalPrice}
          </span>
          {basePrice !== finalPrice && (
            <span style={{ color: "var(--gray)", textDecoration: "line-through", fontSize: "0.74rem" }}>
              ₹{basePrice}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

/* ─── One restaurant's row: header + scrollable slider ─────────────── */
function RestaurantRow({ restaurant }) {
  const isClosed = restaurant.isOpen === false;
  const scrollerRef = useRef(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  function updateEdges() {
    const el = scrollerRef.current;
    if (!el) return;
    setAtStart(el.scrollLeft <= 4);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
  }

  function scrollBy(direction) {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * (CARD_WIDTH * 2 + 24), behavior: "smooth" });
  }

  const arrowBtn = (side, disabled) => ({
    position: "absolute",
    top: "42%",
    [side]: -4,
    transform: "translateY(-50%)",
    width: 34,
    height: 34,
    borderRadius: "50%",
    border: "1px solid var(--border)",
    background: "#fff",
    boxShadow: "var(--shadow-md)",
    display: disabled ? "none" : "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    color: "var(--primary)",
    fontSize: "0.8rem",
    zIndex: 2,
    transition: "background 0.2s, transform 0.2s",
  });

  return (
    <div style={{ marginBottom: 40, opacity: isClosed ? 0.85 : 1 }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          marginBottom: 14,
          paddingBottom: 10,
          borderBottom: "1px solid var(--border)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: "var(--radius-sm)",
              background: "rgba(200,64,10,0.09)",
              border: "1px solid rgba(200,64,10,0.2)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <i className="fa fa-store" style={{ color: "var(--primary)", fontSize: "0.85rem" }} />
          </div>
          <h3
            style={{
              fontFamily: "'Playfair Display', serif",
              fontWeight: 800,
              fontSize: "1.25rem",
              color: "var(--dark)",
              margin: 0,
            }}
          >
            {restaurant.name}
          </h3>

          {/* Open/Closed status badge — always shown, not just when closed,
              so a row's state is visible at a glance either way. */}
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              padding: "3px 10px",
              borderRadius: 50,
              background: isClosed ? "rgba(239,68,68,0.1)" : "rgba(22,163,74,0.1)",
              border: isClosed
                ? "1px solid rgba(239,68,68,0.3)"
                : "1px solid rgba(22,163,74,0.3)",
              color: isClosed ? "#ef4444" : "#16a34a",
              fontSize: "0.7rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.04em",
            }}
          >
            <i
              className={`fa ${isClosed ? "fa-clock" : "fa-circle-check"}`}
              style={{ fontSize: "0.65rem" }}
            />
            {isClosed ? "Closed" : "Open"}
          </span>

          {/* <span style={{ fontSize: "0.78rem", color: "var(--gray)" }}>
            {restaurant.products.length} dish{restaurant.products.length !== 1 ? "es" : ""}
          </span> */}
        </div>

        {/* Goes to the single-restaurant menu page (/resturentProduct/product),
            not the general /product listing — this restaurant's own filtered
            view, scoped by the rn query param. Disabled when the restaurant
            is closed. */}
        <Link
          to={isClosed ? "#" : `/resturentProduct/product?rn=${encodeURIComponent(restaurant.name)}`}
          onClick={(e) => isClosed && e.preventDefault()}
          aria-disabled={isClosed}
          tabIndex={isClosed ? -1 : 0}
          style={{
            fontSize: "0.82rem",
            fontWeight: 700,
            color: "var(--primary)",
            textDecoration: "none",
            whiteSpace: "nowrap",
            display: "flex",
            alignItems: "center",
            gap: 5,
            opacity: isClosed ? 0.5 : 1,
            pointerEvents: isClosed ? "none" : "auto",
            cursor: isClosed ? "not-allowed" : "pointer",
          }}
        >
          Full Menu <i className="fa fa-arrow-right" style={{ fontSize: "0.7rem" }} />
        </Link>
      </div>

      {/* Slider */}
      <div style={{ position: "relative" }}>
        <button
          className="d-none d-md-flex rms-arrow"
          style={arrowBtn("left", atStart)}
          onClick={() => scrollBy(-1)}
          aria-label="Scroll left"
        >
          <i className="fa fa-chevron-left" />
        </button>

        <div
          ref={scrollerRef}
          onScroll={updateEdges}
          style={{
            display: "flex",
            gap: 16,
            overflowX: "auto",
            scrollSnapType: "x mandatory",
            paddingBottom: 4,
            scrollbarWidth: "none",
          }}
          className="rms-scroller"
        >
          {restaurant.products.map((item) => (
            <SliderCard key={item._id} item={item} disabled={isClosed} />
          ))}
        </div>

        <button
          className="d-none d-md-flex rms-arrow"
          style={arrowBtn("right", atEnd)}
          onClick={() => scrollBy(1)}
          aria-label="Scroll right"
        >
          <i className="fa fa-chevron-right" />
        </button>
      </div>
    </div>
  );
}

/* ─── Main export ────────────────────────────────────────────────────── */
export default function ResturentMenuSlider({
  data = [],
  restaurantOrder = [],
  restaurantStatusMap,               // optional { [restaurantId]: boolean }, built from full restaurant records — see groupByRestaurant() doc comment
  maxRestaurants,                    // when set: hard-caps rows shown, disables "Load More"
  viewAllTo = "/resturentProduct",   // where the "View All" CTA links (teaser mode only)
}) {
  const isLimited = typeof maxRestaurants === "number";
  const [rowsToShow, setRowsToShow] = useState(isLimited ? maxRestaurants : ROWS_PER_PAGE);
  const [loadingMore, setLoadingMore] = useState(false);

  const restaurants = useMemo(
    () => groupByRestaurant(data, restaurantOrder, restaurantStatusMap),
    [data, restaurantOrder, restaurantStatusMap]
  );

  const visibleRestaurants = restaurants.slice(0, isLimited ? maxRestaurants : rowsToShow);
  const remaining = restaurants.length - visibleRestaurants.length;

  function loadMore() {
    setLoadingMore(true);
    setTimeout(() => {
      setRowsToShow((prev) => prev + ROWS_PER_PAGE);
      setLoadingMore(false);
    }, 600);
  }

  return (
    <div style={{ padding: "56px 0", background: "var(--light)" }}>
      <style>{`
        .rms-scroller::-webkit-scrollbar { display: none; }
        .rms-arrow:hover { background: var(--primary) !important; color: #fff !important; }
        @keyframes rms-spin { to { transform: rotate(360deg); } }
      `}</style>
      <div className="container-xxl">
        <div
          style={{
            marginBottom: 28,
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <p
              style={{
                fontSize: "0.78rem",
                fontWeight: 700,
                letterSpacing: "0.14em",
                color: "var(--primary)",
                textTransform: "uppercase",
                marginBottom: 8,
              }}
            >
              Order By Restaurant
            </p>
            <h2
              style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: "clamp(1.8rem, 3.5vw, 2.6rem)",
                fontWeight: 900,
                color: "var(--dark)",
                margin: 0,
              }}
            >
              Menus Near You
            </h2>
          </div>

          {/* Only shown in "teaser" mode (maxRestaurants set) */}
          {isLimited && restaurants.length > 0 && (
            <Link
              to={viewAllTo}
              style={{
                fontSize: "0.85rem",
                fontWeight: 700,
                color: "var(--primary)",
                textDecoration: "none",
                display: "flex",
                alignItems: "center",
                gap: 6,
                whiteSpace: "nowrap",
              }}
            >
              View All Restaurants <i className="fa fa-arrow-right" style={{ fontSize: "0.75rem" }} />
            </Link>
          )}
        </div>

        {restaurants.length > 0 ? (
          <>
            {visibleRestaurants.map((r) => (
              <RestaurantRow key={r.id} restaurant={r} />
            ))}

            {/* "Load More" pagination only applies when NOT in capped/teaser mode */}
            {!isLimited && remaining > 0 && (
              <div style={{ textAlign: "center", marginTop: 24 }}>
                <button
                  onClick={loadMore}
                  disabled={loadingMore}
                  style={{
                    background: loadingMore ? "var(--gray)" : "var(--primary)",
                    color: "#fff",
                    border: "none",
                    borderRadius: 50,
                    padding: "14px 40px",
                    fontWeight: 700,
                    fontSize: "0.9rem",
                    letterSpacing: "0.04em",
                    fontFamily: "'DM Sans', sans-serif",
                    cursor: loadingMore ? "not-allowed" : "pointer",
                    transition: "all 0.3s ease",
                    boxShadow: "0 8px 20px rgba(200,64,10,0.25)",
                  }}
                  onMouseEnter={(e) =>
                    !loadingMore && (e.currentTarget.style.background = "var(--accent)")
                  }
                  onMouseLeave={(e) =>
                    !loadingMore && (e.currentTarget.style.background = "var(--primary)")
                  }
                >
                  {loadingMore ? (
                    <>
                      <span
                        style={{
                          display: "inline-block",
                          width: 14,
                          height: 14,
                          border: "2px solid rgba(255,255,255,0.35)",
                          borderTopColor: "#fff",
                          borderRadius: "50%",
                          marginRight: 8,
                          verticalAlign: "middle",
                          animation: "rms-spin 0.7s linear infinite",
                        }}
                      />
                      Loading...
                    </>
                  ) : (
                    `Show More Restaurants (${remaining} left) →`
                  )}
                </button>
              </div>
            )}
          </>
        ) : (
          <div style={{ textAlign: "center", padding: "48px 0" }}>
            <div style={{ fontSize: "2.5rem", marginBottom: 12 }}>🍽️</div>
            <p style={{ color: "var(--gray)" }}>No restaurants to show yet</p>
          </div>
        )}
      </div>
    </div>
  );
}