import { useState, useEffect } from "react";
import { useSiteSettings } from "../../context/siteSettings";

export default function Preloader() {
  const settings = useSiteSettings();
  const [loading, setLoading] = useState(true);
  const [fading, setFading] = useState(false);
  const [progress, setProgress] = useState(0);

  const logoSrc = settings?.logoUrl || "/images/logo.webp";

  useEffect(() => {
    if (!loading) return undefined;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      setProgress(100);
      const fadeTimer = window.setTimeout(() => {
        setFading(true);
        window.setTimeout(() => setLoading(false), 120);
      }, 150);
      return () => window.clearTimeout(fadeTimer);
    }

    const duration = 1200;
    const t0 = performance.now();
    let rafId;
    let closeTimer;

    const tick = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      setProgress(Math.round(eased * 100));
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setFading(true);
        closeTimer = window.setTimeout(() => setLoading(false), 320);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (closeTimer) window.clearTimeout(closeTimer);
    };
  }, [loading]);

  if (!loading) return null;

  return (
    <div
      className={`preloader-overlay preloader-p3 ${fading ? "preloader-fade-out" : ""}`}
      style={{ "--p": progress / 100 }}
      aria-hidden={!loading}
      role="status"
      aria-label="Loading RCC Infrastructure"
    >
      <div className="preloader-p3-brand">
        <img
          src={logoSrc}
          alt="RCC Infrastructure"
          className="preloader-p3-logo"
          width="56"
          height="56"
          fetchPriority="high"
        />
        <div className="preloader-p3-word" aria-hidden="true">
          <span style={{ "--i": 0 }}>R</span>
          <span style={{ "--i": 1 }}>C</span>
          <span style={{ "--i": 2 }}>C</span>
        </div>
      </div>

      <div className="preloader-p3-rule" aria-hidden="true" />
      <p className="preloader-p3-tagl">Building Today. For a Better Tomorrow.</p>
      <b className="preloader-p3-br" aria-hidden="true">{progress}%</b>
    </div>
  );
}
