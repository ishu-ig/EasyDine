
const express = require("express");
const cors = require("cors");
const path = require("path");
const http = require("http");
const { Server } = require("socket.io");

require("dotenv").config();
require("./db_connect");

const app = express();
const server = http.createServer(app);

const Router = require("./routes/index");

// ---------------- BUILD PATHS ----------------

const clientBuildPath = path.join(__dirname, "client", "build");
const adminBuildPath = path.join(__dirname, "admin", "build");

// ---------------- CORS ----------------

const whitelist = [
    "http://localhost:3000",
    "http://localhost:4000",
    "http://localhost:8000",
    "https://easydine-86b9.onrender.com",
    "https://admin-easydine.ishaanportfolio.com",
    "https://easydine.ishaanportfolio.com",
    "https://easydine-client.vercel.app"
];

const corsOptions = {
    origin: function (origin, callback) {
        if (!origin || whitelist.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error("CORS Error"));
        }
    },
    credentials: true
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ---------------- SOCKET.IO ----------------

const io = new Server(server, {
    cors: {
        origin: whitelist,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
        credentials: true
    }
});

// Make io available in controllers
app.set("io", io);

// Initialize tracking socket
require("./socket/trackingSocket")(io);

// ---------------- API ROUTES ----------------

app.use("/api", Router);

// ---------------- ADMIN BUILD ----------------

// Serve admin static assets
app.use("/admin", express.static(adminBuildPath));

// Admin React Router fallback
app.get("/admin/{*splat}", (req, res) => {
    res.sendFile(path.join(adminBuildPath, "index.html"));
});

// ---------------- CLIENT BUILD ----------------

// Serve customer website static assets
app.use(express.static(clientBuildPath));

// Client React Router fallback
app.get("/{*splat}", (req, res) => {
    res.sendFile(path.join(clientBuildPath, "index.html"));
});

// ---------------- ERROR HANDLER ----------------

app.use((err, req, res, next) => {
    console.error("Server Error:", err.message);

    res.status(err.status || 500).json({
        success: false,
        message: err.message || "Internal Server Error"
    });
});

// ---------------- START SERVER ----------------

const PORT = process.env.PORT || 8000;

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
