import React, { useEffect, useMemo, useState } from 'react';
import { getResturent } from '../Redux/ActionCreators/ResturentActionCreators';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';

const PAYMENT_MODES = [
  { id: "upi",  icon: "📱", label: "UPI"  },
  { id: "card", icon: "💳", label: "Card" },
  { id: "cash", icon: "💵", label: "Cash" },
];

function getTodayStr() {
  return new Date().toISOString().split("T")[0];
}

/* Resturent schema keeps address under `permanentLocation.address`,
   not as a flat top-level field. */
function getAddress(item) {
  return item?.permanentLocation?.address || item?.address || "";
}

/* Resturent schema keeps city under `permanentLocation.city`. */
function getCity(item) {
  return item?.permanentLocation?.city || item?.city || "";
}

/* ── Time-slot generation ────────────────────────────────────────────
 * Same generator used on the restaurant detail page: builds 1-hour
 * blocks ("13:00 - 14:00") between a restaurant's own openTime and
 * closeTime, instead of a generic fixed list. Keeping this identical
 * across both pages is what keeps the slots — and their 1hr duration —
 * consistent between the quick-booking modal here and the detail page. */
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

/* ── Same-day time-slot validation ──────────────────────────────────
 * Slots are strings like "13:00 - 14:00" (24-hr). To know whether a
 * slot has already started/passed *today*, pull out its start "HH:MM"
 * and compare in minutes-since-midnight against the current clock. */
function slotStartToMinutes(slot) {
  const match = slot.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const hh = parseInt(match[1], 10);
  const mm = parseInt(match[2], 10);
  return hh * 60 + mm;
}

/* Returns the slots that are still bookable for the given date.
 * Any date other than today has every slot available; for today,
 * only slots later than the current time remain. */
function filterSlotsForDate(allSlots, dateStr) {
  if (!dateStr || dateStr !== getTodayStr()) return allSlots;
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return allSlots.filter((slot) => {
    const mins = slotStartToMinutes(slot);
    return mins !== null && mins > nowMinutes;
  });
}

function BookingModal({ item, onClose }) {
  const [date, setDate]       = useState(getTodayStr());

  // Full set of 1-hour slots this restaurant offers, built from its own
  // openTime/closeTime — the exact same generator the detail page uses,
  // so a restaurant shows the same slots (and 1hr duration) everywhere.
  const allSlots = useMemo(
    () => generateTimeSlots(item.openTime, item.closeTime),
    [item.openTime, item.closeTime],
  );

  // Slots actually selectable for the chosen date — recomputed whenever
  // the date changes, and shrinks in real time as today's clock passes
  // each slot's start time.
  const availableSlots = useMemo(() => filterSlotsForDate(allSlots, date), [allSlots, date]);

  const [timeSlot, setTimeSlot] = useState(availableSlots[0] || "");
  const [seats, setSeats]     = useState(1);
  const [payment, setPayment] = useState("upi");
  const [confirmed, setConfirmed] = useState(false);

  // Keep the selected slot valid whenever the available list changes —
  // e.g. user picks "today" and their previously-selected evening slot
  // has already passed, or the clock ticks past the selected slot while
  // the modal is still open.
  useEffect(() => {
    if (availableSlots.length === 0) {
      if (timeSlot !== "") setTimeSlot("");
    } else if (!availableSlots.includes(timeSlot)) {
      setTimeSlot(availableSlots[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availableSlots]);

  const maxQuick = Math.min(item.seatAvailable, 5);
  const total = seats * (item.finalPrice || 0);
  const noSlotsToday = date === getTodayStr() && availableSlots.length === 0;
  const noSlotsAtAll = allSlots.length === 0;

  function handleBackdropClick(e) {
    if (e.target === e.currentTarget) onClose();
  }

  if (confirmed) {
    return (
      <div className="bm-backdrop" onClick={handleBackdropClick}>
        <div className="bm-modal">
          <div className="bm-success">
            <div className="bm-success-icon">✅</div>
            <h3>Booking Confirmed!</h3>
            <p>
              Your table for <strong>{seats} {seats === 1 ? "guest" : "guests"}</strong> at <strong>{item.name}</strong>
              <br />on <strong>{date}</strong> at <strong>{timeSlot}</strong> is reserved.
              <br /><br />
              Payment via <strong>{PAYMENT_MODES.find(p => p.id === payment)?.label}</strong>
              {" — "}<strong>₹{total.toLocaleString()}</strong>
            </p>
            <button className="bm-success-close" onClick={onClose}>Done</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bm-backdrop" onClick={handleBackdropClick}>
      <div className="bm-modal">

        {/* Header */}
        <div className="bm-header">
          <div className="bm-header-left">
            <span className="bm-label">Quick Reservation</span>
            <h2 className="bm-rest-name">{item.name}</h2>
            <p className="bm-rest-price">
              <strong>₹{item.finalPrice}</strong> per seat
              {item.discount > 0 && (
                <span style={{ marginLeft: 8, fontSize: '0.78rem', color: '#059669', fontWeight: 700 }}>
                  {item.discount}% OFF applied
                </span>
              )}
            </p>
          </div>
          <button className="bm-close" onClick={onClose} aria-label="Close">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div className="bm-sep" />

        <div className="bm-body">

          {/* Date */}
          <div className="bm-field">
            <label className="bm-field-label">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
                <line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
              Select Date
            </label>
            <input
              type="date"
              className="bm-input"
              value={date}
              min={getTodayStr()}
              onChange={e => setDate(e.target.value)}
            />
          </div>

          {/* Time Slots */}
          <div className="bm-field">
            <label className="bm-field-label">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
              </svg>
              Time Slot
              <span style={{ marginLeft: 6, fontWeight: 400, fontSize: '0.72rem', color: 'var(--gray)' }}>(1 hr each)</span>
            </label>
            {noSlotsAtAll ? (
              <p style={{ fontSize: '0.85rem', color: 'var(--gray)', margin: 0 }}>
                No time slots configured for this restaurant yet.
              </p>
            ) : noSlotsToday ? (
              <p style={{ fontSize: '0.85rem', color: 'var(--gray)', margin: 0 }}>
                <span role="img" aria-label="clock">⏰</span>{" "}
                All of today's slots have already passed. Please pick another date.
              </p>
            ) : (
              <div className="bm-slots">
                {availableSlots.map(slot => (
                  <button
                    key={slot}
                    className={`bm-slot${timeSlot === slot ? " active" : ""}`}
                    onClick={() => setTimeSlot(slot)}
                    type="button"
                  >
                    {slot}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Seats */}
          <div className="bm-field">
            <label className="bm-field-label">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
              Number of Seats
            </label>
            <div className="bm-seats-row">
              <button
                className="bm-seat-btn"
                onClick={() => setSeats(s => Math.max(1, s - 1))}
                disabled={seats <= 1}
                type="button"
                aria-label="Decrease"
              >−</button>
              <span className="bm-seat-count">{seats}</span>
              <button
                className="bm-seat-btn"
                onClick={() => setSeats(s => Math.min(maxQuick, s + 1))}
                disabled={seats >= maxQuick}
                type="button"
                aria-label="Increase"
              >+</button>
              <span className="bm-seat-note">up to {maxQuick} here</span>
            </div>
          </div>

          {/* More seats note */}
          {item.seatAvailable > 5 && (
            <div className="bm-more-note">
              <span className="bm-more-note-icon">💡</span>
              <p className="bm-more-note-text">
                Need more than 5 seats? Visit the{" "}
                <Link to={`/resturent/${item._id}`} onClick={onClose}>
                  restaurant details page
                </Link>{" "}
                to book a larger group reservation.
              </p>
            </div>
          )}

          {/* Payment Mode */}
          <div className="bm-field">
            <label className="bm-field-label">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="1" y="4" width="22" height="16" rx="2" ry="2"/>
                <line x1="1" y1="10" x2="23" y2="10"/>
              </svg>
              Payment Mode
            </label>
            <div className="bm-payment-options">
              {PAYMENT_MODES.map(p => (
                <div
                  key={p.id}
                  className={`bm-pay-option${payment === p.id ? " active" : ""}`}
                  onClick={() => setPayment(p.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={e => e.key === "Enter" && setPayment(p.id)}
                >
                  <span className="bm-pay-icon">{p.icon}</span>
                  <span className="bm-pay-name">{p.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Summary */}
          <div className="bm-summary">
            <div className="bm-summary-title">Booking Summary</div>
            <div className="bm-summary-row">
              <span>Restaurant</span>
              <span style={{ fontWeight: 600, color: 'var(--dark)' }}>{item.name}</span>
            </div>
            <div className="bm-summary-row">
              <span>Date & Time</span>
              <span style={{ fontWeight: 600, color: 'var(--dark)' }}>{date} · {timeSlot || '—'}</span>
            </div>
            <div className="bm-summary-row">
              <span>Seats × Price</span>
              <span>{seats} × ₹{item.finalPrice}</span>
            </div>
            <div className="bm-summary-row total">
              <span>Total</span>
              <span>₹{total.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bm-footer">
          <button className="bm-cancel-btn" onClick={onClose} type="button">Cancel</button>
          <button
            className="bm-confirm-btn"
            onClick={() => setConfirmed(true)}
            type="button"
            disabled={!date || !timeSlot}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            Confirm Booking
          </button>
        </div>

      </div>
    </div>
  );
}

export default function Resturent({ title }) {
  const [data, setData]           = useState([]);
  const [search, setSearch]       = useState("");
  const [bookingItem, setBookingItem] = useState(null);
  const [userCity, setUserCity]   = useState(null);
  const [showAllCities, setShowAllCities] = useState(false);
  const ResturentStateData = useSelector(state => state.ResturentStateData);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => { dispatch(getResturent()); }, [dispatch]);

  // Pull the logged-in user's own record so we know which city to match
  // restaurants against — their saved `defaultAddress.city`.
  useEffect(() => {
    (async () => {
      try {
        let response = await fetch(`${process.env.REACT_APP_BACKEND_SERVER}/api/user/${localStorage.getItem("userid")}`, {
          method: "GET",
          headers: {
            "content-type": "application/json",
            "authorization": localStorage.getItem("token"),
          },
        });
        response = await response.json();
        if (response.data) {
          setUserCity(response.data.defaultAddress?.city || null);
        } else {
          navigate("/login");
        }
      } catch (err) {
        console.error("Failed to load user for city filtering:", err);
      }
    })();
  }, [navigate]);

  // Restaurants in the user's own city (permanentLocation.city). Falls back
  // to showing everything if we don't know the user's city yet, or if they've
  // explicitly asked to see all cities.
  function cityMatches(item) {
    if (!userCity || showAllCities) return true;
    return getCity(item).trim().toLowerCase() === userCity.trim().toLowerCase();
  }

  // FIX: this effect previously only applied `cityMatches`, without checking
  // `x.active`. That meant inactive restaurants showed up on load / on city
  // toggle, but then disappeared the moment `postSearch` ran (since that
  // function DID check `x.active`). The inconsistent filter criteria between
  // the "default" list and the "searched" list is what made search look
  // broken. Now both paths apply the same `active` + `cityMatches` check.
  useEffect(() => {
    if (!Array.isArray(ResturentStateData)) return;
    setData(ResturentStateData.filter(x => x.active && cityMatches(x)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ResturentStateData.length, userCity, showAllCities]);

  /* Lock body scroll when the modal is open, AND compensate for the
     scrollbar width that disappears when overflow is hidden. Without
     this, the page (and anything set to width:100%, like a fixed
     navbar) gets a few extra pixels of width the instant the
     scrollbar vanishes, causing navbar items to shift or get clipped.
     We measure the scrollbar width and expose it as a CSS variable
     on <html> so the fixed navbar's own stylesheet can pad against
     it via `padding-right: var(--scrollbar-comp, 0px)`. */
  useEffect(() => {
    if (bookingItem) {
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = "hidden";
      document.body.style.paddingRight = `${scrollbarWidth}px`;
      document.documentElement.style.setProperty('--scrollbar-comp', `${scrollbarWidth}px`);
    } else {
      document.body.style.overflow = "";
      document.body.style.paddingRight = "";
      document.documentElement.style.setProperty('--scrollbar-comp', '0px');
    }
    return () => {
      document.body.style.overflow = "";
      document.body.style.paddingRight = "";
      document.documentElement.style.setProperty('--scrollbar-comp', '0px');
    };
  }, [bookingItem]);

  function sortFilter(option) {
    const sortedData = [...data];
    if (option === "1") sortedData.sort((x, y) => y.finalPrice - x.finalPrice);
    else if (option === "2") sortedData.sort((x, y) => x.finalPrice - y.finalPrice);
    setData(sortedData);
  }

  function postSearch(e) {
    e.preventDefault();
    const ch = search.toLowerCase();
    setData(ResturentStateData.filter(x => x.active && x.name?.toLowerCase().includes(ch) && cityMatches(x)));
  }

  return (
    <>
      <section className="rp-wrapper">

        {/* Header: count + search + sort (title now lives in the page header) */}
        <div className="rp-header">
          {data.length > 0 && (
            <p className="rp-count">
              <span>{data.length}</span> restaurants available
            </p>
          )}

          <div className="rp-controls">
            <form className="rp-search-form" onSubmit={postSearch}>
              <input
                type="search"
                className="rp-search-input"
                placeholder="Search by name…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              <button type="submit" className="rp-search-btn">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                Search
              </button>
            </form>
            <select className="rp-sort-select" onChange={e => sortFilter(e.target.value)} defaultValue="">
              <option value="" disabled>Sort by price</option>
              <option value="1">High → Low</option>
              <option value="2">Low → High</option>
            </select>
          </div>
        </div>

        {/* City filter note */}
        {userCity && (
          <div className="rp-city-note">
            <span className="rp-city-icon">📍</span>
            {showAllCities ? (
              <span>Showing restaurants from <strong>all cities</strong>.</span>
            ) : (
              <span>Showing restaurants near <strong>{userCity}</strong>.</span>
            )}
            <button
              type="button"
              className="rp-city-toggle"
              onClick={() => setShowAllCities(v => !v)}
            >
              {showAllCities ? `Show only ${userCity}` : "Show all cities"}
            </button>
          </div>
        )}

        {/* Grid */}
        {data && data.length > 0 ? (
          <div className="rp-grid">
            {data.map(item => {
              // Whether this restaurant currently accepts bookings at all:
              // it must be marked open (`status`) AND have free seats.
              const isBookable = !!item.status && item.seatAvailable > 0;

              return (
                <article key={item._id} className="rp-card">

                  <div className="rp-img-wrap">
                    <img src={item.pic} className="rp-img" alt={item.name} />
                    <div className="rp-img-overlay" />
                    {item.discount > 0 && <span className="rp-badge">{item.discount}% OFF</span>}
                    <div className="rp-rating-pill">
                      <span className="star">★</span>
                      {item.rating}
                      <span style={{ color: 'var(--gray)', fontWeight: 400 }}>/ 5</span>
                    </div>
                  </div>

                  <div className="rp-body">
                    <h2 className="rp-name">{item.name}</h2>
                    <p className="rp-address">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                      </svg>
                      {getAddress(item) || "Address not available"}
                    </p>
                    <hr className="rp-divider" />

                    {!item.status ? (
                      // Restaurant marked closed — this takes priority over
                      // seat count, since a closed place can't be booked
                      // regardless of how many seats it has on record.
                      <div className="rp-avail">
                        <span className="rp-avail-badge unavailable">
                          <span className="dot" />Currently Closed
                        </span>
                      </div>
                    ) : item.seatAvailable > 0 ? (
                      <>
                        <div className="rp-avail">
                          <span className="rp-avail-badge available">
                            <span className="dot" />Booking Open
                          </span>
                          <span className="rp-seats"><strong>{item.seatAvailable}</strong> seats left</span>
                        </div>
                        <div className="rp-price-row">
                          <span className="rp-final-price">₹{item.finalPrice}</span>
                          {item.reservationPrice && <span className="rp-original-price">₹{item.reservationPrice}</span>}
                          {item.discount > 0 && <span className="rp-discount-tag">{item.discount}% OFF</span>}
                        </div>
                      </>
                    ) : (
                      <div className="rp-avail">
                        <span className="rp-avail-badge unavailable">
                          <span className="dot" />Fully Booked
                        </span>
                      </div>
                    )}

                    <div className="rp-actions">
                      <Link to={`/resturent/${item._id}`} className="rp-btn rp-btn-outline">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                        </svg>
                        Details
                      </Link>

                      {isBookable ? (
                        <button
                          className="rp-btn rp-btn-primary"
                          onClick={() => setBookingItem(item)}
                          type="button"
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                            <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
                            <line x1="3" y1="10" x2="21" y2="10"/>
                          </svg>
                          Reserve
                        </button>
                      ) : (
                        <button
                          className="rp-btn rp-btn-primary"
                          type="button"
                          disabled
                          aria-disabled="true"
                          title={!item.status ? "This restaurant is currently closed" : "No seats available"}
                          style={{ opacity: 0.65, cursor: 'not-allowed', pointerEvents: 'none' }}
                        >
                          {!item.status ? 'Closed' : 'Full'}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rp-empty">
            <div className="rp-empty-icon">🍽️</div>
            <h3>No Restaurants Found</h3>
            <p>
              {userCity && !showAllCities
                ? `No restaurants found near ${userCity}. Try browsing all cities instead.`
                : "Try adjusting your search or check back later."}
            </p>
            {userCity && !showAllCities && (
              <button
                type="button"
                className="rp-empty-btn"
                onClick={() => setShowAllCities(true)}
              >
                Show all cities
              </button>
            )}
          </div>
        )}
      </section>

      {/* Booking Modal — isBookable already ensures this only ever opens
          for an open, available restaurant, but guard it here too in
          case bookingItem gets set some other way in the future. */}
      {bookingItem && bookingItem.status && bookingItem.seatAvailable > 0 && (
        <BookingModal
          item={bookingItem}
          onClose={() => setBookingItem(null)}
        />
      )}
    </>
  );
}