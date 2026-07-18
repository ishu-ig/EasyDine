const mongoose = require("mongoose")

const CartSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: [true, "User Is Mendatory"]
    },
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: [true, "Product Id Is Mendatory"]
    },
    // Which product variant this cart line refers to (e.g. "Half" / "Full").
    // Needed now that price lives per-variant instead of on the product itself.
    variant: {
        type: String,
        enum: ["Half", "Full"],
        required: [true, "Variant Is Mendatory"]
    },
    qty: {
        type: Number,
        required: [true, "Quantity Is Mendatory"]
    },
    total: {
        type: Number,
        required: [true, "Price Is Mendatory"]
    },
})

const Cart = new mongoose.model("Cart", CartSchema)

module.exports = Cart