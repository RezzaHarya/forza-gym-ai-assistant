const bcrypt = require("bcrypt");
const crypto = require("crypto");

// Hash valid bcrypt dummy password to make unknown-account checks less distinguishable by timing.
const DUMMY_HASH = "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6YI6W6XQn7V8U4EwE3Nq9z1xq5Y1e";
const prisma = require("../config/prisma");

/** Return a safe admin record when identifier and password are valid. */
async function verifyCredentials(identifier, password) {
  const normalizedIdentifier = identifier.trim();
  const admin = await prisma.admin.findFirst({
    where: {
      OR: [
        { username: { equals: normalizedIdentifier, mode: "insensitive" } },
        { email: { equals: normalizedIdentifier, mode: "insensitive" } },
      ],
    },
  });

  if (!admin) {
    await bcrypt.compare(password, DUMMY_HASH);
    return null;
  }

  const passwordMatches = await bcrypt.compare(password, admin.passwordHash);
  if (!passwordMatches) return null;

  return {
    id: admin.id,
    username: admin.username,
    email: admin.email,
    role: admin.role,
  };
}

/** Create a self-registered admin. Passwords are only stored as bcrypt hashes. */
async function registerAdmin(email, password) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await prisma.admin.findFirst({
    where: { email: { equals: normalizedEmail, mode: "insensitive" } },
    select: { id: true },
  });
  if (existing) {
    const duplicate = new Error("Email ini sudah terdaftar. Silakan masuk.");
    duplicate.status = 409;
    duplicate.code = "ADMIN_EMAIL_EXISTS";
    throw duplicate;
  }

  const safePrefix = normalizedEmail
    .split("@")[0]
    .replace(/[^a-z0-9_.-]/g, "")
    .replace(/^[^a-z0-9]+/g, "")
    .slice(0, 20) || "admin";
  const suffix = crypto
    .createHash("sha256")
    .update(normalizedEmail)
    .digest("hex")
    .slice(0, 16);
  const username = `${safePrefix}_${suffix}`;
  const passwordHash = await bcrypt.hash(password, 12);

  try {
    return await prisma.admin.create({
      data: { username, email: normalizedEmail, passwordHash, role: "ADMIN" },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });
  } catch (error) {
    if (error.code === "P2002") {
      const duplicate = new Error("Email ini sudah terdaftar. Silakan masuk.");
      duplicate.status = 409;
      duplicate.code = "ADMIN_EMAIL_EXISTS";
      throw duplicate;
    }
    throw error;
  }
}

async function findAdminById(id) {
  const adminId = Number(id);
  if (!Number.isInteger(adminId) || adminId <= 0) return null;

  return prisma.admin.findUnique({
    where: { id: adminId },
    select: { id: true, username: true, email: true, role: true },
  });
}

async function updateAdminUsername(id, username) {
  const adminId = Number(id);
  const normalizedUsername = username.trim().toLowerCase();
  const existing = await prisma.admin.findFirst({
    where: {
      id: { not: adminId },
      username: { equals: normalizedUsername, mode: "insensitive" },
    },
    select: { id: true },
  });

  if (existing) {
    const duplicate = new Error("Username sudah digunakan. Pilih username lain.");
    duplicate.status = 409;
    duplicate.code = "ADMIN_USERNAME_EXISTS";
    duplicate.expose = true;
    throw duplicate;
  }

  try {
    return await prisma.admin.update({
      where: { id: adminId },
      data: { username: normalizedUsername },
      select: { id: true, username: true, email: true, role: true },
    });
  } catch (error) {
    if (error.code === "P2002") {
      const duplicate = new Error("Username sudah digunakan. Pilih username lain.");
      duplicate.status = 409;
      duplicate.code = "ADMIN_USERNAME_EXISTS";
      duplicate.expose = true;
      throw duplicate;
    }
    throw error;
  }
}

module.exports = { verifyCredentials, registerAdmin, findAdminById, updateAdminUsername };