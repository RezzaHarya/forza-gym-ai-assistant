const bcrypt = require("bcrypt");
const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");
const prisma = require("../config/prisma");

const TOKEN_ISSUER = "forza-gym-api";
const TOKEN_AUDIENCE = "forza-admin-password-reset";
const TOKEN_PURPOSE = "admin-password-reset";
const TOKEN_LIFETIME = "20m";

function configurationError() {
  const error = new Error(
    "Pemulihan email belum dikonfigurasi. Hubungi pengelola Forza GYM.",
  );
  error.status = 503;
  error.code = "PASSWORD_RESET_NOT_CONFIGURED";
  error.expose = true;
  return error;
}

function invalidTokenError() {
  const error = new Error("Tautan pemulihan tidak valid atau sudah kedaluwarsa. Minta tautan baru.");
  error.status = 400;
  error.code = "PASSWORD_RESET_TOKEN_INVALID";
  error.expose = true;
  return error;
}

function getResetSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw configurationError();
  return crypto.createHmac("sha256", secret).update(TOKEN_PURPOSE).digest();
}

function passwordFingerprint(passwordHash) {
  return crypto
    .createHmac("sha256", getResetSecret())
    .update(passwordHash)
    .digest("hex");
}

function getEmailConfig() {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  const origin = (process.env.FRONTEND_ORIGIN || process.env.FRONTEND_URL || "")
    .split(",")[0]
    .trim();
  if (!apiKey || !from || !origin) throw configurationError();

  let appOrigin;
  try {
    appOrigin = new URL(origin);
  } catch {
    throw configurationError();
  }
  if (
    (process.env.NODE_ENV === "production" && appOrigin.protocol !== "https:") ||
    !["https:", "http:"].includes(appOrigin.protocol)
  ) {
    throw configurationError();
  }

  return { apiKey, from, appOrigin: appOrigin.origin };
}

function createResetToken(admin) {
  return jwt.sign(
    {
      purpose: TOKEN_PURPOSE,
      passwordFingerprint: passwordFingerprint(admin.passwordHash),
    },
    getResetSecret(),
    {
      algorithm: "HS256",
      audience: TOKEN_AUDIENCE,
      expiresIn: TOKEN_LIFETIME,
      issuer: TOKEN_ISSUER,
      subject: String(admin.id),
    },
  );
}

async function sendResetEmail(email, resetUrl, config) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: config.from,
        to: [email],
        subject: "Tautan pemulihan password admin Forza GYM",
        text: [
          "Kami menerima permintaan untuk mengganti password akun admin Forza GYM.",
          `Buka tautan ini dalam 20 menit: ${resetUrl}`,
          "Jika kamu tidak meminta perubahan password, abaikan email ini.",
        ].join("\n\n"),
        html: `<p>Kami menerima permintaan untuk mengganti password akun admin Forza GYM.</p><p><a href="${resetUrl}">Atur password baru</a></p><p>Tautan berlaku selama 20 menit. Jika kamu tidak meminta perubahan password, abaikan email ini.</p>`,
      }),
      signal: controller.signal,
    });
    if (!response.ok) {
      console.error("Password reset email provider returned HTTP", response.status);
    }
  } catch (error) {
    console.error("Password reset email delivery failed", error.name || "unknown error");
  } finally {
    clearTimeout(timeout);
  }
}

async function requestPasswordReset(email) {
  const config = getEmailConfig();
  const normalizedEmail = email.trim().toLowerCase();
  const admin = await prisma.admin.findFirst({
    where: { email: { equals: normalizedEmail, mode: "insensitive" } },
    select: { id: true, email: true, passwordHash: true },
  });
  if (!admin?.email) return;

  const token = createResetToken(admin);
  const resetUrl = new URL("/admin/reset-password", config.appOrigin);
  resetUrl.hash = `token=${token}`;
  await sendResetEmail(admin.email, resetUrl.toString(), config);
}

async function resetAdminPassword(token, password) {
  let claims;
  try {
    claims = jwt.verify(token, getResetSecret(), {
      algorithms: ["HS256"],
      audience: TOKEN_AUDIENCE,
      issuer: TOKEN_ISSUER,
    });
  } catch {
    throw invalidTokenError();
  }

  if (
    claims.purpose !== TOKEN_PURPOSE ||
    !/^\d+$/.test(claims.sub || "") ||
    !/^[a-f0-9]{64}$/.test(claims.passwordFingerprint || "")
  ) {
    throw invalidTokenError();
  }

  const adminId = Number(claims.sub);
  const admin = await prisma.admin.findUnique({
    where: { id: adminId },
    select: { id: true, passwordHash: true },
  });
  if (!admin) throw invalidTokenError();

  const expectedFingerprint = Buffer.from(passwordFingerprint(admin.passwordHash), "hex");
  const tokenFingerprint = Buffer.from(claims.passwordFingerprint, "hex");
  if (
    expectedFingerprint.length !== tokenFingerprint.length ||
    !crypto.timingSafeEqual(expectedFingerprint, tokenFingerprint)
  ) {
    throw invalidTokenError();
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const updated = await prisma.admin.updateMany({
    where: { id: admin.id, passwordHash: admin.passwordHash },
    data: { passwordHash },
  });
  if (updated.count !== 1) throw invalidTokenError();
}

module.exports = { requestPasswordReset, resetAdminPassword };
