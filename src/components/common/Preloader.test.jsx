import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, act, fireEvent } from "@testing-library/react";
import Preloader from "./Preloader";

vi.mock("../../context/siteSettings", () => ({
  useSiteSettings: () => ({
    logoUrl: "/images/logo.webp",
    siteName: "RCC Infrastructure",
    tagline: "Building Dreams, Constructing Futures",
  }),
}));

describe("Preloader", () => {
  let readyStateDescriptor;

  beforeEach(() => {
    sessionStorage.clear();
    vi.useFakeTimers();
    readyStateDescriptor = Object.getOwnPropertyDescriptor(document, "readyState");
  });

  afterEach(() => {
    vi.useRealTimers();
    if (readyStateDescriptor) {
      Object.defineProperty(document, "readyState", readyStateDescriptor);
    }
  });

  it("reveals the existing logo and fades after the initial route is ready", () => {
    sessionStorage.setItem("rcc_intro_seen", "1");

    const { container } = render(<Preloader routeReady />);

    expect(screen.getByRole("status", { name: /Loading RCC Infrastructure/i })).toBeInTheDocument();
    expect(container.querySelector(".preloader-rcc-logo-upper")).toHaveAttribute(
      "src",
      "/images/logo.webp",
    );
    expect(container.querySelector(".preloader-rcc-logo-lower")).toHaveAttribute(
      "src",
      "/images/logo.webp",
    );

    act(() => {
      vi.advanceTimersByTime(1500);
    });

    expect(screen.getByRole("status", { name: /Loading RCC Infrastructure/i })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(400);
    });

    expect(screen.queryByRole("status", { name: /Loading RCC Infrastructure/i })).toBeNull();
  });

  it("does not fade before the initial route is ready", () => {
    const { rerender } = render(<Preloader />);

    act(() => {
      vi.advanceTimersByTime(1900);
    });

    expect(screen.getByRole("status", { name: /Loading RCC Infrastructure/i })).toBeInTheDocument();

    rerender(<Preloader routeReady />);
    act(() => {
      vi.advanceTimersByTime(450);
    });

    expect(screen.queryByRole("status", { name: /Loading RCC Infrastructure/i })).toBeNull();
  });

  it("waits for the browser load event before fading", () => {
    Object.defineProperty(document, "readyState", {
      configurable: true,
      value: "loading",
    });

    render(<Preloader routeReady />);

    act(() => {
      vi.advanceTimersByTime(1900);
    });
    expect(screen.getByRole("status", { name: /Loading RCC Infrastructure/i })).toBeInTheDocument();

    fireEvent.load(window);
    act(() => {
      vi.advanceTimersByTime(400);
    });

    expect(screen.queryByRole("status", { name: /Loading RCC Infrastructure/i })).toBeNull();
  });
});
