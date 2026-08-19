import React from 'react'
import { useParams, Link } from 'react-router-dom'
import LiveOrderTracking from '../Components/LiveOrderTracking'

export default function LiveOrderTrackingPage() {
  const { _id: orderId } = useParams()
  const userId = localStorage.getItem('userid') || localStorage.getItem('user_id') || (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}')?._id;
    } catch {
      return null;
    }
  })()

  if (!userId) {
    return (
      <div className="container py-5 text-center" style={{ minHeight: "50vh" }}>
        <div className="card shadow-sm p-4 mx-auto" style={{ maxWidth: 450, borderRadius: 16 }}>
          <i className="fa fa-lock text-warning mb-3" style={{ fontSize: 36 }}></i>
          <h4 className="fw-bold mb-2">Login Required</h4>
          <p className="text-muted mb-4">Please log in to your account to view live tracking for your order.</p>
          <Link to="/login" className="btn btn-primary px-4 py-2" style={{ borderRadius: 50 }}>
            Log In Now
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="container py-4" style={{ maxWidth: 760, minHeight: "75vh" }}>
      <div className="d-flex align-items-center justify-content-between mb-3">
        <div>
          <h2 className="fw-bold mb-1" style={{ fontFamily: "Playfair Display, serif" }}>Live Order Tracking</h2>
          <p className="text-muted mb-0" style={{ fontSize: "0.88rem" }}>Real-time GPS updates from your delivery partner</p>
        </div>
        <Link to={`/order-detail/${orderId}`} className="btn btn-outline-secondary btn-sm" style={{ borderRadius: 50 }}>
          <i className="fa fa-arrow-left me-1"></i> Order Details
        </Link>
      </div>
      <LiveOrderTracking orderId={orderId} userId={userId} />
    </div>
  )
}