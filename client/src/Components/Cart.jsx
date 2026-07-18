import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { deleteCart, getCart, updateCart } from '../Redux/ActionCreators/CartActionCreators';
import { createCheckout } from '../Redux/ActionCreators/CheckoutActionCreators';
import { Link, useNavigate } from 'react-router-dom';

const C = {
  primary: '#C8400A',
  primaryLight: 'rgba(200,64,10,0.08)',
  primaryBorder: 'rgba(200,64,10,0.18)',
  dark: '#1C1009',
  gray: '#7A6E65',
  bg: 'linear-gradient(135deg,#FDF6EE 0%,#FFF8F3 100%)',
  card: {
    background: '#FFFBF7',
    borderRadius: 20,
    border: '1px solid rgba(200,64,10,0.12)',
    boxShadow: '0 4px 20px rgba(28,16,9,0.07)',
  },
};

const COL_NORMAL = '76px 1.8fr 1fr 90px 70px 120px 100px 52px';

// ── Variant price helper ─────────────────────────────────────────────────
// Products now carry price/finalPrice per-variant (Half/Full) rather than
// as a flat field on the product. Each cart line stores which variant was
// selected, so look the matching variant up on the populated product to
// get its current finalPrice.
//
// Fallback: if the variant can't be matched (product not re-saved since
// the variants migration, name mismatch, unpopulated product, etc.), derive
// a per-unit price from the cart line's own stored `total`/`qty` instead of
// showing 0 — the total was correct at add-to-cart time even if we can't
// re-look-up the live variant price right now.
function getVariantPrice(item) {
  const variant = item.product?.variants?.find((v) => v.name === item.variant);
  if (variant?.finalPrice != null) return variant.finalPrice;
  if (item.total != null && item.qty) return Math.round(item.total / item.qty);
  return 0;
}

// Original (pre-discount) per-unit price for the selected variant, shown
// struck through next to the final price — same pattern as the product
// detail page. Returns null when there's no discount to show (base price
// equals final price, or the variant can't be resolved), so callers can
// skip rendering it.
function getVariantBasePrice(item) {
  const variant = item.product?.variants?.find((v) => v.name === item.variant);
  if (variant?.price == null) return null;
  if (variant.price === variant.finalPrice) return null;
  return variant.price;
}

// Discount is a single shared value on the product (not per-variant).
function getDiscount(item) {
  return item.product?.discount ?? 0;
}

export default function Cart({ title, data }) {
  const [cart, setCart]                     = useState([]);
  const [deliveryCharge, setDeliveryCharge] = useState(0);
  const [subtotal, setSubtotal]             = useState(0);
  const [total, setTotal]                   = useState(0);
  const [mode, setMode]                     = useState('COD');

  const CartStateData = useSelector((s) => s.CartStateData);
  const dispatch      = useDispatch();
  const navigate      = useNavigate();

  // Address now lives in the Address collection (with a per-address
  // isDefault flag) rather than as flat fields on the User document, so
  // checkout eligibility is decided by whether a default address exists.
  async function placeOrder() {
    let addrRes = await fetch(
      `${process.env.REACT_APP_BACKEND_SERVER}/api/address/user/${localStorage.getItem('userid')}`,
      { headers: { authorization: localStorage.getItem('token') } }
    );
    addrRes = await addrRes.json();
    const defaultAddress = (addrRes.data || []).find((a) => a.isDefault);

    if (!defaultAddress) {
      navigate('/addresses');
      return;
    }

    // All items in a cart share one restaurant (enforced at add-to-cart
    // time) — Checkout.resturent is required, so pull the id off the first
    // line's product. Handles both a populated resturent object ({_id,
    // name, ...}) and a bare ObjectId string, depending on how the cart
    // was fetched/populated.
    const resturentId = cart[0]?.product?.resturent?._id ?? cart[0]?.product?.resturent;
    if (!resturentId) {
      alert("Couldn't determine the restaurant for this order. Please try again.");
      return;
    }

    const order = {
      user: localStorage.getItem('userid'),
      resturent: resturentId,
      orderStatus: 'Order is Placed', paymentMode: mode,
      paymentStatus: 'Pending', subtotal, deliveryCharge, total,
      date: new Date(), products: [...cart],
    };
    dispatch(createCheckout(order));
    cart.forEach((item) => dispatch(deleteCart({ _id: item._id })));
    setCart([]);
    mode === 'COD' ? navigate('/confirmation') : navigate('/payment/checkout/-1');
  }

  function deleteRecord(_id) {
    if (window.confirm('Remove this item from cart?')) dispatch(deleteCart({ _id }));
  }

  function updateRecord(_id, option) {
    const updated = [...cart];
    const idx     = updated.findIndex((i) => i._id === _id);
    if (idx === -1) return;
    const item  = { ...updated[idx] };
    const price = getVariantPrice(item);
    if (option === 'DEC' && item.qty > 1) { item.qty--; item.total -= price; }
    else if (option === 'INC')            { item.qty++; item.total += price; }
    updated[idx] = item;
    setCart(updated);
    dispatch(updateCart(item));
    recalculate(updated);
  }

  function recalculate(items) {
    const sub    = items.reduce((s, i) => s + i.total, 0);
    const charge = sub > 0 && sub < 200 ? 70 : 0;
    setSubtotal(sub); setDeliveryCharge(charge); setTotal(sub + charge);
  }

  useEffect(() => {
    dispatch(getCart());
    const src = data || CartStateData || [];
    setCart(src); recalculate(src);
  }, [CartStateData, data]);

  const isCheckout  = title === 'Checkout';
  const isOrderView = !!data;

  // All items in a single cart belong to the same restaurant (enforced when
  // adding to cart), so pull it once from the first item rather than
  // repeating it on every row.
  const cartRestaurantName = cart[0]?.product?.resturent?.name;

  const headCell = (align = 'left') => ({
    fontSize: '0.7rem', fontWeight: 700, color: C.primary,
    textTransform: 'uppercase', letterSpacing: '0.07em',
    display: 'flex', alignItems: 'center',
    justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start',
  });

  const qtyBtn = (variant) => ({
    width: 30, height: 30, borderRadius: '50%', border: 'none', cursor: 'pointer', flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontWeight: 700, fontSize: 17, lineHeight: 1, transition: 'all 0.18s',
    background: variant === 'plus' ? C.primary : C.primaryLight,
    color:      variant === 'plus' ? '#fff'    : C.primary,
  });

  /* ─────────────────────────────────────────
     CHECKOUT MODE — no page chrome, full width
     Items card on top, Order Summary below
  ───────────────────────────────────────── */
  if (isCheckout) {
    return (
      <div style={{ display: 'flex', background: C.bg,  flexDirection: 'column', gap: 16, width: '100%', minHeight: '60vh', padding: '40px 16px' }}>

        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <span style={{
            display: 'inline-block', background: C.primaryLight, color: C.primary,
            fontSize: '0.74rem', fontWeight: 700, letterSpacing: '0.09em',
            textTransform: 'uppercase', padding: '5px 18px', borderRadius: 50, marginBottom: 10,
          }}>
            {isOrderView ? 'Order Items' : isCheckout ? 'Checkout' : 'My Cart'}
          </span>
          <h2 style={{ fontFamily: "'Playfair Display',serif", fontSize: '2rem', fontWeight: 700, color: C.dark, margin: 0 }}>
            {isOrderView ? 'Items In Order' : isCheckout ? 'Review Your Order' : 'Your Cart'}
          </h2>
        </div>

        {cart.length ? (
          <>
            {/* ── Items card — full width ── */}
            <div style={{ ...C.card, overflow: 'hidden', width: '100%', boxSizing: 'border-box' }}>
              {cartRestaurantName && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 20px', background: C.primaryLight, borderBottom: '1px solid rgba(200,64,10,0.10)' }}>
                  <i className="fa fa-store" style={{ color: C.primary, fontSize: '0.85rem' }} />
                  <span style={{ fontWeight: 700, fontSize: '0.92rem', color: C.dark }}>{cartRestaurantName}</span>
                </div>
              )}
              {cart.map((item, idx) => (
                <div
                  key={item._id}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 16,
                    padding: '14px 20px', width: '100%', boxSizing: 'border-box',
                    borderBottom: idx < cart.length - 1 ? '1px solid rgba(200,64,10,0.07)' : 'none',
                  }}
                >
                  <img
                    src={item.product.pic}
                    style={{ width: 64, height: 50, objectFit: 'cover', borderRadius: 10, flexShrink: 0, border: `1.5px solid ${C.primaryBorder}` }}
                    alt="Product"
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: '0 0 2px', fontWeight: 700, fontSize: '0.92rem', color: C.dark, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.product?.name}
                    </p>
                    <p style={{ margin: '0 0 2px', fontSize: '0.78rem', color: C.gray }}>
                      {item.variant}
                      {getDiscount(item) > 0 && (
                        <span style={{ marginLeft: 8, color: C.primary, fontWeight: 700 }}>{getDiscount(item)}% off</span>
                      )}
                    </p>
                    <p style={{ margin: 0, fontSize: '0.78rem', color: C.gray }}>
                      Base Price: {getVariantBasePrice(item) != null
                        ? <span style={{ textDecoration: 'line-through' }}>₹{getVariantBasePrice(item)}</span>
                        : `₹${getVariantPrice(item)}`}
                      {' '}× {item.qty}
                    </p>
                  </div>
                  <span style={{ fontWeight: 800, fontSize: '1rem', color: C.primary, flexShrink: 0, textAlign: 'right' }}>
                    Final Price<br />₹{item.total}
                  </span>
                </div>
              ))}
            </div>

            {/* ── Order Summary card — full width ── */}
            <div style={{ ...C.card, padding: '22px 20px', width: '100%', boxSizing: 'border-box' }}>
              <h6 style={{ fontFamily: "'Playfair Display',serif", fontSize: '1.05rem', fontWeight: 700, color: C.dark, margin: 0, paddingBottom: 14, marginBottom: 16, borderBottom: '1px solid rgba(200,64,10,0.10)' }}>
                Order Summary
              </h6>

              {[['Subtotal', subtotal], ['Delivery', deliveryCharge]].map(([label, val]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 11, fontSize: '0.875rem' }}>
                  <span style={{ color: C.gray }}>{label}</span>
                  <span style={{ fontWeight: 600, color: C.dark }}>
                    {val === 0 && label === 'Delivery' ? <span style={{ color: '#3A7A10' }}>Free</span> : `₹${val}`}
                  </span>
                </div>
              ))}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(200,64,10,0.12)', paddingTop: 12, marginBottom: 20 }}>
                <span style={{ fontWeight: 700, fontSize: '0.95rem', color: C.dark }}>Total</span>
                <span style={{ fontWeight: 800, fontSize: '1.15rem', color: C.primary }}>₹{total}</span>
              </div>

              <div style={{ marginBottom: 18 }}>
                <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: C.dark, marginBottom: 8, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                  Payment Mode
                </label>
                <select
                  onChange={(e) => setMode(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', border: `1.5px solid ${C.primaryBorder}`, borderRadius: 10, fontSize: '0.875rem', color: C.dark, background: '#fff', outline: 'none', fontFamily: "'DM Sans',sans-serif" }}
                >
                  <option value="COD">Cash On Delivery</option>
                  <option value="Net Banking">Net Banking / UPI / Card</option>
                </select>
              </div>

              <button
                onClick={placeOrder}
                style={{ width: '100%', padding: '12px 0', background: C.primary, color: '#fff', border: 'none', borderRadius: 50, fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", transition: 'all 0.25s' }}
                onMouseEnter={e => { e.currentTarget.style.background = '#1A1A2E'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = C.primary; e.currentTarget.style.transform = 'none'; }}
              >
                Place Order
              </button>
            </div>
          </>
        ) : (
          <div style={{ ...C.card, padding: '40px 24px', textAlign: 'center' }}>
            <i className="fa fa-shopping-cart" style={{ fontSize: 32, color: C.primary, marginBottom: 12, display: 'block' }} />
            <p style={{ color: C.gray, margin: 0 }}>No items in cart</p>
          </div>
        )}
      </div>
    );
  }

  /* ─────────────────────────────────────────
     CART / ORDER VIEW MODE
  ───────────────────────────────────────── */
  return (
    <div style={{ background: C.bg, minHeight: '60vh', padding: '40px 16px' }}>
      <div style={{ maxWidth: 1040, margin: '0 auto' }}>

        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <span style={{
            display: 'inline-block', background: C.primaryLight, color: C.primary,
            fontSize: '0.74rem', fontWeight: 700, letterSpacing: '0.09em',
            textTransform: 'uppercase', padding: '5px 18px', borderRadius: 50, marginBottom: 10,
          }}>
            {isOrderView ? 'Order Items' : 'My Cart'}
          </span>
          <h2 style={{ fontFamily: "'Playfair Display',serif", fontSize: '2rem', fontWeight: 700, color: C.dark, margin: 0 }}>
            {isOrderView ? 'Items In Order' : 'Your Cart'}
          </h2>
        </div>

        {cart.length ? (
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>

            <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
              <div style={{ ...C.card, overflow: 'hidden' }}>

                {cartRestaurantName && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 20px', borderBottom: '1px solid rgba(200,64,10,0.10)' }}>
                    <i className="fa fa-store" style={{ color: C.primary, fontSize: '0.85rem' }} />
                    <span style={{ fontWeight: 700, fontSize: '0.92rem', color: C.dark }}>{cartRestaurantName}</span>
                  </div>
                )}

                {/* Desktop Header */}
                <div
                  className="d-none d-lg-grid"
                  style={{ display: 'grid', gridTemplateColumns: COL_NORMAL, columnGap: 16, padding: '13px 22px', background: C.primaryLight, borderBottom: '1px solid rgba(200,64,10,0.10)', alignItems: 'center' }}
                >
                  <div /><div style={headCell()}>Item</div><div style={headCell()}>Variant</div>
                  <div style={headCell('right')}>Base Price</div><div style={headCell('right')}>Discount</div>
                  <div style={headCell('center')}>Quantity</div><div style={headCell('right')}>Final Price</div><div />
                </div>

                {/* Desktop Rows */}
                {cart.map((item, idx) => (
                  <div key={item._id} style={{ borderBottom: idx < cart.length - 1 ? '1px solid rgba(200,64,10,0.07)' : 'none' }}>
                    <div className="d-none d-lg-grid" style={{ display: 'grid', gridTemplateColumns: COL_NORMAL, columnGap: 16, padding: '14px 22px', alignItems: 'center' }}>
                      <Link to={item.product.pic} target="_blank">
                        <img src={item.product.pic} style={{ width: 68, height: 52, objectFit: 'cover', borderRadius: 10, border: `1.5px solid ${C.primaryBorder}`, display: 'block' }} alt="Product" />
                      </Link>
                      <span style={{ fontWeight: 600, fontSize: '0.88rem', color: C.dark }}>{item.product?.name}</span>
                      <span style={{ fontSize: '0.82rem', color: C.gray }}>{item.variant}</span>
                      <span style={{ fontSize: '0.85rem', color: C.gray, textAlign: 'right' }}>
                        {getVariantBasePrice(item) != null
                          ? <span style={{ textDecoration: 'line-through' }}>₹{getVariantBasePrice(item)}</span>
                          : `₹${getVariantPrice(item)}`}
                      </span>
                      <span style={{ fontSize: '0.85rem', color: getDiscount(item) > 0 ? C.primary : C.gray, fontWeight: getDiscount(item) > 0 ? 700 : 400, textAlign: 'right' }}>
                        {getDiscount(item) > 0 ? `${getDiscount(item)}%` : '—'}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                        <button style={qtyBtn('minus')} onClick={() => updateRecord(item._id, 'DEC')}>−</button>
                        <span style={{ minWidth: 22, textAlign: 'center', fontWeight: 700, fontSize: '0.92rem', color: C.dark }}>{item.qty}</span>
                        <button style={qtyBtn('plus')} onClick={() => updateRecord(item._id, 'INC')}>+</button>
                      </div>
                      <span style={{ fontWeight: 700, color: C.primary, fontSize: '0.9rem', textAlign: 'right' }}>₹{item.total}</span>
                      <div style={{ display: 'flex', justifyContent: 'center' }}>
                        <button onClick={() => deleteRecord(item._id)} style={{ width: 34, height: 34, borderRadius: '50%', background: '#FCEBEB', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#A32D2D', transition: 'all 0.2s' }}
                          onMouseEnter={e => { e.currentTarget.style.background = '#E24B4A'; e.currentTarget.style.color = '#fff'; }}
                          onMouseLeave={e => { e.currentTarget.style.background = '#FCEBEB'; e.currentTarget.style.color = '#A32D2D'; }}>
                          <i className="fa fa-trash" style={{ fontSize: 12 }} />
                        </button>
                      </div>
                    </div>

                    {/* Mobile */}
                    <div className="d-lg-none" style={{ padding: '14px 16px', display: 'flex', gap: 14 }}>
                      <img src={`${process.env.REACT_APP_BACKEND_SERVER}/${item.product.pic}`} style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 12, flexShrink: 0, border: `1.5px solid ${C.primaryBorder}` }} alt="Product" />
                      <div style={{ flex: 1 }}>
                        <p style={{ margin: '0 0 2px', fontWeight: 700, fontSize: '0.9rem', color: C.dark }}>{item.product?.name}</p>
                        <p style={{ margin: '0 0 6px', fontSize: '0.75rem', color: C.gray }}>
                          {item.variant}
                          {getDiscount(item) > 0 && (
                            <span style={{ marginLeft: 8, color: C.primary, fontWeight: 700 }}>{getDiscount(item)}% off</span>
                          )}
                        </p>
                        <p style={{ margin: '0 0 2px', fontSize: '0.8rem', color: C.gray }}>
                          Base Price: {getVariantBasePrice(item) != null
                            ? <span style={{ textDecoration: 'line-through' }}>₹{getVariantBasePrice(item)}</span>
                            : `₹${getVariantPrice(item)}`}
                        </p>
                        <p style={{ margin: '0 0 10px', fontWeight: 600, color: C.primary, fontSize: '0.88rem' }}>
                          Final Price: ₹{getVariantPrice(item)}
                          {' '}<span style={{ color: C.gray, fontWeight: 400, fontSize: '0.78rem' }}>× {item.qty} = </span><strong style={{ color: C.dark }}>₹{item.total}</strong>
                        </p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <button style={{ ...qtyBtn('minus'), width: 28, height: 28 }} onClick={() => updateRecord(item._id, 'DEC')}>−</button>
                          <span style={{ fontWeight: 700, color: C.dark }}>{item.qty}</span>
                          <button style={{ ...qtyBtn('plus'), width: 28, height: 28 }} onClick={() => updateRecord(item._id, 'INC')}>+</button>
                          <button onClick={() => deleteRecord(item._id)} style={{ marginLeft: 'auto', width: 30, height: 30, borderRadius: '50%', background: '#FCEBEB', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#A32D2D', fontSize: 11 }}>
                            <i className="fa fa-trash" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Order Summary Sidebar */}
            {!isOrderView && (
              <div style={{ width: 272, flexShrink: 0 }}>
                <div style={{ ...C.card, padding: '24px 22px' }}>
                  <h6 style={{ fontFamily: "'Playfair Display',serif", fontSize: '1.05rem', fontWeight: 700, color: C.dark, margin: 0, paddingBottom: 14, marginBottom: 16, borderBottom: '1px solid rgba(200,64,10,0.10)' }}>Order Summary</h6>
                  {[['Subtotal', subtotal], ['Delivery', deliveryCharge]].map(([label, val]) => (
                    <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 11, fontSize: '0.875rem' }}>
                      <span style={{ color: C.gray }}>{label}</span>
                      <span style={{ fontWeight: 600, color: C.dark }}>{val === 0 && label === 'Delivery' ? <span style={{ color: '#3A7A10' }}>Free</span> : `₹${val}`}</span>
                    </div>
                  ))}
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(200,64,10,0.12)', paddingTop: 12, marginBottom: 20 }}>
                    <span style={{ fontWeight: 700, fontSize: '0.95rem', color: C.dark }}>Total</span>
                    <span style={{ fontWeight: 800, fontSize: '1.15rem', color: C.primary }}>₹{total}</span>
                  </div>
                  <Link to="/checkout" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '12px 0', background: C.primary, color: '#fff', borderRadius: 50, fontSize: '0.9rem', fontWeight: 700, textDecoration: 'none', fontFamily: "'DM Sans',sans-serif", transition: 'all 0.25s' }}
                    onMouseEnter={e => { e.currentTarget.style.background = '#1A1A2E'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = C.primary; e.currentTarget.style.transform = 'none'; }}>
                    Proceed to Checkout <i className="fa fa-arrow-right" style={{ fontSize: 11 }} />
                  </Link>
                  <p style={{ textAlign: 'center', fontSize: '0.72rem', color: C.gray, marginTop: 10, marginBottom: 0 }}>
                    <i className="fa fa-lock" style={{ marginRight: 4, color: C.primary, fontSize: 10 }} /> Secure &amp; encrypted checkout
                  </p>
                </div>
              </div>
            )}
          </div>

        ) : (
          <div style={{ ...C.card, padding: '72px 32px', textAlign: 'center' }}>
            <div style={{ width: 84, height: 84, background: C.primaryLight, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
              <i className="fa fa-shopping-cart" style={{ fontSize: 34, color: C.primary }} />
            </div>
            <h4 style={{ fontFamily: "'Playfair Display',serif", color: C.dark, marginBottom: 8 }}>Your cart is empty</h4>
            <p style={{ color: C.gray, marginBottom: 24, fontSize: '0.9rem' }}>Add some delicious items to get started!</p>
            <Link to="/product" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 28px', background: C.primary, color: '#fff', borderRadius: 50, fontWeight: 700, textDecoration: 'none', fontSize: '0.9rem' }}>
              <i className="fa fa-utensils" style={{ fontSize: 13 }} /> Browse Menu
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}