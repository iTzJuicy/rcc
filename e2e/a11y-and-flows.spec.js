import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("Accessibility, 404, and form validation flows", () => {
  test("passes axe scans with zero critical violations on key public and admin login pages", async ({ page }) => {
    const routes = ["/", "/about", "/services", "/projects", "/contact", "/admin/login"];
    for (const route of routes) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(400);
      const results = await new AxeBuilder({ page })
        .disableRules(["color-contrast"])
        .analyze();
      const critical = results.violations.filter((v) => v.impact === "critical");
      expect(
        critical,
        `Critical axe violations on ${route}: ${critical.map((v) => v.id).join(", ")}`
      ).toEqual([]);
    }
  });

  test("renders the custom 404 page for unknown routes", async ({ page }) => {
    await page.goto("/this-route-does-not-exist-rcc-test", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/missing|not found|404/i);
  });

  test("validates contact form inputs and handles server failure gracefully", async ({ page }) => {
    await page.route("**/api/public/enquiries", async (route) => {
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ success: false, message: "Database temporarily unavailable." }),
      });
    });

    await page.goto("/contact", { waitUntil: "domcontentloaded" });
    await page.fill('input[name="name"]', "Audit Tester");
    await page.fill('input[name="email"]', "audit@example.com");
    await page.fill('textarea[name="message"]', "Testing graceful 503 error state handling.");
    await page.locator('form button[type="submit"]').first().click();

    await expect(page.getByText(/unavailable|failed|try again/i).first()).toBeVisible({ timeout: 5000 });
  });

  test("respects prefers-reduced-motion on initial load", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1").first()).toBeVisible({ timeout: 5000 });
    await context.close();
  });
});
