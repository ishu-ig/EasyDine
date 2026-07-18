const mongoose = require("mongoose")

const CheckoutSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: [true, "User Is Mendatory"]
    },
    orderStatus: {
        type: String,
        default: "Order Is Placed"
    },
    resturent: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Resturent",
        required: [true, "Resturent Is Mendatory"]
    },
    paymentMode: {
        type: String,
        default: "COD"
    },
    paymentStatus: {
        type: String,
        default: "Pending"
    },
    subtotal: {
        type: Number,
        required: [true, "Subtotal Feild is Mendatory"]
    },
    deliveryCharge: {
        type: Number,
        required: [true, "Shipping Feild is Mendatory"]
    },
    total: {
        type: Number,
        required: [true, "Total Feild is Mendatory"]
    },
    deliveryBoy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "DeliveryBoy",
    },
    // ── Per-order acceptance ────────────────────────────────────────────────
    // True once the assigned delivery boy has confirmed (from Assigned
    // Orders → Accept modal) that they're taking this order. Distinct from
    // DeliveryBoy.isaccept, which is an admin-side account approval flag.
    isaccept: {
        type: Boolean,
        default: false
    },
    rppid: {
        type: String,
        default: ""
    },
    // ── Live delivery-boy location for THIS order ──────────────────────────
    // Updated on every GPS tick via the partner:locationUpdate socket event
    // while the delivery boy is actively in this order's room.
    currentLocation: {
        lat: { type: Number, default: null },
        lng: { type: Number, default: null },
        updatedAt: { type: Date, default: null }
    },
    products: []
}, { timestamps: true })

const Checkout = new mongoose.model("Checkout", CheckoutSchema)

module.exports = Checkout