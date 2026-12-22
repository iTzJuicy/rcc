import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(root, "../dist");
const staticPages = [
  {
    route: "/",
    key: "home",
    title: "RCC Infrastructure | Construction Company & Builders in Mangaluru",
    description:
      "RCC Infrastructure is a trusted construction company in Mangaluru, Karnataka specializing in residential homes, commercial complexes, apartments, and turnkey civil engineering.",
  },
  {
    route: "/about",
    key: "about",
    title: "About RCC Infrastructure | Trusted Builders in Mangaluru",
    description:
      "Learn about RCC Infrastructure, our experienced engineering team, and our track record of delivering quality residential and commercial construction across Mangaluru.",
  },
  {
    route: "/services",
    key: "services",
    title: "Construction Services in Mangaluru | RCC Infrastructure",
    description:
      "Explore residential construction, commercial building, civil engineering, renovation, and turnkey project management services in Mangaluru, Karnataka.",
  },
  {
    route: "/projects",
    key: "projects",
    title: "Completed & Ongoing Projects in Mangaluru | RCC Infrastructure",
    description:
      "Browse completed, ongoing, and upcoming residential apartments, villas, and commercial construction projects by RCC Infrastructure in Mangaluru.",
  },
  {
    route: "/expertise",
    key: "expertise",
    title: "Construction & Engineering Expertise | RCC Infrastructure",
    description:
      "Discover our expertise in residential construction, commercial developments, planning & coordination, renovation, interior works, and project management.",
  },
  {
    route: "/process",
    key: "process",
    title: "Our Construction Process | RCC Infrastructure Mangaluru",
    description:
      "See how RCC Infrastructure plans, designs, approves, builds, and delivers high-quality construction projects on time and within budget.",
  },
  {
    route: "/contact",
    key: "contact",
    title: "Contact RCC Infrastructure | Builders in Mangaluru, Karnataka",
    description:
      "Contact RCC Infrastructure in Mangaluru for residential or commercial construction quotes, project consultations, and site visits.",
  },
  {
    route: "/privacy-policy",
    key: "privacy",
    title: "Privacy Policy | RCC Infrastructure",
    description: "Read the privacy policy and data handling practices of RCC Infrastructure.",
  },
  {
    route: "/terms-and-conditions",
    key: "terms",
    title: "Terms & Conditions | RCC Infrastructure",
    description: "Review the terms and conditions for using the RCC Infrastructure website.",
  },
];

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function replaceMeta(html, attr, key, content) {
  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const tagPattern = new RegExp(`<meta\\s+${attr}=["']${escapedKey}["'][^>]*>`, "i");
  const tag = `<meta ${attr}="${escapeHtml(key)}" content="${escapeHtml(content)}" />`;
  if (tagPattern.test(html)) return html.replace(tagPattern, tag);
  return html.replace("</head>", `    ${tag}\n  </head>`);
}

function withMetadata(template, { title, description, image, route, siteUrl }) {
  const siteOrigin = siteUrl ? new URL(siteUrl).origin : "";
  const canonical = siteOrigin ? new URL(route, siteOrigin).href : route;
  const socialImage =
    siteOrigin && !/^https?:\/\//i.test(image) ? new URL(image, siteOrigin).href : image;
  let html = template.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  html = replaceMeta(html, "name", "description", description);
  html = replaceMeta(html, "property", "og:title", title);
  html = replaceMeta(html, "property", "og:description", description);
  html = replaceMeta(html, "property", "og:image", socialImage);
  html = replaceMeta(html, "property", "og:url", canonical);
  html = replaceMeta(html, "name", "twitter:title", title);
  html = replaceMeta(html, "name", "twitter:description", description);
  html = replaceMeta(html, "name", "twitter:image", socialImage);

  const canonicalTag = `<link rel="canonical" href="${escapeHtml(canonical)}" />`;
  const existingCanonical = /<link\s+rel=["']canonical["'][^>]*>/i;
  html = existingCanonical.test(html)
    ? html.replace(existingCanonical, canonicalTag)
    : html.replace("</head>", `    ${canonicalTag}\n  </head>`);

  if (route === "/" && siteOrigin) {
    const schema = JSON.stringify([
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "RCC Infrastructure",
        alternateName: ["RCC Infrastructure Mangaluru", "RCC Infrastructure Mangalore"],
        url: `${siteOrigin}/`,
      },
      {
        "@context": "https://schema.org",
        "@type": "ConstructionBusiness",
        name: "RCC Infrastructure",
        url: `${siteOrigin}/`,
        logo: `${siteOrigin}/favicon-512.png`,
        description,
        address: {
          "@type": "PostalAddress",
          addressLocality: "Mangaluru",
          addressRegion: "Karnataka",
          addressCountry: "IN",
        },
      },
    ]);
    const schemaTag = `<script type="application/ld+json" data-seo-jsonld="true">${schema}</script>`;
    html = /<script[^>]*data-seo-jsonld="true"[^>]*>[\s\S]*?<\/script>/i.test(html)
      ? html.replace(/<script[^>]*data-seo-jsonld="true"[^>]*>[\s\S]*?<\/script>/i, schemaTag)
      : html.replace("</head>", `    ${schemaTag}\n  </head>`);
  }
  return html;
}

function routeHtmlPath(route) {
  return route === "/" ? path.join(dist, "index.html") : path.join(dist, route.slice(1), "index.html");
}

async function fetchPrerenderContent(apiBase) {
  if (!apiBase) return null;
  try {
    const signal = AbortSignal.timeout(20_000);
    const [contentResponse, servicesResponse, projectsResponse] = await Promise.all([
      fetch(`${apiBase}/public/content`, { signal }),
      fetch(`${apiBase}/public/services`, { signal }),
      fetch(`${apiBase}/public/projects?limit=200`, { signal }),
    ]);
    if (![contentResponse, servicesResponse, projectsResponse].every((response) => response.ok)) {
      console.warn("[SEO] Prerender API returned non-OK status; continuing with static routes only.");
      return null;
    }
    const [content, services, projects] = await Promise.all([
      contentResponse.json(),
      servicesResponse.json(),
      projectsResponse.json(),
    ]);
    return {
      content: content?.data || {},
      services: Array.isArray(services?.data) ? services.data : [],
      projects: Array.isArray(projects?.data) ? projects.data : [],
    };
  } catch (error) {
    console.warn(`[SEO] Could not fetch dynamic records from ${apiBase}: ${error.message}. Continuing with static routes.`);
    return null;
  }
}

function absoluteApiBase() {
  if (process.env.SKIP_PRERENDER_API === "true") return null;
  const configured =
    process.env.PRERENDER_API_URL ||
    process.env.VITE_API_BASE_URL ||
    "https://rcc-gwef.onrender.com/api";
  if (!configured || !/^https?:\/\//i.test(configured)) return null;
  return configured.replace(/\/+$/, "");
}

function routeSegment(slug) {
  if (typeof slug !== "string" || !/^[a-z0-9-]+$/i.test(slug)) {
    throw new Error(`Cannot prerender a content record with an invalid slug: ${slug}`);
  }
  return slug;
}

async function prerender() {
  const template = await fs.readFile(path.join(dist, "index.html"), "utf8");
  const originalTitle = template.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || "Website";
  const brand = originalTitle.includes(" | ") ? originalTitle.split(" | ")[0] : originalTitle;
  const siteUrl = process.env.VITE_SITE_URL || "https://www.rccinfrastructure.in";
  const apiData = await fetchPrerenderContent(absoluteApiBase());
  const pageSeo = apiData?.content?.pageSeo || {};

  const renderPage = async (route, key, fallbackTitle, fallbackDescription, fallbackImage) => {
    const seo = pageSeo[key] || {};
    const configuredTitle = seo.metaTitle || fallbackTitle;
    const title = configuredTitle.includes(brand) ? configuredTitle : `${configuredTitle} | ${brand}`;
    const description = seo.metaDescription || fallbackDescription;
    const image = seo.ogImage || fallbackImage;
    const output = routeHtmlPath(route);
    await fs.mkdir(path.dirname(output), { recursive: true });
    await fs.writeFile(output, withMetadata(template, { title, description, image, route, siteUrl }), "utf8");
  };

  const defaultDescription =
    template.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i)?.[1] ||
    "Explore this page and learn more.";
  const defaultImage =
    template.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']*)["']/i)?.[1] ||
    "/images/og-image.webp";

  for (const page of staticPages) {
    await renderPage(page.route, page.key, page.title, page.description, defaultImage);
  }

  if (apiData) {
    for (const service of apiData.services) {
      const slug = routeSegment(service.slug);
      await renderPage(
        `/services/${slug}`,
        "",
        service.seo?.metaTitle || service.title,
        service.seo?.metaDescription || service.shortDescription || service.longDescription || defaultDescription,
        service.seo?.ogImage || service.image || defaultImage
      );
    }
    for (const project of apiData.projects) {
      const slug = routeSegment(project.slug);
      await renderPage(
        `/projects/${slug}`,
        "",
        project.seo?.metaTitle || project.title,
        project.seo?.metaDescription || project.description || defaultDescription,
        project.seo?.ogImage || project.coverImage || project.image || defaultImage
      );
    }
  }

  // Generate a dedicated 404.html with noindex so Vercel serves genuine HTTP 404 for unknown routes
  let notFoundHtml = template.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>Page Not Found | ${escapeHtml(brand)}</title>`
  );
  notFoundHtml = replaceMeta(notFoundHtml, "name", "robots", "noindex, nofollow");
  notFoundHtml = replaceMeta(
    notFoundHtml,
    "name",
    "description",
    "The page you are looking for could not be found on RCC Infrastructure."
  );
  await fs.writeFile(path.join(dist, "404.html"), notFoundHtml, "utf8");

  const dynamicCount = apiData ? apiData.services.length + apiData.projects.length : 0;
  console.log(
    `[SEO] Generated crawler-readable metadata for ${staticPages.length} static routes` +
      `${apiData ? ` and ${dynamicCount} dynamic routes` : ""} (+ 404.html).`
  );
}

prerender().catch((error) => {
  console.error("[SEO] Static metadata generation failed:", error);
  process.exitCode = 1;
});
