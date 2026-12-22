import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import About from "../Components/About";
import Features from "../Components/Features";
import Products from "../Components/Products";
import Deals from "../Components/Deals";
import Testimonials from "../Components/Testimonials";
import CategorySlider from "../Components/CategorySlider";
import RestaurantMenuSlider from "../Components/ResturentMenuSlider";
import NotLoggedInModal from "../Components/NoLoggedInModel";

import { getBanner } from "../Redux/ActionCreators/BannerActionCreators";
import { getMaincategory } from "../Redux/ActionCreators/MaincategoryActionCreators";
import { getSubcategory } from "../Redux/ActionCreators/SubcategoryActionCreators";
import { getProduct } from "../Redux/ActionCreators/ProductActionCreators";
import { getResturent } from "../Redux/ActionCreators/ResturentActionCreators";
import ResturentSlider from "../Components/ResturentSlider";

// How long to wait on the homepage before nudging a logged-out visitor.
// Bump this up/down as needed — currently 2 minutes.
const LOGIN_PROMPT_DELAY_MS = 2 * 60 * 1000;

function isLoggedIn() {
  // Different parts of the app have used either key historically, so check both.
  return !!localStorage.getItem("login") || !!localStorage.getItem("islogin");
}

export default function HomePage() {
  const BannerStateData = useSelector((state) => state.BannerStateData);
  const MaincategoryStateData = useSelector(
    (state) => state.MaincategoryStateData,
  );
  const SubcategoryStateData = useSelector(
    (state) => state.SubcategoryStateData,
  );
  const ProductStateData = useSelector((state) => state.ProductStateData);
  const ResturentStateData = useSelector((state) => state.ResturentStateData);
  const [loginModal, setLoginModal] = useState({ visible: false, message: "" });

  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    if (BannerStateData.length === 0) dispatch(getBanner());
    if (MaincategoryStateData.length === 0) dispatch(getMaincategory());
    if (SubcategoryStateData.length === 0) dispatch(getSubcategory());
    if (ProductStateData.length === 0) dispatch(getProduct());
    if (ResturentStateData.length === 0) dispatch(getResturent());
  }, [dispatch]);

  // After the visitor has been on the homepage a while, nudge them to log in
  // if they haven't already — but never auto-redirect, just inform.
  useEffect(() => {
    if (isLoggedIn()) return;

    const timer = setTimeout(() => {
      if (!isLoggedIn()) {
        setLoginModal({
          visible: true,
          message:
            "Log in to unlock the full service — track orders, save favorites, and book tables.",
        });
      }
    }, LOGIN_PROMPT_DELAY_MS);

    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <NotLoggedInModal
        visible={loginModal.visible}
        message={loginModal.message}
        navigate={navigate}
        onClose={() => setLoginModal({ visible: false, message: "" })}
        allowDismiss={true}
      />
      {/* Carousel Start */}
      <div
        className="container-fluid p-0 mb-5 wow fadeIn"
        data-wow-delay="0.1s"
      >
        <div
          id="header-carousel"
          className="carousel slide"
          data-bs-ride="carousel"
        >
          <div className="carousel-inner">
            {BannerStateData &&
              BannerStateData.filter((item) => item.active).map(
                (item, index) => (
                  <div
                    key={item._id}
                    className={`carousel-item ${index === 0 ? "active" : ""}`}
                    style={{ position: "relative" }}
                  >
                    <img
                      className="w-100"
                      src={item.pic}
                      alt={item.title}
                      style={{
                        height: "clamp(420px, 60vh, 580px)",
                        objectFit: "cover",
                        filter: "brightness(0.92)",
                      }}
                    />

                    {/* Gradient Scrim for crisp readability */}
                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        background:
                          "linear-gradient(90deg, rgba(20,16,14,0.85) 0%, rgba(20,16,14,0.45) 55%, transparent 100%)",
                        pointerEvents: "none",
                      }}
                    />

                    <div className="carousel-caption d-flex align-items-center" style={{ top: 0, bottom: 0, left: 0, right: 0 }}>
                      <div className="container">
                        <div className="row justify-content-start">
                          <div className="col-lg-7 text-start">
                            {/* Floating Badge */}
                            <div
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "8px",
                                background: "rgba(255, 255, 255, 0.15)",
                                backdropFilter: "blur(10px)",
                                WebkitBackdropFilter: "blur(10px)",
                                border: "1px solid rgba(255, 255, 255, 0.25)",
                                padding: "6px 16px",
                                borderRadius: "50px",
                                color: "#fff",
                                fontSize: "0.85rem",
                                fontWeight: "600",
                                marginBottom: "18px",
                              }}
                              className="anim-float"
                            >
                              <span style={{ color: "var(--secondary)" }}>🔥</span> Special Deal & Fast Delivery
                            </div>

                            <h1
                              className="display-3 mb-4 text-white animated slideInDown"
                              style={{
                                fontFamily: "'Playfair Display', serif",
                                fontWeight: 900,
                                lineHeight: 1.15,
                                textShadow: "0 4px 18px rgba(0,0,0,0.35)",
                                fontSize: "clamp(2rem, 5vw, 3.6rem)",
                              }}
                            >
                              {item.title}
                            </h1>

                            <div className="d-flex flex-wrap gap-3">
                              {item.link ? (
                                <a
                                  href={item.link}
                                  className="btn btn-primary rounded-pill py-3 px-5"
                                  style={{
                                    boxShadow: "0 8px 24px rgba(200,64,10,0.4)",
                                    fontSize: "0.95rem",
                                    letterSpacing: "0.02em",
                                  }}
                                >
                                  Explore Now <i className="fa fa-arrow-right ms-2"></i>
                                </a>
                              ) : (
                                <a
                                  href="/product"
                                  className="btn btn-primary rounded-pill py-3 px-5"
                                  style={{
                                    boxShadow: "0 8px 24px rgba(200,64,10,0.4)",
                                    fontSize: "0.95rem",
                                    letterSpacing: "0.02em",
                                  }}
                                >
                                  Order Delicious Food <i className="fa fa-utensils ms-2"></i>
                                </a>
                              )}
                              <a
                                href="/dining"
                                className="btn btn-outline-light rounded-pill py-3 px-4"
                                style={{
                                  borderColor: "rgba(255,255,255,0.4)",
                                  backdropFilter: "blur(6px)",
                                  fontSize: "0.95rem",
                                }}
                              >
                                Book a Table
                              </a>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ),
              )}
          </div>

          <button
            className="carousel-control-prev"
            type="button"
            data-bs-target="#header-carousel"
            data-bs-slide="prev"
            style={{ width: "8%", opacity: 0.8 }}
          >
            <span
              className="carousel-control-prev-icon"
              aria-hidden="true"
            ></span>
            <span className="visually-hidden">Previous</span>
          </button>

          <button
            className="carousel-control-next"
            type="button"
            data-bs-target="#header-carousel"
            data-bs-slide="next"
            style={{ width: "8%", opacity: 0.8 }}
          >
            <span
              className="carousel-control-next-icon"
              aria-hidden="true"
            ></span>
            <span className="visually-hidden">Next</span>
          </button>
        </div>
      </div>
      {/* Carousel End */}

      <CategorySlider
        title="Main Categories"
        type="mc"
        data={MaincategoryStateData.filter((x) => x.active)}
      />

      <About />

      <Features />

      <CategorySlider
        title="Sub Categories"
        type="sc"
        data={SubcategoryStateData.filter((x) => x.active)}
      />

      <Products
        data={ProductStateData.filter((x) => x.active).slice(0, 12)}
        show={true}
      />

      <Deals />

      {/* Homepage teaser: only 3 restaurant rows, no pagination, links out to the full listing */}
      <RestaurantMenuSlider
        data={ProductStateData.filter((x) => x.active)}
        maxRestaurants={3}
        viewAllTo="/resturentProduct"
      />
      <ResturentSlider
        title="Dining"
        data={ResturentStateData.filter((x) => x.active)}
      />
      <Testimonials />
    </>
  );
}
