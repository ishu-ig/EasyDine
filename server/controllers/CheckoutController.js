const Checkout = require("../models/Checkout")
const Razorpay = require("razorpay")
const mailer = require("../mailer/index")

// Fields pulled from the top-level Checkout.resturent ref wherever an order
// is returned. Adjust the select list to match whatever the Resturent
// schema actually exposes (name is the only one guaranteed here).
const RESTURENT_FIELDS = "name pic permanentLocation phone"

// Nested populate config for the user's default address. Reused everywhere
// a Checkout is fetched so the customer's saved address is always available
// as data.user.defaultAddress.{address,city,state,pin} on the frontend.
const USER_POPULATE = {
    path: "user",
    select: "name username email phone defaultAddress",
    populate: { path: "defaultAddress", select: "address city state pin" }
}

//Payment API
async function order(req, res) {
    try {
        const instance = new Razorpay({
            key_id: process.env.RPKEYID,
            key_secret: process.env.RPSECRETKEY,
        });

        const options = {
            amount: req.body.amount * 100,
            currency: "INR"
        };

        instance.orders.create(options, (error, order) => {
            if (error) {
                console.log(error);
                return res.status(500).json({ message: "Something Went Wrong!" });
            }
            res.json({ data: order });
        });
    } catch (error) {
        res.status(500).json({ message: "Internal Server Error!" });
        console.log(error);
    }
}

// In verifyOrder — after payment success, update status to confirmed
async function verifyOrder(req, res) {
    try {
        var check = await Checkout.findOne({ _id: req.body.checkid })
        if (!check) {
            return res.status(404).json({ message: "Order not found!" });
        }

        // Verify Razorpay signature first
        const crypto = require("crypto");
        const generated_signature = crypto
            .createHmac("sha256", process.env.RPSECRETKEY)
            .update(req.body.razorpay_order_id + "|" + req.body.razorpay_payment_id)
            .digest("hex");

        if (generated_signature !== req.body.razorpay_signature) {
            // ❌ Payment failed — delete the pending order
            await Checkout.findByIdAndDelete(req.body.checkid);
            return res.status(400).json({ result: "Fail", message: "Payment verification failed! Order cancelled." });
        }

        // ✅ Payment success — confirm the order
        check.rppid = req.body.razorpay_payment_id;
        check.paymentStatus = "Done";
        check.paymentMode = "Net Banking";
        check.orderStatus = "Order is Placed"; // confirm order
        await check.save();

        res.send({ result: "Done", message: "Payment Successful" });

    } catch (error) {
        console.log(error);
        res.status(500).json({ message: "Internal Server Error!" });
    }
}

async function createRecord(req, res) {
    try {
        // If Net Banking, save with "Payment Pending" status initially
        const isNetBanking = req.body.paymentMode === "Net Banking";

        let data = new Checkout({
            ...req.body,
            orderStatus: isNetBanking ? "Awaiting Payment" : "Order is Placed",
            paymentStatus: isNetBanking ? "Pending" : req.body.paymentStatus,
        });

        await data.save();

        let finalData = await Checkout.findOne({ _id: data._id })
            .populate(USER_POPULATE)
            .populate(
                "deliveryBoy",
                "name username email phone pic permanentLocation currentLocation isaccept isfree active"
            )
            .populate("resturent", RESTURENT_FIELDS)
            .populate({
                path: "products.product",
                select: "name mincategory resturent basePrice pic",
                populate: [
                    { path: "maincategory", select: "-_id name" },
                    { path: "resturent", select: "-_id name" }
                ],
            });

        res.send({ result: "Done", data: finalData });

    } catch (error) {
        console.error("Checkout createRecord error:", error);
        let errorMessage = {};
        error.errors?.user ? errorMessage.user = error.errors.user.message : null;
        error.errors?.resturent ? errorMessage.resturent = error.errors.resturent.message : null;
        error.errors?.subtotal ? errorMessage.subtotal = error.errors.subtotal.message : null;
        error.errors?.deliveryCharge ? errorMessage.deliveryCharge = error.errors.deliveryCharge.message : null;
        error.errors?.total ? errorMessage.total = error.errors.total.message : null;

        if (Object.values(errorMessage).length === 0) {
            res.status(500).send({ result: "Fail", reason: "Internal Server Error" });
        } else {
            res.status(400).send({ result: "Fail", reason: errorMessage });
        }
    }
}
async function getRecord(req, res) {
    try {
        let data = await Checkout.find().sort({ _id: -1 })
            .populate(USER_POPULATE)
            .populate(
                "deliveryBoy",
                "name username email phone pic permanentLocation currentLocation isaccept isfree active"
            )
            .populate("resturent", RESTURENT_FIELDS)
            .populate({
                path: "products.product",
                select: "name mincategory resturent basePrice pic",
                populate: [
                    {
                        path: "maincategory",
                        select: "-_id name"
                    },
                    {
                        path: "resturent",
                        select: "-_id name"
                    }
                ],
                options: {
                    slice: {
                        pic: 1
                    }
                }
            })
        res.send({
            result: "Done",
            count: data.length,
            data: data
        })
    } catch (error) {
        console.log(error)
        res.status(500).send({
            result: "Fail",
            reason: "Internal Server Error"
        })
    }
}

async function getUserRecord(req, res) {
    try {
        let data = await Checkout.find({ user: req.params.userid }).sort({ _id: -1 })
            .populate(USER_POPULATE)
            .populate(
                "deliveryBoy",
                "name username email phone pic permanentLocation currentLocation isaccept isfree active"
            )
            .populate("resturent", RESTURENT_FIELDS)
            .populate({
                path: "products.product",
                select: "name mincategory resturent basePrice pic",
                populate: [
                    {
                        path: "maincategory",
                        select: "-_id name"
                    },
                    {
                        path: "resturent",
                        select: "-_id name"
                    }
                ],
                options: {
                    slice: {
                        pic: 1
                    }
                }
            })
        res.send({
            result: "Done",
            count: data.length,
            data: data
        })
    } catch (error) {
        console.log(error)
        res.status(500).send({
            result: "Fail",
            reason: "Internal Server Error"
        })
    }
}

async function getSingleRecord(req, res) {
    try {
        let data = await Checkout.findOne({ _id: req.params._id })
            .populate(USER_POPULATE)
            .populate(
                "deliveryBoy",
                "name username email phone pic permanentLocation currentLocation isaccept isfree active"
            )
            .populate("resturent", RESTURENT_FIELDS)
            .populate({
                path: "products.product",
                select: "name mincategory resturent basePrice pic",
                populate: [
                    {
                        path: "maincategory",
                        select: "-_id name"
                    },
                    {
                        path: "resturent",
                        select: "-_id name"
                    }
                ],
                options: {
                    slice: {
                        pic: 1
                    }
                }
            })
        if (data) {
            res.send({
                result: "Done",
                data: data
            })
        }
        else {
            res.status(404).send({
                result: "Fail",
                reason: "Record Not Found"
            })
        }
    } catch (error) {
        res.status(500).send({
            result: "Fail",
            reason: "Internal Server Error"
        })
    }
}

async function updateRecord(req, res) {
    try {
        let data = await Checkout.findOne({ _id: req.params._id })
        if (data) {
            let previousOrderStatus = data.orderStatus
            let previousDeliveryBoy = data.deliveryBoy ? data.deliveryBoy.toString() : null
            let previousIsAccept = data.isaccept
            data.orderStatus = req.body.orderStatus ?? data.orderStatus
            data.paymentMode = req.body.paymentMode ?? data.paymentMode
            data.paymentStatus = req.body.paymentStatus ?? data.paymentStatus
            data.deliveryBoy = req.body.deliveryBoy ?? data.deliveryBoy
            // Delivery boy's own confirmation that they're taking this order
            // (set from the Accept modal on Assigned Orders). Checked with
            // typeof so `false` isn't treated the same as "not provided".
            data.isaccept = typeof req.body.isaccept === "boolean" ? req.body.isaccept : data.isaccept
            data.rppid = req.body.rppid ?? data.rppid
            await data.save()

            // ── Push real-time update to anyone in this order's tracking room ──
            // Covers the case where status is changed here (REST, e.g. from an
            // admin/restaurant dashboard) instead of via the updateOrderStatus
            // socket event. Without this, live tracking screens go stale.
            const io = req.app.get("io")
            if (io && req.body.orderStatus && req.body.orderStatus !== previousOrderStatus) {
                io.to(`order_${data._id}`).emit("orderStatusUpdate", {
                    orderId: data._id,
                    status: data.orderStatus,
                    updatedAt: Date.now()
                })
            }
            if (io && req.body.deliveryBoy && req.body.deliveryBoy.toString() !== previousDeliveryBoy) {
                io.to(`order_${data._id}`).emit("deliveryBoyAssigned", {
                    orderId: data._id,
                    deliveryBoy: data.deliveryBoy
                })
            }

            // ── Delivery boy confirmed pickup from Assigned Orders ─────────────
            // Lets any customer/restaurant screen already watching this order's
            // tracking room know the order has actually been accepted (as
            // opposed to merely admin-assigned).
            if (io && data.isaccept && data.isaccept !== previousIsAccept) {
                io.to(`order_${data._id}`).emit("orderAccepted", {
                    orderId: data._id,
                    deliveryBoy: data.deliveryBoy,
                    updatedAt: Date.now()
                })
            }

            // ── Push to every online delivery boy the moment it's ready ──────
            // "Packing" is the signal (set by the admin/restaurant) that the
            // order can be claimed. IncomingOrderModal.jsx is listening for
            // this on every delivery boy's dashboard.
            if (io && req.body.orderStatus && req.body.orderStatus !== previousOrderStatus
                && req.body.orderStatus.toLowerCase() === "packing" && !data.deliveryBoy) {

                const populated = await Checkout.findById(data._id)
                    .populate("user", "address city state pin")
                    .populate(
                        "deliveryBoy",
                        "name username email phone pic permanentLocation currentLocation isaccept isfree active"
                    )
                    .populate("resturent", "name address")
                    .lean();

                broadcastNewOrder(io, {
                    orderId: data._id.toString(),
                    resturent: {
                        name: populated?.resturent?.name,
                        address: populated?.resturent?.address
                    },
                    dropoff: {
                        address: populated?.user?.address,
                        city: populated?.user?.city,
                        state: populated?.user?.state,
                        pin: populated?.user?.pin
                    },
                    itemCount: Array.isArray(populated?.products) ? populated.products.length : 0,
                    paymentMode: populated?.paymentMode,
                    total: populated?.total
                });
            }

            let finalData = await Checkout.findOne({ _id: data._id })
                .populate(USER_POPULATE)
                .populate(
                    "deliveryBoy",
                    "name username email phone pic permanentLocation currentLocation isaccept isfree active"
                )
                .populate("resturent", RESTURENT_FIELDS)
                .populate({
                    path: "products.product",
                    select: "name mincategory resturent basePrice pic",
                    populate: [
                        {
                            path: "maincategory",
                            select: "-_id name"
                        },
                        {
                            path: "resturent",
                            select: "-_id name"
                        }
                    ],
                    options: {
                        slice: {
                            pic: 1
                        }
                    }
                })
            if (req.body.orderStatus && req.body.orderStatus !== previousOrderStatus) {
                let statusMessage = "";

                // Customize email message based on the order status
                switch (req.body.orderStatus.toLowerCase()) {
                    case "order is under Process":
                        statusMessage = "Your order will be packed soon. It will reach you soon!";
                        break;
                    case "order is placed":
                        statusMessage = "Your order has been shipped. It will reach you soon!";
                        break;
                    case "order is packed":
                        statusMessage = "Your order has been packed. It will reach you soon!";
                        break;
                    case "out for delivery":
                        statusMessage = "Your order is out for delivery. Please be ready to receive it.";
                        break;
                    case "delivered":
                        statusMessage = "Your order has been successfully delivered. Thank you for choosing us!";
                        break;
                    default:
                        statusMessage = `Your order status has been updated to: ${req.body.orderStatus}.`;
                        break;
                }
                mailer.sendMail({
                    from: process.env.MAIL_SENDER,
                    to: finalData.user.email,
                    subject: `Order Status Updated - Team ${process.env.SITE_NAME}`,
                    html: `
                            <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f9f9f9;">
                                <h2 style="color: #28a745;">Hello,</h2>
                                <p style="color: #555;">
                                ${statusMessage}
                                </p>
                                <p style="color: #555;">
                                    If you have any questions, please <a href="${process.env.SERVER}/contact" style="color: #007bff;">contact us</a>.
                                </p>
                                <p style="color: #555;">Best Regards, <br> Team ${process.env.SITE_NAME}</p>
                            </div>
                        `,
                }, (error) => {
                    if (error) console.log("Error sending email:", error);
                    // else console.log("Order status update email sent successfully.");
                });

            }
            res.send({
                result: "Done",
                data: finalData
            })
        }
        else {
            res.status(404).send({
                result: "Fail",
                reason: "Record Not Found"
            })
        }
    } catch (error) {

        res.status(500).send({
            result: "Fail",
            reason: "Internal Server Error"
        })
    }
}

async function deleteRecord(req, res) {
    try {
        let data = await Checkout.findOne({ _id: req.params._id })
        if (data) {
            await data.deleteOne()
            res.send({
                result: "Done",
                data: data
            })
        }
        else {
            res.status(404).send({
                result: "Fail",
                reason: "Record Not Found"
            })
        }
    } catch (error) {
        res.status(500).send({
            result: "Fail",
            reason: "Internal Server Error"
        })
    }
}

// ── REST fallback for tracking (GET /api/checkout/:orderid/tracking) ─────────
// Used for the very first paint before the socket connects, or as a backup
// if a client can't hold a websocket open. Reads the fast in-memory cache
// from trackingsocket.js first, falls back to the DB (Checkout.currentLocation)
// if the server just restarted and the cache is cold.
const { getOrderState, broadcastNewOrder } = require("../socket/trackingSocket");

async function getTrackingRecord(req, res) {
    try {
        const orderId = req.params.orderid;

        let state = getOrderState(orderId);

        if (!state) {
            const checkout = await Checkout.findById(orderId)
                .select("currentLocation orderStatus")
                .lean();

            if (!checkout) {
                return res.status(404).send({ result: "Fail", reason: "Order Not Found" });
            }

            state = {
                location: checkout.currentLocation?.lat != null ? checkout.currentLocation : null,
                status: checkout.orderStatus
            };
        }

        res.send({
            result: "Done",
            data: {
                orderId,
                location: state.location || null,
                status: state.status || null
            }
        });

    } catch (error) {
        console.error("getTrackingRecord error:", error);
        res.status(500).send({ result: "Fail", reason: "Internal Server Error" });
    }
}

module.exports = {
    createRecord: createRecord,
    getRecord: getRecord,
    getSingleRecord: getSingleRecord,
    updateRecord: updateRecord,
    getUserRecord: getUserRecord,
    deleteRecord: deleteRecord,
    order: order,
    verifyOrder: verifyOrder,
    getTrackingRecord: getTrackingRecord
}