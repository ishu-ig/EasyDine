import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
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
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>{status || "Waiting for update…"}</strong>
                <span style={{ fontSize: "12px", color: connected ? "#2e7d32" : "#c62828" }}>
                    {connected ? "● Live" : "○ Reconnecting…"}
                </span>
            </div>

            <div style={{ height: "360px", width: "100%", borderRadius: "8px", overflow: "hidden" }}>
                <MapContainer center={center} zoom={14} style={{ height: "100%", width: "100%" }}>
                    <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        attribution='&copy; OpenStreetMap contributors'
                    />

                    {position && (
                        <Marker position={position} icon={deliveryIcon}>
                            <Popup>Delivery partner</Popup>
                        </Marker>
                    )}

                    {restaurant?.lat != null && (
                        <Marker position={{ lat: restaurant.lat, lng: restaurant.lng }} icon={restaurantIcon}>
                            <Popup>{restaurant.name}</Popup>
                        </Marker>
                    )}

                    <RecenterOnMove position={position} />
                </MapContainer>
            </div>

            {!position && (
                <p style={{ fontSize: "13px", color: "#666" }}>
                    Waiting for the delivery partner's location…
                </p>
            )}
        </div>
    );
}