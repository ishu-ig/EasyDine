import React, { useEffect, useState } from 'react'
import { Swiper, SwiperSlide } from "swiper/react";
import { EffectCoverflow, Pagination, Autoplay } from "swiper/modules";
import "swiper/css";
import "swiper/css/effect-coverflow";
import "swiper/css/pagination";
import { useDispatch, useSelector } from 'react-redux';
import { getTestimonial } from "../Redux/ActionCreators/TestimonialActionCreators";

/* ────────────────────────────────────────────────────────────
   About — intro block used on the Home page (title=undefined)
   and on the dedicated About page (title="About Us")
   ──────────────────────────────────────────────────────────── */
export default function About({ title }) {
    const isPage = title === "About Us";

    return (
        <>
            {/* About Section */}
            <div style={{ padding: '80px 0', background: isPage ? 'linear-gradient(135deg, #FDF6EE 0%, #FFF8F3 100%)' : '#fff' }}>
                <div className="container">
                    <div className="row g-5 align-items-center">

                        {/* Image Column */}
                        <div className="col-lg-6 wow fadeIn" data-wow-delay="0.1s">
                            <div style={{ position: 'relative', padding: '20px 20px 20px 0' }}>
                                {/* Decorative background block */}
                                <div style={{
                                    position: 'absolute',
                                    top: 0, left: 0,
                                    width: '75%', height: '85%',
                                    background: 'rgba(200,64,10,0.07)',
                                    borderRadius: '20px',
                                    zIndex: 0
                                }}></div>

                                <img
                                    className="img-fluid"
                                    src="img/a1.jpg"
                                    alt="Fresh food delivery"
                                    style={{
                                        borderRadius: '16px',
                                        position: 'relative',
                                        zIndex: 1,
                                        boxShadow: '0 20px 60px rgba(28,16,9,0.15)',
                                        width: '100%',
                                        objectFit: 'cover',
                                        maxHeight: '420px'
                                    }}
                                />

                                {/* Floating badge */}
                                <div style={{
                                    position: 'absolute',
                                    bottom: '30px',
                                    right: '0px',
                                    background: '#C8400A',
                                    color: '#fff',
                                    borderRadius: '16px',
                                    padding: '16px 20px',
                                    zIndex: 2,
                                    boxShadow: '0 8px 24px rgba(200,64,10,0.35)',
                                    textAlign: 'center',
                                    minWidth: '100px'
                                }}>
                                    <p style={{ margin: '0 0 2px', fontSize: '1.6rem', fontWeight: '800', fontFamily: "'Playfair Display', serif", lineHeight: 1 }}>10+</p>
                                    <p style={{ margin: 0, fontSize: '0.72rem', fontWeight: '600', opacity: 0.9, letterSpacing: '0.04em', textTransform: 'uppercase' }}>Years of<br />Excellence</p>
                                </div>
                            </div>
                        </div>

                        {/* Text Column */}
                        <div className="col-lg-6 wow fadeIn" data-wow-delay="0.5s">
                            {/* Eyebrow label */}
                            <span style={{
                                display: 'inline-block',
                                background: 'rgba(200,64,10,0.1)',
                                color: '#C8400A',
                                fontSize: '0.78rem',
                                fontWeight: '700',
                                letterSpacing: '0.08em',
                                textTransform: 'uppercase',
                                padding: '5px 16px',
                                borderRadius: '50px',
                                marginBottom: '16px'
                            }}>
                                About EazyDine
                            </span>

                            <h2 style={{
                                fontFamily: "'Playfair Display', serif",
                                fontSize: 'clamp(1.75rem, 3vw, 2.5rem)',
                                fontWeight: '700',
                                color: '#1C1009',
                                lineHeight: '1.25',
                                marginBottom: '20px'
                            }}>
                                We Provide Best Fresh Food To Your Door Steps
                            </h2>

                            <p style={{ color: '#7A6E65', lineHeight: '1.8', marginBottom: '28px', fontSize: '0.95rem' }}>
                                Tempor erat elitr rebum at clita. Diam dolor diam ipsum sit. Aliqu diam amet diam et eos. Clita erat ipsum et lorem et sit, sed stet lorem sit clita duo justo magna dolore erat amet.
                            </p>

                            {/* Feature list */}
                            <div style={{ marginBottom: '32px' }}>
                                {[
                                    { icon: 'fa-seedling', label: 'Best Quality Food', desc: 'Farm-fresh ingredients, carefully sourced daily.' },
                                    { icon: 'fa-bolt', label: 'On Time Delivery', desc: 'Your order arrives hot and on schedule — always.' },
                                    { icon: 'fa-headset', label: 'Customer Support', desc: '24/7 dedicated support for every order.' }
                                ].map(({ icon, label, desc }) => (
                                    <div key={label} style={{
                                        display: 'flex',
                                        gap: '16px',
                                        alignItems: 'flex-start',
                                        marginBottom: '18px'
                                    }}>
                                        <div style={{
                                            width: '44px', height: '44px', flexShrink: 0,
                                            background: 'rgba(200,64,10,0.1)',
                                            borderRadius: '12px',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                                        }}>
                                            <i className={`fa ${icon}`} style={{ color: '#C8400A', fontSize: '16px' }}></i>
                                        </div>
                                        <div>
                                            <p style={{ margin: '0 0 2px', fontWeight: '600', fontSize: '0.95rem', color: '#1C1009' }}>{label}</p>
                                            <p style={{ margin: 0, fontSize: '0.85rem', color: '#7A6E65' }}>{desc}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {!isPage && (
                                <a
                                    href="/about"
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '10px',
                                        background: '#C8400A',
                                        color: '#fff',
                                        padding: '13px 28px',
                                        borderRadius: '50px',
                                        fontWeight: '700',
                                        fontSize: '0.9rem',
                                        textDecoration: 'none',
                                        fontFamily: "'DM Sans', sans-serif",
                                        boxShadow: '0 8px 20px rgba(200,64,10,0.28)',
                                        transition: 'all 0.3s ease'
                                    }}
                                    onMouseEnter={e => { e.currentTarget.style.background = '#1A1A2E'; e.currentTarget.style.transform = 'translateY(-2px)' }}
                                    onMouseLeave={e => { e.currentTarget.style.background = '#C8400A'; e.currentTarget.style.transform = 'translateY(0)' }}
                                >
                                    Read More
                                    <i className="fa fa-arrow-right" style={{ fontSize: '13px' }}></i>
                                </a>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}

/* ────────────────────────────────────────────────────────────
   Stars — small helper used by Testimonials
   ──────────────────────────────────────────────────────────── */
function Stars({ count = 5 }) {
  return (
    <div style={{ display: 'flex', gap: 3, marginBottom: 12 }}>
      {Array.from({ length: count }).map((_, i) => (
        <i key={i} className="fa fa-star" style={{ color: 'var(--secondary)', fontSize: '0.75rem' }}></i>
      ))}
    </div>
  );
}

/* ────────────────────────────────────────────────────────────
   Testimonials — customer review carousel (named export so it
   can be reused from About.jsx or a page-level component)
   ──────────────────────────────────────────────────────────── */
export function Testimonials() {
  const TestimonialStateData = useSelector(state => state.TestimonialStateData);
  const dispatch = useDispatch();
  const [slidePerViews, setSlidePerViews] = useState(window.innerWidth < 1000 ? 1 : 3);

  useEffect(() => {
    const handleResize = () => setSlidePerViews(window.innerWidth < 1000 ? 1 : 3);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (TestimonialStateData.length === 0) dispatch(getTestimonial());
  }, [TestimonialStateData.length, dispatch]);

  const swiperOptions = {
    effect: 'coverflow',
    grabCursor: true,
    centeredSlides: true,
    slidesPerView: slidePerViews,
    coverflowEffect: {
      rotate: 40,
      stretch: 0,
      depth: 120,
      modifier: 1,
      slideShadows: false,
    },
    pagination: { clickable: true },
    loop: true,
    autoplay: { delay: 4000, disableOnInteraction: false },
    modules: [EffectCoverflow, Pagination, Autoplay],
    className: "mySwiper",
  };

  return (
    <section style={{
      padding: '90px 0',
      background: 'linear-gradient(180deg, #FDF6EE 0%, #FFF8F0 100%)',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Decorative large quote */}
      <div style={{
        position: 'absolute',
        top: 40,
        left: '50%',
        transform: 'translateX(-50%)',
        fontFamily: 'Playfair Display, serif',
        fontSize: '20rem',
        color: 'rgba(200,64,10,0.04)',
        lineHeight: 1,
        pointerEvents: 'none',
        userSelect: 'none',
        zIndex: 0,
      }}>
        "
      </div>

      <div className="container" style={{ position: 'relative', zIndex: 1 }}>
        {/* Section header */}
        <div className="text-center mb-5">
          <p style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.15em', color: 'var(--primary)', textTransform: 'uppercase', marginBottom: 8 }}>
            Testimonials
          </p>
          <h2 style={{ fontFamily: 'Playfair Display, serif', fontSize: 'clamp(1.8rem, 3.5vw, 2.6rem)', fontWeight: 900, color: 'var(--dark)', marginBottom: 12 }}>
            What Our Customers Say
          </h2>
          <p style={{ color: 'var(--gray)', maxWidth: 480, margin: '0 auto', fontSize: '0.95rem' }}>
            Real experiences from people who love dining with us.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 16 }}>
            <span style={{ width: 36, height: 3, background: 'var(--primary)', borderRadius: 2, display: 'block' }} />
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--secondary)', display: 'block' }} />
            <span style={{ width: 56, height: 3, background: 'var(--secondary)', borderRadius: 2, display: 'block', opacity: 0.5 }} />
          </div>
        </div>

        <Swiper {...swiperOptions} style={{ paddingBottom: 50 }}>
          {TestimonialStateData.map((item) => (
            <SwiperSlide key={item._id}>
              {({ isActive }) => (
                <div style={{
                  background: isActive
                    ? 'linear-gradient(135deg, var(--primary) 0%, #E86834 100%)'
                    : 'white',
                  borderRadius: 24,
                  padding: '32px 28px',
                  boxShadow: isActive
                    ? '0 24px 60px rgba(200,64,10,0.3)'
                    : '0 4px 20px rgba(28,16,9,0.07)',
                  border: isActive ? 'none' : '1px solid rgba(200,64,10,0.1)',
                  transition: 'all 0.4s ease',
                  position: 'relative',
                  overflow: 'hidden',
                }}>
                  {/* Big quote decoration */}
                  <div style={{
                    position: 'absolute',
                    top: -10,
                    right: 20,
                    fontFamily: 'Playfair Display, serif',
                    fontSize: '8rem',
                    color: isActive ? 'rgba(255,255,255,0.12)' : 'rgba(200,64,10,0.06)',
                    lineHeight: 1,
                    pointerEvents: 'none',
                  }}>
                    "
                  </div>

                  <Stars />

                  {/* Message */}
                  <p style={{
                    color: isActive ? 'rgba(255,255,255,0.9)' : 'var(--gray)',
                    fontSize: '0.9rem',
                    lineHeight: 1.75,
                    marginBottom: 24,
                    maxHeight: 160,
                    overflowY: 'auto',
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                  }}>
                    {item.message}
                  </p>

                  {/* Divider */}
                  <div style={{
                    height: 1,
                    background: isActive ? 'rgba(255,255,255,0.2)' : 'rgba(200,64,10,0.1)',
                    marginBottom: 20,
                  }} />

                  {/* Author */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <img
                      src={item.pic}
                      alt={item.name}
                      style={{
                        width: 52, height: 52,
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: isActive ? '3px solid rgba(255,255,255,0.4)' : '3px solid rgba(200,64,10,0.15)',
                        flexShrink: 0,
                      }}
                    />
                    <div>
                      <h5 style={{
                        margin: 0,
                        fontFamily: 'Playfair Display, serif',
                        fontWeight: 700,
                        fontSize: '0.95rem',
                        color: isActive ? 'white' : 'var(--dark)',
                      }}>
                        {item.name}
                      </h5>
                      <span style={{
                        fontSize: '0.8rem',
                        color: isActive ? 'rgba(255,255,255,0.65)' : 'var(--gray)',
                        fontStyle: 'italic',
                      }}>
                        {item.profession}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  );
}