import { useEffect, useRef } from "react";
import socket from "./Socket"; // the real socket.io-client instance

const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:8000";
const REST_BACKUP_INTERVAL_MS = 20000;

export async function saveLocationOnce(userId, { lat, lng, orderId } = {}) {
    if (!userId || lat == null || lng == null) return;
    try {
        await fetch(`${API_BASE}/api/user/${userId}/location`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                authorization: localStorage.getItem("token") || ""
            },
            body: JSON.stringify({ lat, lng, orderId })
        });
    } catch (err) {
        console.error("saveLocationOnce failed:", err.message);
    }
}

export function seedLocationFromBrowser(userId, orderId) {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
        (pos) => saveLocationOnce(userId, { lat: pos.coords.latitude, lng: pos.coords.longitude, orderId }),
        (err) => console.error("seedLocationFromBrowser geolocation error:", err.message),
        { enableHighAccuracy: true, timeout: 10000 }
    );
}

export default function useDeliveryLocationBroadcast({ userId, orderId }) {
    const watchIdRef = useRef(null);
    const registeredRef = useRef(false);
    const joinedOrderRef = useRef(null);
    const lastRestCallRef = useRef(0);

    useEffect(() => {
        if (!userId) return;

        function register() {
            socket.emit("registerPartner", { userId, role: "delivery" });
            registeredRef.current = true;
        }

        if (socket.connected) register();
        socket.on("connect", register);

        return () => socket.off("connect", register);
    }, [userId]);

    useEffect(() => {
        if (!orderId || !userId) return;

        socket.emit("joinOrderRoom", { orderId, role: "delivery", userId });
        joinedOrderRef.current = orderId;

        return () => {
            socket.emit("leaveOrderRoom", { orderId });
            joinedOrderRef.current = null;
        };
    }, [orderId, userId]);

    useEffect(() => {
        if (!userId || !navigator.geolocation) return;

        watchIdRef.current = navigator.geolocation.watchPosition(
            (pos) => {
                const { latitude: lat, longitude: lng } = pos.coords;

                socket.emit("partner:locationUpdate", { lat, lng, orderId });

                const now = Date.now();
                if (now - lastRestCallRef.current > REST_BACKUP_INTERVAL_MS) {
                    lastRestCallRef.current = now;
                    saveLocationOnce(userId, { lat, lng, orderId });
                }
            },
            (err) => {
                console.error("Geolocation error:", err.message);
            },
            {
                enableHighAccuracy: true,
                maximumAge: 5000,
                timeout: 10000
            }
        );

        return () => {
            if (watchIdRef.current != null) {
                navigator.geolocation.clearWatch(watchIdRef.current);
            }
        };
    }, [userId, orderId]);
}