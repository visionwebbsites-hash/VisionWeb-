import { API } from "./api";

const API_ORIGIN = API.replace(/\/api$/, "");

export async function loadGalleryItems(category, { signal } = {}) {
  const response = await fetch("/gallery-manifest.json", {
    cache: "no-store",
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Galeria indisponível (${response.status})`);
  }

  const manifest = await response.json();
  return (manifest.categories?.[category] || [])
    .slice()
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((item) => ({
      ...item,
      url: item.url?.startsWith("http")
        ? item.url
        : `${API_ORIGIN}${item.url || ""}`,
    }));
}
