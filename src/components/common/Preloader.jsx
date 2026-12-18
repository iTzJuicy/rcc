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
    const holdDuration = prefersReducedMotion ? 150 : 750;
    const fadeDuration = prefersReducedMotion ? 100 : 260;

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
      className={`preloader-overlay preloader-reveal ${fading ? "preloader-fade-out" : ""}`}
      aria-hidden={!loading}
      role="status"
      aria-label="Loading RCC Infrastructure"
    >
      <div className="preloader-reveal-inner">
        <div className="preloader-reveal-mask">
          <img
            src={logoSrc}
            alt="RCC Infrastructure"
            className="preloader-reveal-logo"
            width="44"
            height="44"
            fetchPriority="high"
          />
          <span className="preloader-reveal-wordmark">RCC Infrastructure</span>
        </div>

        <div className="preloader-reveal-line-track" aria-hidden="true">
          <div className="preloader-reveal-line-fill" />
        </div>
      </div>
    </div>
  );
}
