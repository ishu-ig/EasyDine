import React, { useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import Navbar from './Components/Navbar'
import Footer from './Components/Footer'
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





export default function App() {
  function ScrollHandler() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0); // scroll to top on every route change
  }, [pathname]);
  return null; // nothing to render
}
  return (
    <BrowserRouter>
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