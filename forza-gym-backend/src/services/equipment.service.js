const prisma = require("../config/prisma");

const equipmentSelect = { id: true, name: true, muscleGroup: true, quantity: true, isAvailable: true, createdAt: true, updatedAt: true };
const normalizeName = (name) => name.trim().replace(/\s+/g, " ").toLocaleLowerCase("id-ID");
function duplicateError() { const error = new Error("Nama alat sudah terdaftar."); error.status = 409; error.code = "EQUIPMENT_DUPLICATE"; return error; }
function missingError() { const error = new Error("Alat tidak ditemukan."); error.status = 404; error.code = "EQUIPMENT_NOT_FOUND"; return error; }

async function listEquipments() {
  const data = await prisma.equipment.findMany({
    select: {
      ...equipmentSelect,
      exerciseReferences: {
        select: { id: true, exerciseName: true, muscleGroup: true, description: true },
        orderBy: { exerciseName: "asc" },
      },
    },
    orderBy: { name: "asc" },
  });
  return data.map(({ muscleGroup, isAvailable, exerciseReferences, ...item }) => ({
    ...item,
    muscle_group: muscleGroup,
    is_available: isAvailable,
    exercise_references: exerciseReferences.map(({ exerciseName, muscleGroup: targetGroup, ...reference }) => ({
      ...reference,
      exercise_name: exerciseName,
      muscle_group: targetGroup,
    })),
  }));
}
async function listPublicCatalog() {
  const rows = await prisma.equipment.findMany({
    where: { isAvailable: true, quantity: { gt: 0 } },
    select: {
      id: true, name: true, muscleGroup: true, quantity: true,
      exerciseReferences: {
        select: { id: true, exerciseName: true, muscleGroup: true, description: true },
        orderBy: { exerciseName: "asc" },
      },
    },
    orderBy: { name: "asc" },
  });
  return rows.map(({ muscleGroup, exerciseReferences, ...item }) => ({
    ...item,
    muscle_group: muscleGroup,
    exercise_references: exerciseReferences.map(({ exerciseName, muscleGroup: targetGroup, ...reference }) => ({
      ...reference, exercise_name: exerciseName, muscle_group: targetGroup,
    })),
  }));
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
async function createExerciseReference(equipmentId, input) {
  const equipment = await prisma.equipment.findUnique({ where: { id: equipmentId }, select: { id: true } });
  if (!equipment) throw missingError();

  const exerciseName = input.exercise_name.trim().replace(/\s+/g, " ");
  const existing = await prisma.exerciseReference.findFirst({
    where: {
      equipmentId,
      exerciseName: { equals: exerciseName, mode: "insensitive" },
    },
    select: { id: true },
  });
  if (existing) {
    const error = new Error("Gerakan tersebut sudah terdaftar untuk alat ini.");
    error.status = 409;
    error.code = "EXERCISE_REFERENCE_DUPLICATE";
    throw error;
  }

  try {
    const row = await prisma.exerciseReference.create({
      data: {
        exerciseName,
        muscleGroup: input.muscle_group,
        equipmentId,
        description: input.description.trim(),
      },
      select: { id: true, exerciseName: true, muscleGroup: true, description: true },
    });
    return {
      id: row.id,
      exercise_name: row.exerciseName,
      muscle_group: row.muscleGroup,
      description: row.description,
    };
  } catch (error) {
    if (error.code === "P2002") {
      const duplicate = new Error("Gerakan tersebut sudah terdaftar untuk alat ini.");
      duplicate.status = 409;
      duplicate.code = "EXERCISE_REFERENCE_DUPLICATE";
      throw duplicate;
    }
    throw error;
  }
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
async function deleteEquipment(id) {
  try {
    await prisma.equipment.delete({ where: { id } });
    return { id };
  } catch (error) {
    if (error.code === "P2025") throw missingError();
    if (error.code === "P2003") {
      const inUse = new Error("Alat tidak dapat dihapus karena masih dipakai oleh referensi gerakan.");
      inUse.status = 409;
      inUse.code = "EQUIPMENT_IN_USE";
      throw inUse;
    }
    throw error;
  }
}
module.exports = { listEquipments, listPublicCatalog, createEquipment, createExerciseReference, updateEquipment, deleteEquipment };
