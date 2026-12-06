import { describe, it, expect, beforeEach, vi } from "vitest";
import api, {
  clearPublicCache,
  getLastCacheSyncTime,
  readPublicCache,
  subscribeToPendingRequests,
  writePublicCache,
} from "./api";

describe("api cache synchronization and failure handling", () => {
  beforeEach(() => {
    localStorage.clear();
    clearPublicCache();
    vi.restoreAllMocks();
  });

  it("caches successful public GET responses with lastSyncedAt timestamp", async () => {
    const mockProjects = {
      success: true,
      data: [{ _id: "1", title: "Alpha Tower", slug: "alpha-tower" }],
    };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockProjects,
      }),
    );

    const result = await api.getProjects();
    expect(result.data).toHaveLength(1);
    expect(result.data[0].title).toBe("Alpha Tower");
    expect(getLastCacheSyncTime("/public/projects")).toBeTruthy();
    expect(readPublicCache("/public/projects")?.data?.data[0]?.title).toBe(
      "Alpha Tower",
    );
  });

  it("reports active network requests and clears the pending count when they finish", async () => {
    const pendingCounts = [];
    const unsubscribe = subscribeToPendingRequests((count) =>
      pendingCounts.push(count),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ success: true, data: [] }),
      }),
    );

    await api.getProjects();

    expect(pendingCounts).toEqual([0, 1, 0]);
    unsubscribe();
  });

  it("invalidates public cache after an admin mutation", async () => {
    writePublicCache("/public/projects", {
      success: true,
      data: [{ title: "Old" }],
    });
    expect(readPublicCache("/public/projects")).not.toBeNull();

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ success: true }),
      }),
    );

    await api.delete("/admin/projects/123");
    expect(readPublicCache("/public/projects")).toBeNull();
  });

  it("prevents stale in-flight writes from overwriting post-mutation cache clear", () => {
    const startedBeforeClear = Date.now() - 500;
    clearPublicCache();
    const wrote = writePublicCache(
      "/public/services",
      { success: true, data: [] },
      startedBeforeClear,
    );
    expect(wrote).toBe(false);
    expect(readPublicCache("/public/services")).toBeNull();
  });

  it("throws when API fails and no cached snapshot exists (no fabricated data)", async () => {
    const pendingCounts = [];
    const unsubscribe = subscribeToPendingRequests((count) =>
      pendingCounts.push(count),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("Network down")),
    );

    await expect(api.getProjects()).rejects.toThrow("Network down");
    expect(pendingCounts).toEqual([0, 1, 0]);
    unsubscribe();
  });

  it("does not retry a mutation after a network error", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("Connection lost"));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      api.post("/public/enquiries", { name: "A client" }),
    ).rejects.toThrow("Connection lost");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("falls back to last cached DB snapshot when API temporarily fails", async () => {
    writePublicCache("/public/stats", {
      success: true,
      data: [{ label: "Projects", value: "12" }],
    });
    // Force TTL expiry while retaining snapshot
    const key = "rcc_pub_cache_v1:/public/stats";
    const stored = JSON.parse(localStorage.getItem(key));
    stored.ts = Date.now() - 10 * 60 * 1000;
    localStorage.setItem(key, JSON.stringify(stored));

    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("Service unavailable")),
    );

    const stats = await api.getStats();
    expect(stats).toEqual([{ label: "Projects", value: "12" }]);
  });
});
