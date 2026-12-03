const prisma = require("../config/prisma");

const equipmentSelect = { id: true, name: true, muscleGroup: true, quantity: true, isAvailable: true, createdAt: true, updatedAt: true };
const normalizeName = (name) => name.trim().replace(/\s+/g, " ").toLocaleLowerCase("id-ID");
function duplicateError() { const error = new Error("Nama alat sudah terdaftar."); error.status = 409; error.code = "EQUIPMENT_DUPLICATE"; return error; }
function missingError() { const error = new Error("Alat tidak ditemukan."); error.status = 404; error.code = "EQUIPMENT_NOT_FOUND"; return error; }

async function listEquipments() {
  const data = await prisma.equipment.findMany({ select: equipmentSelect, orderBy: { name: "asc" } });
  return data.map(({ muscleGroup, isAvailable, ...item }) => ({ ...item, muscle_group: muscleGroup, is_available: isAvailable }));
}
async function createEquipment(input) {
  const name = input.name.trim().replace(/\s+/g, " ");
  const nameNormalized = normalizeName(name);
  const existing = await prisma.equipment.findUnique({ where: { nameNormalized }, select: { id: true } });
  if (existing) throw duplicateError();
  try {
    const row = await prisma.equipment.create({ data: { name, nameNormalized, muscleGroup: input.muscle_group, quantity: 1, isAvailable: true }, select: equipmentSelect });
    return { id: row.id, name: row.name, muscle_group: row.muscleGroup, quantity: row.quantity, is_available: row.isAvailable, createdAt: row.createdAt, updatedAt: row.updatedAt };
  } catch (error) { if (error.code === "P2002") throw duplicateError(); throw error; }
}
async function updateEquipment(id, input) {
  const current = await prisma.equipment.findUnique({ where: { id }, select: { id: true, name: true, nameNormalized: true } });
  if (!current) throw missingError();
  const data = {};
  if (input.name !== undefined) {
    const name = input.name.trim().replace(/\s+/g, " ");
    const nameNormalized = normalizeName(name);
    const duplicate = await prisma.equipment.findFirst({ where: { id: { not: id }, nameNormalized }, select: { id: true } });
    if (duplicate) throw duplicateError();
    data.name = name;
    data.nameNormalized = nameNormalized;
  }
  if (input.muscle_group !== undefined) data.muscleGroup = input.muscle_group;
  try {
    const row = await prisma.equipment.update({ where: { id }, data, select: equipmentSelect });
    return { id: row.id, name: row.name, muscle_group: row.muscleGroup, quantity: row.quantity, is_available: row.isAvailable, createdAt: row.createdAt, updatedAt: row.updatedAt };
  } catch (error) { if (error.code === "P2002") throw duplicateError(); throw error; }
}
module.exports = { listEquipments, createEquipment, updateEquipment };
