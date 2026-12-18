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
      <div className="preloader-editorial-inner">
        <div className="preloader-editorial-left">
          <div className="preloader-editorial-brand">
            <img
              src={logoSrc}
              alt="RCC Infrastructure"
              className="preloader-editorial-logo"
              width="52"
              height="52"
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

          <div className="preloader-editorial-dots" aria-hidden="true">
            <span className="preloader-dot preloader-dot--1" />
            <span className="preloader-dot preloader-dot--2" />
            <span className="preloader-dot preloader-dot--3" />
          </div>
        </div>

        <div className="preloader-editorial-right" aria-hidden="true">
          <svg
            className="preloader-editorial-svg"
            viewBox="0 0 560 380"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Subtle architectural construction grid lines */}
            <g stroke="#0b1626" strokeOpacity="0.14" strokeWidth="1">
              <line x1="20" y1="320" x2="540" y2="320" />
              <line x1="180" y1="30" x2="180" y2="340" />
              <line x1="360" y1="18" x2="360" y2="340" />
              <line x1="490" y1="45" x2="490" y2="340" />
              <line x1="80" y1="260" x2="520" y2="120" />
              <line x1="80" y1="190" x2="520" y2="55" />
            </g>
            {/* Modern cantilevered architectural wireframe */}
            <g stroke="#0b1626" strokeOpacity="0.55" strokeWidth="1.5">
              {/* Ground & podium */}
              <polygon points="110,320 350,320 490,285 240,285" fill="#0b1626" fillOpacity="0.03" />
              {/* Lower volume */}
              <polygon points="160,210 360,210 360,320 160,320" />
              <polygon points="360,210 490,175 490,285 360,320" fill="#0b1626" fillOpacity="0.05" />
              {/* Upper cantilevered volume */}
              <polygon points="120,105 360,105 360,210 120,210" fill="#f5f4f0" fillOpacity="0.7" />
              <polygon points="360,105 505,72 505,175 360,210" fill="#0b1626" fillOpacity="0.08" />
              {/* Roof slab */}
              <polygon points="120,105 275,72 505,72 360,105" fill="#0b1626" fillOpacity="0.04" />
              {/* Glazing mullions */}
              <line x1="210" y1="105" x2="210" y2="210" strokeOpacity="0.35" />
              <line x1="285" y1="105" x2="285" y2="210" strokeOpacity="0.35" />
              <line x1="230" y1="210" x2="230" y2="320" strokeOpacity="0.35" />
              <line x1="295" y1="210" x2="295" y2="320" strokeOpacity="0.35" />
            </g>
            {/* Accent warm architectural glow */}
            <polygon points="372,115 492,86 492,166 372,196" fill="#e5242b" fillOpacity="0.12" />
            <polygon points="372,220 478,190 478,274 372,304" fill="#e5242b" fillOpacity="0.08" />
          </svg>
        </div>
      </div>
    </div>
  );
}
