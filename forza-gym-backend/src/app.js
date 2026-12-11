const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const authRoutes = require("./routes/auth.routes");
const adminRoutes = require("./routes/admin.routes");
const equipmentRoutes = require("./routes/equipment.routes");
const workoutRoutes = require("./routes/workout.routes");
const errorHandler = require("./middleware/error-handler");
const csrf = require("./middleware/csrf");

const app = express();

app.use(helmet());
const allowedOrigins = (process.env.FRONTEND_ORIGIN || process.env.FRONTEND_URL || "http://localhost:3000").split(",").map((origin) => origin.trim()).filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(Object.assign(new Error("Origin tidak diizinkan."), { status: 403, code: "ORIGIN_NOT_ALLOWED", expose: true }));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "X-CSRF-Token"],
}));
app.use("/api/v1/equipments/import", express.json({ limit: "1mb" }));
app.use(express.json({ limit: "32kb" }));
app.use(cookieParser());
app.use(csrf.protect);

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/admins", adminRoutes);
app.use("/api/v1/equipments", equipmentRoutes);
app.use("/api/v1/workouts", workoutRoutes);

app.use((req, res) => {
  res.status(404).json({
    status: "error",
    error: {
      code: "ROUTE_NOT_FOUND",
      message: "Endpoint tidak ditemukan.",
      details: null,
    },
  });
});

// Keep this last so route, validation, parsing, and upstream errors use JSON.
app.use(errorHandler);

module.exports = app;
