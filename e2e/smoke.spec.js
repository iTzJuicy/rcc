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
    expect(aboutHtml).toContain('rel="canonical" href="https://www.rccinfrastructure.in/about"');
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

  test("renders the logo reveal preloader cleanly on mobile", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    await expect(page.locator(".preloader-rcc-logo-upper")).toBeVisible();
    await expect(page.locator(".preloader-overlay")).toBeHidden({ timeout: 5000 });
  });

  test("keeps the hero scroll cue responsive and points it down", async ({
    page,
  }) => {
    await page.goto("/");

    const scrollCue = page.locator(".hero-scroll");
    for (const mobileViewport of [
      { width: 320, height: 568 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
    ]) {
      await page.setViewportSize(mobileViewport);
      await expect(scrollCue).toBeHidden();
    }

    for (const viewport of [{ width: 1440, height: 900 }]) {
      await page.setViewportSize(viewport);
      await expect(scrollCue).toBeVisible();
      await expect(scrollCue.locator(".hero-scroll-text")).toBeVisible();

      const metrics = await scrollCue.evaluate((element) => {
        const line = element.querySelector(".hero-scroll-line").getBoundingClientRect();
        const circle = element.querySelector(".hero-scroll-circle").getBoundingClientRect();
        const text = element.querySelector(".hero-scroll-text").getBoundingClientRect();
        const message = document.querySelector(".hero-image-message").getBoundingClientRect();
        const icon = element.querySelector(".hero-scroll-circle svg");
        return {
          lineHeight: line.height,
          circleTop: circle.top,
          lineCenter: line.left + line.width / 2,
          circleCenter: circle.left + circle.width / 2,
          textLeft: text.left,
          circleRight: circle.right,
          lineRight: line.right,
          messageLeft: message.left,
          messageRight: message.right,
          messageTop: message.top,
          messageBottom: message.bottom,
          lineTop: line.top,
          lineBottom: line.bottom,
          iconTransform: getComputedStyle(icon).transform,
        };
      });

      expect(metrics.lineHeight).toBeGreaterThan(100);
      expect(metrics.lineHeight).toBeLessThan(450);
      expect(Math.abs(metrics.lineBottom - metrics.circleTop)).toBeLessThan(1);
      expect(Math.abs(metrics.lineCenter - metrics.circleCenter)).toBeLessThan(1);
      expect(metrics.textLeft).toBeGreaterThan(metrics.circleRight);
      expect(metrics.iconTransform).toBe("none");
      const lineOverlapsMessageHorizontally =
        metrics.lineRight > metrics.messageLeft &&
        metrics.lineCenter < metrics.messageRight;
      const lineOverlapsMessageVertically =
        metrics.lineBottom > metrics.messageTop &&
        metrics.lineTop < metrics.messageBottom;
      expect(
        lineOverlapsMessageHorizontally && lineOverlapsMessageVertically,
        `scroll cue overlaps hero message at ${viewport.width}x${viewport.height}: ${JSON.stringify(metrics)}`,
      ).toBe(false);
    }
  });

  test("recovers once when a lazy-loaded page chunk is temporarily missing", async ({
    page,
  }) => {
    let homeChunkRequests = 0;
    await page.route("**/assets/Home-*.js", async (route) => {
      homeChunkRequests += 1;
      if (homeChunkRequests === 1) {
        await route.fulfill({ status: 404, body: "Temporary missing asset" });
        return;
      }
      await route.continue();
    });

    await page.goto("/");
    await expect(page.locator(".hero")).toBeVisible({ timeout: 10_000 });
    expect(homeChunkRequests).toBeGreaterThanOrEqual(2);
  });

  test("shows the simple recovery screen after repeated chunk failures", async ({
    page,
  }) => {
    let homeChunkRequests = 0;
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route("**/assets/Home-*.js", async (route) => {
      homeChunkRequests += 1;
      await route.fulfill({ status: 404, body: "Missing asset" });
    });

    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Something went wrong." }),
    ).toBeVisible({ timeout: 10_000 });
    await expect(
      page.getByRole("button", { name: "Try again" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Return home" }),
    ).toHaveAttribute("href", "/");
    expect(homeChunkRequests).toBeGreaterThanOrEqual(2);

    const layout = await page.locator(".error-boundary-shell").evaluate((shell) => ({
      shellWidth: shell.getBoundingClientRect().width,
      viewportWidth: document.documentElement.clientWidth,
    }));
    expect(layout.shellWidth).toBeLessThanOrEqual(layout.viewportWidth);
  });

  test("hides empty project galleries and opens the selected gallery image", async ({
    page,
  }) => {
    const projects = {
      "without-gallery": {
        id: "without-gallery",
        slug: "without-gallery",
        title: "Project Without Gallery",
        category: "Residential",
        description: "A project with a cover but no gallery images.",
        image: "/images/card1.webp",
        coverImage: "/images/card1.webp",
        gallery: [],
        showQuotationButton: false,
        showModel3dSection: false,
      },
      "with-gallery": {
        id: "with-gallery",
        slug: "with-gallery",
        title: "Project With Gallery",
        category: "Residential",
        description: "A project with uploaded gallery images.",
        image: "/images/card1.webp",
        coverImage: "/images/card1.webp",
        gallery: [{ image: "/images/card2.webp" }, "/images/card3.webp"],
        showQuotationButton: false,
        showModel3dSection: false,
      },
    };

    await page.route(
      (url) =>
        url.pathname.endsWith("/api/public/projects/without-gallery") ||
        url.pathname.endsWith("/api/public/projects/with-gallery"),
      (route) => {
        const slug = new URL(route.request().url()).pathname.split("/").pop();
        return route.fulfill({
          contentType: "application/json",
          body: JSON.stringify({ success: true, data: projects[slug] }),
        });
      },
    );
    await page.route(
      (url) => url.pathname.endsWith("/api/public/projects"),
      (route) =>
        route.fulfill({
          contentType: "application/json",
          body: JSON.stringify({
            success: true,
            data: Object.values(projects),
            total: Object.keys(projects).length,
            page: 1,
            pages: 1,
          }),
        }),
    );

    await page.goto("/projects/without-gallery");
    await expect(page.locator(".project-gallery-section")).toHaveCount(0);
    await page.getByRole("button", { name: "View Project Without Gallery cover image" }).click();
    await expect(page.locator(".lightbox-image")).toHaveAttribute(
      "src",
      /card1\.webp/,
    );

    await page.goto("/projects/with-gallery");
    await page.getByRole("button", { name: "View photo 1" }).click();
    await expect(page.locator(".lightbox-image")).toHaveAttribute(
      "src",
      /card2\.webp/,
    );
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

  test("omits project count and clear-filter labels", async ({ page }) => {
    await page.route(
      (url) => url.pathname.endsWith("/api/public/projects"),
      (route) =>
        route.fulfill({
          contentType: "application/json",
          body: JSON.stringify({
            success: true,
            data: Array.from({ length: 6 }, (_, index) => ({
              id: `project-${index}`,
              slug: `project-${index}`,
              title: `Project ${index}`,
              category: "Residential",
              description: "Test project description.",
              image: "/images/card1.webp",
              status: "Ongoing",
            })),
            total: 15,
            page: 1,
            pages: 3,
          }),
        }),
    );
    await page.route(
      (url) => url.pathname.endsWith("/api/public/categories"),
      (route) =>
        route.fulfill({
          contentType: "application/json",
          body: JSON.stringify({ success: true, data: [] }),
        }),
    );

    await page.goto("/projects");
    await expect(
      page.locator(".projects-page:not(.projects-upcoming-section) .projects-grid .project-card")
    ).toHaveCount(6);
    await expect(page.getByText(/Showing 1–6 of 15 projects/)).toHaveCount(0);
    await page.getByRole("button", { name: "Ongoing" }).click();
    await expect(
      page.getByRole("button", { name: "Clear all filters" }),
    ).toHaveCount(0);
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
      await page.waitForTimeout(250);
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
