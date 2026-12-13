import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Lightbox from "./Lightbox";

describe("Lightbox", () => {
  it("shows the selected image and navigates to the next item", () => {
    const onNavigate = vi.fn();
    render(
      <Lightbox
        images={["/gallery/first.webp", "/gallery/second.webp"]}
        currentIndex={1}
        isOpen
        onClose={vi.fn()}
        onNavigate={onNavigate}
      />,
    );

    expect(screen.getByRole("img")).toHaveAttribute(
      "src",
      "/gallery/second.webp",
    );

    fireEvent.click(screen.getByRole("button", { name: "Next image" }));
    expect(onNavigate).toHaveBeenCalledWith(0);
  });

  it("shows an unavailable state instead of leaving a broken image", () => {
    render(
      <Lightbox
        images={["/gallery/missing.webp"]}
        isOpen
        onClose={vi.fn()}
        onNavigate={vi.fn()}
      />,
    );

    fireEvent.error(screen.getByRole("img"));

    expect(screen.getByRole("status")).toHaveTextContent(
      "This image is unavailable.",
    );
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
