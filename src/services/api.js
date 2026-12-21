/**
 * API Service for RCC Infrastructure
 * Handles both public endpoints and admin endpoints with JWT authentication.
 * Reports API failures explicitly rather than substituting stale sample records.
 */

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? "/api" : "http://localhost:5000/api");
const REQUEST_TIMEOUT_MS = 40_000;

const delay = (milliseconds) =>
  new Promise((resolve) => window.setTimeout(resolve, milliseconds));

async function fetchWithRetry(url, config, timeoutMs = REQUEST_TIMEOUT_MS) {
  const method = (config.method || "GET").toUpperCase();
  const canRetry = ["GET", "HEAD", "OPTIONS"].includes(method);
  const maxAttempts = canRetry ? 2 : 1;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        ...config,
        signal: controller.signal,
      });
      if (
        canRetry &&
        attempt === 0 &&
        [502, 503, 504].includes(response.status)
      ) {
        await response.body?.cancel();
        await delay(800);
        continue;
      }
      return response;
    } catch (error) {
      if (attempt === maxAttempts - 1) throw error;
      await delay(800);
    } finally {
      window.clearTimeout(timeout);
    }
  }
  throw new Error("The server is temporarily unavailable. Please try again.");
}

function optimizeCloudinaryUrl(url) {
  if (typeof url !== "string") return url;
  const normalized = url.replace(/^\/images\/(.+)\.png$/, "/images/$1.webp");
  // Inject responsive auto-format/auto-quality/max-width transform on raw Cloudinary image URLs
  if (
    normalized.includes("res.cloudinary.com/") &&
    normalized.includes("/image/upload/") &&
    !normalized.includes("/image/upload/f_auto") &&
    !normalized.includes("/image/upload/w_")
  ) {
    return normalized.replace(
      "/image/upload/",
      "/image/upload/f_auto,q_auto:good,w_900,c_limit/",
    );
  }
  return normalized;
}

function normalizeMediaRecord(record) {
  if (!record || typeof record !== "object") return record;
  const normalized = { ...record };
  for (const field of ["image", "coverImage"]) {
    if (typeof normalized[field] === "string") {
      normalized[field] = optimizeCloudinaryUrl(normalized[field]);
    }
  }
  if (Array.isArray(normalized.gallery)) {
    normalized.gallery = normalized.gallery.map(optimizeCloudinaryUrl);
  }
  return normalized;
}

const PUBLIC_CACHE_PREFIX = "rcc_pub_cache_v1:";
const PUBLIC_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const PUBLIC_CACHE_STALE_REVALIDATE_MS = 15 * 1000; // 15 seconds
const inflightGets = new Map();
let lastCacheInvalidatedAt = 0;
let pendingRequestCount = 0;
const pendingRequestListeners = new Set();

function notifyPendingRequestListeners() {
  pendingRequestListeners.forEach((listener) => listener(pendingRequestCount));
}

export function subscribeToPendingRequests(listener) {
  pendingRequestListeners.add(listener);
  listener(pendingRequestCount);
  return () => pendingRequestListeners.delete(listener);
}

export function readPublicCache(endpoint) {
  try {
    const raw = localStorage.getItem(`${PUBLIC_CACHE_PREFIX}${endpoint}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writePublicCache(
  endpoint,
  data,
  requestStartedAt = Date.now(),
) {
  try {
    if (requestStartedAt < lastCacheInvalidatedAt) return false;
    const existing = readPublicCache(endpoint);
    if (
      existing &&
      typeof existing.ts === "number" &&
      existing.ts > requestStartedAt
    ) {
      return false;
    }

    const syncedAt = Date.now();
    localStorage.setItem(
      `${PUBLIC_CACHE_PREFIX}${endpoint}`,
      JSON.stringify({
        ts: syncedAt,
        lastSyncedAt: new Date(syncedAt).toISOString(),
        data,
      }),
    );
    return true;
  } catch {
    return false;
  }
}

export function clearPublicCache() {
  lastCacheInvalidatedAt = Date.now();
  try {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PUBLIC_CACHE_PREFIX)) keys.push(k);
    }
    keys.forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore storage errors
  }
}

export function getLastCacheSyncTime(endpoint) {
  const cached = readPublicCache(endpoint);
  return cached?.lastSyncedAt || null;
}

async function request(endpoint, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const isPublicGet =
    method === "GET" &&
    endpoint.startsWith("/public/") &&
    !options.responseType;
  const requestStartedAt = Date.now();

  const execRequest = (trackPending = true) => {
    if (trackPending) {
      pendingRequestCount += 1;
      notifyPendingRequestListeners();
    }

    const requestPromise = (async () => {
      const url = `${API_BASE}${endpoint}`;
      const {
        responseType,
        timeoutMs = REQUEST_TIMEOUT_MS,
        skipCache: _skipCache,
        ...fetchOptions
      } = options;
      const headers = {
        "Content-Type": "application/json",
        ...fetchOptions.headers,
      };
      let requestToken = null;
      if (endpoint.startsWith("/admin") || endpoint.startsWith("/auth")) {
        requestToken = localStorage.getItem("rcc_admin_token");
        if (requestToken && !headers.Authorization) {
          headers.Authorization = `Bearer ${requestToken}`;
        }
      }
      if (fetchOptions.body instanceof FormData) {
        delete headers["Content-Type"];
      }

      const config = {
        credentials: "include",
        ...fetchOptions,
        headers,
      };

      try {
        const response = await fetchWithRetry(url, config, timeoutMs);

        if (response.status === 401 && (endpoint.startsWith("/admin") || endpoint === "/auth/profile")) {
          const currentToken = localStorage.getItem("rcc_admin_token");
          const isStaleRequest = Boolean(currentToken && currentToken !== requestToken);
          if (!isStaleRequest) {
            localStorage.removeItem("rcc_admin_token");
            localStorage.removeItem("rcc_admin_user");
            if (
              window.location.pathname.startsWith("/admin") &&
              window.location.pathname !== "/admin/login"
            ) {
              window.dispatchEvent(new Event("rcc:session-expired"));
            }
          }
        }

        const data =
          responseType === "blob" && response.ok
            ? await response.blob()
            : await response.json().catch(() => ({}));

        if (!response.ok) {
          const error = new Error(
            data.message || `Request failed with status ${response.status}`,
          );
          error.status = response.status;
          error.data = data;
          throw error;
        }

        if (isPublicGet) {
          writePublicCache(endpoint, data, requestStartedAt);
        } else if (
          endpoint.startsWith("/admin") &&
          ["POST", "PUT", "PATCH", "DELETE"].includes(method)
        ) {
          clearPublicCache();
        }

        return data;
      } catch (error) {
        // If network/cold-start fails on a public GET, serve stale cache if available
        if (isPublicGet) {
          const stale = readPublicCache(endpoint);
          if (stale?.data) return stale.data;
        }
        throw error;
      }
    })();

    if (!trackPending) return requestPromise;
    return requestPromise.finally(() => {
      pendingRequestCount -= 1;
      notifyPendingRequestListeners();
    });
  };

  if (isPublicGet && !options.skipCache) {
    const cached = readPublicCache(endpoint);
    if (cached && Date.now() - cached.ts < PUBLIC_CACHE_TTL_MS) {
      if (
        Date.now() - cached.ts > PUBLIC_CACHE_STALE_REVALIDATE_MS &&
        !inflightGets.has(endpoint)
      ) {
        const bgPromise = execRequest(false)
          .catch(() => {})
          .finally(() => inflightGets.delete(endpoint));
        inflightGets.set(endpoint, bgPromise);
      }
      return cached.data;
    }
    if (inflightGets.has(endpoint)) {
      return inflightGets.get(endpoint);
    }
  }

  if (isPublicGet) {
    const promise = execRequest().finally(() => inflightGets.delete(endpoint));
    inflightGets.set(endpoint, promise);
    return promise;
  }

  return execRequest();
}

export const api = {
  // Generic HTTP helpers
  async get(endpoint, options = {}) {
    return request(endpoint, { method: "GET", ...options });
  },

  async post(endpoint, body, options = {}) {
    return request(endpoint, {
      method: "POST",
      body: body instanceof FormData ? body : JSON.stringify(body),
      ...options,
    });
  },

  async put(endpoint, body, options = {}) {
    return request(endpoint, {
      method: "PUT",
      body: body instanceof FormData ? body : JSON.stringify(body),
      ...options,
    });
  },

  async delete(endpoint, options = {}) {
    return request(endpoint, { method: "DELETE", ...options });
  },

  // ==========================================
  // PUBLIC ENDPOINTS
  // ==========================================

  async getServices() {
    const res = await request("/public/services");
    if (!Array.isArray(res.data))
      throw new Error("Public services response was invalid.");
    return res.data.map(normalizeMediaRecord);
  },

  async getServiceBySlug(slug) {
    const res = await request(`/public/services/${encodeURIComponent(slug)}`);
    return normalizeMediaRecord(res.data);
  },

  async getProjects(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await request(`/public/projects${query ? `?${query}` : ""}`);
    if (!Array.isArray(res.data))
      throw new Error("Public projects response was invalid.");
    return { ...res, data: res.data.map(normalizeMediaRecord) };
  },

  async getProjectBySlug(slug) {
    const res = await request(`/public/projects/${encodeURIComponent(slug)}`);
    return normalizeMediaRecord(res.data);
  },

  async getCategories(type = "project") {
    const res = await request(
      `/public/categories?type=${encodeURIComponent(type)}`,
    );
    return res.data;
  },

  async getStats() {
    const res = await request("/public/stats");
    if (!Array.isArray(res.data))
      throw new Error("Public statistics response was invalid.");
    return res.data;
  },

  async getTestimonials() {
    const res = await request("/public/testimonials");
    if (!Array.isArray(res.data))
      throw new Error("Public testimonials response was invalid.");
    return res.data;
  },

  async getSiteSettings() {
    try {
      const res = await request("/public/settings");
      return res.data;
    } catch (e) {
      console.error(
        "Failed to load public site settings; showing non-contact defaults.",
        e,
      );
      return {
        siteName: "RCC Infrastructure",
        phone: "",
        secondaryPhone: "",
        tertiaryPhone: "",
        email: "",
        address: "Mangalore, Karnataka, India",
        heroHeadline: "Designing & Building Spaces that Inspire",
        heroSubtext:
          "We deliver architectural design, residential construction, commercial spaces, and infrastructure development in Mangaluru.",
        heroButtonLabel: "Explore Projects",
        contactCtaTitle: "Ready to Build Your Dream Project?",
        contactCtaDescription:
          "Let's bring your vision to reality with RCC Infrastructure's proven expertise, transparent process, and premium craftsmanship.",
        mapEmbedUrl:
          "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d124442.27439162986!2d74.78201948956942!3d12.922983196901844!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3ba35a4c37bf488f%3A0x827bbc7a74fcfe15!2sMangaluru%2C%20Karnataka!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin",
        socialLinks: {
          facebook: "https://www.facebook.com/",
          instagram: "https://www.instagram.com/",
          whatsapp: "",
        },
      };
    }
  },

  async submitEnquiry(enquiryData) {
    return request("/public/enquiries", {
      method: "POST",
      body: JSON.stringify(enquiryData),
    });
  },

  // ==========================================
  // ADMIN AUTH ENDPOINTS
  // ==========================================

  async adminLogin(email, password) {
    const res = await request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    if (res?.token) {
      localStorage.setItem("rcc_admin_token", res.token);
    }
    if (res?.user) {
      localStorage.setItem("rcc_admin_user", JSON.stringify(res.user));
    }
    return res;
  },

  async adminLogout() {
    try {
      await request("/auth/logout", { method: "POST" });
    } catch (error) {
      console.error("Could not confirm server logout.", error);
    } finally {
      localStorage.removeItem("rcc_admin_token");
      localStorage.removeItem("rcc_admin_user");
    }
  },

  async adminGetProfile() {
    return request("/auth/profile");
  },

  async adminChangePassword(currentPassword, newPassword) {
    return request("/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  // ==========================================
  // ADMIN USERS (RBAC)
  // ==========================================

  async adminGetUsers() {
    return request("/auth/users");
  },

  async adminCreateUser(data) {
    return request("/auth/users", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async adminUpdateUser(id, data) {
    return request(`/auth/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async adminDeleteUser(id) {
    return request(`/auth/users/${id}`, {
      method: "DELETE",
    });
  },

  // ==========================================
  // ADMIN DASHBOARD
  // ==========================================

  async adminGetDashboard() {
    return request("/admin/dashboard");
  },

  // ==========================================
  // ADMIN SERVICES CRUD
  // ==========================================

  async adminGetServices() {
    const res = await request("/admin/services");
    return {
      ...res,
      data: Array.isArray(res.data)
        ? res.data.map(normalizeMediaRecord)
        : res.data,
    };
  },

  async adminCreateService(data) {
    return request("/admin/services", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async adminUpdateService(id, data) {
    return request(`/admin/services/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async adminDeleteService(id) {
    return request(`/admin/services/${id}`, {
      method: "DELETE",
    });
  },

  async adminReorderServices(orderedIds) {
    return request("/admin/services/reorder", {
      method: "POST",
      body: JSON.stringify({ orderedIds }),
    });
  },

  // ==========================================
  // ADMIN PROJECTS CRUD
  // ==========================================

  async adminGetProjects(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await request(`/admin/projects${query ? `?${query}` : ""}`);
    return {
      ...res,
      data: Array.isArray(res.data)
        ? res.data.map(normalizeMediaRecord)
        : res.data,
    };
  },

  async adminCreateProject(data) {
    return request("/admin/projects", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async adminUpdateProject(id, data) {
    return request(`/admin/projects/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async adminDeleteProject(id) {
    return request(`/admin/projects/${id}`, {
      method: "DELETE",
    });
  },

  async adminReorderProjects(orderedIds) {
    return request("/admin/projects/reorder", {
      method: "POST",
      body: JSON.stringify({ orderedIds }),
    });
  },

  // ==========================================
  // ADMIN CATEGORIES CRUD
  // ==========================================

  async adminGetCategories(type = "project") {
    return request(`/admin/categories?type=${type}`);
  },

  async adminCreateCategory(data) {
    return request("/admin/categories", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async adminUpdateCategory(id, data) {
    return request(`/admin/categories/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async adminDeleteCategory(id) {
    return request(`/admin/categories/${id}`, {
      method: "DELETE",
    });
  },

  // ==========================================
  // ADMIN TESTIMONIALS CRUD
  // ==========================================

  async adminGetTestimonials() {
    return request("/admin/testimonials");
  },

  async adminCreateTestimonial(data) {
    return request("/admin/testimonials", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async adminUpdateTestimonial(id, data) {
    return request(`/admin/testimonials/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async adminDeleteTestimonial(id) {
    return request(`/admin/testimonials/${id}`, {
      method: "DELETE",
    });
  },

  async adminReorderTestimonials(orderedIds) {
    return request("/admin/testimonials/reorder", {
      method: "POST",
      body: JSON.stringify({ orderedIds }),
    });
  },

  // ==========================================
  // ADMIN STATS CRUD
  // ==========================================

  async adminGetStats() {
    return request("/admin/stats");
  },

  async adminCreateStat(data) {
    return request("/admin/stats", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async adminUpdateStat(id, data) {
    return request(`/admin/stats/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async adminDeleteStat(id) {
    return request(`/admin/stats/${id}`, {
      method: "DELETE",
    });
  },

  async adminReorderStats(orderedIds) {
    return request("/admin/stats/reorder", {
      method: "POST",
      body: JSON.stringify({ orderedIds }),
    });
  },

  // ==========================================
  // ADMIN ENQUIRIES
  // ==========================================

  async adminGetEnquiries(params = {}) {
    const query = new URLSearchParams(params).toString();
    return request(`/admin/enquiries${query ? `?${query}` : ""}`);
  },

  async adminUpdateEnquiryStatus(id, status, notes = "") {
    return request(`/admin/enquiries/${id}`, {
      method: "PUT",
      body: JSON.stringify({ status, notes }),
    });
  },

  async adminDeleteEnquiry(id) {
    return request(`/admin/enquiries/${id}`, {
      method: "DELETE",
    });
  },

  async adminExportEnquiries(format = "csv") {
    const blob = await request(
      `/admin/enquiries/export?format=${encodeURIComponent(format)}`,
      {
        responseType: "blob",
      },
    );
    const ext = format === "xlsx" || format === "excel" ? "xls" : "csv";
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `enquiries_${new Date().toISOString().slice(0, 10)}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
  },

  // ==========================================
  // ADMIN MEDIA LIBRARY
  // ==========================================

  async adminGetMedia() {
    return request("/admin/media");
  },

  async adminUploadMedia(file, metadata = {}) {
    const formData = new FormData();
    formData.append("file", file);
    if (metadata.title) formData.append("title", metadata.title);
    if (metadata.altText) formData.append("altText", metadata.altText);

    return request("/admin/media/upload", {
      method: "POST",
      body: formData,
    });
  },

  async adminUploadModel(file) {
    const formData = new FormData();
    formData.append("file", file);
    return request("/admin/media/upload-model", {
      method: "POST",
      body: formData,
      timeoutMs: 120_000,
    });
  },

  async adminGetModels() {
    return request("/admin/media/models");
  },

  async adminDeleteModel(id) {
    return request(`/admin/media/models/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },

  async adminDeleteMedia(id) {
    return request(`/admin/media/${id}`, {
      method: "DELETE",
    });
  },

  // ==========================================
  // ADMIN SITE SETTINGS
  // ==========================================

  async adminGetSettings() {
    return request("/admin/settings");
  },

  async adminUpdateSettings(settingsData) {
    return request("/admin/settings", {
      method: "PUT",
      body: JSON.stringify(settingsData),
    });
  },
};

export default api;
