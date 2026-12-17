import axios from "axios";

const DEFAULT_BACKEND = "https://senhorita-m-api.onrender.com";
const configuredBackend = (process.env.REACT_APP_BACKEND_URL || "").trim().replace(/\/+$/, "").replace(/\/api$/, "");
const backend = /^https?:\/\//i.test(configuredBackend) ? configuredBackend : DEFAULT_BACKEND;

export const API = `${backend}/api`;

// Public reads must never carry the admin token (or trigger auth preflights).
export const publicApi = axios.create({ baseURL: API });

// Cloudinary URLs are already absolute. Only legacy API paths need an origin.
export function mediaUrl(value, updatedAt) {
  if (!value) return undefined;
  try {
    const url = new URL(value, backend + "/");
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    if (updatedAt && url.origin === new URL(backend).origin && !url.searchParams.has("v")) {
      url.searchParams.set("v", updatedAt);
    }
    return url.href;
  } catch {
    return undefined;
  }
}

export const api = axios.create({ baseURL: API });

api.interceptors.request.use((config) => {
  const t = localStorage.getItem("sm_admin_token");
  if (t && /^\/?admin(?:\/|$)/.test(config.url || "")) config.headers.Authorization = `Bearer ${t}`;
  return config;
});

export function formatApiError(detail) {
  if (detail == null) return "Algo deu errado. Tente novamente.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail))
    return detail.map((e) => (e && typeof e.msg === "string" ? e.msg : JSON.stringify(e))).join(" ");
  if (detail && typeof detail.msg === "string") return detail.msg;
  return String(detail);
}
