const Resturent = require("../models/Resturent")
const bcrypt = require("bcrypt")
const jwt = require("jsonwebtoken")
const { deleteFromCloudinary } = require("../cloudinaryMethods");
const { login, forgetPassword1, forgetPassword2, forgetPassword3, checkEmail } = require("../Login_ForgetPassword")
const mailer = require("../mailer/index")

const schema = require("../Password")

// ── Shared helper: extract Mongoose validation messages ───────────────────────
function extractValidationErrors(error) {
    const fields = [
        "name", "pic", "phone", "seatAvailable", "reservationPrice",
        "discount", "finalPrice", "address", "rating", "openTime", "closeTime"
    ]
    const errorMessage = {}
    if (error.keyValue) errorMessage.name = "Resturent Already Exists"
    fields.forEach(field => {
        if (error.errors?.[field]) {
            errorMessage[field] = error.errors[field].message
        }
    })
    return errorMessage
}

// ── Shared helper: strip sensitive fields before sending a record back ────────
function sanitizeResturent(doc) {
    if (!doc) return doc
    const plain = typeof doc.toObject === "function" ? doc.toObject() : doc
    delete plain.password
    delete plain.otp
    return plain
}

// ── Shared helper: send the new restaurant owner their login credentials.
//    Fire-and-forget — a failed email should never block/fail the create
//    request, since the restaurant record is already saved by this point.
function sendWelcomeEmail({ email, ownerName, name, plainPassword }) {
    mailer.sendMail({
        from: process.env.RESEND_FROM || process.env.MAIL_SENDER,
        to: email,
        subject: "Your Restaurant Account Is Ready - " + process.env.SITE_NAME,
        html: `
            <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f9f9f9;">
                <h2 style="color: #333;">Welcome, ${ownerName || "Partner"}!</h2>
                <p style="color: #555;">
                    Your restaurant "<strong>${name}</strong>" has been registered on ${process.env.SITE_NAME}.
                    Here are your login credentials:
                </p>
                <table style="border-collapse: collapse; width: 100%;">
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>Email:</strong></td>
                        <td style="padding: 8px; border: 1px solid #ddd;">${email}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>Password:</strong></td>
                        <td style="padding: 8px; border: 1px solid #ddd;">${plainPassword}</td>
                    </tr>
                </table>
                <p style="color: #555;">
                    For security, please log in and change your password as soon as possible.
                    If you need help, visit our
                    <a href="${process.env.SERVER}/contact" style="color: #007bff;">Contact Page</a>.
                </p>
                <p style="color: #555;">Best Regards, <br> Team ${process.env.SITE_NAME}</p>
            </div>
        `,
    }, (error) => {
        if (error) console.log("Welcome email failed to send:", error)
    })
}

// ── CREATE ────────────────────────────────────────────────────────────────────
async function createRecord(req, res) {
    try {
        // Check password
        if (!req.body.password) {
            return res.status(400).send({
                result: "Fail",
                reason: {
                    password: "Password Is Mandatory"
                }
            });
        }

        // Validate password
        const validationErrors = schema.validate(req.body.password, {
            list: true
        });

        if (validationErrors.length > 0) {
            const messages = {
                min: "Password must be at least 8 characters long.",
                max: "Password must not exceed 100 characters.",
                uppercase: "Password must contain at least one uppercase letter.",
                lowercase: "Password must contain at least one lowercase letter.",
                digits: "Password must contain at least one digit.",
                symbols: "Password must contain at least one special character.",
                spaces: "Password should not contain spaces.",
                oneOf: "This password is too common. Please choose another one."
            };

            return res.status(400).send({
                result: "Fail",
                reason: validationErrors.map(
                    error => messages[error] || "Invalid password."
                )
            });
        }

        // Keep the plaintext password so we can email it — never stored,
        // never sent back in any API response, only used for the one-time
        // welcome email below.
        const plainPassword = req.body.password;

        // Hash password
        const hash = await bcrypt.hash(req.body.password, 12);

        // ── Parse JSON-stringified fields ──────────────────────────────────
        // This route goes through multer (multipart/form-data), so every
        // field in req.body arrives as a plain string — including ones the
        // client JSON.stringify()'d on purpose (arrays / nested objects).
        // Handing those raw strings straight to `new Resturent(...)` throws
        // a Mongoose CastError — array-of-ObjectId fields and the nested
        // permanentLocation subdocument can't cast a raw string — which is
        // what was causing the 400. Parse them the same way updateRecord
        // already does further down in this file.
        let maincategory = req.body.maincategory;
        if (typeof maincategory === "string") {
            try { maincategory = JSON.parse(maincategory); }
            catch { maincategory = maincategory ? [maincategory] : []; }
        }

        let subcategory = req.body.subcategory;
        if (typeof subcategory === "string") {
            try { subcategory = JSON.parse(subcategory); }
            catch { subcategory = subcategory ? [subcategory] : []; }
        }

        let permanentLocation = req.body.permanentLocation;
        if (typeof permanentLocation === "string") {
            try { permanentLocation = JSON.parse(permanentLocation); }
            catch { permanentLocation = undefined; }
        }

        // Create Restaurant
        const data = new Resturent({
            ...req.body,
            maincategory: Array.isArray(maincategory) ? maincategory : (maincategory ? [maincategory] : []),
            subcategory: Array.isArray(subcategory) ? subcategory : (subcategory ? [subcategory] : []),
            ...(permanentLocation ? { permanentLocation } : {}),
            password: hash,
            role: "Resturent"
        });

        // Save uploaded image
        if (req.file) {
            data.pic = req.file.path;
        }

        await data.save();

        let finalData = await Resturent.findById(data._id)
            .populate("maincategory", ["name", "pic", "active"])
            .populate({
                path: "subcategory",
                select: "name pic active maincategory",
                populate: {
                    path: "maincategory",
                    select: "name pic active"
                }
            })

        // Never send password/otp back
        const responseData = sanitizeResturent(finalData);

        // Email the owner their login credentials (non-blocking).
        sendWelcomeEmail({
            email: data.email,
            ownerName: data.ownerName,
            name: data.name,
            plainPassword
        });

        return res.status(201).send({
            result: "Done",
            data: responseData
        });

    } catch (error) {
        // Delete uploaded image if database save fails
        if (req.file) {
            try {
                await deleteFromCloudinary(req.file.path);
            } catch (cloudinaryError) {
                console.error(
                    "Cloudinary cleanup error:",
                    cloudinaryError
                );
            }
        }

        const errorMessage = {};

        // Duplicate fields
        if (error.code === 11000) {
            if (error.keyValue?.name)
                errorMessage.name = "Restaurant with this Name Already Exists.";

            if (error.keyValue?.username)
                errorMessage.username = "Restaurant with this Username Already Exists.";

            if (error.keyValue?.email)
                errorMessage.email = "Restaurant with this Email Already Exists.";

            if (error.keyValue?.phone)
                errorMessage.phone = "Restaurant with this Contact Number Already Exists.";
        }

        // Mongoose validation errors
        if (error.errors) {
            Object.keys(error.errors).forEach(field => {
                errorMessage[field] = error.errors[field].message;
            });
        }

        if (Object.keys(errorMessage).length > 0) {
            return res.status(400).send({
                result: "Fail",
                reason: errorMessage
            });
        }

        console.error("Restaurant createRecord error:", error);

        return res.status(500).send({
            result: "Fail",
            reason: "Internal Server Error"
        });
    }
}
// ── GET ALL ───────────────────────────────────────────────────────────────────
async function getRecord(req, res) {
    try {
        let data = await Resturent.find().sort({ _id: -1 })
            .populate("maincategory", ["name", "pic", "active"])
            .populate({
                path: "subcategory",
                select: "name pic active maincategory",
                populate: {
                    path: "maincategory",
                    select: "name pic active"
                }
            })
            .select("-password -otp -reviews")
            .lean()

        res.send({ result: "Done", count: data.length, data })

    } catch (error) {
        console.error("getRecord error:", error)
        res.status(500).send({ result: "Fail", reason: "Internal Server Error" })
    }
}

// ── GET SINGLE ────────────────────────────────────────────────────────────────
async function getSingleRecord(req, res) {
    try {
        let data = await Resturent.findById(req.params._id)
            .select("-password -otp")
            .populate("reviews.user", ["name", "email"])
            .populate("maincategory", ["name", "pic", "active"])
            .populate({
                path: "subcategory",
                select: "name pic active maincategory",
                populate: {
                    path: "maincategory",
                    select: "name pic active"
                }
            })
            .lean()

        if (!data) {
            return res.status(404).send({ result: "Fail", reason: "Record Not Found" })
        }
        res.send({ result: "Done", data })

    } catch (error) {
        console.error("getSingleRecord error:", error)
        res.status(500).send({ result: "Fail", reason: "Internal Server Error" })
    }
}

// ── UPDATE (admin — full update with optional pic) ────────────────────────────
//
// Rewritten from a fetch-mutate-save() pattern to findByIdAndUpdate($set).
// Why: `.save()` re-validates the ENTIRE document, including required
// fields (password/email/ownerName) that this endpoint never touches. If
// any existing record is missing one of those (legacy data, or a prior
// buggy update — see the empty-string issue below), every future edit to
// that record would fail with "Password Is Mandatory" etc., even though
// the edit had nothing to do with those fields. findByIdAndUpdate + $set
// only validates the paths actually being written.
//
// Also guards against blanking required string fields: Mongoose's String
// `required` validator rejects "" as well as null/undefined, so a naive
// `req.body.ownerName ?? data.ownerName` will happily overwrite a valid
// value with an empty string if the client sends one (e.g. a form field
// that wasn't populated). We only apply an incoming value for those
// fields when it's a non-empty string.
async function updateRecord(req, res) {
    try {
        let data = await Resturent.findById(req.params._id);

        if (!data) {
            return res.status(404).send({
                result: "Fail",
                reason: "Record Not Found"
            });
        }

        const update = {};

        // ---------- Required string fields: never accept a blank overwrite ----------
        const nonEmptyString = (v) => typeof v === "string" && v.trim() !== "";

        if (nonEmptyString(req.body.name)) update.name = req.body.name;
        if (nonEmptyString(req.body.ownerName)) update.ownerName = req.body.ownerName;
        if (nonEmptyString(req.body.email)) update.email = req.body.email;

        // ---------- Everything else: fine to accept as-is when provided ----------
        if (req.body.phone !== undefined) update.phone = req.body.phone;
        if (req.body.seatAvailable !== undefined) update.seatAvailable = req.body.seatAvailable;
        if (req.body.reservationPrice !== undefined) update.reservationPrice = req.body.reservationPrice;
        if (req.body.discount !== undefined) update.discount = req.body.discount;
        if (req.body.finalPrice !== undefined) update.finalPrice = req.body.finalPrice;
        if (req.body.openTime !== undefined) update.openTime = req.body.openTime;
        if (req.body.closeTime !== undefined) update.closeTime = req.body.closeTime;
        if (req.body.status !== undefined) update.status = req.body.status;
        if (req.body.active !== undefined) update.active = req.body.active;
        if (req.body.isOpen !== undefined) update.isOpen = req.body.isOpen;
        if (req.body.isreservation !== undefined) {
            update.isreservation = req.body.isreservation === true || req.body.isreservation === "true";
        }

        // ---------- Maincategory ----------
        if (req.body.maincategory !== undefined) {
            let ids = req.body.maincategory;

            if (typeof ids === "string") {
                try {
                    ids = JSON.parse(ids);
                } catch {
                    ids = [ids];
                }
            }

            update.maincategory = Array.isArray(ids) ? ids : [ids];
        }

        // ---------- Subcategory ----------
        if (req.body.subcategory !== undefined) {
            let ids = req.body.subcategory;

            if (typeof ids === "string") {
                try {
                    ids = JSON.parse(ids);
                } catch {
                    ids = [ids];
                }
            }

            update.subcategory = Array.isArray(ids) ? ids : [ids];
        }

        // ---------- Permanent Location (merge with existing, same as before) ----------
        if (req.body.permanentLocation) {
            let location = req.body.permanentLocation;

            if (typeof location === "string") {
                location = JSON.parse(location);
            }

            update.permanentLocation = {
                ...data.permanentLocation.toObject(),
                ...location
            };
        }

        // ---------- Image ----------
        if (req.file) {
            const oldPic = data.pic;
            update.pic = req.file.path;

            if (oldPic) {
                try {
                    await deleteFromCloudinary(oldPic);
                } catch (err) {
                    console.log("Old image delete failed:", err);
                }
            }
        }

        const updatedDoc = await Resturent.findByIdAndUpdate(
            req.params._id,
            { $set: update },
            { new: true, runValidators: true, context: "query" }
        );

        const finalData = await Resturent.findById(updatedDoc._id)
            .populate("maincategory", ["name", "pic", "active"])
            .populate("subcategory", ["name", "pic", "active", "maincategory"])
            .select("-password -otp");

        res.send({
            result: "Done",
            data: finalData
        });

    } catch (error) {

        if (req.file) {
            await deleteFromCloudinary(req.file.path);
        }

        console.error(error);

        // Surface real validation errors (e.g. someone did send an
        // invalid phone/email) instead of always answering 500.
        if (error.errors) {
            const errorMessage = {};
            Object.keys(error.errors).forEach(field => {
                errorMessage[field] = error.errors[field].message;
            });
            return res.status(400).send({ result: "Fail", reason: errorMessage });
        }

        res.status(500).send({
            result: "Fail",
            reason: "Internal Server Error"
        });
    }
}

// ── UPDATE SINGLE (user — seatAvailable / capacity, and reservation toggle) ───
//
// Used by the "Capacity" and "Reservation" quick-action buttons: bumping
// seatAvailable, and/or flipping isreservation to true, without touching
// (or re-validating) anything else on the document. Uses findByIdAndUpdate
// for the same reason as updateRecord above — a plain .save() would
// re-validate the whole document and could fail on unrelated legacy data.
async function updateSingleRecord(req, res) {
    try {
        const update = {};

        if (req.body.seatAvailable !== undefined) {
            update.seatAvailable = req.body.seatAvailable;
        }
        if (req.body.isreservation !== undefined) {
            update.isreservation = req.body.isreservation === true || req.body.isreservation === "true";
        }

        if (Object.keys(update).length === 0) {
            return res.status(400).send({ result: "Fail", reason: "Nothing to update" });
        }

        const data = await Resturent.findByIdAndUpdate(
            req.params._id,
            { $set: update },
            { new: true, runValidators: true, context: "query" }
        );

        if (!data) {
            return res.status(404).send({ result: "Fail", reason: "Record Not Found" })
        }

        let finalData = await Resturent.findById(data._id)
            .populate("maincategory", ["name", "pic", "active"])
            .populate({
                path: "subcategory",
                select: "name pic active maincategory",
                populate: {
                    path: "maincategory",
                    select: "name pic active"
                }
            })

        res.send({ result: "Done", data: sanitizeResturent(finalData) })

    } catch (error) {
        console.error("updateSingleRecord error:", error)
        res.status(500).send({ result: "Fail", reason: "Internal Server Error" })
    }
}

// ── DELETE ────────────────────────────────────────────────────────────────────
async function deleteRecord(req, res) {
    try {
        let data = await Resturent.findById(req.params._id)
            .populate("maincategory", ["name", "pic", "active"])
            .populate({
                path: "subcategory",
                select: "name pic active maincategory",
                populate: {
                    path: "maincategory",
                    select: "name pic active"
                }
            })

        if (!data) {
            return res.status(404).send({ result: "Fail", reason: "Record Not Found" })
        }

        if (data.pic) await deleteFromCloudinary(data.pic);
        await data.deleteOne()
        res.send({ result: "Done", data: sanitizeResturent(data) })

    } catch (error) {
        console.error("deleteRecord error:", error)
        res.status(500).send({ result: "Fail", reason: "Internal Server Error" })
    }
}

// ── ADD REVIEW ────────────────────────────────────────────────────────────────
async function addReview(req, res) {
    try {
        const { rating, comment } = req.body

        if (!comment || comment.trim() === "") {
            return res.status(400).send({ result: "Fail", reason: "Comment is required" })
        }

        const parsedRating = Number(rating)
        if (isNaN(parsedRating) || parsedRating < 1 || parsedRating > 5) {
            return res.status(400).send({ result: "Fail", reason: "Rating must be a number between 1 and 5" })
        }

        let data = await Resturent.findById(req.params._id)
        if (!data) {
            return res.status(404).send({ result: "Fail", reason: "Resturent Not Found" })
        }

        const userId = (req.user?._id || req.body.user)?.toString()
        const userName = req.user?.name || req.body.name || "Anonymous"

        if (!userId) {
            return res.status(401).send({ result: "Fail", reason: "User identification is required to post a review" })
        }

        const alreadyReviewed = data.reviews.some(r => r.user?.toString() === userId)
        if (alreadyReviewed) {
            return res.status(400).send({ result: "Fail", reason: "You have already reviewed this resturent" })
        }

        data.reviews.push({
            user: userId,
            name: userName,
            rating: parsedRating,
            comment: comment.trim()
        })

        // No manual recalc needed — the pre-save hook recomputes `rating`
        // from `reviews` automatically because `reviews` was just modified.
        await data.save()

        res.status(201).send({
            result: "Done",
            reviewCount: data.reviews.length,
            averageRating: data.rating,
            reviews: data.reviews
        })

    } catch (error) {
        console.error("addReview error:", error)
        res.status(500).send({ result: "Fail", reason: "Internal Server Error" })
    }
}

// ── DELETE REVIEW (owner or admin) ────────────────────────────────────────────
async function deleteReview(req, res) {
    try {
        const { _id, reviewId } = req.params

        let data = await Resturent.findById(_id)
        if (!data) {
            return res.status(404).send({ result: "Fail", reason: "Resturent Not Found" })
        }

        const reviewIndex = data.reviews.findIndex(r => r._id.toString() === reviewId)
        if (reviewIndex === -1) {
            return res.status(404).send({ result: "Fail", reason: "Review Not Found" })
        }

        const requesterId = (req.user?._id || req.body.user)?.toString()
        const isOwner = data.reviews[reviewIndex].user?.toString() === requesterId
        const isAdmin = req.user?.role === "admin"

        if (!isOwner && !isAdmin) {
            return res.status(403).send({ result: "Fail", reason: "Not authorized to delete this review" })
        }

        data.reviews.splice(reviewIndex, 1)

        // Again, no manual recalc — the pre-save hook handles it since
        // `reviews` was modified by splice() above.
        await data.save()

        res.send({
            result: "Done",
            reviewCount: data.reviews.length,
            averageRating: data.rating,
            reviews: data.reviews
        })

    } catch (error) {
        console.error("deleteReview error:", error)
        res.status(500).send({ result: "Fail", reason: "Internal Server Error" })
    }
}

// ── GET REVIEWS ───────────────────────────────────────────────────────────────
async function getReviews(req, res) {
    try {
        let data = await Resturent.findById(req.params._id)
            .select("reviews rating")
            .populate("reviews.user", ["name", "email"])

        if (!data) {
            return res.status(404).send({ result: "Fail", reason: "Resturent Not Found" })
        }

        res.send({
            result: "Done",
            reviewCount: data.reviews.length,
            averageRating: data.rating,
            reviews: data.reviews
        })

    } catch (error) {
        console.error("getReviews error:", error)
        res.status(500).send({ result: "Fail", reason: "Internal Server Error" })
    }
}
module.exports = {
    createRecord,
    getRecord,
    getSingleRecord,
    updateRecord,
    updateSingleRecord,
    deleteRecord,
    addReview,
    deleteReview,
    getReviews,
    login: login(Resturent, { getSecretKey: () => process.env.JWT_SECRET_KEY_RESTURENT }),
    forgetPassword1: forgetPassword1(Resturent),
    forgetPassword2: forgetPassword2(Resturent),
    forgetPassword3: forgetPassword3(Resturent),
    checkEmail: checkEmail(Resturent)
}