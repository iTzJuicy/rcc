import { lazy, Suspense, useEffect, useRef, useState } from "react";
import Hero from "../../components/sections/home/Hero";
import Impact from "../../components/sections/home/Impact";
import SEO from "../../components/common/SEO";
import { useSiteContent } from "../../hooks/useSiteContent";
import "../../styles/home.css";

// Lazy-load below-the-fold sections so initial Home JS stays small and Hero renders immediately
const FeaturedProjects = lazy(() => import("../../components/sections/home/FeaturedProjects"));
const ServicesPreview = lazy(() => import("../../components/sections/home/ServicesPreview"));
const AboutPreview = lazy(() => import("../../components/sections/home/AboutPreview"));
const ProcessPreview = lazy(() => import("../../components/sections/home/ProcessPreview"));
const Testimonials = lazy(() => import("../../components/sections/home/Testimonials"));
const WhyChooseUs = lazy(() => import("../../components/sections/home/WhyChooseUs"));
const ContactCTA = lazy(() => import("../../components/sections/home/ContactCTA"));

function DeferredBelowFold({ children, minHeight = 320 }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (visible) return undefined;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "400px 0px" }
    );
    observer.observe(node);

    // Fallback so sections still mount during idle even without scroll
    const idleId = window.setTimeout(() => setVisible(true), 3500);
    return () => {
      observer.disconnect();
      window.clearTimeout(idleId);
    };
  }, [visible]);

  return (
    <div ref={ref} style={{ minHeight }}>
      {visible ? children : null}
    </div>
  );
}

function HomeSectionLoading({ label }) {
  return <div className="home-section-loading" role="status">Loading {label}…</div>;
}

export default function Home() {
  const { content } = useSiteContent();
  const homeSeo = content?.pageSeo?.home || {};

  const siteOrigin = import.meta.env.VITE_SITE_URL || "https://www.rccinfrastructure.in";
  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "RCC Infrastructure",
    alternateName: ["RCC Infrastructure Mangaluru", "RCC Infrastructure Mangalore"],
    url: `${siteOrigin}/`,
  };

  return (
    <div className="home-page-wrapper">
      <SEO
        title={homeSeo.metaTitle || "RCC Infrastructure | Construction Company & Builders in Mangaluru"}
        description={homeSeo.metaDescription || "RCC Infrastructure is a trusted construction company in Mangaluru, Karnataka specializing in residential homes, commercial complexes, apartments, and turnkey civil engineering."}
        ogImage={homeSeo.ogImage}
        canonicalUrl={`${siteOrigin}/`}
        jsonLd={websiteSchema}
      />
      <Hero />
      <Impact />
      <Suspense fallback={<HomeSectionLoading label="featured projects" />}>
        <FeaturedProjects />
      </Suspense>
      <Suspense fallback={<HomeSectionLoading label="services" />}>
        <ServicesPreview />
      </Suspense>
      <Suspense fallback={<HomeSectionLoading label="about section" />}>
        <AboutPreview />
      </Suspense>
      <DeferredBelowFold minHeight={900}>
        <Suspense fallback={<HomeSectionLoading label="process" />}>
          <ProcessPreview />
        </Suspense>
        <Suspense fallback={<HomeSectionLoading label="testimonials" />}>
          <Testimonials />
        </Suspense>
        <Suspense fallback={<HomeSectionLoading label="why choose us section" />}>
          <WhyChooseUs />
        </Suspense>
        <Suspense fallback={<HomeSectionLoading label="contact section" />}>
          <ContactCTA />
        </Suspense>
      </DeferredBelowFold>
    </div>
  );
}
