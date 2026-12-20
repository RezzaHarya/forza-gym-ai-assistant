import axios from "axios";

export const api = axios.create({
  // In production, use the same-origin Next.js rewrite so iOS browsers can
  // store the admin session cookie under the frontend site instead of treating
  // it as a blocked third-party cookie from the separate API hostname.
  baseURL: process.env.NODE_ENV === "production"
    ? ""
    : process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000",
  withCredentials: true,
  timeout: 45000,
  headers: { "Content-Type": "application/json" },
});

function readCookie(name) {
  if (typeof document === "undefined") return "";
  return document.cookie.split("; ").find((part) => part.startsWith(`${name}=`))?.slice(name.length + 1) || "";
}

api.interceptors.request.use(async (config) => {
  const method = (config.method || "get").toLowerCase();
  if (["get", "head", "options"].includes(method)) return config;
  if (method === "post" && config.url === "/api/v1/workouts/recommend") return config;
  let token = decodeURIComponent(readCookie("forza_csrf"));
  if (!token) {
    const { data } = await axios.get(`${api.defaults.baseURL}/api/v1/auth/csrf`, { withCredentials: true });
    token = data.data.csrf_token;
  }
  config.headers.set("X-CSRF-Token", token);
  return config;
});
