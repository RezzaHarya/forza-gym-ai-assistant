import { api } from "@/lib/api";

export async function login(identifier, password) {
  const { data } = await api.post("/api/v1/auth/login", { identifier, password });
  return data.data;
}

export async function registerAdmin(email, password) {
  const { data } = await api.post("/api/v1/auth/register", { email, password });
  return data.data;
}

export async function requestAdminPasswordReset(email) {
  const { data } = await api.post("/api/v1/auth/password-reset/request", {
    email: email.trim().toLowerCase(),
  });
  return data;
}

export async function resetAdminPassword(token, password) {
  const { data } = await api.post("/api/v1/auth/password-reset/complete", {
    token,
    password,
  });
  return data;
}

export async function checkSession() {
  const { data } = await api.get("/api/v1/auth/me");
  return data.data;
}

export async function logout() {
  await api.post("/api/v1/auth/logout");
}
