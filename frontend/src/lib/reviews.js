import { useEffect, useState } from "react";
import { API } from "./api";
import originalReviews from "../data/review-seed.json";

const cacheKey = `sm_public_reviews_v1:${API}`;
const refreshInterval = 45000;

function readCache() {
  try {
    const result = JSON.parse(localStorage.getItem(cacheKey));
    if (Number.isInteger(result?.revision) && Array.isArray(result.reviews)) return result;
  } catch {
    // A browser can disable local storage.
  }
  return null;
}

function saveCache(result) {
  const cache = readCache();
  if (cache && cache.revision >= result.revision) return cache;
  try {
    localStorage.setItem(cacheKey, JSON.stringify(result));
  } catch {
    // The live result can still be rendered with storage disabled.
  }
  return result;
}

export function cacheAdminReviews({ revision, reviews }) {
  saveCache({
    revision,
    reviews: reviews.filter((item) => item.visible).map(({ id, name, text, rating }) => (
      { id, name, text, rating }
    )),
  });
}

export function usePublicReviews() {
  const [current, setCurrent] = useState(() => readCache() || {
    revision: -1,
    reviews: originalReviews,
  });

  useEffect(() => {
    let pending = null;
    const apply = (incoming) => {
      setCurrent((previous) => incoming.revision >= previous.revision ? incoming : previous);
    };

    async function refresh() {
      if (pending || document.visibilityState === "hidden") return;
      const controller = new AbortController();
      pending = controller;
      const timeout = window.setTimeout(() => controller.abort(), 90000);
      try {
        const response = await fetch(`${API}/reviews`, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) return;
        const result = await response.json();
        if (!controller.signal.aborted && Number.isInteger(result.revision) && Array.isArray(result.reviews)) {
          apply(saveCache(result));
        }
      } catch {
        // Keep the last successful response visible during a failed or slow load.
      } finally {
        window.clearTimeout(timeout);
        pending = null;
      }
    }

    function onStorage(event) {
      if (event.key === cacheKey) {
        const cached = readCache();
        if (cached) apply(cached);
      }
    }

    refresh();
    const timer = window.setInterval(refresh, refreshInterval);
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      pending?.abort();
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  return current.reviews;
}
