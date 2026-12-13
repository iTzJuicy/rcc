import { useCallback, useEffect, useState } from "react";
import Icon from "./Icon";

export default function Lightbox({
  images = [],
  currentIndex = 0,
  isOpen = false,
  onClose,
  onNavigate,
}) {
  const safeIndex = Math.min(
    Math.max(currentIndex, 0),
    Math.max(0, images.length - 1),
  );
  const current = images[safeIndex];
  const currentUrl = typeof current === "string" ? current : current?.url || current?.image;
  const currentAlt =
    typeof current === "string"
      ? "Gallery image"
      : current?.alt || current?.caption || "Gallery image";
  const [imageError, setImageError] = useState(false);

  const handlePrev = useCallback((e) => {
    e?.stopPropagation();
    const prev = (safeIndex - 1 + images.length) % images.length;
    onNavigate(prev);
  }, [safeIndex, images.length, onNavigate]);

  const handleNext = useCallback((e) => {
    e?.stopPropagation();
    const next = (safeIndex + 1) % images.length;
    onNavigate(next);
  }, [safeIndex, images.length, onNavigate]);

  useEffect(() => {
    setImageError(false);
  }, [currentUrl, isOpen]);

  useEffect(() => {
    if (!isOpen || images.length === 0) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") handlePrev();
      if (e.key === "ArrowRight") handleNext();
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, currentIndex, images.length, onClose, handlePrev, handleNext]);

  if (!isOpen || images.length === 0) return null;

  return (
    <div
      className="lightbox-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Image gallery lightbox"
    >
      <button
        type="button"
        className="lightbox-close"
        onClick={onClose}
        aria-label="Close lightbox"
      >
        <Icon name="x" size={24} />
      </button>

      <div className="lightbox-counter">
        {safeIndex + 1} / {images.length}
      </div>

      {images.length > 1 && (
        <>
          <button
            type="button"
            className="lightbox-nav lightbox-prev"
            onClick={handlePrev}
            aria-label="Previous image"
          >
            <Icon name="arrowLeft" size={24} />
          </button>
          <button
            type="button"
            className="lightbox-nav lightbox-next"
            onClick={handleNext}
            aria-label="Next image"
          >
            <Icon name="arrowRight" size={24} />
          </button>
        </>
      )}

      <div
        className="lightbox-figure"
        onClick={(e) => e.stopPropagation()}
      >
        {imageError || !currentUrl ? (
          <p className="lightbox-error" role="status">
            This image is unavailable.
          </p>
        ) : (
          <img
            src={currentUrl}
            alt={currentAlt}
            className="lightbox-image"
            loading="eager"
            onError={() => setImageError(true)}
          />
        )}
        {typeof current === "object" && current?.caption && (
          <figcaption className="lightbox-caption">{current.caption}</figcaption>
        )}
      </div>
    </div>
  );
}
