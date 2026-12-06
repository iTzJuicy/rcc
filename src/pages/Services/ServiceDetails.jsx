import { useState, useEffect } from "react";
import { Link, Navigate, useParams } from "react-router-dom";

import PageHero from "../../components/common/PageHero";
import Container from "../../components/common/Container";
import Icon from "../../components/common/Icon";
import Lightbox from "../../components/common/Lightbox";
import SEO from "../../components/common/SEO";
import ContactCTA from "../../components/sections/home/ContactCTA";

import api from "../../services/api";
import "../../styles/service-details.css";

function ServiceOverview({ service, onOpenLightbox }) {
  return (
    <section className="service-details">
      <div className="service-details-container">
        <div className="service-details-main">
          <div className="service-details-inner">
            <p className="eyebrow">Service Overview</p>

            <h2 className="heading">
              Quality in Every
              <br />
              <span className="text-red">Detail.</span>
            </h2>

            <p className="service-description">{service.description}</p>

            {service.longDescription && (
              <p className="service-description">{service.longDescription}</p>
            )}

            <p className="service-description">
              We approach each project with careful planning, attention to
              workmanship, and a focus on meeting the specific requirements of
              our clients.
            </p>

            <div className="service-details-features">
              <div>
                <Icon name="check" size={18} />
                <span>Detailed project planning</span>
              </div>

              <div>
                <Icon name="check" size={18} />
                <span>Focus on quality and durability</span>
              </div>

              <div>
                <Icon name="check" size={18} />
                <span>Careful execution and coordination</span>
              </div>

              <div>
                <Icon name="check" size={18} />
                <span>Client-focused approach</span>
              </div>
            </div>

            <Link to="/contact" className="btn">
              Enquire About This Service
              <Icon name="arrowUpRight" size={18} />
            </Link>
          </div>
        </div>

        <div
          className="service-details-image"
          onClick={() => onOpenLightbox(0)}
          style={{ cursor: "zoom-in" }}
        >
          <img src={service.image} alt={service.title} />
        </div>
      </div>
    </section>
  );
}

function RelatedServices({ services }) {
  return (
    <section className="section service-details-related">
      <Container>
        <div className="service-details-related-header">
          <div>
            <p className="eyebrow">Explore More</p>

            <h2 className="heading">
              Related <span className="text-red">Services.</span>
            </h2>
          </div>

          <Link to="/services" className="service-details-back">
            All Services
            <Icon name="arrowRight" size={18} />
          </Link>
        </div>

        <div className="service-details-related-grid">
          {services.map((item) => (
            <Link
              to={`/services/${item.slug || item.id}`}
              className="service-details-related-card"
              key={item.id || item.slug}
            >
              <div className="service-details-related-card-image">
                <img src={item.image} alt={item.title} loading="lazy" />
              </div>

              <div className="service-details-related-card-content">
                <div className="service-details-related-card-meta">RCC Infrastructure</div>
                <h3>{item.title}</h3>
                <span className="service-details-related-card-link">
                  View Service
                  <Icon name="arrowUpRight" size={18} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}

export default function ServiceDetails() {
  const { slug } = useParams();
  const [service, setService] = useState(null);
  const [serviceState, setServiceState] = useState("loading");
  const [allServices, setAllServices] = useState([]);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  useEffect(() => {
    let active = true;
    setService(null);
    setServiceState("loading");

    async function load() {
      try {
        const found = await api.getServiceBySlug(slug);
        if (!active) return;
        setService(found);
        setServiceState("ready");
        api.getServices().then((list) => {
          if (active && list) setAllServices(list);
        }).catch((error) => {
          console.error("Failed to load related services.", error);
        });
      } catch (error) {
        if (!active) return;
        setServiceState(error.status === 404 ? "not-found" : "error");
        if (error.status !== 404) {
          console.error("Failed to load service details.", error);
        }
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [slug]);

  if (serviceState === "loading") {
    return (
      <main className="project-not-found-container" role="status" aria-live="polite">
        <div className="detail-loading-skeleton" aria-label="Loading service details">
          <span className="detail-loading-line title" />
          <span className="detail-loading-line" />
          <span className="detail-loading-line short" />
          <span className="detail-loading-image" />
        </div>
      </main>
    );
  }

  if (serviceState === "error") {
    return (
      <main className="project-not-found-container" role="alert">
        <h2>Service temporarily unavailable</h2>
        <p>We could not load this service. Please try again in a moment.</p>
        <button type="button" className="btn" onClick={() => window.location.reload()}>Try Again</button>
      </main>
    );
  }

  if (serviceState === "not-found" || !service) return <Navigate to="/services" replace />;

  const otherServices = allServices
    .filter((item) => item.slug !== service.slug)
    .slice(0, 3);

  // Gallery array
  const galleryImages =
    service.gallery && service.gallery.length > 0
      ? service.gallery
      : [
          service.image,
          "/images/card1.webp",
          "/images/card2.webp",
          "/images/impact.webp",
        ].filter(Boolean);

  return (
    <>
      <SEO
        title={service.title}
        description={service.description}
        ogImage={service.image}
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "Service",
            name: service.title,
            description: service.description,
            image: service.image,
            provider: { "@type": "Organization", name: "RCC Infrastructure" },
            areaServed: "Mangalore, Karnataka, India",
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${window.location.origin}/` },
              { "@type": "ListItem", position: 2, name: "Services", item: `${window.location.origin}/services` },
              { "@type": "ListItem", position: 3, name: service.title },
            ],
          },
        ]}
      />

      <PageHero
        eyebrow="Our Services"
        title={service.title}
        description={service.description}
        image={service.bannerImage || undefined}
        breadcrumb={[
          { label: "Home", to: "/" },
          { label: "Services", to: "/services" },
          { label: service.title },
        ]}
      />

      <ServiceOverview
        service={service}
        onOpenLightbox={(idx) => {
          setLightboxIndex(idx);
          setLightboxOpen(true);
        }}
      />

      {/* Service Gallery */}
      {galleryImages.length > 0 && (
        <section className="section project-gallery-section">
          <Container>
            <div className="project-gallery-header">
              <div>
                <p className="eyebrow text-red" style={{ color: "var(--red)", fontWeight: 700 }}>
                  Work in Action
                </p>
                <h2 className="heading">
                  Service <span className="text-red">Gallery.</span>
                </h2>
              </div>
            </div>

            <div className="project-gallery-slider">
              {galleryImages.map((imgUrl, idx) => {
                const url = typeof imgUrl === "string" ? imgUrl : imgUrl?.url;
                return (
                  <div
                    className="project-gallery-item"
                    key={idx}
                    onClick={() => {
                      setLightboxIndex(idx);
                      setLightboxOpen(true);
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`View photo ${idx + 1}`}
                  >
                    <img
                      src={url}
                      alt={`${service.title} photo ${idx + 1}`}
                      loading="lazy"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = "/images/card2.webp";
                      }}
                    />
                    <div className="project-gallery-hover">
                      <Icon name="eye" size={24} />
                      <span>View Photo</span>
                      </div>
                  </div>
                );
              })}
            </div>
          </Container>
        </section>
      )}

      <Lightbox
        images={galleryImages}
        currentIndex={lightboxIndex}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        onNavigate={(newIdx) => setLightboxIndex(newIdx)}
      />

      <RelatedServices services={otherServices} />

      <ContactCTA />
    </>
  );
}
