import { test, expect } from "@playwright/test";

test.describe("RCC Infrastructure public smoke tests", () => {
  test("serves distinct pre-rendered SEO metadata for public routes", async ({ request }) => {
    const [aboutResponse, servicesResponse] = await Promise.all([
      request.get("/about/index.html"),
      request.get("/services/index.html"),
    ]);
    expect(aboutResponse.ok()).toBeTruthy();
    expect(servicesResponse.ok()).toBeTruthy();

    const [aboutHtml, servicesHtml] = await Promise.all([
      aboutResponse.text(),
      servicesResponse.text(),
    ]);
    const titleFrom = (html) => html.match(/<title>(.*?)<\/title>/i)?.[1];
    expect(titleFrom(aboutHtml)).toMatch(/About/i);
    expect(titleFrom(servicesHtml)).toMatch(/Services/i);
    expect(titleFrom(aboutHtml)).not.toBe(titleFrom(servicesHtml));
    expect(aboutHtml).toContain('rel="canonical" href="/about"');
  });

  test("preloader completes and SVG uses unclipped meet aspect ratio", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    const svg = page.locator(".preloader-blueprint-sketch");
    if (await svg.count()) {
      await expect(svg).toHaveAttribute("preserveAspectRatio", "xMidYMid meet");
    }

    await expect(page.locator(".preloader-overlay")).toBeHidden({ timeout: 5000 });
    await expect(page.locator("header, nav").first()).toBeVisible();
  });

  test("navigates across About, Services, Projects, and Contact with JSON-LD present", async ({ page }) => {
    await page.goto("/");
    const jsonLd = page.locator('script[data-seo-jsonld="true"]');
    await expect(jsonLd).toHaveCount(1);

    await page.goto("/about");
    await expect(page).toHaveURL(/\/about/);

    await page.goto("/services");
    await expect(page).toHaveURL(/\/services/);

    await page.goto("/projects");
    await expect(page).toHaveURL(/\/projects/);

    await page.goto("/contact");
    await expect(page.locator('form.contact-form input[name="name"]')).toBeVisible();
    await expect(page.locator('form.contact-form input[name="email"]')).toBeVisible();
  });
});
