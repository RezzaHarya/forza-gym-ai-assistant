import { api, MOCK_MODE, wait } from "@/lib/api";

const ACCOUNTS_KEY = "forza_demo_admin_accounts_v1";
const SESSION_KEY = "forza_demo_admin";
const defaultAdmin = {
  id: "demo-admin",
  name: "Administrator",
  username: "admin",
  email: "admin@forza.demo",
  role: "ADMIN",
  demoDefault: true,
};

function readAccounts() {
  if (typeof window === "undefined") return [defaultAdmin];
  try {
    const saved = JSON.parse(localStorage.getItem(ACCOUNTS_KEY));
    return Array.isArray(saved) ? saved : [defaultAdmin];
  } catch {
    return [defaultAdmin];
  }
}

function publicAccount(account) {
  const { password, demoDefault, ...safeAccount } = account;
  return safeAccount;
}

export async function login(identifier, password) {
  if (!MOCK_MODE) {
    const { data } = await api.post("/api/v1/auth/login", {
      identifier,
      password,
    });
    return data.data;
  }

  await wait(500);
  const cleanIdentifier = identifier.trim().toLocaleLowerCase("id-ID");
  const account = readAccounts().find(
    (candidate) =>
      candidate.email.toLocaleLowerCase("id-ID") === cleanIdentifier ||
      candidate.username.toLocaleLowerCase("id-ID") === cleanIdentifier,
  );
  const isValid =
    account && (account.demoDefault || account.password === password);
  if (!isValid) {
    const error = new Error("Email/username atau kata sandi tidak sesuai.");
    error.status = 401;
    throw error;
  }
  const session = publicAccount(account);
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export async function registerAdmin(email, password) {
  if (!MOCK_MODE) {
    const { data } = await api.post("/api/v1/auth/register", { email, password });
    return data.data;
  }

  await wait(500);
  const normalizedEmail = email.trim().toLocaleLowerCase("id-ID");
  const accounts = readAccounts();
  if (accounts.some((account) => account.email.toLocaleLowerCase("id-ID") === normalizedEmail)) {
    const error = new Error("Email ini sudah terdaftar. Silakan masuk.");
    error.status = 409;
    throw error;
  }
  const account = {
    id: `demo-${Date.now()}`,
    username: `admin_${Date.now()}`,
    email: normalizedEmail,
    password,
    role: "ADMIN",
  };
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...accounts, account]));
  return publicAccount(account);
}

export async function checkSession() {
  if (!MOCK_MODE) {
    const { data } = await api.get("/api/v1/auth/me");
    return data.data;
  }
  await wait(250);
  const saved = sessionStorage.getItem(SESSION_KEY);
  if (!saved) return null;
  try {
    // Support the old demo session value created by the earlier prototype.
    if (saved === "true") return publicAccount(defaultAdmin);
    return JSON.parse(saved);
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export async function getAdminAccounts() {
  if (!MOCK_MODE) {
    throw new Error("Endpoint pengelolaan akun admin belum tersedia di backend.");
  }
  await wait(150);
  return readAccounts().map(publicAccount);
}

export async function createAdminAccount({ name, username, email, password }) {
  if (!MOCK_MODE) {
    throw new Error("Endpoint pengelolaan akun admin belum tersedia di backend.");
  }
  await wait(250);
  const accounts = readAccounts();
  const normalizedEmail = email.trim().toLocaleLowerCase("id-ID");
  const normalizedUsername = username.trim().toLocaleLowerCase("id-ID");
  const duplicate = accounts.some(
    (account) =>
      account.email.toLocaleLowerCase("id-ID") === normalizedEmail ||
      account.username.toLocaleLowerCase("id-ID") === normalizedUsername,
  );
  if (duplicate) {
    const error = new Error("Email atau username sudah digunakan.");
    error.status = 409;
    throw error;
  }
  const account = {
    id: `demo-${Date.now()}`,
    name: name.trim(),
    username: normalizedUsername,
    email: normalizedEmail,
    password,
    role: "ADMIN",
  };
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...accounts, account]));
  return publicAccount(account);
}

export async function logout() {
  if (!MOCK_MODE) await api.post("/api/v1/auth/logout");
  else {
    await wait(150);
    sessionStorage.removeItem(SESSION_KEY);
  }
}
