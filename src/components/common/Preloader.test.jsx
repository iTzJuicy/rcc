import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, act } from "@testing-library/react";
import Preloader from "./Preloader";

vi.mock("../../context/SiteSettingsContext", () => ({
  useSiteSettings: () => ({ logoUrl: "/images/logo.webp" }),
}));

describe("Preloader", () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.useFakeTimers();
  });

  it("renders with unclipped meet aspect ratio even if rcc_intro_seen is set and completes its cycle", () => {
    sessionStorage.setItem("rcc_intro_seen", "1");

    const { container } = render(<Preloader />);

    expect(screen.getByRole("status", { name: /Loading RCC Infrastructure/i })).toBeInTheDocument();
    const svg = container.querySelector(".preloader-blueprint-sketch");
    expect(svg).toHaveAttribute("preserveAspectRatio", "xMidYMid meet");

    act(() => {
      vi.advanceTimersByTime(1200);
    });

    expect(screen.queryByRole("status", { name: /Loading RCC Infrastructure/i })).toBeNull();
    vi.useRealTimers();
  });
});
