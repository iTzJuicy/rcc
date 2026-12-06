import { useState, useEffect } from "react";
import api from "../services/api";
import { DEFAULT_CONTENT } from "../../backend/shared/contentDefaults.js";

export const CONTENT_FALLBACKS = DEFAULT_CONTENT;

function readInitialCachedContent() {
  try {
    const raw = localStorage.getItem("rcc_pub_cache_v1:/public/content");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.data?.data) {
      return { ...CONTENT_FALLBACKS, ...parsed.data.data };
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

// This module cache is client-only; replace it with a server-aware cache before adding SSR.
let cachedSiteContent = readInitialCachedContent();
let contentPromise = null;
let hasRevalidated = false;

export function updateCachedSiteContent(key, value) {
  cachedSiteContent = {
    ...(cachedSiteContent || CONTENT_FALLBACKS),
    [key]: value,
  };
}

export function useSiteContent() {
  const [content, setContent] = useState(cachedSiteContent || CONTENT_FALLBACKS);
  const [loading, setLoading] = useState(!cachedSiteContent);

  useEffect(() => {
    let isMounted = true;

    if (cachedSiteContent && hasRevalidated) {
      setContent(cachedSiteContent);
      setLoading(false);
      return undefined;
    }

    if (!contentPromise) {
      contentPromise = api
        .get("/public/content", { skipCache: Boolean(cachedSiteContent) })
        .then((res) => {
          if (!res?.data) throw new Error("Public site content response did not include data.");
          cachedSiteContent = { ...CONTENT_FALLBACKS, ...res.data };
          hasRevalidated = true;
          return cachedSiteContent;
        })
        .catch((error) => {
          console.error("Failed to load public site content; using shared defaults.", error);
          if (!cachedSiteContent) cachedSiteContent = CONTENT_FALLBACKS;
          hasRevalidated = true;
          return cachedSiteContent;
        })
        .finally(() => {
          contentPromise = null;
        });
    }

    contentPromise.then((data) => {
      if (isMounted) {
        setContent(data);
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  return { content, loading };
}

export default useSiteContent;
