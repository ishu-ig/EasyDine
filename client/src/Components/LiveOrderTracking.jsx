import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import socket from "../utils/Socket"; // the real shared socket.io-client instance

const deliveryIcon = new L.Icon({
    iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
    shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

const restaurantIcon = new L.Icon({
    iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x-red.png",
    shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

function RecenterOnMove({ position }) {
    const map = useMap();
    useEffect(() => {
        if (position) map.setView(position, map.getZoom(), { animate: true });
    }, [position]); // eslint-disable-line react-hooks/exhaustive-deps
    return null;
}

/**
 * Drop this into the customer's order-detail screen:
 *   <LiveOrderTracking orderId={order._id} userId={currentUser._id} />
 *
 * It joins the order's tracking room, listens for location + status
 * updates broadcast by the delivery-boy side (useDeliveryLocationBroadcast
 * hook, via the shared Socket.js instance), and renders a live map.
 */
export default function LiveOrderTracking({ orderId, userId }) {
    const [position, setPosition] = useState(null);
    const [restaurant, setRestaurant] = useState(null);
    const [status, setStatus] = useState(null);
    const [connected, setConnected] = useState(socket.connected);
    const hasJoined = useRef(false);

    useEffect(() => {
        if (!orderId) return;

        function joinRoom() {
            if (hasJoined.current) return;
            socket.emit("joinOrderRoom", { orderId, role: "customer", userId });
            hasJoined.current = true;
        }

        function onConnect() {
            setConnected(true);
            joinRoom();
        }
        function onDisconnect() {
            setConnected(false);
            hasJoined.current = false;
        }

        function onSnapshot(data) {
            if (data.orderId !== orderId) return;
            if (data.location) setPosition({ lat: data.location.lat, lng: data.location.lng });
            if (data.status) setStatus(data.status);
            if (data.restaurantLocation) setRestaurant(data.restaurantLocation);
        }

        function onLocationUpdate(data) {
            if (data.orderId !== orderId) return;
            setPosition({ lat: data.lat, lng: data.lng });
        }

        function onStatusUpdate(data) {
            if (data.orderId !== orderId) return;
            setStatus(data.status);
        }

        function onDeliveryBoyDisconnected(data) {
            if (data.orderId !== orderId) return;
            console.warn("Delivery partner disconnected — showing last known position.");
        }

        socket.on("connect", onConnect);
        socket.on("disconnect", onDisconnect);
        socket.on("trackingSnapshot", onSnapshot);
        socket.on("locationUpdate", onLocationUpdate);
        socket.on("orderStatusUpdate", onStatusUpdate);
        socket.on("deliveryBoyDisconnected", onDeliveryBoyDisconnected);

        if (socket.connected) joinRoom();

        return () => {
            socket.emit("leaveOrderRoom", { orderId });
            socket.off("connect", onConnect);
            socket.off("disconnect", onDisconnect);
            socket.off("trackingSnapshot", onSnapshot);
            socket.off("locationUpdate", onLocationUpdate);
            socket.off("orderStatusUpdate", onStatusUpdate);
            socket.off("deliveryBoyDisconnected", onDeliveryBoyDisconnected);
            hasJoined.current = false;
        };
    }, [orderId, userId]);

    const center = position || restaurant || { lat: 20.5937, lng: 78.9629 };

    return (
        <div
            style={{
                background: "#fff",
                border: "1px solid rgba(200,64,10,0.12)",
                borderRadius: 16,
                boxShadow: "0 8px 30px rgba(28,16,9,0.06)",
                padding: "20px",
                display: "flex",
                flexDirection: "column",
                gap: "16px"
            }}
        >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                <div>
                    <span style={{ fontSize: "0.74rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#C8400A" }}>
                        Delivery Status
                    </span>
                    <h5 style={{ margin: 0, fontWeight: 800, color: "#1C1009" }}>
                        {status || "Preparing Order…"}
                    </h5>
                </div>
                <span
                    style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "4px 12px",
                        borderRadius: 50,
                        fontSize: "0.78rem",
                        fontWeight: 700,
                        background: connected ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)",
                        color: connected ? "#059669" : "#dc2626"
                    }}
                >
                    <span
                        style={{
                            width: 8,
                            height: 8,
                            borderRadius: "50%",
                            background: connected ? "#10b981" : "#ef4444",
                            animation: connected ? "pulseLive 1.8s infinite" : "none"
                        }}
                    />
                    {connected ? "Live Stream Connected" : "Connecting…"}
                </span>
            </div>

            <div style={{ height: "420px", width: "100%", borderRadius: "12px", overflow: "hidden", border: "1px solid rgba(0,0,0,0.08)", position: "relative", zIndex: 1 }}>
                <MapContainer center={center} zoom={14} style={{ height: "100%", width: "100%" }}>
                    <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        attribution='&copy; OpenStreetMap contributors'
                    />

                    {position && (
                        <Marker position={position} icon={deliveryIcon}>
                            <Popup>🛵 Delivery Partner (Live)</Popup>
                        </Marker>
                    )}

                    {restaurant?.lat != null && (
                        <Marker position={{ lat: restaurant.lat, lng: restaurant.lng }} icon={restaurantIcon}>
                            <Popup>🍽️ {restaurant.name || "Restaurant Pickup"}</Popup>
                        </Marker>
                    )}

                    <RecenterOnMove position={position} />
                </MapContainer>
            </div>

            {!position ? (
                <div
                    style={{
                        padding: "12px 16px",
                        borderRadius: 10,
                        background: "rgba(200,64,10,0.05)",
                        border: "1px solid rgba(200,64,10,0.1)",
                        fontSize: "0.86rem",
                        color: "#7A6E65",
                        display: "flex",
                        alignItems: "center",
                        gap: 10
                    }}
                >
                    <i className="fa fa-info-circle text-primary"></i>
                    <span>Waiting for delivery partner's GPS broadcast. Map will auto-update as soon as movement begins.</span>
                </div>
            ) : (
                <div
                    style={{
                        padding: "12px 16px",
                        borderRadius: 10,
                        background: "rgba(16,185,129,0.06)",
                        border: "1px solid rgba(16,185,129,0.15)",
                        fontSize: "0.86rem",
                        color: "#065f46",
                        display: "flex",
                        alignItems: "center",
                        gap: 10
                    }}
                >
                    <i className="fa fa-map-pin text-success"></i>
                    <span>Delivery partner position is actively broadcasting in real time.</span>
                </div>
            )}
        </div>
    );
}