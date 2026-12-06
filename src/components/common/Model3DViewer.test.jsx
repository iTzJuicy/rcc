import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import Model3DViewer from "./Model3DViewer";

describe("Model3DViewer", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders nothing when neither modelUrl nor template is provided", () => {
    const { container } = render(<Model3DViewer projectTitle="Empty" />);
    expect(container.firstChild).toBeNull();
  });

  it("displays an unavailable error state when an uploaded model returns 404 (no procedural replacement)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
      })
    );

    render(
      <Model3DViewer
        modelUrl="/uploads/models/missing.glb"
        projectTitle="Missing Model Project"
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/3D model is currently unavailable/i)).toBeInTheDocument();
    });
  });
});
