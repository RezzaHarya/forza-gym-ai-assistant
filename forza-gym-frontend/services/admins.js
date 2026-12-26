import { api } from "@/lib/api";

export async function getAdmins() {
  const { data } = await api.get("/api/v1/admins");
  return data.data;
}

export async function createAdmin(payload) {
  const { data } = await api.post("/api/v1/admins", payload);
  return data.data;
}

export async function updateAdmin(id, payload) {
  const { data } = await api.patch(`/api/v1/admins/${id}`, payload);
  return data.data;
}

export async function deleteAdmin(id) {
  await api.delete(`/api/v1/admins/${id}`);
}
