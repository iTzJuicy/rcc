import { describe, it, expect, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import SEO from "./SEO";

describe("SEO component", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    document.title = "";
  });

  it("injects default ConstructionBusiness JSON-LD structured data", () => {
    render(<SEO title="Home" description="Construction experts" />);
    const script = document.querySelector('script[data-seo-jsonld="true"]');
    expect(script).not.toBeNull();
    const parsed = JSON.parse(script.textContent);
    expect(Array.isArray(parsed)).toBe(true);
    expect(parsed[0]["@type"]).toBe("ConstructionBusiness");
  });

  it("merges custom JSON-LD schemas and removes them on noIndex", () => {
    const { rerender } = render(
      <SEO
        title="Skyline"
        description="Project detail"
        jsonLd={{ "@context": "https://schema.org", "@type": "CreativeWork", name: "Skyline" }}
      />
    );
    const script = document.querySelector('script[data-seo-jsonld="true"]');
    const parsed = JSON.parse(script.textContent);
    expect(parsed).toHaveLength(2);
    expect(parsed[1]["@type"]).toBe("CreativeWork");

    rerender(<SEO title="Admin" noIndex />);
    expect(document.querySelector('script[data-seo-jsonld="true"]')).toBeNull();
  });
});
