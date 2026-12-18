# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: smoke.spec.js >> RCC Infrastructure public smoke tests >> keeps the hero scroll cue responsive and points it down
- Location: e2e/smoke.spec.js:59:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator:  locator('.hero-scroll')
Expected: visible
Received: hidden
Timeout:  5000ms

Call log:
  - Expect "toBeVisible" locator('.hero-scroll') with timeout 5000ms
  - waiting for locator('.hero-scroll')
    10 × locator resolved to <a href="#services" class="hero-scroll" aria-label="Scroll down to the next section">…</a>
       - unexpected value "hidden"

```

```yaml
- banner:
  - link "RCC Infrastructure Home":
    - /url: /
    - img "RCC Infrastructure"
  - button "Open navigation menu"
- main:
  - paragraph: RCC INFRASTRUCTURE
  - heading "Building Spaces. Creating Legacies." [level=1]
  - paragraph: Delivering exceptional residential, commercial, and infrastructure solutions across Mangaluru with a relentless commitment to quality and architectural integrity.
  - text: Construction | Development | Contracting
  - link "Explore Projects":
    - /url: /projects
  - paragraph: Our Impact
  - heading "Building Progress Together." [level=2]
  - alert: Impact statistics are temporarily unavailable.
  - paragraph: Featured Projects
  - heading "Real Projects. Stronger Communities." [level=2]
  - paragraph: A showcase of our commitment to quality and excellence across residential, commercial and infrastructure development in Mangaluru.
  - link "View All Projects":
    - /url: /projects
  - button "All" [pressed]
  - alert: Featured projects are temporarily unavailable.
  - paragraph: Our Services
  - heading "Comprehensive Construction & Development Solutions." [level=2]
  - paragraph: From residential spaces to large-scale infrastructure, we deliver end-to-end construction solutions with expertise, innovation and reliability.
  - link "View All Services":
    - /url: /services
  - alert: Services are temporarily unavailable.
  - img "Modern architectural construction by RCC Infrastructure"
  - paragraph: About Us
  - heading "Constructing Trust, Crafting Value" [level=2]
  - paragraph: With over 15 years of excellence in the construction landscape of Mangaluru, RCC Infrastructure brings together skilled engineering, sustainable construction practices, and reliable project management.
  - link "About RCC Infrastructure":
    - /url: /about
  - text: Quality Assurance On-Time Delivery Modern Infrastructure Sustainable Development
  - paragraph: Our Process
  - heading "From Vision to Reality." [level=2]
  - paragraph: We follow a structured and transparent process to ensure quality construction and timely delivery in every project we undertake.
  - link "Our Process":
    - /url: /process
  - text: "01"
  - heading "Consultation" [level=3]
  - paragraph: Understanding your needs
  - text: "02"
  - heading "Planning & Design" [level=3]
  - paragraph: Design and approvals
  - text: "03"
  - heading "Execution" [level=3]
  - paragraph: Quality construction
  - text: "04"
  - heading "Handover" [level=3]
  - paragraph: On-time delivery
  - img "Completed residential project by RCC Infrastructure"
  - paragraph: Client Testimonials
  - heading "What Our Clients Say." [level=2]
  - status "Loading testimonials"
  - img "Construction professionals working on a project"
  - paragraph: Why Choose RCC
  - heading "Building Trust. Creating the Future." [level=2]
  - paragraph: We combine quality workmanship, dependable project execution and thoughtful planning to create spaces that stand the test of time.
  - link "Discover RCC":
    - /url: /about
  - text: Quality Assurance On-Time Delivery Modern Infrastructure Sustainable Development
  - paragraph: Let's Build Together
  - heading "Ready to Build Your Dream Project?" [level=2]
  - paragraph: Let's bring your vision to reality with RCC Infrastructure's proven expertise, transparent process, and premium craftsmanship.
  - text: Mangalore, Karnataka, India
  - link "Get in Touch":
    - /url: /contact
- contentinfo:
  - link "RCC Infrastructure home":
    - /url: /
    - img "RCC Infrastructure"
  - paragraph: Building with quality, integrity and commitment. RCC Infrastructure delivers dependable construction and development solutions designed to stand the test of time.
  - link "Facebook":
    - /url: https://www.facebook.com/
  - link "Instagram":
    - /url: https://www.instagram.com/
  - link "LinkedIn":
    - /url: https://www.linkedin.com/
  - heading "Quick Links" [level=3]
  - list:
    - listitem:
      - link "Home":
        - /url: /
    - listitem:
      - link "About Us":
        - /url: /about
    - listitem:
      - link "Our Services":
        - /url: /services
    - listitem:
      - link "Our Projects":
        - /url: /projects
    - listitem:
      - link "Contact":
        - /url: /contact
  - heading "Our Services" [level=3]
  - list
  - heading "Get in Touch" [level=3]
  - text: Mangalore, Karnataka, India
  - link "Let's Talk":
    - /url: /contact
  - paragraph: © 2026 RCC Infrastructure. All rights reserved.
  - link "Privacy Policy":
    - /url: /privacy-policy
  - link "Terms & Conditions":
    - /url: /terms-and-conditions
- region "Cookie consent banner":
  - heading "We value your privacy" [level=4]
  - paragraph:
    - text: We use cookies to enhance your browsing experience, analyze site traffic, and serve personalized content. Learn more in our
    - link "Privacy Policy":
      - /url: /privacy-policy
    - text: .
  - button "Essential Only"
  - button "Accept All"
```

# Test source

```ts
  1   | import { test, expect } from "@playwright/test";
  2   | 
  3   | test.describe("RCC Infrastructure public smoke tests", () => {
  4   |   test("serves distinct pre-rendered SEO metadata for public routes", async ({
  5   |     request,
  6   |   }) => {
  7   |     const [aboutResponse, servicesResponse] = await Promise.all([
  8   |       request.get("/about/index.html"),
  9   |       request.get("/services/index.html"),
  10  |     ]);
  11  |     expect(aboutResponse.ok()).toBeTruthy();
  12  |     expect(servicesResponse.ok()).toBeTruthy();
  13  | 
  14  |     const [aboutHtml, servicesHtml] = await Promise.all([
  15  |       aboutResponse.text(),
  16  |       servicesResponse.text(),
  17  |     ]);
  18  |     const titleFrom = (html) => html.match(/<title>(.*?)<\/title>/i)?.[1];
  19  |     expect(titleFrom(aboutHtml)).toMatch(/About/i);
  20  |     expect(titleFrom(servicesHtml)).toMatch(/Services/i);
  21  |     expect(titleFrom(aboutHtml)).not.toBe(titleFrom(servicesHtml));
  22  |     expect(aboutHtml).toContain('rel="canonical" href="/about"');
  23  |   });
  24  | 
  25  |   test("preloader completes and SVG uses unclipped meet aspect ratio", async ({
  26  |     page,
  27  |   }) => {
  28  |     await page.setViewportSize({ width: 1440, height: 900 });
  29  |     await page.goto("/");
  30  | 
  31  |     const svg = page.locator(".preloader-blueprint-sketch");
  32  |     if (await svg.count()) {
  33  |       await expect(svg).toHaveAttribute("preserveAspectRatio", "xMidYMid meet");
  34  |     }
  35  | 
  36  |     await expect(page.locator(".preloader-overlay")).toBeHidden({
  37  |       timeout: 5000,
  38  |     });
  39  |     await expect(page.locator("header, nav").first()).toBeVisible();
  40  |   });
  41  | 
  42  |   test("enlarges the blueprint illustration on mobile", async ({ page }) => {
  43  |     await page.setViewportSize({ width: 390, height: 844 });
  44  |     await page.goto("/");
  45  | 
  46  |     const blueprint = page.locator(".preloader-blueprint-sketch");
  47  |     await expect(blueprint).toBeVisible();
  48  |     await expect
  49  |       .poll(() =>
  50  |         blueprint.evaluate((element) =>
  51  |           Number(
  52  |             new DOMMatrix(getComputedStyle(element).transform).a.toFixed(1),
  53  |           ),
  54  |         ),
  55  |       )
  56  |       .toBe(1.8);
  57  |   });
  58  | 
  59  |   test("keeps the hero scroll cue responsive and points it down", async ({
  60  |     page,
  61  |   }) => {
  62  |     await page.goto("/");
  63  | 
  64  |     const scrollCue = page.locator(".hero-scroll");
  65  |     for (const viewport of [
  66  |       { width: 320, height: 568 },
  67  |       { width: 390, height: 844 },
  68  |       { width: 768, height: 1024 },
  69  |       { width: 1024, height: 768 },
  70  |       { width: 1440, height: 900 },
  71  |     ]) {
  72  |       await page.setViewportSize(viewport);
> 73  |       await expect(scrollCue).toBeVisible();
      |                               ^ Error: expect(locator).toBeVisible() failed
  74  |       await expect(scrollCue.locator(".hero-scroll-text")).toBeVisible();
  75  | 
  76  |       const metrics = await scrollCue.evaluate((element) => {
  77  |         const line = element.querySelector(".hero-scroll-line").getBoundingClientRect();
  78  |         const circle = element.querySelector(".hero-scroll-circle").getBoundingClientRect();
  79  |         const text = element.querySelector(".hero-scroll-text").getBoundingClientRect();
  80  |         const message = document.querySelector(".hero-image-message").getBoundingClientRect();
  81  |         const icon = element.querySelector(".hero-scroll-circle svg");
  82  |         return {
  83  |           lineHeight: line.height,
  84  |           circleTop: circle.top,
  85  |           lineCenter: line.left + line.width / 2,
  86  |           circleCenter: circle.left + circle.width / 2,
  87  |           textLeft: text.left,
  88  |           circleRight: circle.right,
  89  |           lineRight: line.right,
  90  |           messageLeft: message.left,
  91  |           messageRight: message.right,
  92  |           messageTop: message.top,
  93  |           messageBottom: message.bottom,
  94  |           lineTop: line.top,
  95  |           lineBottom: line.bottom,
  96  |           iconTransform: getComputedStyle(icon).transform,
  97  |         };
  98  |       });
  99  | 
  100 |       expect(metrics.lineHeight).toBeGreaterThan(100);
  101 |       expect(metrics.lineHeight).toBeLessThan(450);
  102 |       expect(Math.abs(metrics.lineBottom - metrics.circleTop)).toBeLessThan(1);
  103 |       expect(Math.abs(metrics.lineCenter - metrics.circleCenter)).toBeLessThan(1);
  104 |       expect(metrics.textLeft).toBeGreaterThan(metrics.circleRight);
  105 |       expect(metrics.iconTransform).toBe("none");
  106 |       const lineOverlapsMessageHorizontally =
  107 |         metrics.lineRight > metrics.messageLeft &&
  108 |         metrics.lineCenter < metrics.messageRight;
  109 |       const lineOverlapsMessageVertically =
  110 |         metrics.lineBottom > metrics.messageTop &&
  111 |         metrics.lineTop < metrics.messageBottom;
  112 |       expect(
  113 |         lineOverlapsMessageHorizontally && lineOverlapsMessageVertically,
  114 |         `scroll cue overlaps hero message at ${viewport.width}x${viewport.height}: ${JSON.stringify(metrics)}`,
  115 |       ).toBe(false);
  116 |     }
  117 |   });
  118 | 
  119 |   test("recovers once when a lazy-loaded page chunk is temporarily missing", async ({
  120 |     page,
  121 |   }) => {
  122 |     let homeChunkRequests = 0;
  123 |     await page.route("**/assets/Home-*.js", async (route) => {
  124 |       homeChunkRequests += 1;
  125 |       if (homeChunkRequests === 1) {
  126 |         await route.fulfill({ status: 404, body: "Temporary missing asset" });
  127 |         return;
  128 |       }
  129 |       await route.continue();
  130 |     });
  131 | 
  132 |     await page.goto("/");
  133 |     await expect(page.locator(".hero")).toBeVisible({ timeout: 10_000 });
  134 |     expect(homeChunkRequests).toBe(2);
  135 |   });
  136 | 
  137 |   test("shows the simple recovery screen after repeated chunk failures", async ({
  138 |     page,
  139 |   }) => {
  140 |     let homeChunkRequests = 0;
  141 |     await page.setViewportSize({ width: 390, height: 844 });
  142 |     await page.route("**/assets/Home-*.js", async (route) => {
  143 |       homeChunkRequests += 1;
  144 |       await route.fulfill({ status: 404, body: "Missing asset" });
  145 |     });
  146 | 
  147 |     await page.goto("/");
  148 |     await expect(
  149 |       page.getByRole("heading", { name: "Something went wrong." }),
  150 |     ).toBeVisible({ timeout: 10_000 });
  151 |     await expect(
  152 |       page.getByRole("button", { name: "Try again" }),
  153 |     ).toBeVisible();
  154 |     await expect(
  155 |       page.getByRole("link", { name: "Return home" }),
  156 |     ).toHaveAttribute("href", "/");
  157 |     expect(homeChunkRequests).toBe(2);
  158 | 
  159 |     const layout = await page.locator(".error-boundary-shell").evaluate((shell) => ({
  160 |       shellWidth: shell.getBoundingClientRect().width,
  161 |       viewportWidth: document.documentElement.clientWidth,
  162 |     }));
  163 |     expect(layout.shellWidth).toBeLessThanOrEqual(layout.viewportWidth);
  164 |   });
  165 | 
  166 |   test("hides empty project galleries and opens the selected gallery image", async ({
  167 |     page,
  168 |   }) => {
  169 |     const projects = {
  170 |       "without-gallery": {
  171 |         id: "without-gallery",
  172 |         slug: "without-gallery",
  173 |         title: "Project Without Gallery",
```