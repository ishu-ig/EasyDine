import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { createWishlist, deleteWishlist } from "../Redux/ActionCreators/WishlistActionCreators";
// ⚠️ ADJUST: path above to match your actual wishlist action file location.

/*
 * Product schema stores price per-variant (Half / Full), each with its
 * own price / finalPrice / available flag — NOT flat basePrice /
 * finalPrice fields on the product itself. Reading item.finalPrice /
 * item.basePrice directly (as this component used to) renders blank
 * prices and "Save ₹NaN", because those fields don't exist on the
 * product. This falls back gracefully either way: if a product *does*
 * carry flat basePrice/finalPrice fields, those are used; otherwise the
 * default variant's price is used.
 */
function getDefaultVariant(product) {
  if (!product?.variants?.length) return null;
  const half = product.variants.find(v => v.name === "Half");
  const full = product.variants.find(v => v.name === "Full");
  if (half && half.available) return half;
  if (full && full.available) return full;
  return half || full || product.variants[0] || null;
}

function getPrices(item) {
  const variant = getDefaultVariant(item);
  const finalPrice = Number(item?.finalPrice ?? variant?.finalPrice ?? 0);
  const basePrice = Number(item?.basePrice ?? variant?.price ?? finalPrice);
  const hasDiscount =
    Number.isFinite(finalPrice) &&
    Number.isFinite(basePrice) &&
    basePrice > finalPrice;
  return {
    finalPrice: Number.isFinite(finalPrice) ? finalPrice : 0,
    basePrice: Number.isFinite(basePrice) ? basePrice : 0,
    hasDiscount,
    saveAmount: hasDiscount ? basePrice - finalPrice : 0,
  };
}

/*
 * Reads a restaurant's open/closed state. This has been named
 * inconsistently across the app: the booking/reservation pages
 * (Resturent listing, ResturentDetailPage) use a `status` boolean,
 * while this menu/product side of the app has used `isOpen`. A
 * restaurant marked closed via EITHER field must be treated as closed
 * here too — otherwise a restaurant closed from the booking side would
 * still show its dishes as orderable on the menu side. A field that's
 * simply absent (undefined/null) doesn't count against it.
 */
function isRestaurantOpen(r) {
  if (!r) return true;
  const flags = [r.status, r.isOpen].filter(
    (v) => v !== undefined && v !== null,
  );
  if (flags.length === 0) return true; // no flag set on this record → assume open
  return flags.every((v) => v !== false);
}

/*
 * Whether THIS card should be treated as unorderable:
 *  - `disableOrdering` — an explicit override some pages already compute
 *    for their whole page (e.g. ResturentProductShowPage, which already
 *    knows the single restaurant being viewed is closed).
 *  - otherwise, fall back to checking the product's own populated
 *    `resturent` field — covers pages (ProductPage, ResturentDetailPage)
 *    that render a flat/mixed list and never computed a page-level flag.
 * Note: products whose restaurant is closed are now filtered out of
 * `displayedData` entirely (see the effect below), so in practice this
 * only ever evaluates true via the explicit `disableOrdering` override.
 */
function isItemDisabled(item, disableOrdering) {
  if (disableOrdering) return true;
  return !isRestaurantOpen(item?.resturent);
}

/*
 * ⚠️ ASSUMPTION: after a successful login, the app stores the logged-in
 * user object as JSON under localStorage key "user"
 * (e.g. localStorage.setItem("user", JSON.stringify(res.data))).
 * If your login flow uses a different key, stores only a token, or
 * keeps the user in redux under a root key that isn't in the
 * combineReducers you shared, swap this function's body accordingly.
 */
function getLoggedInUser() {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/*
 * ⚠️ ASSUMPTION: WishlistStateData holds an array of wishlist entries
 * under a `.wishlist` field, and each entry looks like:
 *   { _id, product: <populated product object OR just an id>, user: <id> }
 * Adjust the two lookups below if your reducer/API shape differs
 * (e.g. state.WishlistStateData.data, or entry.productId).
 */
function findWishlistEntry(wishlist, productId) {
  if (!Array.isArray(wishlist)) return null;
  return (
    wishlist.find((entry) => {
      const entryProductId = entry?.product?._id ?? entry?.product ?? entry?.productId;
      return entryProductId === productId;
    }) || null
  );
}

export default function Products({ data, show, disableOrdering }) {
  const dispatch = useDispatch();

  // ⚠️ ADJUST: field name inside WishlistStateData if it isn't `.wishlist`.
  const wishlist = useSelector((state) => state.WishlistStateData?.wishlist) || [];

  const [user] = useState(getLoggedInUser); // read once on mount

  const [displayedData, setDisplayedData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [itemsToShow, setItemsToShow] = useState(16);

  // Products whose restaurant is closed (via `status` or `isOpen`) are
  // hidden entirely rather than shown greyed-out.
  useEffect(() => {
    const openOnly = data.filter((item) => isRestaurantOpen(item?.resturent));
    setDisplayedData(openOnly.slice(0, itemsToShow));
  }, [data, itemsToShow]);

  function loadMore() {
    setLoading(true);
    setTimeout(() => {
      setItemsToShow((prev) => prev + 16);
      setLoading(false);
    }, 800);
  }

  function handleWishlistToggle(e, item) {
    e.preventDefault();
    if (!user?._id) {
      // ⚠️ ADJUST: route to match your actual login page path.
      window.location.href = "/login";
      return;
    }

    const existing = findWishlistEntry(wishlist, item._id);
    if (existing) {
      // ⚠️ ADJUST payload if your DELETE_WISHLIST saga expects something
      // different than { _id, product } — e.g. just the wishlist entry _id.
      dispatch(deleteWishlist({ _id: existing._id, product: item._id }));
    } else {
      // ⚠️ ADJUST payload if your CREATE_WISHLIST saga expects different
      // field names — e.g. { productId } instead of { product }.
      dispatch(createWishlist({ product: item._id, user: user._id }));
    }
  }

  // Accept both boolean `true` and string "true" so callers passing
  // either show={true} or show="true" both work correctly.
  const showHeader = show === true || show === "true";

  return (
    <div style={{ padding: 'clamp(32px, 8vw, 72px) 0', background: '#FFFBF7' }}>
      <style>{`
        /*
         * ── Product card ──
         * One card definition that scales cleanly from small phones
         * (~375–450px) through tablets (768px) up to desktop, using
         * clamp() for every size-sensitive property instead of
         * separate fixed values per breakpoint. Hover lives in CSS,
         * gated to hover-capable pointers only, so a tap on a phone or
         * tablet never leaves a card "stuck" mid-hover.
         */
        .prod-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: clamp(12px, 3vw, 24px);
        }
        @media (min-width: 640px) {
          .prod-grid { grid-template-columns: repeat(3, 1fr); }
        }
        @media (min-width: 1200px) {
          .prod-grid { grid-template-columns: repeat(4, 1fr); }
        }
        .prod-card {
          background: white;
          border-radius: clamp(14px, 2vw, 20px);
          overflow: hidden;
          box-shadow: 0 2px 12px rgba(28,16,9,0.07);
          border: 1px solid rgba(200,64,10,0.08);
          transition: transform 0.3s cubic-bezier(0.4,0,0.2,1), box-shadow 0.3s ease;
          height: 100%;
          display: flex;
          flex-direction: column;
        }
        @media (hover: hover) {
          .prod-card:not(.prod-card-closed):hover {
            transform: translateY(-6px);
            box-shadow: 0 20px 50px rgba(28,16,9,0.15);
          }
          .prod-card:not(.prod-card-closed):hover .prod-card-img { transform: scale(1.07); }
          .prod-card-name:hover { color: var(--primary) !important; }
          .prod-card-cart:hover { background: var(--accent) !important; }
          .prod-card-wishlist:not(.prod-card-wishlist-active):hover { background: #f43f5e !important; color: white !important; }
          .prod-card-wishlist:not(.prod-card-wishlist-active):hover i { color: white !important; }
        }
        /* ── Closed-restaurant state: greyed out, non-interactive ── */
        .prod-card-closed {
          opacity: 0.55;
          filter: grayscale(0.6);
          cursor: not-allowed;
        }
        .prod-card-closed .prod-card-img { transition: none; }
        .prod-card-closed .prod-card-name,
        .prod-card-closed .prod-card-cart,
        .prod-card-closed .prod-card-wishlist {
          pointer-events: none;
        }
        .prod-card-closed-badge {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(10,5,3,0.38);
        }
        .prod-card-closed-badge span {
          background: rgba(239,68,68,0.92);
          color: #fff;
          font-size: clamp(0.62rem, 1.6vw, 0.74rem);
          font-weight: 800;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          padding: 5px 14px;
          border-radius: 50px;
          box-shadow: 0 4px 14px rgba(0,0,0,0.25);
        }
        .prod-card-imgwrap {
          position: relative;
          width: 100%;
          aspect-ratio: 4 / 3;
          overflow: hidden;
          flex-shrink: 0;
          background: #f2ece4;
        }
        .prod-card-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.5s ease;
        }
        .prod-card-badge {
          position: absolute;
          top: clamp(8px, 2vw, 14px);
          left: clamp(8px, 2vw, 14px);
          color: white;
          padding: 3px 10px;
          font-size: clamp(0.62rem, 1.6vw, 0.72rem);
          font-weight: 700;
          border-radius: 50px;
          letter-spacing: 0.03em;
          white-space: nowrap;
        }
        .prod-card-body {
          padding: clamp(10px, 2.4vw, 16px) clamp(12px, 2.6vw, 18px) clamp(6px, 1.4vw, 12px);
          flex: 1;
        }
        .prod-card-name {
          font-family: 'Playfair Display', serif;
          font-weight: 700;
          font-size: clamp(0.86rem, 2vw, 1rem);
          color: var(--dark);
          text-decoration: none;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          line-height: 1.32;
          margin-bottom: 8px;
          min-height: 2.64em;
          transition: color 0.2s;
        }
        .prod-card-resturent {
          font-size: clamp(0.68rem, 1.5vw, 0.78rem);
          color: var(--gray);
          margin: -4px 0 8px;
          display: -webkit-box;
          -webkit-line-clamp: 1;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .prod-card-price-row {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: clamp(5px, 1.4vw, 8px);
        }
        .prod-card-price {
          color: var(--primary);
          font-weight: 700;
          font-size: clamp(0.92rem, 2.2vw, 1.1rem);
        }
        .prod-card-basePrice {
          color: var(--gray);
          text-decoration: line-through;
          font-size: clamp(0.7rem, 1.6vw, 0.85rem);
        }
        .prod-card-save {
          margin-left: auto;
          font-size: clamp(0.6rem, 1.5vw, 0.7rem);
          font-weight: 700;
          color: #10b981;
          background: rgba(16,185,129,0.1);
          padding: 2px 8px;
          border-radius: 50px;
          white-space: nowrap;
        }
        .prod-card-actions {
          display: flex;
          border-top: 1px solid rgba(200,64,10,0.08);
        }
        .prod-card-cart,
        .prod-card-wishlist {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: clamp(3px, 1.2vw, 6px);
          padding: clamp(6px, 1.6vw, 11px) clamp(3px, 1.5vw, 10px);
          text-align: center;
          font-weight: 700;
          font-size: clamp(0.6rem, 1.6vw, 0.82rem);
          letter-spacing: 0.01em;
          text-decoration: none;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          border: none;
          background: none;
          cursor: pointer;
        }
        .prod-card-cart {
          background: var(--primary);
          color: white;
          transition: background 0.25s;
        }
        .prod-card-closed .prod-card-cart {
          background: var(--gray);
        }
        .prod-card-wishlist {
          background: #fff0f3;
          color: #f43f5e;
          transition: background 0.25s, color 0.25s;
          border-left: 1px solid rgba(200,64,10,0.08);
        }
        .prod-card-wishlist-active {
          background: #f43f5e;
          color: white;
        }
        .prod-card-wishlist-active i {
          color: white;
        }
        .prod-card-cart i,
        .prod-card-wishlist i {
          font-size: clamp(0.7rem, 1.8vw, 0.85rem);
          flex-shrink: 0;
        }
        /* Small screens: stack the two buttons instead of placing them
           side by side, so neither one gets squeezed too narrow. */
        @media (max-width: 480px) {
          .prod-card-actions { flex-direction: column; }
          .prod-card-wishlist {
            border-left: none;
            border-top: 1px solid rgba(200,64,10,0.08);
          }
          .prod-card-name { font-size: 0.78rem; min-height: 2.05em; }
          .prod-card-price { font-size: 0.85rem; }
          .prod-card-basePrice { font-size: 0.64rem; }
          .prod-card-save { font-size: 0.56rem; padding: 2px 6px; }
          .prod-card-badge { font-size: 0.58rem; padding: 2px 8px; }
        }
        .prod-empty {
          grid-column: 1 / -1;
          text-align: center;
          padding: clamp(40px, 8vw, 72px) 20px;
        }
      `}</style>
      <div className="container">

        {/* Section Header */}
        {showHeader && (
          <div className="row align-items-end mb-5">
            <div className="col-lg-6">
              <p style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.14em', color: 'var(--primary)', textTransform: 'uppercase', marginBottom: 8 }}>
                Fresh Picks
              </p>
              <h2 style={{ fontFamily: 'Playfair Display, serif', fontSize: 'clamp(1.8rem, 3.5vw, 2.6rem)', fontWeight: 900, color: 'var(--dark)', lineHeight: 1.2, margin: 0 }}>
                Our Products
              </h2>
              <p style={{ color: 'var(--gray)', marginTop: 12, marginBottom: 0, fontSize: '0.95rem' }}>
                Discover top dishes with great deals and discounts.
              </p>
            </div>
            <div className="col-lg-6 d-none d-lg-flex justify-content-end">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 40, height: 3, background: 'var(--primary)', borderRadius: 2, display: 'block' }} />
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--secondary)', display: 'block' }} />
                <span style={{ width: 60, height: 3, background: 'var(--secondary)', borderRadius: 2, display: 'block', opacity: 0.5 }} />
              </div>
            </div>
          </div>
        )}

        {/* Product Grid — CSS grid instead of Bootstrap columns: 2-up on
            phone, 3-up from 640px, 4-up from 1200px. A single lone item
            (as when a restaurant/category filter matches only one dish)
            occupies its own cell instead of stretching to fill the row,
            so it never looks like a rendering bug. */}
        <div className="prod-grid">
          {displayedData.length > 0 ? (
            displayedData.map((item, index) => {
              const { finalPrice, basePrice, hasDiscount, saveAmount } = getPrices(item);
              const closed = isItemDisabled(item, disableOrdering);
              const inWishlist = !!findWishlistEntry(wishlist, item._id);

              return (
              <div
                key={index}
                className={`prod-card${closed ? " prod-card-closed" : ""}`}
                aria-disabled={closed}
              >
                {/* Image area */}
                <div className="prod-card-imgwrap">
                  <img className="prod-card-img" src={item.pic} alt={item.name} />
                  <div
                    className="prod-card-badge"
                    style={{
                      background: item.discount > 0
                        ? 'linear-gradient(135deg, var(--primary), #E86834)'
                        : 'linear-gradient(135deg, #10b981, #059669)',
                    }}
                  >
                    {item.discount > 0 ? `${item.discount}% OFF` : '✦ New'}
                  </div>
                  {closed && (
                    <div className="prod-card-closed-badge">
                      <span>Closed</span>
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="prod-card-body">
                  <Link
                    to={closed ? "#" : `/product/${item._id}`}
                    onClick={(e) => closed && e.preventDefault()}
                    tabIndex={closed ? -1 : 0}
                    aria-disabled={closed}
                    className="prod-card-name"
                  >
                    {item.name}
                  </Link>
                  {item.resturent?.name && (
                    <p className="prod-card-resturent">
                      <i className="fa fa-store" style={{ fontSize: "0.65rem", marginRight: 4 }}></i>
                      {item.resturent.name}
                    </p>
                  )}
                  <div className="prod-card-price-row">
                    <span className="prod-card-price">₹{finalPrice}</span>
                    {hasDiscount && (
                      <span className="prod-card-basePrice">₹{basePrice}</span>
                    )}
                    {hasDiscount && (
                      <span className="prod-card-save">Save ₹{saveAmount}</span>
                    )}
                  </div>
                </div>

                {/* Action buttons */}
                <div className="prod-card-actions">
                  <Link
                    to={closed ? "#" : `/product/${item._id}`}
                    onClick={(e) => closed && e.preventDefault()}
                    tabIndex={closed ? -1 : 0}
                    aria-disabled={closed}
                    className="prod-card-cart"
                  >
                    <i className={`fa ${closed ? "fa-ban" : "fa-shopping-bag"}`}></i>
                    <span className="prod-card-cart-label">
                      {closed ? "Unavailable" : "Add to Cart"}
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={(e) => !closed && handleWishlistToggle(e, item)}
                    disabled={closed}
                    aria-pressed={inWishlist}
                    className={`prod-card-wishlist${inWishlist ? " prod-card-wishlist-active" : ""}`}
                    aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
                  >
                    <i className={inWishlist ? "fa fa-heart" : "fa fa-heart-o"}></i>
                    <span className="prod-card-wishlist-label">
                      {inWishlist ? "Wishlisted" : "Wishlist"}
                    </span>
                  </button>
                </div>
              </div>
              );
            })
          ) : (
            <div className="prod-empty">
              <div style={{ fontSize: '3rem', marginBottom: 16 }}>🍽️</div>
              <p style={{ color: 'var(--gray)', fontSize: '1rem' }}>No products found</p>
            </div>
          )}

          {/* Skeleton Loader */}
          {loading &&
            Array.from({ length: 8 }).map((_, index) => (
              <div key={index} style={{ background: 'white', borderRadius: 'clamp(14px, 2vw, 20px)', overflow: 'hidden', boxShadow: '0 2px 12px rgba(28,16,9,0.07)' }}>
                <div style={{ aspectRatio: '4 / 3' }} className="skeleton w-100"></div>
                <div style={{ padding: 'clamp(10px, 2.4vw, 16px) clamp(12px, 2.6vw, 18px) clamp(6px, 1.4vw, 12px)' }}>
                  <div className="skeleton" style={{ height: 18, borderRadius: 6, marginBottom: 10, width: '75%' }}></div>
                  <div className="skeleton" style={{ height: 14, borderRadius: 6, width: '50%' }}></div>
                </div>
              </div>
            ))}
        </div>

        {/* Load More */}
        {itemsToShow < data.length && (
          <div className="text-center mt-5">
            <button
              onClick={loadMore}
              disabled={loading}
              style={{
                background: loading ? 'var(--gray)' : 'var(--primary)',
                color: 'white',
                border: 'none',
                borderRadius: 50,
                padding: '14px 40px',
                fontWeight: 700,
                fontSize: '0.9rem',
                letterSpacing: '0.04em',
                cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s ease',
                boxShadow: '0 8px 20px rgba(200,64,10,0.25)',
              }}
              onMouseEnter={e => !loading && (e.currentTarget.style.background = 'var(--accent)')}
              onMouseLeave={e => !loading && (e.currentTarget.style.background = 'var(--primary)')}
            >
              {loading ? (
                <><span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Loading...</>
              ) : (
                'Browse More Products →'
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}