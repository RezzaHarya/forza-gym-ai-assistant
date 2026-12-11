const jwt = require("jsonwebtoken");
const authService = require("../services/auth.service");

const COOKIE_NAME = "forza_admin_session";

async function requireAdmin(req, res, next) {
  try {
    const token = req.cookies?.[COOKIE_NAME];

    if (!token) {
      return res.status(401).json({
        status: "error",
        message: "Silakan login terlebih dahulu.",
      });
    }

    if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET belum diatur.");
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    if (payload.role !== "ADMIN") {
      return res.status(403).json({
        status: "error",
        message: "Akses ditolak.",
      });
    }

    // Pastikan akun admin masih ada dan masih berhak mengakses.
    // auth.service.js harus mengekspor fungsi findAdminById.
    const admin = await authService.findAdminById(payload.adminId);

    if (!admin || admin.role !== "ADMIN") {
      return res.status(403).json({
        status: "error",
        message: "Akses ditolak.",
      });
    }

    req.admin = {
      id: admin.id,
      username: admin.username,
      email: admin.email,
      role: admin.role,
    };

    next();
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return res.status(401).json({
        status: "error",
        message: "Sesi tidak valid atau sudah berakhir.",
      });
    }

    next(error);
  }
}

module.exports = requireAdmin;