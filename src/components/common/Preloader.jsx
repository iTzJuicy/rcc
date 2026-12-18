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
    const holdDuration = prefersReducedMotion ? 150 : 950;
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
      className={`preloader-overlay preloader-editorial ${fading ? "preloader-fade-out" : ""}`}
      aria-hidden={!loading}
      role="status"
      aria-label="Loading RCC Infrastructure"
    >
      <img
        src="/images/preloader-building.png"
        alt=""
        aria-hidden="true"
        className="preloader-bg-sketch"
        fetchPriority="high"
      />
      <div className="preloader-bg-wash" aria-hidden="true" />

      <div className="preloader-editorial-inner">
        <div className="preloader-editorial-left">
          <div className="preloader-editorial-brand">
            <img
              src={logoSrc}
              alt="RCC Infrastructure"
              className="preloader-editorial-logo"
              width="56"
              height="56"
              fetchPriority="high"
            />
            <div className="preloader-editorial-brand-text">
              <span className="preloader-editorial-name">RCC</span>
              <span className="preloader-editorial-sub">Infrastructure</span>
            </div>
          </div>

          <p className="preloader-editorial-title">
            Preparing
            <br />
            Your Experience...
          </p>

          <div className="preloader-progress-wrap" aria-hidden="true">
            <div className="preloader-progress-track">
              <div className="preloader-progress-bar" />
            </div>
            <div className="preloader-editorial-dots">
              <span className="preloader-dot preloader-dot--1" />
              <span className="preloader-dot preloader-dot--2" />
              <span className="preloader-dot preloader-dot--3" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
