import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import api from "../../services/api";
import { DEFAULT_CONTENT } from "../../../backend/shared/contentDefaults.js";
import HomeContentManager from "./HomeContentManager";

describe("HomeContentManager", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("fills omitted and blank saved homepage fields with the shared defaults", async () => {
    vi.spyOn(api, "get").mockImplementation(async (endpoint) => {
      if (endpoint === "/public/content/home") {
        return {
          success: true,
          data: {
            heroHeading: "Previously saved heading",
            processDescription: "",
          },
        };
      }
      if (endpoint === "/public/content/pageSeo") {
        return { success: true, data: DEFAULT_CONTENT.pageSeo };
      }
      if (endpoint === "/public/content/pageBanners") {
        return { success: true, data: DEFAULT_CONTENT.pageBanners };
      }
      throw new Error(`Unexpected request: ${endpoint}`);
    });
    vi.spyOn(api, "adminGetSettings").mockResolvedValue({
      success: true,
      data: { contactCtaTitle: "Contact us", contactCtaDescription: "Tell us about your project." },
    });

    render(
      <MemoryRouter>
        <HomeContentManager />
      </MemoryRouter>
    );

    expect(await screen.findByLabelText("Process Description")).toHaveValue(
      DEFAULT_CONTENT.home.processDescription
    );
    expect(screen.getByLabelText("Featured Projects Description")).toHaveValue(
      DEFAULT_CONTENT.home.featuredProjectsDescription
    );
    expect(screen.getByLabelText(/Hero Heading/)).toHaveValue("Previously saved heading");
  });
});
