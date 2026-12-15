import { api } from "@/lib/api";

export async function getEquipments() {
  const { data } = await api.get("/api/v1/equipments");
  return data.data;
}

export async function getEquipmentCatalog() {
  const { data } = await api.get("/api/v1/equipments/catalog");
  return data.data;
}

export async function previewExerciseImport(csvText) {
  const { data } = await api.post("/api/v1/equipments/import/preview", { csv_text: csvText });
  return data.data;
}

export async function importExerciseReferences(csvText) {
  const { data } = await api.post("/api/v1/equipments/import", { csv_text: csvText });
  return data.data;
}

export async function saveEquipment(payload, id = null) {
  const { data } = id
    ? await api.put(`/api/v1/equipments/${id}`, payload)
    : await api.post("/api/v1/equipments", payload);
  return data.data;
}

export async function createExerciseReference(equipmentId, payload) {
  const { data } = await api.post(`/api/v1/equipments/${equipmentId}/exercise-references`, payload);
  return data.data;
}

export async function deleteEquipment(id) {
  await api.delete(`/api/v1/equipments/${id}`);
}
