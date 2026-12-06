import { test, expect } from "@playwright/test";

test.describe("RCC Infrastructure public smoke tests", () => {
  test("serves distinct pre-rendered SEO metadata for public routes", async ({
    request,
  }) => {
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

  test("preloader completes and SVG uses unclipped meet aspect ratio", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    const svg = page.locator(".preloader-blueprint-sketch");
    if (await svg.count()) {
      await expect(svg).toHaveAttribute("preserveAspectRatio", "xMidYMid meet");
    }

    await expect(page.locator(".preloader-overlay")).toBeHidden({
      timeout: 5000,
    });
    await expect(page.locator("header, nav").first()).toBeVisible();
  });

  test("enlarges the blueprint illustration on mobile", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const blueprint = page.locator(".preloader-blueprint-sketch");
    await expect(blueprint).toBeVisible();
    await expect
      .poll(() =>
        blueprint.evaluate((element) =>
          Number(
            new DOMMatrix(getComputedStyle(element).transform).a.toFixed(1),
          ),
        ),
      )
      .toBe(1.8);
  });

  test("loads contact banner styles on the projects page", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/projects");

    const contactBanner = page.locator(".contact-banner");
    await expect(contactBanner).toBeAttached();
    await expect
      .poll(() =>
        contactBanner.evaluate((element) => {
          const styles = getComputedStyle(element);
          return {
            background: styles.backgroundImage,
            minHeight: styles.minHeight,
          };
        }),
      )
      .toMatchObject({
        background: expect.stringContaining("/images/contact.webp"),
        minHeight: "320px",
      });
  });

  test("keeps the preloader visible while initial page data is pending", async ({
    page,
  }) => {
    let releaseRequest;
    const requestGate = new Promise((resolve) => {
      releaseRequest = resolve;
    });

    await page.route("**/api/public/projects**", async (route) => {
      const requestUrl = new URL(route.request().url());
      if (requestUrl.searchParams.get("featured") !== "true") {
        await route.continue();
        return;
      }

      await requestGate;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: [] }),
      });
    });

    try {
      const requestSeen = page.waitForRequest((request) => {
        const requestUrl = new URL(request.url());
        return (
          requestUrl.pathname.endsWith("/public/projects") &&
          requestUrl.searchParams.get("featured") === "true"
        );
      });
      await page.goto("/");
      await requestSeen;
      await page.waitForTimeout(1400);
      await expect(page.locator(".preloader-overlay")).toBeVisible();

      releaseRequest();
      await expect(page.locator(".preloader-overlay")).toBeHidden({
        timeout: 5000,
      });
    } finally {
      releaseRequest();
    }
  });

  test("navigates across About, Services, Projects, and Contact with JSON-LD present", async ({
    page,
  }) => {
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
    await expect(
      page.locator('form.contact-form input[name="name"]'),
    ).toBeVisible();
    await expect(
      page.locator('form.contact-form input[name="email"]'),
    ).toBeVisible();
  });

  test("submits a valid contact enquiry through the form flow", async ({
    page,
  }) => {
    await page.route("**/api/public/enquiries", (route) =>
      route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: { id: "playwright-enquiry" },
        }),
      }),
    );

    await page.goto("/contact");
    await page
      .locator('form.contact-form input[name="name"]')
      .fill("Playwright Test");
    await page
      .locator('form.contact-form input[name="email"]')
      .fill("playwright@example.test");
    await page
      .locator('form.contact-form textarea[name="message"]')
      .fill("Automated contact form test.");
    await page.getByRole("button", { name: /Send Enquiry/ }).click();

    await expect(page).toHaveURL(/\/thank-you$/);
    await expect(
      page.getByRole("heading", { name: "Thank You for Contacting Us" }),
    ).toBeVisible();
  });

  test("renders the admin login form without attempting authentication", async ({
    page,
  }) => {
    await page.goto("/admin/login");

    await expect(page.getByLabel("Administrator Email")).toHaveAttribute(
      "required",
      "",
    );
    await expect(page.getByLabel("Password")).toHaveAttribute("required", "");
    await expect(
      page.getByRole("button", { name: /Sign In to Admin Panel/ }),
    ).toBeEnabled();
  });
});
