import { lazy, Suspense, useEffect, useRef, useState } from "react";
import Hero from "../../components/sections/home/Hero";
import Impact from "../../components/sections/home/Impact";
import SEO from "../../components/common/SEO";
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
    <div ref={ref} style={visible ? undefined : { minHeight }}>
      {visible ? children : null}
    </div>
  );
}

export default function Home() {
  return (
    <div className="home-page-wrapper">
      <SEO title="Home" description="RCC Infrastructure delivers construction and development solutions across Mangaluru." />
      <Hero />
      <Impact />
      <Suspense fallback={null}>
        <FeaturedProjects />
        <ServicesPreview />
        <AboutPreview />
        <DeferredBelowFold minHeight={900}>
          <ProcessPreview />
          <Testimonials />
          <WhyChooseUs />
          <ContactCTA />
        </DeferredBelowFold>
      </Suspense>
    </div>
  );
}
