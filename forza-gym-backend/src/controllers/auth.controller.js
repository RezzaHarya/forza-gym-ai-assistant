const jwt = require("jsonwebtoken");
const authService = require("../services/auth.service");
const passwordResetService = require("../services/password-reset.service");
const csrf = require("../middleware/csrf");

const COOKIE_NAME = "forza_admin_session";

function cookieOptions() {
  const isProduction = process.env.NODE_ENV === "production";

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
    maxAge: 8 * 60 * 60 * 1000,
  };
}

async function login(req, res, next) {
  try {
    const identifier = req.body?.identifier?.trim();
    const password = req.body?.password;

    if (!identifier || !password) {
      return res.status(400).json({
        status: "error",
        message: "Username/email dan password wajib diisi.",
      });
    }

    // auth.service.js harus mengekspor fungsi verifyCredentials.
    const admin = await authService.verifyCredentials(identifier, password);

    if (!admin) {
      return res.status(401).json({
        status: "error",
        message: "Username/email atau password salah.",
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET belum diatur di .env");
    }

    const token = jwt.sign(
      { adminId: admin.id, role: admin.role },
      process.env.JWT_SECRET,
      { expiresIn: "8h" },
    );

    res.cookie(COOKIE_NAME, token, cookieOptions());

    return res.status(200).json({
      status: "success",
      message: "Login berhasil",
      data: {
        id: admin.id,
        username: admin.username,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function register(req, res, next) {
  try {
    const admin = await authService.registerAdmin(req.body.email, req.body.password);
    return res.status(201).json({
      status: "success",
      message: "Akun berhasil dibuat. Silakan masuk.",
      data: admin,
    });
  } catch (error) {
    next(error);
  }
}

async function requestPasswordReset(req, res, next) {
  try {
    await passwordResetService.requestPasswordReset(req.body.email);
    return res.status(202).json({
      status: "success",
      message: "Jika email terdaftar, tautan pemulihan akan dikirim ke alamat tersebut.",
    });
  } catch (error) {
    next(error);
  }
}

async function completePasswordReset(req, res, next) {
  try {
    await passwordResetService.resetAdminPassword(req.body.token, req.body.password);
    return res.status(200).json({
      status: "success",
      message: "Password berhasil diperbarui. Silakan masuk dengan password baru.",
    });
  } catch (error) {
    next(error);
  }
}

async function me(req, res) {
  return res.status(200).json({
    status: "success",
    data: req.admin,
  });
}

async function logout(req, res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
  });

  return res.status(200).json({
    status: "success",
    message: "Logout berhasil",
  });
}

module.exports = {
  login,
  register,
  requestPasswordReset,
  completePasswordReset,
  me,
  logout,
  csrfToken: csrf.issue,
};
