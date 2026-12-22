import React from 'react'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Autoplay, Pagination } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/pagination'

/*
 * Static placeholder deals — swap `pic` for real dish images (ideally
 * cut-out / transparent-background PNGs like the reference banner, so
 * they can bleed past the card edge) and wire `link` to actual
 * product/restaurant routes once real deal data is available.
 */
const DEALS = [
    {
        id: 1,
        pic: "https://images.unsplash.com/photo-1481070555726-e2fe8357725c?auto=format&fit=crop&w=900&q=80",
        title: "Breakfast Delights",
        subtitle: "Up to 60% OFF & more",
        bg: "#F5401C",
        titleColor: "#FFD400",
        link: "/product",
    },
    {
        id: 2,
        pic: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80",
        title: "Burger Bonanza",
        subtitle: "Buy 1 Get 1 Free today",
        bg: "#2A1E6E",
        titleColor: "#FFFFFF",
        link: "/product",
    },
    {
        id: 3,
        pic: "https://images.unsplash.com/photo-1553621042-f6e147245754?auto=format&fit=crop&w=900&q=80",
        title: "Sushi Special",
        subtitle: "Flat 30% off this week",
        bg: "#0F7B6C",
        titleColor: "#FFFFFF",
        link: "/product",
    },
    {
        id: 4,
        pic: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=900&q=80",
        title: "Pizza Mania",
        subtitle: "Flat 40% off on all pizzas",
        bg: "#D6284A",
        titleColor: "#FFD400",
        link: "/product",
    },
    {
        id: 5,
        pic: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=80",
        title: "Dessert Cravings",
        subtitle: "Sweet deals up to 50% OFF",
        bg: "#B8722E",
        titleColor: "#FFFFFF",
        link: "/product",
    },
    {
        id: 6,
        pic: "https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?auto=format&fit=crop&w=900&q=80",
        title: "Healthy Bowls",
        subtitle: "Fresh salads & bowls, 25% OFF",
        bg: "#1E7A4C",
        titleColor: "#FFFFFF",
        link: "/product",
    },
]

export default function Deals() {
    return (
        <>
            <style>{`
                .deals-section {
                    background: #FFFBF7;
                    padding: clamp(40px, 8vw, 72px) 0;
                    overflow: hidden;
                }
                .deals-heading {
                    text-align: center;
                    margin-bottom: clamp(24px, 5vw, 40px);
                }
                .deals-eyebrow {
                    font-size: 0.78rem;
                    font-weight: 700;
                    letter-spacing: 0.14em;
                    color: var(--primary);
                    text-transform: uppercase;
                    margin-bottom: 8px;
                }
                .deals-title {
                    font-family: 'Playfair Display', serif;
                    font-size: clamp(1.8rem, 3.5vw, 2.6rem);
                    font-weight: 900;
                    color: var(--dark);
                    margin: 0;
                }

                .deals-swiper {
                    padding: 6px 0 48px !important;
                    overflow: hidden !important;
                }

                .deal-card {
                    position: relative;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    height: clamp(190px, 22vw, 240px);
                    border-radius: 20px;
                    overflow: hidden;
                    padding: clamp(20px, 3vw, 32px) 20px clamp(20px, 3vw, 32px) clamp(24px, 3.4vw, 36px);
                    box-shadow: 0 12px 28px rgba(0,0,0,0.12);
                }

                .deal-card-text {
                    position: relative;
                    z-index: 2;
                    max-width: 58%;
                }
                .deal-card-title {
                    font-family: 'Poppins', 'DM Sans', sans-serif;
                    font-weight: 800;
                    font-size: clamp(1.3rem, 2.6vw, 1.7rem);
                    line-height: 1.15;
                    margin: 0 0 10px;
                }
                .deal-card-subtitle {
                    color: rgba(255,255,255,0.92);
                    font-weight: 500;
                    font-size: clamp(0.85rem, 1.6vw, 1rem);
                    margin: 0 0 20px;
                }
                .deal-card-cta {
                    display: inline-block;
                    background: #fff;
                    color: var(--primary, #F5401C);
                    font-weight: 800;
                    font-size: 0.85rem;
                    letter-spacing: 0.02em;
                    padding: 11px 26px;
                    border-radius: 50px;
                    text-decoration: none;
                    box-shadow: 0 6px 16px rgba(0,0,0,0.18);
                    transition: transform 0.2s ease;
                }
                .deal-card-cta:hover {
                    transform: translateY(-2px);
                    color: var(--primary, #F5401C);
                }

                .deal-card-imgwrap {
                    position: absolute;
                    right: -8px;
                    bottom: -6px;
                    width: clamp(140px, 22vw, 200px);
                    height: clamp(140px, 22vw, 200px);
                    z-index: 1;
                }
                .deal-card-img {
                    width: 100%;
                    height: 100%;
                    object-fit: contain;
                    filter: drop-shadow(0 14px 18px rgba(0,0,0,0.35));
                }

                .deals-swiper .swiper-pagination-bullet {
                    background: var(--primary);
                    opacity: 0.35;
                }
                .deals-swiper .swiper-pagination-bullet-active {
                    opacity: 1;
                }
                @media (max-width: 768px) {
                    .deal-card {
                        height: 170px;
                        padding: 14px 12px;
                        border-radius: 14px;
                    }
                    .deal-card-text {
                        max-width: 72%;
                    }
                    .deal-card-title {
                        font-size: 1rem;
                        margin-bottom: 6px;
                    }
                    .deal-card-subtitle {
                        font-size: 0.72rem;
                        margin-bottom: 12px;
                    }
                    .deal-card-cta {
                        font-size: 0.68rem;
                        padding: 7px 14px;
                    }
                    .deal-card-imgwrap {
                        width: 90px;
                        height: 90px;
                        right: -10px;
                        bottom: -8px;
                    }
                }
            `}</style>

            <section className="deals-section">
                <div className="container">
                    <div className="deals-heading">
                        <p className="deals-eyebrow">Limited Time</p>
                        <h2 className="deals-title">Today's Best Food Deals</h2>
                    </div>

                    <Swiper
                        className="deals-swiper"
                        modules={[Autoplay, Pagination]}
                        spaceBetween={12}
                        slidesPerView={2}
                        loop={true}
                        watchSlidesProgress={true}
                        loopAdditionalSlides={2}
                        autoplay={{ delay: 4000, disableOnInteraction: false }}
                        pagination={{ clickable: true }}
                        breakpoints={{
                            640: { slidesPerView: 2, spaceBetween: 16 },
                            992: { slidesPerView: 2, spaceBetween: 20 },
                            1400: { slidesPerView: 3, spaceBetween: 20 },
                        }}
                    >
                        {DEALS.map((deal) => (
                            <SwiperSlide key={deal.id}>
                                <div className="deal-card" style={{ background: deal.bg }}>
                                    <div className="deal-card-text">
                                        <h3 className="deal-card-title" style={{ color: deal.titleColor }}>
                                            {deal.title}
                                        </h3>
                                        <p className="deal-card-subtitle">{deal.subtitle}</p>
                                        <a className="deal-card-cta" href={deal.link}>
                                            ORDER NOW
                                        </a>
                                    </div>
                                    <div className="deal-card-imgwrap">
                                        <img className="deal-card-img" src={deal.pic} alt={deal.title} />
                                    </div>
                                </div>
                            </SwiperSlide>
                        ))}
                    </Swiper>
                </div>
            </section>
        </>
    )
}