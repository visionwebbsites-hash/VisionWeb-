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

const MANIFEST_URL = "https://res.cloudinary.com/obkde9l5/raw/upload/senhorita-m/gallery-manifest.json";

function readItems(value) {
  if (!Array.isArray(value)) throw new Error("Resposta de galeria inválida");
  return value.filter((item) => item && typeof item.id === "string" && typeof item.url === "string");
}

// Show the CDN catalog promptly, then reconcile with the live API so admin
// changes (including deletions) remain authoritative. Both reads are cancellable.
export async function loadPublicGallery(category, { signal, onItems }) {
  let liveLoaded = false;
  const fallback = axios.get(MANIFEST_URL, {
    signal,
    timeout: 10000,
    params: { t: Math.floor(Date.now() / 60000) },
  }).then(({ data }) => {
    if (data?.schemaVersion !== 1 || !data.categories || typeof data.categories !== "object") {
      throw new Error("Catálogo inválido");
    }
    const items = readItems(data.categories[category] ?? []);
    if (!liveLoaded && !signal?.aborted) onItems(items);
    return items;
  });
  // The API may still be loading while the CDN request finishes or fails.
  fallback.catch(() => {});

  try {
    const { data } = await publicApi.get("/media", {
      params: { category },
      signal,
      timeout: 35000,
    });
    const items = readItems(data?.items);
    liveLoaded = true;
    if (!signal?.aborted) onItems(items);
    return items;
  } catch (error) {
    if (signal?.aborted) throw error;
    // On a cold start or network problem, use the independently hosted catalog.
    return await fallback;
  }
}
