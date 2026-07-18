const mongoose = require("mongoose")

// ── Sub-schema for individual reviews ────────────────────────────────────────
const ReviewSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: [true, "User reference is required for a review"]
        },
        name: {
            type: String,
            default: "Anonymous"
        },
        rating: {
            type: Number,
            required: [true, "Rating is required"],
            min: [1, "Rating must be at least 1"],
            max: [5, "Rating cannot be greater than 5"]
        },
        comment: {
            type: String,
            required: [true, "Comment is required"],
            trim: true
        }
    },
    { timestamps: true }
)

// ── Main Resturent schema ─────────────────────────────────────────────────────
const ResturentSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            unique: true,
            required: [true, "Resturent Name Is Mandatory"],
            trim: true
        },
        ownerName:{
            type: String,
            required: [true, "Owner Name Is Mandatory"],
        },
        email:{
            type: String,
            required: [true, "Email Is Mandatory"],
        },
        pic: {
            type: String,
            default:""
        },
        phone: {
            type: Number,
            required: [true, "Contact Number Is Mandatory"]
        },
        seatAvailable: {
            type: Number,
            default:""
        },
        reservationPrice: {
            type: Number,
            default:""
        },
        discount: {
            type: Number,
            default:""
        },
        finalPrice: {
            type: Number,
            default:""
        },
        permanentLocation: {
            lat: { type: Number, default: null },
            lng: { type: Number, default: null },
            address: { type: String, default: "" },
            city: { type: String, default: "" },
            state: { type: String, default: "" },
            pin: { type: String, default: "" }
        },
        // ── Average rating (auto-computed from reviews) ───────────────────────
        rating: {
            type: Number,
            default: 0,
            min: [0, "Rating cannot be negative"],
            max: [5, "Rating cannot be greater than 5"]
        },

        openTime: {
            type: String,
            default:""
        },
        closeTime: {
            type: String,
            default:""
        },
        status: {
            type: Boolean,
            default: true
        },
        maincategory:[{
            type:mongoose.Schema.ObjectId,
            ref : "Maincategory"
        }],
        subcategory:[{
            type:mongoose.Schema.ObjectId,
            ref : "Subcategory"
        }],
        isOpen: {
            type: Boolean,
            default: true
        },
        password:{
            type: String,
            required: [true, "Password Is Mandatory"]
        },
        role:{
            type: String
        },
        otp: {
            type: String,
            default: ""
        },
        active: {
            type: Boolean,
            default: true
        },

        // ── Reviews array ─────────────────────────────────────────────────────
        reviews: {
            type: [ReviewSchema],
            default: []
        },
        isreservation:{
            type:Boolean,
            default:true
        }
    },
    { timestamps: true }
)

// ── Automatically keep rating in sync with reviews on every save,
//    so no controller code has to remember to call a recalc method.
ResturentSchema.pre("save", function (next) {
    if (this.isModified("reviews")) {
        this.rating = this.reviews.length
            ? Math.round((this.reviews.reduce((sum, r) => sum + r.rating, 0) / this.reviews.length) * 10) / 10
            : 0
    }
    next()
})

// ── Keep `isOpen` mirrored to `status` ────────────────────────────────────
// `status` and `isOpen` both represent whether a restaurant is currently
// open, but nothing tied them together — a controller/admin action that
// only touched `status` (as this codebase's admin toggle used to) left
// `isOpen` stuck at whatever it was, forever. These two hooks cover both
// ways a restaurant document gets updated, so the fields can't drift apart
// again regardless of which write path is used:
//   1. `.save()` on a fetched document           → document middleware
//   2. findOneAndUpdate / updateOne / updateMany  → query middleware
// (findByIdAndUpdate goes through findOneAndUpdate internally, so it's
// covered too.)
ResturentSchema.pre("save", function (next) {
    if (this.isModified("status")) {
        this.isOpen = this.status
    }
    next()
})

ResturentSchema.pre(["findOneAndUpdate", "updateOne", "updateMany"], function (next) {
    const update = this.getUpdate() || {}
    const setBlock = update.$set || update
    if (Object.prototype.hasOwnProperty.call(setBlock, "status")) {
        setBlock.isOpen = setBlock.status
        if (update.$set) {
            update.$set = setBlock
        } else {
            this.setUpdate(setBlock)
        }
    }
    next()
})

const Resturent = mongoose.model("Resturent", ResturentSchema)

module.exports = Resturent