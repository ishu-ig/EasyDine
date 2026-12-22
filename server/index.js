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

// ---------------- CORS ----------------

const whitelist = [
    "http://localhost:3000",
    "http://localhost:4000",
    "http://localhost:8000",
    "https://easydine-86b9.onrender.com",
    "https://admin-easydine.ishaanportfolio.com",
    "https://easydine.ishaanportfolio.com",
    "https://easydine-client.vercel.app",
    // Add your other deployed frontends here (Tastora, ShopKaro, HealthApp), e.g.
    // "https://tastora-seven.vercel.app",
    // "https://shop-karo-ashy.vercel.app",
    // "https://health-care-app-seven.vercel.app",
];

// Optional: extra origins from env, comma separated
// EXTRA_ORIGINS=https://a.com,https://b.com
if (process.env.EXTRA_ORIGINS) {
    process.env.EXTRA_ORIGINS.split(",")
        .map((o) => o.trim())
        .filter(Boolean)
        .forEach((o) => whitelist.push(o));
}

const corsOptions = {
    origin: function (origin, callback) {
        // No origin = mobile apps, Postman, server-to-server
        if (!origin || whitelist.includes(origin)) {
            callback(null, true);
        } else {
            callback(null, false); // blocks the request without a 500 error
        }
    },
    credentials: true,
};

app.use(cors(corsOptions));
app.use(express.json());

// ---------------- Socket.IO ----------------

const io = new Server(server, {
    cors: {
        origin: whitelist,
        methods: ["GET", "POST"],
        credentials: true,
    },
});

// Make io available inside controllers/routes
app.set("io", io);

// Initialize tracking socket
require("./socket/trackingSocket")(io);

// ---------------- Routes ----------------

app.use("/api", Router);

// API 404 (JSON)
app.use("/api", (req, res) => {
    res.status(404).json({
        result: "Fail",
        message: `Route ${req.method} ${req.originalUrl} not found`,
    });
});

// ---------------- Admin React Build ----------------

const adminBuild = path.join(__dirname, "admin/build");

app.use(express.static(adminBuild));

// Send index.html for every non-API route (React Router support)
app.get(/^\/(?!api).*/, (req, res) => {
    res.sendFile(path.join(adminBuild, "index.html"));
});

// ---------------- Error Handler ----------------

app.use((err, req, res, next) => {
    console.error(err);
    res.status(err.status || 500).json({
        result: "Fail",
        message: err.message || "Internal Server Error",
    });
});

// ---------------- Start Server ----------------

const PORT = process.env.PORT || 8000;

server.listen(PORT, () => {
    console.log(`Server Running on http://localhost:${PORT}`);
});