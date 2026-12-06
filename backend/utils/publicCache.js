/**
 * Lightweight in-memory cache for public GET API responses.
 * Automatically invalidated whenever an admin mutates data via /api/admin/*.
 */

const cacheStore = new Map();
const DEFAULT_TTL_MS = 60 * 1000; // 60 seconds safety TTL

export function publicCacheMiddleware(ttlMs = DEFAULT_TTL_MS) {
  return (req, res, next) => {
    if (req.method !== "GET") return next();

    const key = req.originalUrl;
    const cached = cacheStore.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      res.setHeader("X-Cache", "HIT");
      return res.status(cached.statusCode).json(cached.body);
    }

    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        cacheStore.set(key, {
          statusCode: res.statusCode,
          body,
          expiresAt: Date.now() + ttlMs,
        });
      }
      res.setHeader("X-Cache", "MISS");
      return originalJson(body);
    };

    return next();
  };
}

export function invalidatePublicCache() {
  cacheStore.clear();
}
