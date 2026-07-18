import React from 'react'
import { useParams } from 'react-router-dom'
import CustomerTrackingMap from '../Components/CustomerTrackingMap'

export default function TrackOrderPage() {
    // Assumes your route is defined like: <Route path="/track/:orderId" ... />
    const { orderId } = useParams()

    // TODO: replace with the real delivery address for this order —
    // e.g. pulled from your order/checkout state (Redux, context, or an API call)
    const customerLocation = { lat: 29.968, lng: 77.546 }

    return (
        <div>
            <h2>Track Order</h2>
            <CustomerTrackingMap orderId={orderId} customerLocation={customerLocation} />
        </div>
    )
}