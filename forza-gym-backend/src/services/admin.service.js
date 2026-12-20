const bcrypt = require("bcrypt");
const prisma = require("../config/prisma");

const safeSelect = { id: true, username: true, email: true, role: true, createdAt: true };
const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/;

async function listAdmins() {
  return prisma.admin.findMany({ select: safeSelect, orderBy: { id: "asc" } });
}

async function createAdmin(input) {
  const username = input.username.trim();
  const email = input.email?.trim().toLowerCase() || null;
  const duplicate = await prisma.admin.findFirst({ where: { OR: [{ username: { equals: username, mode: "insensitive" } }, ...(email ? [{ email: { equals: email, mode: "insensitive" } }] : [])] }, select: { id: true } });
  if (duplicate) { const error = new Error("Username atau email sudah digunakan."); error.status = 409; throw error; }
  const passwordHash = await bcrypt.hash(input.password, 12);
  return prisma.admin.create({ data: { username, email, passwordHash, role: "ADMIN" }, select: safeSelect });
}

async function updateAdmin(id, input) {
  const current = await prisma.admin.findUnique({ where: { id }, select: { id: true } });
  if (!current) { const error = new Error("Admin tidak ditemukan."); error.status = 404; throw error; }
  const data = {};
  if (input.username !== undefined) data.username = input.username.trim();
  if (input.email !== undefined) data.email = input.email?.trim().toLowerCase() || null;
  if (input.password !== undefined) data.passwordHash = await bcrypt.hash(input.password, 12);
  const username = data.username;
  const email = data.email;
  const duplicate = await prisma.admin.findFirst({ where: { id: { not: id }, OR: [...(username ? [{ username: { equals: username, mode: "insensitive" } }] : []), ...(email ? [{ email: { equals: email, mode: "insensitive" } }] : [])] }, select: { id: true } });
  if (duplicate) { const error = new Error("Username atau email sudah digunakan."); error.status = 409; throw error; }
  return prisma.admin.update({ where: { id }, data, select: safeSelect });
}

async function deleteAdmin(id, requestingAdminId) {
  if (id === requestingAdminId) { const error = new Error("Anda tidak dapat menghapus akun yang sedang digunakan."); error.status = 409; throw error; }
  const target = await prisma.admin.findUnique({ where: { id }, select: { id: true } });
  if (!target) { const error = new Error("Admin tidak ditemukan."); error.status = 404; throw error; }
  const count = await prisma.admin.count();
  if (count <= 1) { const error = new Error("Admin terakhir tidak dapat dihapus."); error.status = 409; throw error; }
  await prisma.admin.delete({ where: { id } });
}

module.exports = { listAdmins, createAdmin, updateAdmin, deleteAdmin };
