import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { getCheckout } from '../Redux/ActionCreators/CheckoutActionCreators';
import LiveOrderTracking from '../Components/LiveOrderTracking';

const C = {
  primary: '#C8400A',
  primaryLight: 'rgba(200,64,10,0.08)',
  primaryBorder: 'rgba(200,64,10,0.14)',
  dark: '#1C1009',
  gray: '#7A6E65',
  warm: '#FFFBF7',
  card: {
    background: '#FFFBF7',
    borderRadius: 20,
    border: '1px solid rgba(200,64,10,0.12)',
    boxShadow: '0 4px 20px rgba(28,16,9,0.07)',
    padding: '24px 28px',
    marginBottom: 20,
  },
};

// Safety net: if a value is accidentally an object (e.g. a location/address
// sub-document instead of a string), render 'N/A' instead of crashing React
// with "Objects are not valid as a React child".
function InfoRow({ icon, label, value }) {
  const display = (value && typeof value === 'object') ? null : value;
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, padding: '12px 0', borderBottom: '1px solid rgba(200,64,10,0.07)' }}>
      <div style={{ width: 32, height: 32, flexShrink: 0, background: C.primaryLight, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <i className={`fa ${icon}`} style={{ color: C.primary, fontSize: 13 }}></i>
      </div>
      <div style={{ minWidth: 0 }}>
        <p style={{ margin: '0 0 1px', fontSize: '0.75rem', color: C.gray, fontWeight: 500 }}>{label}</p>
        <p style={{ margin: 0, fontSize: '0.9rem', color: display ? C.dark : C.gray, fontWeight: display ? 600 : 400, wordBreak: 'break-word' }}>{display || 'N/A'}</p>
      </div>
    </div>
  );
}

function DeliveryBoyCard({ deliveryBoy }) {
  if (!deliveryBoy) {
    return (
      <div style={{ ...C.card }}>
        <h6 style={{ fontWeight: 700, color: C.dark, marginBottom: 16, fontFamily: "'Playfair Display',serif", fontSize: '1rem' }}>
          Delivery Partner
        </h6>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', background: C.primaryLight, borderRadius: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(200,64,10,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <i className="fa fa-bicycle" style={{ color: C.primary, fontSize: 16 }}></i>
          </div>
          <p style={{ margin: 0, fontSize: '0.88rem', color: C.gray }}>
            No delivery partner assigned yet.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ ...C.card }}>
      <h6 style={{ fontWeight: 700, color: C.dark, marginBottom: 16, fontFamily: "'Playfair Display',serif", fontSize: '1rem' }}>
        Delivery Partner
      </h6>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16, padding: '14px 16px', background: C.primaryLight, borderRadius: 12 }}>
        <div style={{ width: 48, height: 48, borderRadius: '50%', background: C.primary, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: '#fff', fontWeight: 700, fontSize: '1.1rem', fontFamily: "'DM Sans',sans-serif" }}>
          {deliveryBoy.name ? deliveryBoy.name.charAt(0).toUpperCase() : '?'}
        </div>
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: '0 0 2px', fontWeight: 700, fontSize: '0.95rem', color: C.dark }}>{deliveryBoy.name || 'N/A'}</p>
          <span style={{ display: 'inline-block', padding: '2px 10px', borderRadius: 50, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(39,80,10,0.1)', color: '#27500A' }}>
            Active
          </span>
        </div>
      </div>
      <InfoRow icon="fa-phone"      label="Phone"      value={deliveryBoy.phone} />
      <InfoRow icon="fa-envelope"   label="Email"      value={deliveryBoy.email} />
      <InfoRow icon="fa-id-badge"   label="Partner ID" value={deliveryBoy.employeeId || deliveryBoy._id} />
      {/* <InfoRow icon="fa-star"       label="Rating"     value={deliveryBoy.rating ? `${deliveryBoy.rating} / 5` : null} />
      <InfoRow icon="fa-motorcycle" label="Vehicle No." value={deliveryBoy.vehicleNumber} /> */}
    </div>
  );
}

// Restaurant Details card — shown for every order regardless of status,
// so the customer always knows who they ordered from.
//
// NOTE: `permanentLocation` is a sub-document ({ lat, lng, address, city,
// state, pin }), not a string — so we must pull the `.address`/`.city`
// fields out of it rather than rendering the object directly.
function RestaurantDetailsCard({ resturent }) {
  if (!resturent) return null;

  const loc = resturent.permanentLocation || {};
  const locationLine = [loc.address, loc.city, loc.state].filter(Boolean).join(', ');
  const hasCoords = typeof loc.lat === 'number' && typeof loc.lng === 'number';
  const mapsUrl = hasCoords
    ? `https://www.google.com/maps/search/?api=1&query=${loc.lat},${loc.lng}`
    : null;

  return (
    <div style={{ ...C.card }}>
      <h6 style={{ fontWeight: 700, color: C.dark, marginBottom: 16, fontFamily: "'Playfair Display',serif", fontSize: '1rem' }}>
        Restaurant Details
      </h6>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px', background: C.primaryLight, borderRadius: 14 }}>
        {resturent.pic ? (
          <img
            src={resturent.pic}
            alt={resturent.name || 'Restaurant'}
            style={{ width: 64, height: 64, borderRadius: 14, objectFit: 'cover', flexShrink: 0, border: '1px solid rgba(200,64,10,0.15)' }}
          />
        ) : (
          <div style={{ width: 64, height: 64, borderRadius: 14, background: C.primary, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <i className="fa fa-store" style={{ color: '#fff', fontSize: 22 }}></i>
          </div>
        )}
        <div style={{ minWidth: 0, flex: 1 }}>
          <p style={{ margin: '0 0 5px', fontWeight: 700, fontSize: '1.02rem', color: C.dark }}>{resturent.name || 'N/A'}</p>
          {locationLine && (
            <p style={{ margin: '0 0 4px', fontSize: '0.82rem', color: C.gray, display: 'flex', alignItems: 'flex-start', gap: 6 }}>
              <i className="fa fa-map-marker-alt" style={{ fontSize: 11, color: C.primary, flexShrink: 0, marginTop: 2 }}></i>
              <span style={{ wordBreak: 'break-word' }}>{locationLine}</span>
            </p>
          )}
          {resturent.phone && (
            <p style={{ margin: '0 0 4px', fontSize: '0.82rem', color: C.gray, display: 'flex', alignItems: 'center', gap: 6 }}>
              <i className="fa fa-phone" style={{ fontSize: 11, color: C.primary, flexShrink: 0 }}></i>
              {resturent.phone}
            </p>
          )}
          {mapsUrl && (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 4, fontSize: '0.78rem', fontWeight: 700, color: C.primary, textDecoration: 'none' }}
            >
              <i className="fa fa-location-arrow" style={{ fontSize: 10 }}></i>
              View on map
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

const statusSteps = ['Order is Placed', 'Preparing', 'Out for Delivery', 'Delivered'];
const stepIcons   = ['fa-receipt', 'fa-fire', 'fa-bicycle', 'fa-check'];

// Normalizes status strings so 'out for delivery', 'Out_For_Delivery', etc.
// all match the same step — protects the tracker gating from small
// casing/formatting differences coming back from the API.
function normalizeStatus(status) {
  return (status || '').toString().trim().toLowerCase().replace(/[_-]/g, ' ');
}

const NORMALIZED_STEPS = statusSteps.map(normalizeStatus);

// Resolves price + discount for a single ordered line item.
//
// IMPORTANT: `prod.variant` from the API is a *string* naming the variant
// (e.g. "Half"), not a variant object — and the variants inside
// `product.variants[]` only have a `name` field, no `_id`. The previous
// version treated `prod.variant` as if it were already the variant object,
// so `variant.price` resolved to `undefined` and pricing silently fell back
// to a nonexistent product-level price, landing on 0. This version detects
// the string case and looks the variant up by name (falling back to _id
// for any API responses that do use ids, and to the first variant if
// nothing matches).
function getItemPricing(prod) {
  const variants = Array.isArray(prod.product?.variants) ? prod.product.variants : [];

  const variantRef = prod.variant; // string name (current API) OR an object (older/alternate shape)

  let variant;
  if (variantRef && typeof variantRef === 'object') {
    variant = variantRef;
  } else if (typeof variantRef === 'string' && variants.length) {
    variant =
      variants.find(v => v.name === variantRef || v._id === variantRef) ||
      variants[0];
  } else if (prod.selectedVariant && typeof prod.selectedVariant === 'object') {
    variant = prod.selectedVariant;
  } else if (variants.length) {
    variant = variants.find(v => v._id === prod.variantId) || variants[0];
  } else {
    variant = {};
  }

  // Original (pre-discount) price.
  const basePrice =
    variant.price ?? variant.mrp ??
    prod.product?.price ?? prod.product?.mrp ??
    prod.price ?? 0;

  // Already-discounted price, if the API sends one directly.
  const explicitFinal =
    variant.finalPrice ?? variant.discountedPrice ?? variant.salePrice ??
    prod.product?.finalPrice ?? prod.product?.discountedPrice ??
    prod.finalPrice ?? prod.discountedPrice ?? null;

  // Discount value — could be a percentage (0-100) or a flat amount.
  const discountRaw =
    variant.discount ?? prod.product?.discount ?? prod.discount ?? 0;

  let finalPrice;
  if (explicitFinal != null && explicitFinal > 0) {
    finalPrice = explicitFinal;
  } else if (discountRaw > 0 && basePrice > 0) {
    // Heuristic: 1–100 is treated as % off, anything above as a flat
    // amount off. Flip this if your API always sends the other shape.
    finalPrice = discountRaw <= 100
      ? basePrice - (basePrice * discountRaw) / 100
      : Math.max(basePrice - discountRaw, 0);
  } else {
    finalPrice = basePrice;
  }
  finalPrice = Math.round(finalPrice * 100) / 100;

  const hasDiscount = basePrice > 0 && finalPrice < basePrice;
  const discountPercent = hasDiscount ? Math.round(((basePrice - finalPrice) / basePrice) * 100) : 0;

  return { basePrice, finalPrice, hasDiscount, discountPercent };
}

export default function OrderDetailPage() {
  const { _id } = useParams();
  const CheckoutStateData = useSelector(state => state.CheckoutStateData);
  const loggedInUser = useSelector(state => state.UserStateData); // adjust to your actual auth slice name
  const [order, setOrder]                   = useState(null);
  const [notFound, setNotFound]             = useState(false);
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const dispatch = useDispatch();

  useEffect(() => { dispatch(getCheckout()); }, [dispatch]);

  useEffect(() => {
    if (!Array.isArray(CheckoutStateData) || CheckoutStateData.length === 0) return;
    const found = CheckoutStateData.find(x => x._id === _id);
    if (found) {
      setOrder(found);
    } else {
      setNotFound(true);
    }
  }, [CheckoutStateData, _id]);

  // ── Invoice generator ──────────────────────────────────────────────────────
  const generateInvoice = async () => {
    if (invoiceLoading) return;
    setInvoiceLoading(true);
    try {
      const response = await fetch(
        `${process.env.REACT_APP_BACKEND_SERVER}/api/invoice/generate`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            authorization: localStorage.getItem('token'),
          },
          body: JSON.stringify({ orderId: _id }),
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        alert(data.reason || 'Invoice generation failed.');
        return;
      }

      const blob = await response.blob();
      const url  = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
      setTimeout(() => window.URL.revokeObjectURL(url), 10000);
    } catch (err) {
      console.error('Invoice error:', err);
      alert('Could not connect to server. Please try again.');
    } finally {
      setInvoiceLoading(false);
    }
  };

  // ── Not found ────────────────────────────────────────────────────────────
  if (notFound) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#FDF6EE,#FFF8F3)' }}>
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: C.dark, fontWeight: 700, marginBottom: 8 }}>Order not found</p>
          <Link to="/order" style={{ color: C.primary, fontWeight: 600, textDecoration: 'none' }}>
            ← Back to Orders
          </Link>
        </div>
      </div>
    );
  }

  // ── Loading screen ─────────────────────────────────────────────────────────
  if (!order) return (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#FDF6EE,#FFF8F3)' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 48, height: 48, border: `3px solid ${C.primary}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }}></div>
        <p style={{ color: C.gray, fontFamily: "'DM Sans',sans-serif" }}>Loading order details…</p>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  const normalizedOrderStatus = normalizeStatus(order.orderStatus);
  const isDelivered    = normalizedOrderStatus === 'delivered';
  const isCancelled     = normalizedOrderStatus === 'cancelled';
  const isPaid         = (order.paymentStatus || '').toLowerCase() === 'done';
  const currentStep    = NORMALIZED_STEPS.indexOf(normalizedOrderStatus);

  // Button is active only when order is delivered AND payment is confirmed
  const invoiceEnabled = isDelivered && isPaid;

  // Live tracking only makes sense while the order is still in flight —
  // once it's delivered there's nowhere left to track, and once it's
  // cancelled there's no delivery happening at all.
  const showLiveTracking = !isDelivered && !isCancelled;

  // The customer id used to join the tracking socket room — falls back to
  // the logged-in user if the order document doesn't have it populated.
  const trackingUserId = order.user?._id || loggedInUser?._id;

  // ── Delivery address fields ──────────────────────────────────────────────
  // The User model stores addresses via a `defaultAddress` ref (populated
  // as user.defaultAddress.{address,city,state,pin}). Some older/alternate
  // paths may also put a *sub-document* (not a plain string) directly on
  // user.address, so we only use that as a fallback when it's actually a
  // string — otherwise we pull the matching field out of it instead of
  // rendering the whole object.
  const addr = order.user?.defaultAddress || {};
  const legacyAddr =
    order.user?.address && typeof order.user.address === 'object'
      ? order.user.address
      : {};
  const legacyAddrString =
    typeof order.user?.address === 'string' ? order.user.address : undefined;

  const streetValue = addr.address ?? legacyAddrString ?? legacyAddr.address;
  const cityValue   = addr.city ?? order.user?.city ?? legacyAddr.city;
  const stateValue  = addr.state ?? order.user?.state ?? legacyAddr.state;
  const pinValue    = addr.pin ?? order.user?.pin ?? legacyAddr.pin;

  // Combine street/city/state/pincode into a single "Address" line instead
  // of four separate rows (mirrors RestaurantDetailsCard's locationLine).
  const combinedAddress = [streetValue, cityValue, stateValue, pinValue]
    .filter(Boolean)
    .join(', ');

  const addressFields = [
    { icon: 'fa-user',           label: 'Name',    value: order.user?.name },
    { icon: 'fa-envelope',       label: 'Email',   value: order.user?.email },
    { icon: 'fa-phone',          label: 'Phone',   value: order.user?.phone },
    { icon: 'fa-map-marker-alt', label: 'Address', value: combinedAddress || null },
  ];

  return (
    <div style={{ background: 'linear-gradient(135deg,#FDF6EE 0%,#FFF8F3 100%)', minHeight: '80vh', padding: '48px 16px' }} className="odp-page">
      <div style={{ maxWidth: 800, margin: '0 auto' }}>

        {/* ── Header ── */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <span style={{ display: 'inline-block', background: C.primaryLight, color: C.primary, fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', padding: '5px 16px', borderRadius: 50, marginBottom: 10 }}>
              Order Details
            </span>
            <h2 style={{ fontFamily: "'Playfair Display',serif", fontSize: '2rem', fontWeight: 700, color: C.dark, margin: 0 }} className="odp-title">
              Track Your Order
            </h2>
          </div>
          <Link
            to="/order"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 20px', background: C.primaryLight, color: C.primary, borderRadius: 50, textDecoration: 'none', fontWeight: 600, fontSize: '0.85rem', transition: 'all 0.2s' }}
            onMouseEnter={e => { e.currentTarget.style.background = C.primary; e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={e => { e.currentTarget.style.background = C.primaryLight; e.currentTarget.style.color = C.primary; }}
          >
            <i className="fa fa-arrow-left" style={{ fontSize: 12 }}></i> Back to Orders
          </Link>
        </div>

        {/* ── Status Tracker ── */}
        {!isCancelled ? (
          <div style={{ ...C.card }}>
            <h6 style={{ fontWeight: 700, color: C.dark, marginBottom: 24, fontFamily: "'Playfair Display',serif", fontSize: '1rem' }}>Order Progress</h6>
            <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative' }} className="odp-tracker">
              <div style={{ position: 'absolute', top: 18, left: '10%', right: '10%', height: 3, background: 'rgba(200,64,10,0.12)', borderRadius: 4 }} className="odp-tracker-line">
                <div style={{ height: '100%', width: `${Math.max(0, (currentStep / (statusSteps.length - 1)) * 100)}%`, background: C.primary, borderRadius: 4, transition: 'width 0.6s ease' }}></div>
              </div>
              {statusSteps.map((step, i) => {
                const done = i <= currentStep;
                return (
                  <div key={step} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, position: 'relative' }}>
                    <div style={{ width: 38, height: 38, borderRadius: '50%', background: done ? C.primary : '#fff', border: `2.5px solid ${done ? C.primary : 'rgba(200,64,10,0.25)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 10, transition: 'all 0.3s', zIndex: 1 }} className="odp-tracker-dot">
                      <i className={`fa ${stepIcons[i]}`} style={{ fontSize: 14, color: done ? '#fff' : 'rgba(200,64,10,0.4)' }}></i>
                    </div>
                    <span style={{ fontSize: '0.7rem', fontWeight: done ? 700 : 400, color: done ? C.primary : C.gray, textAlign: 'center', maxWidth: 72, lineHeight: 1.3 }} className="odp-tracker-label">{step}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div style={{ ...C.card, textAlign: 'center' }}>
            <span style={{ display: 'inline-block', padding: '6px 18px', borderRadius: 50, fontSize: '0.85rem', fontWeight: 700, background: '#FCEBEB', color: '#A32D2D' }}>
              This order was cancelled
            </span>
          </div>
        )}

        {/* ── Live Tracking Map (only while order is still in flight) ── */}
        {showLiveTracking && (
          <div style={{ ...C.card }}>
            <h6 style={{ fontWeight: 700, color: C.dark, marginBottom: 16, fontFamily: "'Playfair Display',serif", fontSize: '1rem' }}>
              Live Location
            </h6>
            {trackingUserId ? (
              <LiveOrderTracking orderId={order._id} userId={trackingUserId} />
            ) : (
              <p style={{ color: C.gray, fontSize: '0.88rem' }}>Unable to start tracking — please log in again.</p>
            )}
          </div>
        )}

        {/* ── Restaurant Details (always shown, regardless of order status) ── */}
        <RestaurantDetailsCard resturent={order.resturent} />

        {/* ── Two-column layout ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }} className="order-detail-grid">

          {/* Order Info */}
          <div style={{ ...C.card, marginBottom: 0 }}>
            <h6 style={{ fontWeight: 700, color: C.dark, marginBottom: 16, fontFamily: "'Playfair Display',serif", fontSize: '1rem' }}>Order Info</h6>

            <div style={{ background: C.primaryLight, borderRadius: 10, padding: '10px 14px', marginBottom: 16 }}>
              <p style={{ margin: '0 0 2px', fontSize: '0.72rem', color: C.gray, fontWeight: 500 }}>Order ID</p>
              <p style={{ margin: 0, fontSize: '0.78rem', fontWeight: 700, color: C.dark, wordBreak: 'break-all' }}>{order._id || 'N/A'}</p>
            </div>

            <InfoRow icon="fa-calendar" label="Order Date" value={order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : null} />

            {/* Order Status */}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, padding: '12px 0', borderBottom: '1px solid rgba(200,64,10,0.07)' }}>
              <div style={{ width: 32, height: 32, flexShrink: 0, background: C.primaryLight, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <i className="fa fa-box" style={{ color: C.primary, fontSize: 13 }}></i>
              </div>
              <div style={{ minWidth: 0 }}>
                <p style={{ margin: '0 0 1px', fontSize: '0.75rem', color: C.gray, fontWeight: 500 }}>Order Status</p>
                <span style={{ display: 'inline-block', padding: '3px 12px', borderRadius: 50, fontSize: '0.78rem', fontWeight: 700, background: isDelivered ? 'rgba(39,80,10,0.1)' : C.primaryLight, color: isDelivered ? '#27500A' : C.primary }}>
                  {order.orderStatus || 'N/A'}
                </span>
              </div>
            </div>

            {/* Payment */}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, padding: '12px 0', borderBottom: '1px solid rgba(200,64,10,0.07)' }}>
              <div style={{ width: 32, height: 32, flexShrink: 0, background: C.primaryLight, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <i className="fa fa-credit-card" style={{ color: C.primary, fontSize: 13 }}></i>
              </div>
              <div style={{ minWidth: 0 }}>
                <p style={{ margin: '0 0 1px', fontSize: '0.75rem', color: C.gray, fontWeight: 500 }}>Payment</p>
                <p style={{ margin: '0 0 3px', fontSize: '0.88rem', color: C.dark, fontWeight: 600 }}>{order.paymentMode || 'N/A'}</p>
                <span style={{ display: 'inline-block', padding: '2px 10px', borderRadius: 50, fontSize: '0.72rem', fontWeight: 700, background: isPaid ? 'rgba(39,80,10,0.1)' : '#FCEBEB', color: isPaid ? '#27500A' : '#A32D2D' }}>
                  {order.paymentStatus || 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Delivery Address */}
          <div style={{ ...C.card, marginBottom: 0 }}>
            <h6 style={{ fontWeight: 700, color: C.dark, marginBottom: 16, fontFamily: "'Playfair Display',serif", fontSize: '1rem' }}>Delivery Address</h6>
            {addressFields.map(f => <InfoRow key={f.label} {...f} />)}
          </div>
        </div>

        {/* ── Delivery Boy Information (hide once delivered — trip's over) ── */}
        {!isDelivered && <DeliveryBoyCard deliveryBoy={order.deliveryBoy} />}

        {/* ── Ordered Items ── */}
        <div style={{ ...C.card }} className="odp-items-card">
          <h6 style={{ fontWeight: 700, color: C.dark, marginBottom: 20, fontFamily: "'Playfair Display',serif", fontSize: '1rem' }}>Ordered Items</h6>

          {order?.products?.length > 0 ? (
            <>
              {/* ── Desktop/tablet table (hidden on small screens) ── */}
              <div className="odp-items-table">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 140px 70px 110px', gap: 8, padding: '8px 12px', background: C.primaryLight, borderRadius: 10, marginBottom: 8 }} className="odp-items-header">
                  {['Product', 'Price', 'Qty', 'Total'].map(h => (
                    <span key={h} style={{ fontSize: '0.72rem', fontWeight: 700, color: C.primary, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{h}</span>
                  ))}
                </div>

                {order.products.map((prod, i) => {
                  const { basePrice, finalPrice, hasDiscount, discountPercent } = getItemPricing(prod);
                  const lineTotal = prod.total || finalPrice * (prod.qty || 1);
                  return (
                    <div key={prod._id || i} style={{ display: 'grid', gridTemplateColumns: '1fr 140px 70px 110px', gap: 8, padding: '12px', borderBottom: i < order.products.length - 1 ? '1px solid rgba(200,64,10,0.07)' : 'none', alignItems: 'center' }} className="odp-items-row">
                      <span style={{ fontWeight: 600, fontSize: '0.9rem', color: C.dark }}>{prod.product?.name || 'Unknown'}</span>
                      <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: 6 }}>
                        {hasDiscount && (
                          <span style={{ color: C.gray, fontSize: '0.78rem', textDecoration: 'line-through' }}>₹{basePrice}</span>
                        )}
                        <span style={{ color: hasDiscount ? C.dark : C.gray, fontSize: '0.88rem', fontWeight: hasDiscount ? 700 : 400 }}>₹{finalPrice}</span>
                        {hasDiscount && (
                          <span style={{ fontSize: '0.66rem', fontWeight: 700, color: '#27500A', background: 'rgba(39,80,10,0.1)', padding: '1px 6px', borderRadius: 50 }}>
                            {discountPercent}% off
                          </span>
                        )}
                      </span>
                      <span style={{ color: C.gray, fontSize: '0.88rem' }}>×{prod.qty || 1}</span>
                      <span style={{ fontWeight: 700, color: C.dark }}>₹{lineTotal}</span>
                    </div>
                  );
                })}
              </div>

              {/* ── Mobile stacked cards (hidden on desktop/tablet) ── */}
              <div className="odp-items-cards">
                {order.products.map((prod, i) => {
                  const { basePrice, finalPrice, hasDiscount, discountPercent } = getItemPricing(prod);
                  const lineTotal = prod.total || finalPrice * (prod.qty || 1);
                  return (
                    <div
                      key={prod._id || i}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                        padding: '12px 4px',
                        borderBottom: i < order.products.length - 1 ? '1px solid rgba(200,64,10,0.09)' : 'none',
                      }}
                    >
                      <div style={{ minWidth: 0, flex: '1 1 auto' }}>
                        <p style={{ margin: '0 0 3px', fontWeight: 700, fontSize: '0.88rem', color: C.dark, wordBreak: 'break-word' }}>
                          {prod.product?.name || 'Unknown'}
                        </p>
                        <p style={{ margin: 0, fontSize: '0.76rem', color: C.gray, display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: 5 }}>
                          {hasDiscount && (
                            <span style={{ textDecoration: 'line-through' }}>₹{basePrice}</span>
                          )}
                          <span style={{ color: hasDiscount ? C.dark : C.gray, fontWeight: hasDiscount ? 700 : 400 }}>₹{finalPrice}</span>
                          <span>× {prod.qty || 1}</span>
                          {hasDiscount && (
                            <span style={{ fontSize: '0.64rem', fontWeight: 700, color: '#27500A', background: 'rgba(39,80,10,0.1)', padding: '1px 6px', borderRadius: 50 }}>
                              {discountPercent}% off
                            </span>
                          )}
                        </p>
                      </div>
                      <div style={{ flexShrink: 0, fontWeight: 800, fontSize: '0.9rem', color: C.primary }}>
                        ₹{lineTotal}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Subtotal / delivery rows */}
              <div style={{ padding: '12px 12px 0', marginTop: 4 }} className="odp-summary">
                <div style={{ display: 'flex', justifyContent: 'flex-end' }} className="odp-summary-inner">
                  <div style={{ width: 240 }} className="odp-summary-box">
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px dashed rgba(200,64,10,0.12)' }}>
                      <span style={{ fontSize: '0.84rem', color: C.gray }}>Subtotal</span>
                      <span style={{ fontSize: '0.84rem', fontWeight: 600, color: C.dark }}>₹{order.subtotal || 0}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px dashed rgba(200,64,10,0.12)' }}>
                      <span style={{ fontSize: '0.84rem', color: C.gray }}>Delivery</span>
                      <span style={{ fontSize: '0.84rem', fontWeight: 600, color: C.dark }}>₹{order.deliveryCharge || 0}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Total + Invoice button row */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 12px 0', borderTop: '1px solid rgba(200,64,10,0.12)', marginTop: 8, flexWrap: 'wrap', gap: 12 }} className="odp-totalrow">

                {/* ── Invoice Button ── */}
                <button
                  onClick={invoiceEnabled && !invoiceLoading ? generateInvoice : undefined}
                  disabled={!invoiceEnabled || invoiceLoading}
                  className="odp-invoice-btn"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 9,
                    padding: '11px 22px',
                    background: (!invoiceEnabled || invoiceLoading) ? 'rgba(200,64,10,0.40)' : C.primary,
                    color: '#fff',
                    border: 'none',
                    borderRadius: 50,
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    fontFamily: "'DM Sans',sans-serif",
                    cursor: (!invoiceEnabled || invoiceLoading) ? 'not-allowed' : 'pointer',
                    transition: 'all 0.25s',
                    boxShadow: (!invoiceEnabled || invoiceLoading) ? 'none' : '0 4px 14px rgba(200,64,10,0.30)',
                  }}
                  onMouseEnter={e => { if (invoiceEnabled && !invoiceLoading) e.currentTarget.style.transform = 'translateY(-2px)'; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; }}
                >
                  {invoiceLoading ? (
                    <>
                      <div style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }}></div>
                      Generating…
                    </>
                  ) : (
                    <>
                      <i className="fa fa-file-invoice" style={{ fontSize: 13 }}></i>
                      Download Invoice
                    </>
                  )}
                </button>

                {/* Grand total */}
                <div style={{ textAlign: 'right' }} className="odp-grandtotal">
                  <p style={{ margin: '0 0 4px', fontSize: '0.85rem', color: C.gray }}>Grand Total</p>
                  <p style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: C.primary, fontFamily: "'Playfair Display',serif" }}>
                    ₹{order.total || 'N/A'}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <p style={{ textAlign: 'center', color: C.gray, padding: '24px 0' }}>No products found for this order.</p>
          )}
        </div>

      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg) } }

        /* ── Tablet: keep the two-column info grid, but tighten spacing
           so it doesn't feel cramped on iPad-portrait / Android tablets ── */
        @media (max-width: 900px) {
          .order-detail-grid { gap: 14px !important; }
          .odp-page div[style*="padding: 24px 28px"] {
            padding: 18px 20px !important;
          }
        }

        /* ── Small tablet / large phone: two-column info collapses to one column ── */
        @media(max-width:640px) {
          .order-detail-grid { grid-template-columns: 1fr !important; }
        }

        /* ── Mobile item list: swap grid table for stacked cards ── */
        .odp-items-cards { display: none; }
        @media (max-width: 560px) {
          .odp-items-table { display: none !important; }
          .odp-items-cards { display: block !important; }
        }

        /* ── General mobile polish ── */
        @media (max-width: 560px) {
          .odp-page { padding: 28px 12px !important; }

          .odp-title { font-size: 1.5rem !important; }

          .odp-page div[style*="padding: 24px 28px"] {
            padding: 18px 16px !important;
          }

          /* Status tracker: shrink dots/labels so 4 steps fit comfortably */
          .odp-tracker-dot { width: 30px !important; height: 30px !important; margin-bottom: 6px !important; }
          .odp-tracker-dot i { font-size: 11px !important; }
          .odp-tracker-label { font-size: 0.62rem !important; max-width: 60px !important; }
          .odp-tracker-line { top: 15px !important; }

          /* Summary box (Subtotal/Delivery) takes full width on mobile
             instead of a fixed 240px pinned to the right */
          .odp-summary-inner { justify-content: stretch !important; }
          .odp-summary-box { width: 100% !important; }

          /* Total row: stack invoice button above grand total, both full width */
          .odp-totalrow { flex-direction: column !important; align-items: stretch !important; }
          .odp-invoice-btn { width: 100%; }
          .odp-grandtotal { text-align: left !important; display: flex; justify-content: space-between; align-items: baseline; }
        }
      `}</style>
    </div>
  );
}