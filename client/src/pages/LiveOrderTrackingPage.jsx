import React from 'react'
import { useParams } from 'react-router-dom'
import LiveOrderTracking from '../Components/LiveOrderTracking'

export default function LiveOrderTrackingPage() {
  const { _id: orderId } = useParams()
  const userId = JSON.parse(localStorage.getItem('user'))?._id // adjust to however you store the logged-in user

  if (!userId) {
    return <p>Please log in to track your order.</p>
  }

  return (
    <div style={{ maxWidth: 640, margin: '0 auto', padding: '16px' }}>
      <h2>Track Order</h2>
      <LiveOrderTracking orderId={orderId} userId={userId} />
    </div>
  )
}