const Joi = require("joi");
const prisma = require("../config/prisma");
const aiService = require("./ai.service");

const exerciseSchema = Joi.object({
  name: Joi.string().required(),
  equipment: Joi.string().required(),
  sets: Joi.number().integer().positive().required(),
  reps: Joi.string().required(),
  rest_seconds: Joi.number().integer().min(0).required(),
  notes: Joi.string().allow("").required(),
}).unknown(true);

const recommendationSchema = Joi.object({
  status: Joi.string().valid("success").required(),
  data: Joi.object({
    muscle_group: Joi.string().required(),
    muscle_group_label: Joi.string().required(),
    confidence: Joi.number().min(0).max(1).required(),
    cleaned_query: Joi.string().required(),
    generation_mode: Joi.string().required(),
    generated_at: Joi.string().required(),
    summary: Joi.string().required(),
    exercises: Joi.array().items(exerciseSchema).required(),
    disclaimer: Joi.string().required(),
  }).unknown(true).required(),
}).unknown(true);

function httpError(status, code, message, details = null) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  error.details = details;
  error.expose = true;
  return error;
}

const MUSCLE_GROUPS_BY_INTENT = {
  legs: ["LEGS", "QUADRICEPS"],
  quadriceps: ["QUADRICEPS", "LEGS"],
  chest: ["CHEST"],
  back: ["BACK", "LATS"],
  lats: ["LATS", "BACK"],
  shoulders: ["SHOULDERS"],
  biceps: ["BICEPS"],
  triceps: ["TRICEPS"],
  arms: ["BICEPS", "TRICEPS"],
  cardio: ["CARDIO"],
  full_body: ["CHEST", "BACK", "LATS", "QUADRICEPS", "LEGS", "SHOULDERS", "BICEPS", "TRICEPS"],
  abdominals: [],
  core: [],
};

const normalize = (text) =>
  String(text || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("id-ID");

function selectCuratedReferences(group, references, aiExercises) {
  const requestedGroups = MUSCLE_GROUPS_BY_INTENT[normalize(group).replace(/ /g, "_")];
  if (!requestedGroups) {
    throw httpError(
      502,
      "AI_UNKNOWN_MUSCLE_GROUP",
      "Kelompok otot dari layanan AI tidak cocok dengan katalog Forza GYM.",
      { muscle_group: group },
    );
  }

  const filtered = references.filter((reference) =>
    requestedGroups.includes(reference.muscleGroup),
  );
  if (!filtered.length) {
    throw httpError(
      404,
      "NO_MATCHING_EXERCISE_REFERENCES",
      "Belum ada referensi gerakan yang cocok dengan fokus latihan dan alat tersedia.",
      { muscle_group: group },
    );
  }

  const referenceByPair = new Map(
    filtered.map((reference) => [
      `${normalize(reference.exerciseName)}|${normalize(reference.equipment.name)}`,
      reference,
    ]),
  );
  const selected = [];
  const selectedIds = new Set();

  // Keep an AI suggestion only when the exact exercise/equipment pair exists in DB.
  for (const suggestion of aiExercises) {
    const reference = referenceByPair.get(
      `${normalize(suggestion.name)}|${normalize(suggestion.equipment)}`,
    );
    if (reference && !selectedIds.has(reference.id)) {
      selected.push({ reference, suggestion });
      selectedIds.add(reference.id);
    }
    if (selected.length === 4) break;
  }

  // Fill any remaining slots from the curated DB catalog, with distinct muscle groups for full body.
  const groupIntent = normalize(group).replace(/ /g, "_");
  const usedMuscleGroups = new Set(selected.map(({ reference }) => reference.muscleGroup));
  for (const reference of filtered) {
    if (selected.length === 4) break;
    if (selectedIds.has(reference.id)) continue;
    if (groupIntent === "full_body" && usedMuscleGroups.has(reference.muscleGroup)) continue;
    selected.push({ reference, suggestion: null });
    selectedIds.add(reference.id);
    usedMuscleGroups.add(reference.muscleGroup);
  }

  // If the DB has fewer than four full-body groups, use the remaining valid catalog rows.
  if (selected.length < 4) {
    for (const reference of filtered) {
      if (selected.length === 4) break;
      if (selectedIds.has(reference.id)) continue;
      selected.push({ reference, suggestion: null });
      selectedIds.add(reference.id);
    }
  }

  return selected.map(({ reference, suggestion }) => ({
    name: reference.exerciseName,
    equipment: reference.equipment.name,
    sets: suggestion?.sets ?? (reference.muscleGroup === "CARDIO" ? 1 : 3),
    reps: suggestion?.reps ?? (reference.muscleGroup === "CARDIO" ? "15-20 menit" : "10-12"),
    rest_seconds: suggestion?.rest_seconds ?? 60,
    notes: reference.description,
  }));
}

async function recommend(prompt) {
  const equipmentRows = await prisma.equipment.findMany({
    where: { isAvailable: true, quantity: { gt: 0 } },
    select: { id: true, name: true, muscleGroup: true },
    orderBy: { id: "asc" },
  });

  if (equipmentRows.length === 0) {
    throw httpError(
      404,
      "NO_MATCHING_EQUIPMENT",
      "Belum ada alat tersedia yang dapat dipakai untuk rekomendasi.",
    );
  }

  const withoutMuscleGroup = equipmentRows.filter((item) => !item.muscleGroup);
  if (withoutMuscleGroup.length > 0) {
    throw httpError(
      422,
      "EQUIPMENT_MUSCLE_GROUP_REQUIRED",
      "Lengkapi kelompok otot untuk semua alat yang tersedia sebelum meminta rekomendasi.",
      { equipment_ids: withoutMuscleGroup.map((item) => item.id) },
    );
  }

  const availableEquipment = equipmentRows.map((item) => ({
    id: String(item.id),
    name: item.name,
    muscle_group: item.muscleGroup.toLowerCase(),
    status: "available",
  }));

  const payload = await aiService.requestRecommendation(
    prompt.trim(),
    availableEquipment,
    4,
  );

  const { error: validationError, value } = recommendationSchema.validate(
    payload,
    { abortEarly: false, convert: false },
  );

  if (validationError) {
    throw httpError(
      502,
      "AI_INVALID_RESPONSE",
      "Format response layanan AI tidak sesuai kontrak.",
      validationError.details.map((item) => item.message),
    );
  }

  const equipmentIds = equipmentRows.map((item) => item.id);
  const exerciseReferences = await prisma.exerciseReference.findMany({
    where: {
      equipmentId: { in: equipmentIds },
      muscleGroup: { not: null },
      equipment: { isAvailable: true, quantity: { gt: 0 } },
    },
    select: {
      id: true,
      exerciseName: true,
      muscleGroup: true,
      description: true,
      equipment: { select: { id: true, name: true } },
    },
    orderBy: { id: "asc" },
  });

  if (!exerciseReferences.length) {
    throw httpError(
      404,
      "NO_EXERCISE_REFERENCES",
      "Katalog referensi gerakan belum berisi gerakan untuk alat yang tersedia.",
    );
  }

  const recommendedData = value.data;
  recommendedData.cleaned_query = prompt.trim();
  recommendedData.exercises = selectCuratedReferences(
    recommendedData.muscle_group,
    exerciseReferences,
    recommendedData.exercises,
  );
  recommendedData.exercise_count = recommendedData.exercises.length;
  recommendedData.title = recommendedData.muscle_group_label;
  recommendedData.summary = `Berikut rekomendasi latihan fokus ${recommendedData.muscle_group_label}, menggunakan gerakan dari katalog referensi yang cocok dengan alat aktif di inventaris. Mulai dengan beban ringan dan jaga gerakan tetap terkendali.`;

  // Return the `data` object. The controller supplies the Express envelope:
  // { status: "success", data: ... }.
  return recommendedData;
}

module.exports = { recommend };
