import { io } from "socket.io-client";

// Single shared socket.io-client instance used across the whole app —
// customer-side tracking (LiveOrderTracking / CustomerTrackingMap) and
// delivery-boy-side broadcasting (useDeliveryLocationBroadcast) both
// import this same object.
const socket = io(process.env.REACT_APP_BACKEND_SERVER || "http://localhost:8000", {
  autoConnect: true,
  transports: ["websocket"],
  withCredentials: true,
});

socket.on("connect", () => {
  console.log("[socket] connected:", socket.id);
});

socket.on("disconnect", (reason) => {
  console.log("[socket] disconnected:", reason);
});

socket.on("connect_error", (err) => {
  console.error("[socket] connect_error:", err.message);
});

export default socket;