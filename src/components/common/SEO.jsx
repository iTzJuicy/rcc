import { useEffect } from "react";

export default function SEO({
  title = "RCC Infrastructure | Quality Construction & Development",
  description = "RCC Infrastructure delivers dependable construction and development solutions in Mangalore, Karnataka. Built with quality, integrity, and precision.",
  ogImage = "/images/impact.webp",
  canonicalUrl,
  noIndex = false,
  jsonLd = null,
}) {
  useEffect(() => {
    // Title
    const formattedTitle = title.includes("RCC Infrastructure")
      ? title
      : `${title} | RCC Infrastructure`;
    document.title = formattedTitle;

    // Meta helper
    const setMeta = (attr, key, content) => {
      if (!content) return;
      let el = document.querySelector(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute("content", content);
    };

    const siteUrl = import.meta.env.VITE_SITE_URL || window.location.origin;
    const fullOgImage = ogImage.startsWith("http")
      ? ogImage
      : `${siteUrl}${ogImage.startsWith("/") ? ogImage : `/${ogImage}`}`;

    setMeta("name", "description", description);
    setMeta(
      "name",
      "keywords",
      "RCC Infrastructure, construction company Mangaluru, builders in Mangalore, residential construction, commercial construction, civil engineering Karnataka"
    );
    setMeta("name", "author", "RCC Infrastructure");
    setMeta("name", "geo.region", "IN-KA");
    setMeta("name", "geo.placename", "Mangaluru, Karnataka");
    setMeta("property", "og:title", formattedTitle);
    setMeta("property", "og:description", description);
    setMeta("property", "og:image", fullOgImage);
    setMeta("property", "og:type", "website");
    setMeta("property", "og:locale", "en_IN");
    setMeta("property", "og:site_name", "RCC Infrastructure");
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", formattedTitle);
    setMeta("name", "twitter:description", description);
    setMeta("name", "twitter:image", fullOgImage);
    setMeta("name", "robots", noIndex ? "noindex, nofollow" : "index, follow, max-image-preview:large");

    // Canonical link
    const currentUrl = canonicalUrl || `${window.location.origin}${window.location.pathname}`;
    setMeta("property", "og:url", currentUrl);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", currentUrl);

    const origin = window.location.origin;
    const defaultOrganizationSchema = {
      "@context": "https://schema.org",
      "@type": "ConstructionBusiness",
      name: "RCC Infrastructure",
      url: origin,
      logo: `${origin}/images/logo.webp`,
      description,
      address: {
        "@type": "PostalAddress",
        addressLocality: "Mangalore",
        addressRegion: "Karnataka",
        addressCountry: "IN",
      },
    };

    const extraSchemas = Array.isArray(jsonLd) ? jsonLd.filter(Boolean) : jsonLd ? [jsonLd] : [];
    const payload = [defaultOrganizationSchema, ...extraSchemas];

    let jsonLdScript = document.querySelector('script[data-seo-jsonld="true"]');
    if (noIndex) {
      if (jsonLdScript) jsonLdScript.remove();
    } else {
      if (!jsonLdScript) {
        jsonLdScript = document.createElement("script");
        jsonLdScript.setAttribute("type", "application/ld+json");
        jsonLdScript.setAttribute("data-seo-jsonld", "true");
        document.head.appendChild(jsonLdScript);
      }
      jsonLdScript.textContent = JSON.stringify(payload);
    }
  }, [title, description, ogImage, canonicalUrl, noIndex, jsonLd]);

  return null;
}
