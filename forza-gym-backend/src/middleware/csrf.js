const crypto = require("crypto");

const COOKIE_NAME = "forza_csrf";
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const TOKEN_TTL_MS = 8 * 60 * 60 * 1000;
const secret = () => process.env.JWT_SECRET;
function makeToken() {
  const issuedAt = Date.now().toString();
  const nonce = crypto.randomBytes(32).toString("base64url");
  const payload = `${issuedAt}.${nonce}`;
  const signature = crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}
function validToken(token, allowLegacy = false) {
  if (!token || !secret()) return false;
  const parts = token.split(".");
  let payload;
  let signature;
  if (parts.length === 3) {
    const [issuedAt, nonce, tokenSignature] = parts;
    const timestamp = Number(issuedAt);
    if (!/^\d+$/.test(issuedAt) || !nonce || !tokenSignature || !Number.isFinite(timestamp)) return false;
    const age = Date.now() - timestamp;
    if (age < 0 || age > TOKEN_TTL_MS) return false;
    payload = `${issuedAt}.${nonce}`;
    signature = tokenSignature;
  } else if (allowLegacy && parts.length === 2) {
    // Existing desktop sessions may still have the prior cookie format.
    [payload, signature] = parts;
  } else {
    return false;
  }
  const expected = crypto.createHmac("sha256", secret()).update(payload).digest();
  let actual;
  try { actual = Buffer.from(signature, "base64url"); } catch { return false; }
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}
function csrfCookieOptions() {
  const production = process.env.NODE_ENV === "production";
  return {
    httpOnly: false,
    secure: production,
    sameSite: production ? "none" : "lax",
    path: "/",
    maxAge: 8 * 60 * 60 * 1000,
  };
}
function issue(req, res) {
  if (!secret()) return res.status(500).json({ status: "error", message: "Konfigurasi keamanan server belum lengkap.", code: "CSRF_CONFIG_MISSING" });
  const token = makeToken();
  res.cookie(COOKIE_NAME, token, csrfCookieOptions());
  return res.json({ status: "success", data: { csrf_token: token } });
}
function protect(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  const origin = req.get("origin");
  const allowedOrigins = (process.env.FRONTEND_ORIGIN || process.env.FRONTEND_URL || "http://localhost:3000").split(",").map((value) => value.trim());
  if (origin && !allowedOrigins.includes(origin)) {
    return res.status(403).json({ status: "error", message: "Origin tidak diizinkan.", code: "ORIGIN_NOT_ALLOWED" });
  }
  // Public workout recommendations do not use an authenticated browser session.
  // Requiring a cross-site cookie here breaks Safari and iOS Chrome when the
  // frontend and API are on separate vercel.app sites. CORS, origin validation,
  // JSON preflight, input validation, and the route rate limit still apply.
  if (req.method === "POST" && req.path === "/api/v1/workouts/recommend") return next();
  const cookieToken = req.cookies?.[COOKIE_NAME];
  const headerToken = req.get("x-csrf-token");
  const cookieMatchesHeader = Boolean(cookieToken && headerToken && cookieToken === headerToken);
  // On iOS, cross-site API cookies may be blocked even though the frontend can
  // fetch a fresh signed token and send it in this custom header. A valid,
  // short-lived signature plus the configured Origin check still protects the
  // request. If a cookie is present, it must match the header.
  if (!headerToken || (cookieToken && !cookieMatchesHeader) || !validToken(headerToken, cookieMatchesHeader)) {
    return res.status(403).json({ status: "error", message: "Token keamanan tidak valid. Muat ulang halaman dan coba lagi.", code: "CSRF_INVALID" });
  }
  return next();
}
module.exports = { issue, protect };
