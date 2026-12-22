import React, { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import Navbar from './Components/Navbar'
import Footer from './Components/Footer'
import Preloader from './Components/Preloader'
import { getRecord } from './Redux/Sagas/Services/ApiCallingService'
import {
  GET_BANNER_RED,
  GET_MAINCATEGORY_RED,
  GET_SUBCATEGORY_RED,
  GET_PRODUCT_RED,
  GET_RESTURENT_RED,
  GET_TESTIMONIAL_RED
} from './Redux/Constant'
import HomePage from './pages/HomePage'
import AboutPage from './pages/AboutPage'
import FeaturesPage from './pages/FeaturesPage'
import ProductPage from './pages/ProductPage'
import TestimonialPage from './pages/TestimonialPage'
import ContactUsPage from './pages/ContactUsPage'
import ErrorPage from './pages/ErrorPage'
import ResturentPage from './pages/ResturentPage'
import ProductDetailPage from './pages/ProductDetailPage'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import ResturentDetailPage from './pages/ResturentDetailPage'
import ProfilePage from './pages/ProfilePage'
import UpdateProfilePage from './pages/UpdateProfilePage'
import CartPage from './pages/CartPage'
import WishlistPage from './pages/WishlistPage'
import CheckoutPage from './pages/CheckoutPage'
import ConfirmationPage from './pages/ConfirmationPage'
import OrderPage from './pages/OrderPage'
import OrderDetailPage from './pages/OrderDetailPage'
import ResturentBookingPage from './pages/ResturentBookingPage'
import BookingPage from './pages/BookingPage'
import Payment from './pages/Payment'
import BookingDetailPage from './pages/BookingDetailPage'
import FeatureDetail from './pages/FeatureDetailPage'
import ForgetPasswordPage from './pages/ForgetPasswordPage'
import ResturentProductPage from './pages/ResturentProductPage'
import ResturentProductShowPage from './pages/ResturentProductShowPage'
import AddressPages from './pages/AddressPages'
import LiveOrderTrackingPage from './pages/LiveOrderTrackingPage'





const INITIAL_ENDPOINTS = [
  { collection: "banner", type: GET_BANNER_RED },
  { collection: "maincategory", type: GET_MAINCATEGORY_RED },
  { collection: "subcategory", type: GET_SUBCATEGORY_RED },
  { collection: "product", type: GET_PRODUCT_RED },
  { collection: "resturent", type: GET_RESTURENT_RED },
  { collection: "testimonial", type: GET_TESTIMONIAL_RED },
];

export default function App() {
  const dispatch = useDispatch();
  const [appReady, setAppReady] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);

  useEffect(() => {
    let active = true;
    let completed = 0;

    // Safety fallback so a slow/unreachable backend never locks the UI forever
    const fallbackTimer = setTimeout(() => {
      if (active) {
        setLoadProgress(100);
        setAppReady(true);
      }
    }, 15000);

    Promise.allSettled(
      INITIAL_ENDPOINTS.map(async ({ collection, type }) => {
        const res = await getRecord(collection);
        if (active && res?.data) {
          dispatch({ type, payload: res.data });
        }
        completed += 1;
        if (active) {
          setLoadProgress((completed / INITIAL_ENDPOINTS.length) * 100);
        }
      })
    ).finally(() => {
      clearTimeout(fallbackTimer);
      if (active) {
        setLoadProgress(100);
        setAppReady(true);
      }
    });

    return () => {
      active = false;
      clearTimeout(fallbackTimer);
    };
  }, [dispatch]);

  function ScrollHandler() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0); // scroll to top on every route change
  }, [pathname]);
  return null; // nothing to render
}
  return (
    <BrowserRouter>
      <Preloader visible={!appReady} progress={loadProgress} />
      <ScrollHandler />
        <Navbar />
        <Routes>
          <Route path='/' element={<HomePage />} />
          <Route path='/about' element={<AboutPage />} />
          <Route path='/product' element={<ProductPage />} />
          <Route path='/product/:_id' element={<ProductDetailPage />} />
          <Route path='/resturentProduct' element={<ResturentProductPage />} />
          <Route path='/resturentProduct/product' element={<ResturentProductShowPage />} />
          <Route path='/dining' element={<ResturentPage />} />
          <Route path='/resturent/:_id' element={<ResturentDetailPage />} />
          <Route path='/confirmationBooking/:_id' element={<ResturentBookingPage />} />
          <Route path='/booking' element={<BookingPage />} />
          <Route path='/testimonial' element={<TestimonialPage />} />
          <Route path='/feature' element={<FeaturesPage />} />
          <Route path='/contactus' element={<ContactUsPage />} />
          <Route path='/*' element={<ErrorPage />} />

          <Route path='/login' element={<LoginPage />} />
          <Route path='/signup' element={<SignupPage />} />
          <Route path='/profile' element={<ProfilePage />} />
          <Route path='/update-profile' element={<UpdateProfilePage />} />
          <Route path='/forgetPassword' element={<ForgetPasswordPage />} />
          <Route path='/payment/:type/:_id' element={<Payment />} />
          <Route path='/order-detail/:_id/track' element={<LiveOrderTrackingPage />} />
          


          <Route path='/cart' element={<CartPage />} />
          <Route path='/address' element={<AddressPages />} />
          <Route path='/checkout' element={<CheckoutPage />} />
          <Route path='/confirmation' element={<ConfirmationPage />} />
          <Route path='/order' element={<OrderPage />} />
          <Route path='/order-detail/:_id' element={<OrderDetailPage />} />
          <Route path='/wishlist' element={<WishlistPage />} />
          <Route path='/booking-detail/:_id' element={<BookingDetailPage />} />
          <Route path='/feature-detail' element={<FeatureDetail />} />

        </Routes>
        <Footer />
    </BrowserRouter>


  )
}