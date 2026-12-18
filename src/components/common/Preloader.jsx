import { useState, useEffect } from "react";
import { useSiteSettings } from "../../context/siteSettings";

export default function Preloader() {
  const settings = useSiteSettings();
  const [loading, setLoading] = useState(true);
  const [fading, setFading] = useState(false);

  const logoSrc = settings?.logoUrl || "/images/logo.webp";

  useEffect(() => {
    if (!loading) return undefined;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const holdDuration = prefersReducedMotion ? 150 : 900;
    const fadeDuration = prefersReducedMotion ? 100 : 300;

    let closeTimer;
    const fadeTimer = window.setTimeout(() => {
      setFading(true);
      closeTimer = window.setTimeout(() => setLoading(false), fadeDuration);
    }, holdDuration);

    return () => {
      window.clearTimeout(fadeTimer);
      if (closeTimer) window.clearTimeout(closeTimer);
    };
  }, [loading]);

  if (!loading) return null;

  return (
    <div
      className={`preloader-overlay ${fading ? "preloader-fade-out" : ""}`}
      aria-hidden={!loading}
      role="status"
      aria-label="Loading RCC Infrastructure"
    >
      <div className="preloader-modern-card">
        <div className="preloader-modern-frame" aria-hidden="true">
          <span className="preloader-corner preloader-corner--tl" />
          <span className="preloader-corner preloader-corner--tr" />
          <span className="preloader-corner preloader-corner--bl" />
          <span className="preloader-corner preloader-corner--br" />
          <div className="preloader-logo-wrapper">
            <img
              src={logoSrc}
              alt="RCC Infrastructure"
              className="preloader-logo-img"
              width="76"
              height="76"
              fetchPriority="high"
            />
          </div>
        </div>
        <p className="preloader-modern-brand">RCC INFRASTRUCTURE</p>
        <div className="preloader-progress-track" aria-hidden="true">
          <div className="preloader-progress-bar" />
        </div>
      </div>
    </div>
  );
}
