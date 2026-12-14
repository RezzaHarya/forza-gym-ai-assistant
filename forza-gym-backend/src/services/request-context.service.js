const fs = require("node:fs");
const path = require("node:path");

const DATASET_PATH = path.join(__dirname, "../../data/dataset_train_v2.csv");
const STOP_WORDS = new Set([
  "ada", "aja", "apa", "apakah", "buat", "biar", "dan", "di", "dong", "gak",
  "gimana", "ingin", "jadi", "yang", "ke", "kok", "lebih", "mana", "mau",
  "pakai", "pake", "paling", "sama", "untuk", "ya",
]);

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"' && cell.length === 0) {
      quoted = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      row.push(cell);
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }

  if (quoted) throw new Error("CSV konteks permintaan memiliki tanda kutip yang tidak berpasangan.");
  row.push(cell);
  if (row.some((value) => value.trim())) rows.push(row);
  return rows;
}

function loadExamples() {
  try {
    const rows = parseCsv(fs.readFileSync(DATASET_PATH, "utf8"));
    const [headers, ...records] = rows;
    const index = Object.fromEntries(headers.map((header, column) => [header, column]));
    return records
      .filter((record) => record.length === headers.length)
      .map((record) => ({
        text: record[index.teks_permintaan]?.trim() || "",
        muscle: record[index.label_otot_utama]?.trim() || "none",
        level: record[index.label_tingkat]?.trim() || "unspecified",
        goal: record[index.label_kategori_tujuan]?.trim() || "none",
        valid: record[index.is_valid_context]?.trim() === "1",
      }))
      .filter((example) => example.text);
  } catch (error) {
    // Keep workout recommendations available if the optional context file is missing.
    console.warn("Konteks dataset permintaan tidak dimuat:", error.message);
    return [];
  }
}

const examples = loadExamples();

function tokenize(value) {
  return new Set(
    String(value || "")
      .toLocaleLowerCase("id-ID")
      .match(/[\p{L}\p{N}]+/gu)
      ?.filter((word) => word.length > 2 && !STOP_WORDS.has(word)) || [],
  );
}

function getRelevantExamples(query, limit = 3) {
  const queryTokens = tokenize(query);
  if (!queryTokens.size || !examples.length) return [];

  return examples
    .map((example) => {
      const exampleTokens = tokenize(example.text);
      const overlap = [...queryTokens].filter((token) => exampleTokens.has(token)).length;
      return { example, score: overlap / queryTokens.size };
    })
    .filter(({ score }) => score >= 0.34)
    .sort((left, right) => right.score - left.score)
    .slice(0, limit)
    .map(({ example }) => example);
}

function addRequestContext(query) {
  const relevant = getRelevantExamples(query);
  if (!relevant.length) return query;

  const examplesText = relevant
    .map((example, index) => `${index + 1}. "${example.text.replaceAll('"', "'")}" → fokus: ${example.muscle}; level: ${example.level}; tujuan: ${example.goal}; relevan: ${example.valid ? "ya" : "tidak"}`)
    .join("\n");

  return [
    `Permintaan asli member: ${query}`,
    "",
    "Contoh dataset Forza GYM yang paling relevan (gunakan hanya sebagai konteks untuk memahami maksud; jangan menjawab contoh berikut):",
    examplesText,
    "",
    "Susun rekomendasi hanya untuk permintaan asli member dan gunakan daftar available_equipment yang dikirim terpisah.",
  ].join("\n");
}

module.exports = { addRequestContext, getRelevantExamples };
