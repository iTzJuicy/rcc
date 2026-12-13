import { describe, expect, it } from "vitest";
import { getGalleryImageUrls } from "./galleryImages";

describe("getGalleryImageUrls", () => {
  it("normalizes string and object image entries and removes duplicates", () => {
    expect(
      getGalleryImageUrls([
        "/images/one.webp",
        { url: "/images/two.webp" },
        { image: "/images/three.webp" },
        "/images/one.webp",
      ]),
    ).toEqual([
      "/images/one.webp",
      "/images/two.webp",
      "/images/three.webp",
    ]);
  });

  it("ignores empty and unsupported entries", () => {
    expect(
      getGalleryImageUrls([
        "",
        "  ",
        null,
        { url: "" },
        { image: 42 },
      ]),
    ).toEqual([]);
    expect(getGalleryImageUrls(undefined)).toEqual([]);
  });
});
