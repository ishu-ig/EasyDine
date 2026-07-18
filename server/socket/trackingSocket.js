/**
 * socket/trackingSocket.js
 *
 * Real-time order tracking: delivery boy -> restaurant -> customer
 *
 * Schemas involved:
 * - Checkout   : the order itself (user, deliveryBoy, products, orderStatus, currentLocation)
 * - User       : delivery boy's own live GPS position (currentLocation) + permanentLocation
 * - Resturent  : restaurant's fixed location (permanentLocation)
 *
 * Flow:
 * 1. Delivery boy connects -> emits `registerPartner` once (e.g. on app open/login)
 *    so we know which User doc their socket belongs to, even before they're on an order.
 * 2. When they pick up an order, all three parties (delivery boy, restaurant, customer)
 *    emit `joinOrderRoom` to join `order_<orderId>`.
 * 3. Every GPS tick, the delivery boy emits ONE event -> `partner:locationUpdate`.
 *    This updates User.currentLocation always, AND — if they're currently in an
 *    order room — also updates that Checkout's currentLocation + broadcasts it.
 * 4. Order status changes go through `updateOrderStatus`.
 * 5. When a customer/restaurant joins, they get a `trackingSnapshot` with the
 *    delivery boy's last known position, order status, and the restaurant's
 *    fixed location (looked up via products[0].restaurant).
 */

const Checkout = require("../models/Checkout");
const User = require("../models/User");
const Resturent = require("../models/Resturent");

// In-memory cache: orderId -> { location: {lat,lng,updatedAt}, status, deliveryBoySocketId }
// Just for fast reads — DB remains the source of truth.
const orderState = new Map();

function roomName(orderId) {
    return `order_${orderId}`;
}

// Every socket registered as a delivery partner joins this room so we can
// push "new order ready for pickup" events to all of them at once, and so
// we can tell everyone else once one of them claims it.
const DELIVERY_BOYS_ROOM = "deliveryBoys";

// Look up the restaurant's fixed location for an order via Checkout.resturent
// (the direct ref field on the Checkout schema — NOT products[0].restaurant,
// which doesn't exist since `products` is an untyped array).
async function getRestaurantLocationForOrder(orderId) {
    try {
        const checkout = await Checkout.findById(orderId).select("resturent").lean();
        const restaurantId = checkout?.resturent;
        if (!restaurantId) return null;

        const restaurant = await Resturent.findById(restaurantId).select("name permanentLocation").lean();
        if (!restaurant) return null;

        return {
            name: restaurant.name,
            lat: restaurant.permanentLocation?.lat ?? null,
            lng: restaurant.permanentLocation?.lng ?? null
        };
    } catch (err) {
        console.error(`Failed to look up restaurant location for order ${orderId}:`, err.message);
        return null;
    }
}

module.exports = (io) => {
    io.on("connection", (socket) => {
        console.log(`Socket connected: ${socket.id}`);

        // ---------------- Delivery boy identifies themselves ----------------
        // Call this once when their app opens/logs in, independent of any order.
        // payload: { userId }
        socket.on("registerPartner", ({ userId }) => {
            if (!userId) return;
            socket.data.userId = userId;
            socket.data.role = "delivery";
            // All online delivery boys sit in this room so we can broadcast
            // "new order ready for pickup" pushes to everyone at once.
            socket.join(DELIVERY_BOYS_ROOM);
            console.log(`Partner ${userId} registered on socket ${socket.id}`);
        });

        // ---------------- Join an order's tracking room ----------------
        // payload: { orderId, role, userId }  role: "delivery" | "restaurant" | "customer"
        socket.on("joinOrderRoom", async ({ orderId, role, userId }) => {
            if (!orderId || !role) return;

            socket.join(roomName(orderId));
            socket.data.orderId = orderId;
            socket.data.role = role;
            if (userId) socket.data.userId = userId;

            if (role === "delivery") {
                const state = orderState.get(orderId) || {};
                state.deliveryBoySocketId = socket.id;
                orderState.set(orderId, state);
            }

            console.log(`${socket.id} (${role}) joined ${roomName(orderId)}`);

            // Send whatever we already know so late-joiners aren't left blank
            let state = orderState.get(orderId);
            if (!state) {
                // Cold start (e.g. server restarted) — hydrate from DB
                const checkout = await Checkout.findById(orderId).select("currentLocation orderStatus").lean();
                if (checkout) {
                    state = {
                        location: checkout.currentLocation?.lat != null ? checkout.currentLocation : null,
                        status: checkout.orderStatus
                    };
                    orderState.set(orderId, state);
                }
            }

            const restaurantLocation = await getRestaurantLocationForOrder(orderId);

            socket.emit("trackingSnapshot", {
                orderId,
                location: state?.location || null,
                status: state?.status || null,
                restaurantLocation
            });
        });

        // ---------------- Delivery boy claims an order ----------------
        // payload: { orderId, userId }
        // Whoever's claimOrder lands first in the DB wins — findOneAndUpdate
        // with `deliveryBoy: null` in the filter makes this atomic, so two
        // taps racing each other can't both succeed.
        socket.on("claimOrder", async ({ orderId, userId }) => {
            if (!orderId || !userId) return;

            try {
                const claimed = await Checkout.findOneAndUpdate(
                    { _id: orderId, $or: [{ deliveryBoy: null }, { deliveryBoy: { $exists: false } }] },
                    { deliveryBoy: userId, orderStatus: "Out for Delivery" },
                    { new: true }
                );

                if (!claimed) {
                    // Either already claimed by someone else, or the order
                    // doesn't exist anymore.
                    socket.emit("claimResult", {
                        orderId,
                        success: false,
                        reason: "This order has already been claimed."
                    });
                    return;
                }

                // Tell the claimer they got it.
                socket.emit("claimResult", { orderId, success: true });

                // Tell every other online delivery boy to drop it from their queue.
                socket.to(DELIVERY_BOYS_ROOM).emit("orderClaimed", { orderId, deliveryBoy: userId });

                // Put this socket in the order's room right away so GPS ticks
                // that arrive before the client's own joinOrderRoom call
                // still land somewhere sensible.
                socket.join(roomName(orderId));
                socket.data.orderId = orderId;
                socket.data.role = "delivery";
                const state = orderState.get(orderId) || {};
                state.deliveryBoySocketId = socket.id;
                state.status = "Out for Delivery";
                orderState.set(orderId, state);

                // Let anyone already watching this order (customer/restaurant)
                // know it's been picked up and by whom.
                io.to(roomName(orderId)).emit("orderStatusUpdate", {
                    orderId,
                    status: "Out for Delivery",
                    updatedAt: Date.now()
                });
                io.to(roomName(orderId)).emit("deliveryBoyAssigned", { orderId, deliveryBoy: userId });

            } catch (err) {
                console.error(`Failed to claim order ${orderId} for ${userId}:`, err.message);
                socket.emit("claimResult", { orderId, success: false, reason: "Something went wrong claiming this order." });
            }
        });

        // ---------------- Delivery boy's GPS tick ----------------
        // payload: { lat, lng }
        // Updates User.currentLocation always. If the socket is currently
        // attached to an order room, also updates + broadcasts that order's tracking.
        socket.on("partner:locationUpdate", async ({ lat, lng }) => {
            if (lat == null || lng == null) return;

            const updatedAt = Date.now();
            const { userId, orderId } = socket.data;

            // 1. Persist delivery boy's own live position
            if (userId) {
                try {
                    await User.findByIdAndUpdate(userId, {
                        currentLocation: { lat, lng, updatedAt: new Date(updatedAt) }
                    });
                } catch (err) {
                    console.error(`Failed to persist partner location for user ${userId}:`, err.message);
                }
            }

            // 2. If they're actively on an order, update + broadcast that order's tracking too
            if (orderId) {
                const state = orderState.get(orderId) || {};
                state.location = { lat, lng, updatedAt };
                orderState.set(orderId, state);

                socket.to(roomName(orderId)).emit("locationUpdate", {
                    orderId,
                    lat,
                    lng,
                    updatedAt
                });

                try {
                    await Checkout.findByIdAndUpdate(orderId, {
                        currentLocation: { lat, lng, updatedAt: new Date(updatedAt) }
                    });
                } catch (err) {
                    console.error(`Failed to persist location for order ${orderId}:`, err.message);
                }
            }
        });

        // ---------------- Order status change ----------------
        // payload: { orderId, status } e.g. "Accepted" | "Picked Up" | "On The Way" | "Delivered"
        socket.on("updateOrderStatus", async ({ orderId, status }) => {
            if (!orderId || !status) return;

            const state = orderState.get(orderId) || {};
            state.status = status;
            orderState.set(orderId, state);

            io.to(roomName(orderId)).emit("orderStatusUpdate", {
                orderId,
                status,
                updatedAt: Date.now()
            });

            try {
                await Checkout.findByIdAndUpdate(orderId, { orderStatus: status });
            } catch (err) {
                console.error(`Failed to persist status for order ${orderId}:`, err.message);
            }

            // Clean up in-memory cache once the order is done
            if (status === "Delivered" || status === "Cancelled") {
                setTimeout(() => orderState.delete(orderId), 5 * 60 * 1000); // keep 5 min buffer
            }
        });

        // ---------------- Leave room ----------------
        socket.on("leaveOrderRoom", ({ orderId }) => {
            if (!orderId) return;
            socket.leave(roomName(orderId));
            if (socket.data.orderId === orderId) {
                socket.data.orderId = null;
            }
        });

        // ---------------- Disconnect cleanup ----------------
        socket.on("disconnect", () => {
            console.log(`Socket disconnected: ${socket.id}`);
            const { orderId, role } = socket.data;
            if (role === "delivery" && orderId) {
                const state = orderState.get(orderId);
                if (state && state.deliveryBoySocketId === socket.id) {
                    io.to(roomName(orderId)).emit("deliveryBoyDisconnected", { orderId });
                }
            }
        });
    });
};

// Exported for use in a REST fallback route (e.g. GET /api/orders/:id/tracking)
module.exports.getOrderState = (orderId) => orderState.get(orderId) || null;

// Exported so CheckoutController can call this the moment an order's status
// flips to "Packing" — pushes the order to every online delivery boy's
// IncomingOrderModal in one shot.
// orderPayload shape expected by IncomingOrderModal.jsx:
//   { orderId, resturent: { name, address }, dropoff: { address, city, state, pin },
//     itemCount, paymentMode, total }
module.exports.broadcastNewOrder = (io, orderPayload) => {
    if (!io || !orderPayload?.orderId) return;
    io.to(DELIVERY_BOYS_ROOM).emit("newOrderRequest", orderPayload);
};