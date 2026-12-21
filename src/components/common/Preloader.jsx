import { useState, useEffect, useRef } from "react";
import gsap from "gsap";
import { useSiteSettings } from "../../context/siteSettings";

export default function Preloader({ routeReady = false }) {
  const settings = useSiteSettings();
  const bgRef = useRef(null);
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

  useEffect(() => {
    if (!loading || !bgRef.current) return undefined;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reducedMotion) return undefined;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      // 1. Hairline datum & construction guide lines draw first
      tl.fromTo(
        ".arch-guide",
        { strokeDashoffset: 1, opacity: 0 },
        {
          strokeDashoffset: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.04,
        },
        0,
      );

      // 2. Cantilevered building elevation & louver mullions ink in
      tl.fromTo(
        ".arch-ink",
        { strokeDashoffset: 1 },
        {
          strokeDashoffset: 0,
          duration: 0.95,
          stagger: 0.035,
          ease: "power2.inOut",
        },
        0.12,
      );

      // 3. Soft architectural marker-wash glass fills appear
      tl.fromTo(
        ".arch-wash",
        { opacity: 0, scaleY: 0.94, transformOrigin: "bottom center" },
        {
          opacity: 1,
          scaleY: 1,
          duration: 0.7,
          stagger: 0.08,
          ease: "power2.out",
        },
        0.55,
      );

      // 4. Elevation tags & scale ticks fade in quietly
      tl.fromTo(
        ".arch-meta",
        { opacity: 0, y: 6 },
        {
          opacity: 1,
          y: 0,
          duration: 0.55,
          stagger: 0.05,
        },
        0.65,
      );
    }, bgRef);

    return () => ctx.revert();
  }, [loading]);

  if (!loading) return null;

  return (
    <div
      className={`preloader-overlay preloader-rcc-screen ${fading ? "preloader-fade-out" : ""}`}
      aria-hidden={!loading}
      role="status"
      aria-label="Loading RCC Infrastructure"
    >
      <div ref={bgRef} className="preloader-arch-bg" aria-hidden="true">
        <div className="preloader-arch-grid" />

        <svg
          className="preloader-arch-svg"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMax slice"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="archOrangeWash" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FF5A00" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#FF5A00" stopOpacity="0.03" />
            </linearGradient>
            <linearGradient id="archNavyWash" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0B1626" stopOpacity="0.07" />
              <stop offset="100%" stopColor="#0B1626" stopOpacity="0.015" />
            </linearGradient>
          </defs>

          {/* Soft architectural marker-wash fills for houses, villas & towers */}
          <polygon className="arch-wash" points="60,695 215,695 215,820 60,820" fill="url(#archNavyWash)" />
          <polygon className="arch-wash" points="50,695 138,632 226,695" fill="url(#archOrangeWash)" />
          <polygon className="arch-wash" points="245,565 405,565 405,820 245,820" fill="url(#archNavyWash)" />
          <polygon className="arch-wash" points="280,600 325,600 325,638 280,638" fill="url(#archOrangeWash)" />
          <polygon className="arch-wash" points="342,670 385,670 385,710 342,710" fill="url(#archOrangeWash)" />
          <polygon className="arch-wash" points="435,660 615,660 615,820 435,820" fill="url(#archNavyWash)" />
          <polygon className="arch-wash" points="825,650 1005,650 1005,820 825,820" fill="url(#archNavyWash)" />
          <polygon className="arch-wash" points="1035,510 1205,510 1205,820 1035,820" fill="url(#archNavyWash)" />
          <polygon className="arch-wash" points="1062,550 1178,550 1178,615 1062,615" fill="url(#archOrangeWash)" />
          <polygon className="arch-wash" points="1225,640 1390,640 1390,820 1225,820" fill="url(#archNavyWash)" />
          <polygon className="arch-wash" points="1215,640 1308,580 1400,640" fill="url(#archOrangeWash)" />

          {/* Horizon ground line & architectural datum guides */}
          <g stroke="rgba(11, 22, 38, 0.12)" strokeWidth="0.9">
            <path className="arch-guide" pathLength="1" d="M0 820 H1440" strokeWidth="1.4" stroke="rgba(11, 22, 38, 0.34)" />
            <path className="arch-guide" pathLength="1" d="M0 695 H420 M1020 695 H1440" strokeDasharray="5 7" />
            <path className="arch-guide" pathLength="1" d="M0 565 H440 M1000 510 H1440" strokeDasharray="5 7" />
            <path className="arch-guide" pathLength="1" d="M138 560 V845" strokeDasharray="3 8" />
            <path className="arch-guide" pathLength="1" d="M325 470 V845" strokeDasharray="3 8" />
            <path className="arch-guide" pathLength="1" d="M1120 420 V845" strokeDasharray="3 8" />
            <path className="arch-guide" pathLength="1" d="M1308 510 V845" strokeDasharray="3 8" />
          </g>

          {/* House 1 (Far Left): Modern pitched-roof coastal villa */}
          <g stroke="rgba(11, 22, 38, 0.46)" strokeWidth="1.25" strokeLinejoin="round">
            <path className="arch-ink" pathLength="1" d="M60 820 V695 H215 V820" />
            <path className="arch-ink" pathLength="1" d="M44 700 L138 628 L232 700" stroke="#FF5A00" strokeOpacity="0.82" strokeWidth="1.5" />
            <path className="arch-ink" pathLength="1" d="M84 820 V762 H122 V820" strokeWidth="1" />
            <path className="arch-ink" pathLength="1" d="M142 738 H192 V776 H142 Z M167 738 V776" strokeWidth="0.95" />
            <path className="arch-ink" pathLength="1" d="M122 686 H154 V708 H122 Z" strokeWidth="0.9" />
            {/* Minimal villa porch roof */}
            <path className="arch-ink" pathLength="1" d="M74 756 H132" strokeWidth="1.2" />
          </g>

          {/* Building 2 (Left): Mid-rise modern apartment tower with balconies */}
          <g stroke="rgba(11, 22, 38, 0.48)" strokeWidth="1.25" strokeLinejoin="miter">
            <path className="arch-ink" pathLength="1" d="M245 820 V565 H405 V820" />
            <path className="arch-ink" pathLength="1" d="M235 565 H415 V553 H235 Z" />
            <path className="arch-ink" pathLength="1" d="M295 553 V524 H355 V553" stroke="#FF5A00" strokeOpacity="0.72" />
            {/* Floor plates & balcony railings */}
            <path className="arch-ink" pathLength="1" d="M245 645 H405 M245 725 H405" strokeWidth="1.1" />
            <path className="arch-ink" pathLength="1" d="M232 628 H282 V645 M368 628 H418 V645 M232 708 H282 V725 M368 708 H418 V725" stroke="#FF5A00" strokeWidth="0.95" strokeOpacity="0.72" />
            {/* Windows & vertical mullions */}
            <path className="arch-ink" pathLength="1" d="M280 595 H326 V645 H280 Z M342 595 H384 V645 H342 Z" strokeWidth="0.9" />
            <path className="arch-ink" pathLength="1" d="M280 672 H326 V725 H280 Z M342 672 H384 V725 H342 Z" strokeWidth="0.9" />
            <path className="arch-ink" pathLength="1" d="M280 755 H326 V820 H280 Z M342 755 H384 V820 H342 Z" strokeWidth="0.9" />
          </g>

          {/* Building 3 (Center-Left Low): Contemporary duplex home */}
          <g stroke="rgba(11, 22, 38, 0.42)" strokeWidth="1.2" strokeLinejoin="miter">
            <path className="arch-ink" pathLength="1" d="M435 820 V660 H615 V820" />
            <path className="arch-ink" pathLength="1" d="M422 660 H628 V650 H422 Z" stroke="#FF5A00" strokeOpacity="0.65" />
            <path className="arch-ink" pathLength="1" d="M435 740 H615" strokeWidth="1" />
            <path className="arch-ink" pathLength="1" d="M460 682 H520 V740 M542 682 H592 V740 M460 762 H535 V820 M555 762 H595 V820" strokeWidth="0.88" />
          </g>

          {/* Building 4 (Center-Right Low): Modern flat-roof residence */}
          <g stroke="rgba(11, 22, 38, 0.42)" strokeWidth="1.2" strokeLinejoin="miter">
            <path className="arch-ink" pathLength="1" d="M825 820 V650 H1005 V820" />
            <path className="arch-ink" pathLength="1" d="M812 650 H1018 V640 H812 Z" stroke="#FF5A00" strokeOpacity="0.65" />
            <path className="arch-ink" pathLength="1" d="M825 735 H1005" strokeWidth="1" />
            <path className="arch-ink" pathLength="1" d="M852 674 H915 V735 M936 674 H982 V735 M852 758 H920 V820 M942 758 H982 V820" strokeWidth="0.88" />
          </g>

          {/* Building 5 (Right): Tall architectural commercial/residential tower */}
          <g stroke="rgba(11, 22, 38, 0.48)" strokeWidth="1.25" strokeLinejoin="miter">
            <path className="arch-ink" pathLength="1" d="M1035 820 V510 H1205 V820" />
            <path className="arch-ink" pathLength="1" d="M1024 510 H1216 V498 H1024 Z" />
            <path className="arch-ink" pathLength="1" d="M1065 498 V462 H1175 V498" stroke="#FF5A00" strokeOpacity="0.78" />
            {/* Curtain wall horizontal floor slabs */}
            <path className="arch-ink" pathLength="1" d="M1035 588 H1205 M1035 666 H1205 M1035 744 H1205" strokeWidth="1" />
            {/* Curtain wall vertical mullions */}
            <path className="arch-ink" pathLength="1" d="M1070 510 V820 M1105 510 V820 M1140 510 V820 M1172 510 V820" strokeWidth="0.85" strokeOpacity="0.55" />
            {/* Accent vertical fins */}
            <path className="arch-ink" pathLength="1" d="M1050 510 V666 M1058 510 V666" stroke="#FF5A00" strokeWidth="0.9" strokeOpacity="0.7" />
          </g>

          {/* House 6 (Far Right): Gabled family house */}
          <g stroke="rgba(11, 22, 38, 0.46)" strokeWidth="1.25" strokeLinejoin="round">
            <path className="arch-ink" pathLength="1" d="M1225 820 V640 H1390 V820" />
            <path className="arch-ink" pathLength="1" d="M1210 646 L1308 576 L1406 646" stroke="#FF5A00" strokeOpacity="0.82" strokeWidth="1.5" />
            <path className="arch-ink" pathLength="1" d="M1255 680 H1302 V722 H1255 Z M1318 680 H1365 V722 H1318 Z" strokeWidth="0.9" />
            <path className="arch-ink" pathLength="1" d="M1286 820 V758 H1330 V820" strokeWidth="1" />
          </g>

          {/* Architectural trees & landscaping accents along the street line */}
          <g className="arch-meta" stroke="rgba(11, 22, 38, 0.32)" strokeWidth="1">
            <path d="M230 820 V770 M218 784 L230 770 L242 784" />
            <path d="M420 820 V776 M410 788 L420 776 L430 788" />
            <path d="M1020 820 V768 M1008 782 L1020 768 L1032 782" />
            <path d="M1215 820 V778 M1206 790 L1215 778 L1224 790" />
          </g>

          {/* Subtle dimension lines & elevation markers */}
          <g className="arch-meta" stroke="rgba(255, 90, 0, 0.58)" strokeWidth="1">
            <path d="M60 848 H405 M60 842 V854 M405 842 V854" />
            <path d="M1035 848 H1390 M1035 842 V854 M1390 842 V854" />
          </g>
          <g className="arch-meta" fill="rgba(11, 22, 38, 0.48)" fontFamily="Inter, sans-serif" fontSize="10" letterSpacing="1.8">
            <text x="232" y="868" textAnchor="middle">RESIDENTIAL WING</text>
            <text x="1212" y="868" textAnchor="middle">COMMERCIAL &amp; VILLAS</text>
          </g>
        </svg>

        {/* Subtle drafting sheet corner metadata */}
        <div className="preloader-arch-meta preloader-arch-meta--tl arch-meta">
          <span>RCC · ELEV. 01</span>
          <span>MANGALURU, IN</span>
        </div>
        <div className="preloader-arch-meta preloader-arch-meta--br arch-meta">
          <span>SCALE 1:100</span>
        </div>

        {/* Quiet radial clearing behind the centered RCC logo lockup */}
        <div className="preloader-arch-center-clear" />
      </div>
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
