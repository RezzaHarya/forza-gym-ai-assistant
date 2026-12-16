const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { OAuth2Client } = require("google-auth-library");
const authService = require("../services/auth.service");
const passwordResetService = require("../services/password-reset.service");
const csrf = require("../middleware/csrf");

const COOKIE_NAME = "forza_admin_session";
const GOOGLE_STATE_COOKIE = "forza_google_oauth_state";

function googleClient() {
  return new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI,
  );
}

function frontendUrl(path) {
  const origin = (process.env.SSO_FRONTEND_URL || "https://asisten-latihan.vercel.app")
    .split(",")[0]
    .trim();
  return new URL(path, origin).toString();
}

function redirectToLogin(res, status) {
  const target = new URL(frontendUrl("/admin/login"));
  target.searchParams.set("sso", status);
  return res.redirect(302, target.toString());
}

function sameState(expected, actual) {
  if (!expected || !actual) return false;
  const expectedBuffer = Buffer.from(expected);
  const actualBuffer = Buffer.from(actual);
  return (
    expectedBuffer.length === actualBuffer.length &&
    crypto.timingSafeEqual(expectedBuffer, actualBuffer)
  );
}

function clearGoogleStateCookie(res) {
  res.clearCookie(GOOGLE_STATE_COOKIE, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
}

function allowedGoogleAdminEmails() {
  return new Set(
    (process.env.ADMIN_SSO_ALLOWED_EMAILS || "")
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );
}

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

function startGoogleLogin(req, res) {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI } = process.env;
  if (
    !GOOGLE_CLIENT_ID ||
    !GOOGLE_CLIENT_SECRET ||
    !GOOGLE_REDIRECT_URI ||
    allowedGoogleAdminEmails().size === 0
  ) {
    return redirectToLogin(res, "unavailable");
  }

  const state = crypto.randomBytes(32).toString("hex");
  res.cookie(GOOGLE_STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 10 * 60 * 1000,
  });

  const authorizationUrl = googleClient().generateAuthUrl({
    access_type: "online",
    prompt: "select_account",
    scope: ["openid", "email", "profile"],
    state,
  });
  return res.redirect(302, authorizationUrl);
}

async function completeGoogleLogin(req, res) {
  const stateCookie = req.cookies?.[GOOGLE_STATE_COOKIE];
  clearGoogleStateCookie(res);
  if (req.query.error) return redirectToLogin(res, "failed");

  if (!sameState(stateCookie, req.query.state)) return redirectToLogin(res, "failed");

  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI, JWT_SECRET } = process.env;
  const allowedEmails = allowedGoogleAdminEmails();
  if (
    !GOOGLE_CLIENT_ID ||
    !GOOGLE_CLIENT_SECRET ||
    !GOOGLE_REDIRECT_URI ||
    !JWT_SECRET ||
    allowedEmails.size === 0
  ) {
    return redirectToLogin(res, "unavailable");
  }

  try {
    const client = googleClient();
    const { tokens } = await client.getToken(req.query.code);
    if (!tokens.id_token) return redirectToLogin(res, "failed");

    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: GOOGLE_CLIENT_ID,
    });
    const identity = ticket.getPayload();
    if (!identity?.email || identity.email_verified !== true) {
      return redirectToLogin(res, "failed");
    }

    const normalizedEmail = identity.email.trim().toLowerCase();
    if (!allowedEmails.has(normalizedEmail)) {
      return redirectToLogin(res, "not_allowlisted");
    }

    const admin = await authService.findAdminByEmail(normalizedEmail);
    if (!admin || admin.role !== "ADMIN") {
      return redirectToLogin(res, "admin_not_found");
    }

    const token = jwt.sign(
      { adminId: admin.id, role: admin.role },
      JWT_SECRET,
      { expiresIn: "8h" },
    );
    res.cookie(COOKIE_NAME, token, cookieOptions());
    return res.redirect(302, frontendUrl("/admin/alat"));
  } catch {
    return redirectToLogin(res, "failed");
  }
}

async function register(req, res, next) {
  // Admin accounts must be provisioned by an authenticated administrator.
  // Public self-registration would let any visitor create an ADMIN account.
  return res.status(403).json({
    status: "error",
    code: "ADMIN_REGISTRATION_CLOSED",
    message: "Pendaftaran admin mandiri ditutup. Minta administrator membuat akun.",
  });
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
  startGoogleLogin,
  completeGoogleLogin,
  register,
  requestPasswordReset,
  completePasswordReset,
  me,
  logout,
  csrfToken: csrf.issue,
};
