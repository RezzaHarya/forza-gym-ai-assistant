import axios from "axios";

// Demo auth and localStorage data must be explicitly enabled. Missing or
// misspelled environment values should use the real Express API by default.
export const MOCK_MODE = process.env.NEXT_PUBLIC_MOCK_MODE === "true";
export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000",
  withCredentials: true,
  timeout: 45000,
  headers: { "Content-Type": "application/json" },
});

export const wait = (ms = 650) =>
  new Promise((resolve) => setTimeout(resolve, ms));
