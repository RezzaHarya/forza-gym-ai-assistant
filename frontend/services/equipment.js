import { api, MOCK_MODE, wait } from "@/lib/api";

const seed = [
  { id: 1, name: "Leg Press", muscle_group: "LEGS" },
  { id: 2, name: "Leg Extension", muscle_group: "LEGS" },
  { id: 3, name: "Leg Curl", muscle_group: "LEGS" },
  { id: 4, name: "Dumbbell", muscle_group: "FULL_BODY" },
  { id: 5, name: "Chest Press", muscle_group: "CHEST" },
  { id: 6, name: "Cable Machine", muscle_group: "BACK" },
];
const key = "forza_demo_equipments_v1";
function read() {
  if (typeof window === "undefined") return seed;
  try {
    return JSON.parse(localStorage.getItem(key)) || seed;
  } catch {
    return seed;
  }
}
function write(rows) {
  localStorage.setItem(key, JSON.stringify(rows));
}

export async function getEquipments() {
  if (!MOCK_MODE) {
    const { data } = await api.get("/api/v1/equipments");
    return data.data;
  }
  await wait(450);
  return read();
}
export async function saveEquipment(payload, id = null) {
  if (!MOCK_MODE) {
    const { data } = id
      ? await api.put(`/api/v1/equipments/${id}`, payload)
      : await api.post("/api/v1/equipments", payload);
    return data.data;
  }
  await wait(500);
  const rows = read();
  const normalized = payload.name
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("id-ID");
  if (
    rows.some(
      (row) =>
        row.id !== id &&
        row.name.trim().replace(/\s+/g, " ").toLocaleLowerCase("id-ID") ===
          normalized,
    )
  ) {
    const error = new Error("Nama alat sudah terdaftar.");
    error.status = 409;
    throw error;
  }
  const next = id
    ? rows.map((row) =>
        row.id === id ? { ...row, ...payload, name: payload.name.trim() } : row,
      )
    : [...rows, { id: Date.now(), ...payload, name: payload.name.trim() }];
  write(next);
  return next.find((row) => row.id === (id || next.at(-1).id));
}

export async function deleteEquipment(id) {
  if (!MOCK_MODE) {
    await api.delete(`/api/v1/equipments/${id}`);
    return;
  }
  await wait(400);
  write(read().filter((row) => row.id !== id));
}
