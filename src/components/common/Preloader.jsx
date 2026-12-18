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
    const holdDuration = prefersReducedMotion ? 150 : 1000;
    const fadeDuration = prefersReducedMotion ? 100 : 320;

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
      className={`preloader-overlay preloader-dribbble ${fading ? "preloader-fade-out" : ""}`}
      aria-hidden={!loading}
      role="status"
      aria-label="Loading RCC Infrastructure"
    >
      <div className="preloader-dribbble-ambient" aria-hidden="true" />

      <div className="preloader-dribbble-stage">
        <div className="preloader-dribbble-emblem" aria-hidden="true">
          <svg className="preloader-dribbble-orbit" viewBox="0 0 160 160" fill="none">
            <circle
              cx="80"
              cy="80"
              r="74"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1"
            />
            <circle
              cx="80"
              cy="80"
              r="64"
              stroke="var(--red, #e5242b)"
              strokeWidth="1.5"
              strokeDasharray="110 290"
              strokeLinecap="round"
              className="preloader-orbit-arc"
            />
            <circle
              cx="80"
              cy="80"
              r="54"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="1"
              strokeDasharray="4 8"
            />
          </svg>

          <div className="preloader-dribbble-logo-box">
            <img
              src={logoSrc}
              alt="RCC Infrastructure"
              className="preloader-dribbble-logo"
              width="62"
              height="62"
              fetchPriority="high"
            />
          </div>
        </div>

        <div className="preloader-dribbble-copy">
          <p className="preloader-dribbble-title">RCC INFRASTRUCTURE</p>
          <p className="preloader-dribbble-subtitle">Crafting Spaces That Endure</p>
        </div>

        <div className="preloader-dribbble-line-track" aria-hidden="true">
          <div className="preloader-dribbble-line-fill" />
        </div>
      </div>
    </div>
  );
}
