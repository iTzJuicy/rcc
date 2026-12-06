import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, act } from "@testing-library/react";
import Preloader from "./Preloader";

const requestActivity = vi.hoisted(() => ({
  listeners: new Set(),
  pending: 0,
}));

vi.mock("../../context/SiteSettingsContext", () => ({
  useSiteSettings: () => ({ logoUrl: "/images/logo.webp" }),
}));

vi.mock("../../services/api", () => ({
  subscribeToPendingRequests: (listener) => {
    requestActivity.listeners.add(listener);
    listener(requestActivity.pending);
    return () => requestActivity.listeners.delete(listener);
  },
}));

describe("Preloader", () => {
  beforeEach(() => {
    sessionStorage.clear();
    requestActivity.pending = 0;
    requestActivity.listeners.clear();
    vi.useFakeTimers();
  });

  it("stays visible until the initial route and its data requests are ready", () => {
    sessionStorage.setItem("rcc_intro_seen", "1");
    requestActivity.pending = 1;

    const { container } = render(<Preloader />);

    expect(
      screen.getByRole("status", { name: /Loading RCC Infrastructure/i }),
    ).toBeInTheDocument();
    const svg = container.querySelector(".preloader-blueprint-sketch");
    expect(svg).toHaveAttribute("preserveAspectRatio", "xMidYMid meet");

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(
      screen.getByRole("status", { name: /Loading RCC Infrastructure/i }),
    ).toBeInTheDocument();

    act(() => {
      requestActivity.pending = 0;
      requestActivity.listeners.forEach((listener) => listener(0));
      vi.advanceTimersByTime(600);
    });
    expect(
      screen.queryByRole("status", { name: /Loading RCC Infrastructure/i }),
    ).toBeNull();
    vi.useRealTimers();
  });

  it("waits for the route component to mount before fading out", () => {
    const { rerender } = render(<Preloader routeReady={false} />);

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(
      screen.getByRole("status", { name: /Loading RCC Infrastructure/i }),
    ).toBeInTheDocument();

    rerender(<Preloader routeReady />);
    act(() => {
      vi.advanceTimersByTime(1600);
    });
    expect(
      screen.queryByRole("status", { name: /Loading RCC Infrastructure/i }),
    ).toBeNull();
    vi.useRealTimers();
  });
});
