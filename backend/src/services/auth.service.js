const bcrypt = require("bcrypt");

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

async function findAdminById(id) {
  const adminId = Number(id);
  if (!Number.isInteger(adminId) || adminId <= 0) return null;

  return prisma.admin.findUnique({
    where: { id: adminId },
    select: { id: true, username: true, email: true, role: true },
  });
}

async function findAdminByEmail(email) {
  return prisma.admin.findFirst({
    where: { email: { equals: email.trim(), mode: "insensitive" } },
    select: { id: true, username: true, email: true, role: true },
  });
}

module.exports = { verifyCredentials, findAdminById, findAdminByEmail };
