const prisma = require("../config/prisma");

const MUSCLE_GROUPS = new Set(["LEGS", "CHEST", "BACK", "FULL_BODY", "CARDIO", "QUADRICEPS", "LATS", "SHOULDERS", "BICEPS", "TRICEPS"]);
const MAX_FILE_LENGTH = 1024 * 1024;
const normalize = (value) => value.trim().replace(/\s+/g, " ").toLocaleLowerCase("id-ID");

function parseCsv(text) {
  if (typeof text !== "string" || !text.trim()) throw Object.assign(new Error("File CSV kosong."), { status: 400, code: "CSV_EMPTY" });
  if (Buffer.byteLength(text, "utf8") > MAX_FILE_LENGTH) throw Object.assign(new Error("Ukuran CSV maksimal 1 MB."), { status: 413, code: "CSV_TOO_LARGE" });
  const input = text.replace(/^\uFEFF/, "");
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') { cell += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"' && cell.length === 0) quoted = true;
    else if (char === ",") { row.push(cell); cell = ""; }
    else if (char === "\n" || char === "\r") {
      if (char === "\r" && input[i + 1] === "\n") i += 1;
      row.push(cell); cell = "";
      if (row.some((part) => part.trim() !== "")) rows.push(row);
      row = [];
    } else cell += char;
  }
  if (quoted) throw Object.assign(new Error("CSV memiliki tanda kutip yang tidak berpasangan."), { status: 400, code: "CSV_MALFORMED" });
  row.push(cell);
  if (row.some((part) => part.trim() !== "")) rows.push(row);
  if (rows.length < 2) throw Object.assign(new Error("CSV harus memiliki header dan minimal satu baris data."), { status: 400, code: "CSV_NO_ROWS" });
  const expected = ["exercise_name", "muscle_group", "equipment_name", "description"];
  const headers = rows.shift().map((value) => value.trim().toLowerCase());
  if (headers.length !== expected.length || expected.some((name, i) => headers[i] !== name)) {
    throw Object.assign(new Error(`Header harus tepat: ${expected.join(",")}`), { status: 400, code: "CSV_INVALID_HEADER" });
  }
  return rows.map((values, index) => ({ row_number: index + 2, values }));
}

async function preview(csvText) {
  const sourceRows = parseCsv(csvText);
  const [equipmentRows, existingReferences] = await Promise.all([
    prisma.equipment.findMany({ select: { id: true, name: true, nameNormalized: true } }),
    prisma.exerciseReference.findMany({ select: { exerciseName: true, equipmentId: true } }),
  ]);
  const equipmentByName = new Map(equipmentRows.map((item) => [normalize(item.nameNormalized || item.name), item]));
  const existingKeys = new Set(existingReferences.map((item) => `${item.equipmentId}|${normalize(item.exerciseName)}`));
  const seen = new Set();
  const entries = sourceRows.map(({ row_number, values }) => {
    const errors = [];
    if (values.length !== 4) errors.push("Jumlah kolom harus 4.");
    const [exerciseName = "", rawGroup = "", equipmentName = "", description = ""] = values;
    const name = exerciseName.trim();
    const group = rawGroup.trim().toUpperCase();
    const tool = equipmentByName.get(normalize(equipmentName));
    const detail = description.trim();
    if (!name || name.length > 100) errors.push("exercise_name wajib diisi, maksimal 100 karakter.");
    if (!MUSCLE_GROUPS.has(group)) errors.push("muscle_group tidak valid.");
    if (!tool) errors.push("equipment_name tidak ditemukan di inventaris.");
    if (!detail || detail.length > 1000) errors.push("description wajib diisi, maksimal 1000 karakter.");
    if (tool && name) {
      const key = `${tool.id}|${normalize(name)}`;
      if (seen.has(key) || existingKeys.has(key)) errors.push("Gerakan untuk alat ini sudah terdaftar.");
      seen.add(key);
    }
    return { row_number, exercise_name: name, muscle_group: group, equipment_name: equipmentName.trim(), description: detail, equipment_id: tool?.id ?? null, errors };
  });
  return { total_rows: entries.length, valid_rows: entries.filter((row) => !row.errors.length).length, rejected_rows: entries.filter((row) => row.errors.length).length, rows: entries };
}

async function importCsv(csvText) {
  const result = await preview(csvText);
  const valid = result.rows.filter((row) => !row.errors.length);
  if (valid.length) {
    try {
      await prisma.$transaction(async (tx) => {
        await tx.exerciseReference.createMany({ data: valid.map((row) => ({ exerciseName: row.exercise_name, muscleGroup: row.muscle_group, equipmentId: row.equipment_id, description: row.description })) });
      });
    } catch (error) {
      if (error.code === "P2002") throw Object.assign(new Error("Ada gerakan duplikat yang baru ditambahkan. Muat ulang pratinjau CSV."), { status: 409, code: "CSV_IMPORT_CONFLICT" });
      throw error;
    }
  }
  return { imported_rows: valid.length, rejected_rows: result.rejected_rows, total_rows: result.total_rows, errors: result.rows.filter((row) => row.errors.length).map(({ row_number, errors }) => ({ row_number, errors })) };
}

module.exports = { preview, importCsv };
