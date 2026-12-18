import { useState, useEffect } from "react";
import { useSiteSettings } from "../../context/siteSettings";

export default function Preloader({ routeReady = false }) {
  const settings = useSiteSettings();
  const [loading, setLoading] = useState(true);
  const [fading, setFading] = useState(false);
  const [pageLoaded, setPageLoaded] = useState(
    () => document.readyState === "complete",
  );
  const [animationComplete, setAnimationComplete] = useState(false);

  const logoSrc = settings?.logoUrl || "/images/logo.webp";

  useEffect(() => {
    const handleLoad = () => setPageLoaded(true);
    window.addEventListener("load", handleLoad, { once: true });

    if (document.readyState === "complete") {
      setPageLoaded(true);
    }

    return () => window.removeEventListener("load", handleLoad);
  }, []);

  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const animationTimer = window.setTimeout(
      () => setAnimationComplete(true),
      reducedMotion ? 0 : 1500,
    );

    return () => window.clearTimeout(animationTimer);
  }, []);

  useEffect(() => {
    if (!routeReady || !pageLoaded || !animationComplete) return undefined;

    setFading(true);
    const closeTimer = window.setTimeout(() => setLoading(false), 400);
    return () => window.clearTimeout(closeTimer);
  }, [animationComplete, pageLoaded, routeReady]);

  if (!loading) return null;

  return (
    <div
      className={`preloader-overlay preloader-rcc-screen ${fading ? "preloader-fade-out" : ""}`}
      aria-hidden={!loading}
      role="status"
      aria-label="Loading RCC Infrastructure"
    >
      <div className="preloader-rcc-lockup">
        <div className="preloader-rcc-mark">
          <img
            src={logoSrc}
            alt="RCC Infrastructure"
            className="preloader-rcc-logo preloader-rcc-logo-upper"
            width="256"
            height="256"
            fetchPriority="high"
          />
          <img
            src={logoSrc}
            alt=""
            aria-hidden="true"
            className="preloader-rcc-logo preloader-rcc-logo-lower"
            width="256"
            height="256"
          />
        </div>
        <svg
          className="preloader-rcc-accent"
          viewBox="0 0 82 12"
          aria-hidden="true"
        >
          <path d="M1 6h80" />
        </svg>
        <span className="preloader-rcc-name">
          {settings?.siteName || "RCC Infrastructure"}
        </span>
        <span className="preloader-rcc-tagline">
          {settings?.tagline || "Building Dreams, Constructing Futures"}
        </span>
      </div>
    </div>
  );
}
