export function getGalleryImageUrls(images) {
  if (!Array.isArray(images)) return [];

  const seen = new Set();
  return images.reduce((urls, image) => {
    const url =
      typeof image === "string"
        ? image.trim()
        : typeof image?.url === "string"
          ? image.url.trim()
          : typeof image?.image === "string"
            ? image.image.trim()
            : "";

    if (url && !seen.has(url)) {
      seen.add(url);
      urls.push(url);
    }

    return urls;
  }, []);
}
