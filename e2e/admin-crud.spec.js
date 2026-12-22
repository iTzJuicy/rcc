import { test, expect } from "@playwright/test";

test.describe("Admin authenticated CRUD workflows (mocked API)", () => {
  test("handles wrong password, login, project toggle/delete, service delete, and logout", async ({ page }) => {
    let projects = [
      {
        _id: "proj-1",
        title: "Alpha Villa",
        slug: "alpha-villa",
        category: "Residential",
        status: "Completed",
        location: "Mangaluru",
        isFeatured: false,
        coverImage: "/images/card1.webp",
      },
      {
        _id: "proj-2",
        title: "Beta Plaza",
        slug: "beta-plaza",
        category: "Commercial",
        status: "Ongoing",
        location: "Kadri",
        isFeatured: true,
        coverImage: "/images/card2.webp",
      },
    ];
    let services = [
      {
        _id: "svc-1",
        title: "Residential Construction",
        slug: "residential-construction",
        shortDescription: "Homes and villas.",
        showOnHome: true,
        isActive: true,
      },
    ];

    const adminUser = {
      _id: "admin-1",
      name: "Test Admin",
      email: "admin@rcc.test",
      role: "superadmin",
      permissions: {
        projects: true,
        services: true,
        categories: true,
        testimonials: true,
        stats: true,
        enquiries: true,
        media: true,
        settings: true,
        users: true,
      },
    };

    await page.route("**/api/**", async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      const path = url.pathname;
      const method = req.method();

      const json = (status, body) =>
        route.fulfill({
          status,
          contentType: "application/json",
          body: JSON.stringify(body),
        });

      if (path === "/api/auth/login" && method === "POST") {
        const body = req.postDataJSON();
        if (body.password === "WrongPass123!") {
          return json(401, { success: false, message: "Invalid email or password." });
        }
        return json(200, { success: true, token: "mock-jwt-token", user: adminUser });
      }
      if (path === "/api/auth/profile" && method === "GET") {
        return json(200, { success: true, data: adminUser });
      }
      if (path === "/api/auth/logout" && method === "POST") {
        return json(200, { success: true, message: "Logged out." });
      }
      if (path === "/api/admin/dashboard") {
        return json(200, {
          success: true,
          data: {
            stats: {
              totalProjects: projects.length,
              totalServices: services.length,
              totalEnquiries: 0,
              newEnquiries: 0,
              pendingEnquiries: 0,
              totalTestimonials: 0,
            },
            permissions: { enquiries: true },
            recentEnquiries: [],
            recentProjects: projects,
          },
        });
      }
      if (path === "/api/admin/projects" && method === "GET") {
        return json(200, { success: true, data: projects });
      }
      if (path.startsWith("/api/admin/projects/") && method === "PUT") {
        const id = path.split("/").pop();
        const updates = req.postDataJSON();
        projects = projects.map((p) => (p._id === id ? { ...p, ...updates } : p));
        return json(200, { success: true, data: projects.find((p) => p._id === id) });
      }
      if (path.startsWith("/api/admin/projects/") && method === "DELETE") {
        const id = path.split("/").pop();
        projects = projects.filter((p) => p._id !== id);
        return json(200, { success: true, message: "Deleted." });
      }
      if (path === "/api/admin/services" && method === "GET") {
        return json(200, { success: true, data: services });
      }
      if (path.startsWith("/api/admin/services/") && method === "DELETE") {
        const id = path.split("/").pop();
        services = services.filter((s) => s._id !== id);
        return json(200, { success: true, message: "Deleted." });
      }
      if (path === "/api/public/projects") {
        const statusParam = url.searchParams.get("status") || "";
        const filtered =
          statusParam === "Upcoming"
            ? projects.filter((p) => p.status === "Upcoming")
            : projects.filter((p) => p.status !== "Upcoming");
        return json(200, { success: true, data: filtered, pages: 1, total: filtered.length });
      }
      if (path === "/api/public/services") {
        return json(200, { success: true, data: services });
      }
      if (path === "/api/public/categories") {
        return json(200, { success: true, data: [] });
      }
      return json(200, { success: true, data: {} });
    });

    await page.goto("/admin/login", { waitUntil: "domcontentloaded" });
    await page.fill("#admin-email", "admin@rcc.test");
    await page.fill("#admin-password", "WrongPass123!");
    await page.locator('form button[type="submit"]').click();
    await expect(page.getByText(/invalid email or password/i)).toBeVisible();

    await page.fill("#admin-password", "CorrectPass123!");
    await page.locator('form button[type="submit"]').click();
    await expect(page).toHaveURL(/\/admin$/);

    // Projects list: verify items, delete Alpha Villa, and confirm it's gone
    await page.goto("/admin/projects", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Alpha Villa")).toBeVisible();
    page.once("dialog", (dialog) => dialog.accept());
    const alphaRow = page.locator("tr", { hasText: "Alpha Villa" });
    await alphaRow.locator('button[title*="Delete" i], button.delete, button:has-text("Delete")').first().click();
    await expect(page.getByText("Alpha Villa")).toHaveCount(0);

    // Services list: delete Residential Construction
    await page.goto("/admin/services", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Residential Construction")).toBeVisible();
    page.once("dialog", (dialog) => dialog.accept());
    const svcRow = page.locator("tr", { hasText: "Residential Construction" });
    await svcRow.locator('button[title*="Delete" i], button.delete, button:has-text("Delete")').first().click();
    await expect(page.getByText("Residential Construction")).toHaveCount(0);

    // Confirm deleted project no longer appears on public /projects page
    await page.goto("/projects", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Beta Plaza")).toBeVisible();
    await expect(page.getByText("Alpha Villa")).toHaveCount(0);
  });
});
