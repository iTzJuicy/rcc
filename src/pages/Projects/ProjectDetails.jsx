import { lazy, Suspense, useState, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";

import PageHero from "../../components/common/PageHero";
import Container from "../../components/common/Container";
import Icon from "../../components/common/Icon";
import Lightbox from "../../components/common/Lightbox";
import SEO from "../../components/common/SEO";
import TurnstileWidget from "../../components/common/TurnstileWidget";
import { isTurnstileEnabled } from "../../utils/turnstile";
import { getGalleryImageUrls } from "../../utils/galleryImages";
import ContactCTA from "../../components/sections/home/ContactCTA";

import api from "../../services/api";
import { useSiteSettings } from "../../context/siteSettings";
import "../../styles/project-details.css";
import "../../styles/model3d.css";

const Model3DViewer = lazy(() => import("../../components/common/Model3DViewer"));

function isHttpUrl(value) {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function rotateItems(items, offset) {
  if (items.length === 0) return [];
  const start = offset % items.length;
  return [...items.slice(start), ...items.slice(0, start)];
}

export default function ProjectDetails() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const siteSettings = useSiteSettings();

  const [project, setProject] = useState(null);
  const [projectState, setProjectState] = useState("loading");
  const [allProjects, setAllProjects] = useState([]);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [unavailableGalleryImages, setUnavailableGalleryImages] = useState([]);

  // Quotation / Booking Modal & Form state
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [quoteError, setQuoteError] = useState("");
  const [quoteForm, setQuoteForm] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    carpetArea: "",
    budget: "",
    timeline: "1-3 Months",
    scope: "Full Construction",
    message: "",
    _gotcha: "",
  });
  const [submittingQuote, setSubmittingQuote] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  useEffect(() => {
    let active = true;
    setProject(null);
    setProjectState("loading");
    setUnavailableGalleryImages([]);

    async function fetchProject() {
      try {
        const found = await api.getProjectBySlug(slug);
        if (!active) return;
        setProject(found);
        setProjectState("ready");
        api.getProjects({ limit: 100 }).then((res) => {
          if (active && res?.data) setAllProjects(res.data);
        }).catch((error) => {
          console.error("Failed to load related projects.", error);
        });
      } catch (error) {
        if (!active) return;
        setProjectState(error.status === 404 ? "not-found" : "error");
        if (error.status !== 404) {
          console.error("Failed to load project details.", error);
        }
      }
    }
    setAllProjects([]);
    fetchProject();
    return () => {
      active = false;
    };
  }, [slug]);

  if (projectState === "loading") {
    return (
      <div className="project-not-found-container" role="status" aria-live="polite">
        <Container>
          <div className="detail-loading-skeleton" aria-label="Loading project details">
            <span className="detail-loading-line title" />
            <span className="detail-loading-line" />
            <span className="detail-loading-line short" />
            <span className="detail-loading-image" />
          </div>
        </Container>
      </div>
    );
  }

  if (projectState === "error") {
    return (
      <div className="project-not-found-container" role="alert">
        <Container>
          <h2>Project temporarily unavailable</h2>
          <p>We could not load this project. Please try again in a moment.</p>
          <button type="button" className="btn" onClick={() => window.location.reload()}>
            Try Again
          </button>
        </Container>
      </div>
    );
  }

  if (projectState === "not-found" || !project) {
    return (
      <div className="project-not-found-container">
        <Container>
          <h2>Project Not Found</h2>
          <p>The requested project could not be located.</p>
          <Link to="/projects" className="btn">
            Back to Projects
          </Link>
        </Container>
      </div>
    );
  }

  // Related projects
  const uniqueProjects = [...new Map(
    allProjects
      .filter((item) => item.slug !== project.slug)
      .map((item) => [item.slug || item.id || item.title, item]),
  ).values()];
  const sameCategoryProjects = uniqueProjects.filter(
    (item) => item.category?.toLowerCase() === project.category?.toLowerCase(),
  );
  const otherCategoryProjects = uniqueProjects.filter(
    (item) => item.category?.toLowerCase() !== project.category?.toLowerCase(),
  );
  const projectPosition = Math.max(
    0,
    allProjects.findIndex((item) => item.slug === project.slug),
  );
  const relatedProjects = [
    ...rotateItems(sameCategoryProjects, projectPosition),
    ...rotateItems(otherCategoryProjects, projectPosition),
  ].slice(0, 3);

  const galleryImages = getGalleryImageUrls(project.gallery).filter(
    (url) => !unavailableGalleryImages.includes(url),
  );
  const lightboxImages = getGalleryImageUrls([project.image, ...galleryImages]);

  const openLightbox = (index) => {
    if (index < 0 || index >= lightboxImages.length) return;
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  const handleQuoteChange = (e) => {
    const { name, value } = e.target;
    setQuoteForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleQuoteSubmit = async (e) => {
    e.preventDefault();
    if (quoteForm._gotcha) return;
    if (isTurnstileEnabled() && !turnstileToken) {
      setQuoteError("Please complete the verification challenge before submitting.");
      return;
    }
    setSubmittingQuote(true);
    setQuoteError("");

    try {
      await api.submitEnquiry({
        name: quoteForm.name,
        email: quoteForm.email,
        phone: quoteForm.phone,
        location: quoteForm.location,
        carpetArea: quoteForm.carpetArea,
        budget: quoteForm.budget,
        timeline: quoteForm.timeline,
        projectType: quoteForm.scope,
        subject: `Quotation Request - ${project.title}`,
        message: quoteForm.message,
        projectTitle: project.title,
        projectSlug: project.slug,
        _gotcha: quoteForm._gotcha,
        ...(turnstileToken ? { turnstileToken } : {}),
      });

      navigate("/thank-you", {
        state: {
          title: "Quotation Request Submitted",
          message: `Thank you for your interest in ${project.title}. Our estimation team has received your inquiry and will contact you with a preliminary consultation proposal.`,
        },
      });
    } catch (err) {
      setTurnstileToken("");
      setTurnstileResetKey((prev) => prev + 1);
      setQuoteError(
        err.message || "Failed to submit quote request. Please retry or contact our office directly."
      );
    } finally {
      setSubmittingQuote(false);
    }
  };

  return (
    <>
      <SEO
        title={project.title}
        description={project.description}
        ogImage={project.image}
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "CreativeWork",
            name: project.title,
            description: project.description,
            image: project.image,
            locationCreated: project.location || "Mangalore, Karnataka",
            creator: { "@type": "Organization", name: "RCC Infrastructure" },
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${window.location.origin}/` },
              { "@type": "ListItem", position: 2, name: "Projects", item: `${window.location.origin}/projects` },
              { "@type": "ListItem", position: 3, name: project.title },
            ],
          },
        ]}
      />

      <PageHero
        eyebrow={project.category}
        title={project.title}
        description={project.description}
        image={project.bannerImage || undefined}
        breadcrumb={[
          { label: "Home", to: "/" },
          { label: "Projects", to: "/projects" },
          { label: project.title },
        ]}
      />

      {/* Project Overview */}
      <section className="project-details">
        <div className="project-details-container">
          <div className="project-details-main">
            <div className="project-details-inner">
              <p className="eyebrow">Project Overview</p>

              <h2 className="heading">
                Built With Purpose.
                <br />
                <span className="text-red">Made to Last.</span>
              </h2>

              <p className="project-description">{project.description}</p>

              <p className="project-description">
                Every project requires thoughtful planning, effective
                coordination, and attention to detail. Our approach focuses on
                delivering work that aligns with the project's requirements and
                quality expectations.
              </p>

              <div className="project-details-info">
                <div>
                  <span>Nature of Involvement</span>
                  <strong>{project.category}</strong>
                </div>

                <div>
                  <span>Location</span>
                  <strong>{project.location || "Mangalore, Karnataka"}</strong>
                </div>

                <div>
                  <span>Status</span>
                  <strong>{project.status || "Completed"}</strong>
                </div>

                {project.area && (
                  <div>
                    <span>Built-up Area</span>
                    <strong>{project.area}</strong>
                  </div>
                )}

                {project.client && (
                  <div>
                    <span>Client</span>
                    <strong>{project.client}</strong>
                  </div>
                )}
              </div>

              <div className="project-details-cta-group">
                {siteSettings.showQuotationBooking !== false && project.showQuotationButton !== false && (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setQuoteModalOpen(true)}
                  >
                    Request Quotation / Booking
                    <Icon name="arrowUpRight" size={18} />
                  </button>
                )}
                {isHttpUrl(project.mapUrl) && (
                  <a
                    href={project.mapUrl}
                    className="btn btn-outline"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View on Maps
                    <Icon name="arrowUpRight" size={18} />
                  </a>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="project-details-image"
            onClick={() => openLightbox(0)}
            aria-label={`View ${project.title} cover image`}
          >
            <img src={project.image} alt={project.title} />
          </button>
        </div>
      </section>

      {/* Project Gallery & Lightbox */}
      {galleryImages.length > 0 && (
        <section className="section project-gallery-section">
          <Container>
            <div className="project-gallery-header">
              <div>
                <p className="eyebrow">Visual Tour</p>
                <h2 className="heading">
                  Project <span className="text-red">Gallery.</span>
                </h2>
              </div>
            </div>

            <div className="project-gallery-slider">
              {galleryImages.map((imgUrl, idx) => {
                const imageIndex = lightboxImages.indexOf(imgUrl);
                return (
                  <button
                    type="button"
                    className="project-gallery-item"
                    key={imgUrl}
                    onClick={() => openLightbox(imageIndex)}
                    aria-label={`View photo ${idx + 1}`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${project.title} photo ${idx + 1}`}
                      loading="lazy"
                      onError={() => {
                        setUnavailableGalleryImages((images) =>
                          images.includes(imgUrl) ? images : [...images, imgUrl],
                        );
                        if (lightboxImages[lightboxIndex] === imgUrl) {
                          setLightboxOpen(false);
                        }
                      }}
                    />
                    <div className="project-gallery-hover">
                      <Icon name="eye" size={24} />
                      <span>View Photo</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </Container>
        </section>
      )}

      {/* Lightbox Component */}
      <Lightbox
        images={lightboxImages}
        currentIndex={lightboxIndex}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        onNavigate={(newIdx) => setLightboxIndex(newIdx)}
      />

      {/* 3D Building Model Section */}
      {project.showModel3dSection !== false && (project.model3dUrl || project.model3dTemplate) && (() => {
        return (
          <section className="project-model3d-section">
            <div className="project-model3d-viewer-wrap">
              <div className="project-model3d-canvas">
                <Suspense fallback={<div className="project-model3d-loading" role="status">Loading 3D model...</div>}>
                  <Model3DViewer
                    modelUrl={project.model3dUrl || ""}
                    template={project.model3dTemplate || ""}
                    fallbackImageUrl={project.image || ""}
                    projectTitle={project.title}
                  />
                </Suspense>
              </div>
            </div>
          </section>
        );
      })()}

      {/* Quotation Request Modal */}
      {quoteModalOpen && project.showQuotationButton !== false && (
        <div
          className="modal-backdrop"
          onClick={() => setQuoteModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <span className="eyebrow text-red">Quotation & Booking</span>
                <h3>Request Quote for {project.title}</h3>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setQuoteModalOpen(false)}
                aria-label="Close modal"
              >
                <Icon name="x" size={20} />
              </button>
            </div>

            {quoteError && (
              <div
                style={{
                  margin: "12px 0 16px",
                  padding: "12px 14px",
                  borderRadius: "6px",
                  backgroundColor: "rgba(220, 38, 38, 0.08)",
                  border: "1px solid #dc2626",
                  color: "#dc2626",
                  fontSize: "13px",
                }}
              >
                <p style={{ margin: "0 0 6px", fontWeight: "600" }}>{quoteError}</p>
                <p style={{ margin: 0, fontSize: "12px" }}>
                  Or reach us directly at{" "}
                  {siteSettings.phone && <a href={`tel:${siteSettings.phone.replace(/[^0-9+]/g, "")}`} style={{ textDecoration: "underline", color: "#b91c1c" }}>
                    {siteSettings.phone}
                  </a>}
                  {siteSettings.phone && siteSettings.socialLinks?.whatsapp && " / "}
                  {siteSettings.socialLinks?.whatsapp && <a
                    href={siteSettings.socialLinks.whatsapp}
                    target="_blank"
                    rel="noreferrer"
                    style={{ textDecoration: "underline", color: "#16a34a", fontWeight: "600" }}
                  >
                    WhatsApp
                  </a>}
                  {!siteSettings.phone && !siteSettings.socialLinks?.whatsapp && "Please retry submitting your request."}
                </p>
              </div>
            )}

            <form onSubmit={handleQuoteSubmit} className="modal-form">
              {/* Honeypot */}
              <div style={{ display: "none" }} aria-hidden="true">
                <input
                  type="text"
                  name="_gotcha"
                  tabIndex="-1"
                  autoComplete="off"
                  value={quoteForm._gotcha}
                  onChange={handleQuoteChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="quote-name">Your Full Name *</label>
                <input
                  id="quote-name"
                  type="text"
                  name="name"
                  value={quoteForm.name}
                  onChange={handleQuoteChange}
                  placeholder="e.g. John Doe"
                  required
                />
              </div>

              <div className="modal-form-row">
                <div className="form-group">
                  <label htmlFor="quote-email">Email Address *</label>
                  <input
                    id="quote-email"
                    type="email"
                    name="email"
                    value={quoteForm.email}
                    onChange={handleQuoteChange}
                    placeholder="you@example.com"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="quote-phone">Phone Number *</label>
                  <input
                    id="quote-phone"
                    type="tel"
                    name="phone"
                    value={quoteForm.phone}
                    onChange={handleQuoteChange}
                    placeholder="Your phone number"
                    required
                  />
                </div>
              </div>

              <div className="modal-form-row">
                <div className="form-group">
                  <label htmlFor="quote-location">Project Location</label>
                  <input
                    id="quote-location"
                    type="text"
                    name="location"
                    value={quoteForm.location}
                    onChange={handleQuoteChange}
                    placeholder="e.g. Mangaluru, Udupi"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="quote-carpet">Approx. Area (Sq.Ft)</label>
                  <input
                    id="quote-carpet"
                    type="text"
                    name="carpetArea"
                    value={quoteForm.carpetArea}
                    onChange={handleQuoteChange}
                    placeholder="e.g. 2,400 sq.ft"
                  />
                </div>
              </div>

              <div className="modal-form-row">
                <div className="form-group">
                  <label htmlFor="quote-scope">Project Scope</label>
                  <select
                    id="quote-scope"
                    name="scope"
                    value={quoteForm.scope}
                    onChange={handleQuoteChange}
                  >
                    <option value="Full Construction">Full Construction & Turnkey</option>
                    <option value="Structural Civil Works">Structural & Civil Works</option>
                    <option value="Renovation & Remodelling">Renovation & Remodelling</option>
                    <option value="Consultation & Planning">Design & Consultation</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="quote-budget">Estimated Budget</label>
                  <select
                    id="quote-budget"
                    name="budget"
                    value={quoteForm.budget}
                    onChange={handleQuoteChange}
                  >
                    <option value="">Select budget range...</option>
                    <option value="Under ₹25 Lakhs">Under ₹25 Lakhs</option>
                    <option value="₹25 - ₹50 Lakhs">₹25 - ₹50 Lakhs</option>
                    <option value="₹50 Lakhs - ₹1 Crore">₹50 Lakhs - ₹1 Crore</option>
                    <option value="₹1 - ₹3 Crores">₹1 - ₹3 Crores</option>
                    <option value="Above ₹3 Crores">Above ₹3 Crores</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="quote-message">Project Notes / Requirements *</label>
                <textarea
                  id="quote-message"
                  name="message"
                  rows="4"
                  value={quoteForm.message}
                  onChange={handleQuoteChange}
                  placeholder="Tell us about your project location, approximate plot/carpet area, and anticipated schedule..."
                  required
                />
              </div>

              <TurnstileWidget
                onVerify={setTurnstileToken}
                onExpire={() => setTurnstileToken("")}
                resetKey={turnstileResetKey}
              />

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setQuoteModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn"
                  disabled={submittingQuote}
                >
                  {submittingQuote ? "Submitting..." : "Submit Quote Request"}
                  <Icon name="arrowUpRight" size={18} />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Related Projects */}
      {relatedProjects.length > 0 && (
        <section className="section project-details-related">
          <Container>
            <div className="project-details-related-header">
              <div>
                <p className="eyebrow">Discover More</p>
                <h2 className="heading">
                  Related <span className="text-red">Projects.</span>
                </h2>
              </div>

              <Link to="/projects" className="project-details-view-all">
                View All Projects
                <Icon name="arrowRight" size={18} />
              </Link>
            </div>

            <div className="projects-grid">
              {relatedProjects.map((item) => (
                <article className="project-card" key={item.id || item.slug}>
                  <Link
                    to={`/projects/${item.slug}`}
                    className="project-card-image"
                  >
                    <img src={item.image} alt={item.title} loading="lazy" />
                  </Link>

                  <div className="project-card-content">
                    <h3>
                      <Link to={`/projects/${item.slug}`}>{item.title}</Link>
                    </h3>
                    <p>{item.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </Container>
        </section>
      )}

      <ContactCTA />
    </>
  );
}
