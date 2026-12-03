import { API } from "./api";

const API_ORIGIN = API.replace(/\/api$/, "");
const PUBLIC_MANIFEST_URL = process.env.REACT_APP_GALLERY_MANIFEST_URL || "/gallery-manifest.json";

export async function loadGalleryItems(category, { signal } = {}) {
  const manifestUrl = `${PUBLIC_MANIFEST_URL}${PUBLIC_MANIFEST_URL.includes("?") ? "&" : "?"}_=${Date.now()}`;
  const response = await fetch(manifestUrl, {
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

const CLOUDINARY_UPLOAD = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.*)$/;

export function optimizeImageUrl(url, width = 1200) {
  if (!url) return url;
  const match = url.match(CLOUDINARY_UPLOAD);
  if (!match) return url;
  return `${match[1]}f_auto,q_auto,w_${width},c_limit,dpr_auto/${match[2]}`;
}

export function responsiveImageSrcSet(url) {
  const widths = [480, 768, 1200, 1600];
  const match = url?.match(CLOUDINARY_UPLOAD);
  if (!match) return undefined;
  return widths
    .map((width) => `${optimizeImageUrl(url, width)} ${width}w`)
    .join(", ");
}

export function galleryImageFallback(item) {
  if (!item?.id || !item.url?.includes("res.cloudinary.com")) return undefined;
  return `${API_ORIGIN}/api/media/file/${encodeURIComponent(item.id)}`;
}
