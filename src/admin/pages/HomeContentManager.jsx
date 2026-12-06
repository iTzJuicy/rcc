import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import HowToUse from "../components/HowToUse";
import CharCounter from "../components/CharCounter";
import PageSettingsEditor from "../components/PageSettingsEditor";
import api from "../../services/api";

export default function HomeContentManager() {
  const location = useLocation();
  const [form, setForm] = useState({
    heroHeading: "",
    heroDescription: "",
    heroButtonText: "",
    aboutTitle: "",
    aboutDescription: "",
    servicesEyebrow: "",
    servicesTitle: "",
    servicesDescription: "",
    featuredProjectsEyebrow: "",
    featuredProjectsTitle: "",
    featuredProjectsDescription: "",
    whyChooseEyebrow: "",
    whyChooseTitle: "",
    whyChooseDescription: "",
    whyChooseButtonText: "",
    processEyebrow: "",
    processTitle: "",
    processDescription: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [contactCta, setContactCta] = useState({ title: "", description: "" });
  const [contactSettingsLoaded, setContactSettingsLoaded] = useState(false);
  const [savingContactCta, setSavingContactCta] = useState(false);
  const [toast, setToast] = useState({ type: "", message: "" });

  useEffect(() => {
    if (loading || !location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    if (target) {
      window.requestAnimationFrame(() => target.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
  }, [loading, location.hash]);

  useEffect(() => {
    async function load() {
      const [homeResult, settingsResult] = await Promise.allSettled([
        api.get("/public/content/home"),
        api.adminGetSettings(),
      ]);
      if (homeResult.status === "fulfilled" && homeResult.value?.data) {
        const { data } = homeResult.value;
          setForm({
            heroHeading: data.heroHeading || "",
            heroDescription: data.heroDescription || "",
            heroButtonText: data.heroButtonText || "",
            aboutTitle: data.aboutTitle || "",
            aboutDescription: data.aboutDescription || "",
            servicesEyebrow: data.servicesEyebrow || "",
            servicesTitle: data.servicesTitle || "",
            servicesDescription: data.servicesDescription || "",
            featuredProjectsEyebrow: data.featuredProjectsEyebrow || "",
            featuredProjectsTitle: data.featuredProjectsTitle || "",
            featuredProjectsDescription: data.featuredProjectsDescription || "",
            whyChooseEyebrow: data.whyChooseEyebrow || "",
            whyChooseTitle: data.whyChooseTitle || "",
            whyChooseDescription: data.whyChooseDescription || "",
            whyChooseButtonText: data.whyChooseButtonText || "",
            processEyebrow: data.processEyebrow || "",
            processTitle: data.processTitle || "",
            processDescription: data.processDescription || "",
          });
      }
      if (homeResult.status === "rejected") {
        setToast({ type: "error", message: homeResult.reason?.message || "Failed to load Home content." });
      }
      if (settingsResult.status === "fulfilled" && settingsResult.value?.data) {
        setContactCta({
          title: settingsResult.value.data.contactCtaTitle || "",
          description: settingsResult.value.data.contactCtaDescription || "",
        });
        setContactSettingsLoaded(true);
      } else {
        setToast({
          type: "error",
          message: settingsResult.status === "rejected"
            ? settingsResult.reason?.message || "Failed to load Contact call-to-action settings."
            : "Contact call-to-action settings were not returned.",
        });
      }
      setLoading(false);
    }
    load();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setToast({ type: "", message: "" });

    try {
      const res = await api.put("/admin/content/home", form);
      if (res?.success) {
        setToast({ type: "success", message: "Home page content saved successfully!" });
      } else {
        setToast({ type: "error", message: res?.message || "Failed to save content" });
      }
    } catch (err) {
      setToast({ type: "error", message: err.message || "Failed to save content" });
    } finally {
      setSaving(false);
    }
  };

  const handleContactCtaSubmit = async (event) => {
    event.preventDefault();
    setSavingContactCta(true);
    setToast({ type: "", message: "" });
    try {
      await api.adminUpdateSettings({
        contactCtaTitle: contactCta.title,
        contactCtaDescription: contactCta.description,
      });
      setToast({ type: "success", message: "Homepage contact call-to-action saved successfully." });
    } catch (err) {
      setToast({ type: "error", message: err.message || "Failed to save contact call-to-action." });
    } finally {
      setSavingContactCta(false);
    }
  };

  if (loading) {
    return <div className="admin-loading-state">Loading Home Page Content...</div>;
  }

  return (
    <div className="admin-page-container">
      <HowToUse
        title="How to edit Home Page content"
        tips={[
          "Keep headings concise so they remain readable on mobile screens.",
          "Use the character counters to keep hero and About text within the recommended limits.",
          "Save each section to publish its changes on the public home page.",
          "Homepage search and sharing details are available at the bottom of this page.",
        ]}
      />
      {toast.message && (
        <div className={`admin-toast-banner ${toast.type}`}>
          <i className={`fa-solid ${toast.type === "success" ? "fa-circle-check" : "fa-triangle-exclamation"}`} />
          <span>{toast.message}</span>
        </div>
      )}
      <a className="admin-page-settings-jump" href="#home-page-settings">
        <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
        <span>Homepage search and sharing settings</span>
        <i className="fa-solid fa-arrow-down" aria-hidden="true" />
      </a>

      <section className="admin-homepage-section-manager" aria-labelledby="homepage-sections-title">
        <div className="admin-homepage-section-manager-heading">
          <div>
            <h2 id="homepage-sections-title">Homepage sections</h2>
            <p>Edit homepage copy here, or open the existing record manager for dynamic content.</p>
          </div>
          <span className="admin-homepage-order-note">Display sequence follows the live website layout</span>
        </div>
        <div className="admin-homepage-sections-grid">
          <article className="admin-homepage-section-card">
            <div className="admin-homepage-section-icon"><i className="fa-solid fa-panorama" aria-hidden="true" /></div>
            <div><h3>Hero Section</h3><p>Main homepage headline, supporting text and button.</p></div>
            <a href="#homepage-hero-copy" className="admin-homepage-section-action">Edit copy</a>
          </article>
          <article className="admin-homepage-section-card" id="homepage-statistics">
            <div className="admin-homepage-section-icon"><i className="fa-solid fa-chart-column" aria-hidden="true" /></div>
            <div><h3>Statistics &amp; Achievements</h3><p>Manage the figures displayed on the homepage.</p></div>
            <Link to="/admin/stats" className="admin-homepage-section-action">Manage statistics</Link>
          </article>
          <article className="admin-homepage-section-card" id="homepage-featured-projects">
            <div className="admin-homepage-section-icon"><i className="fa-solid fa-building" aria-hidden="true" /></div>
            <div><h3>Featured Projects</h3><p>Edit the intro copy here; choose featured projects in each project record.</p></div>
            <Link to="/admin/projects" className="admin-homepage-section-action">Manage projects</Link>
          </article>
          <article className="admin-homepage-section-card" id="homepage-services-section">
            <div className="admin-homepage-section-icon"><i className="fa-solid fa-helmet-safety" aria-hidden="true" /></div>
            <div><h3>Services Section</h3><p>Edit the intro copy here; manage services and homepage visibility separately.</p></div>
            <Link to="/admin/services" className="admin-homepage-section-action">Manage services</Link>
          </article>
          <article className="admin-homepage-section-card" id="homepage-testimonials">
            <div className="admin-homepage-section-icon"><i className="fa-solid fa-comment-dots" aria-hidden="true" /></div>
            <div><h3>Testimonials</h3><p>Approved reviews and their display order are managed in the testimonial list.</p></div>
            <Link to="/admin/testimonials" className="admin-homepage-section-action">Manage testimonials</Link>
          </article>
          <article className="admin-homepage-section-card">
            <div className="admin-homepage-section-icon"><i className="fa-solid fa-list-check" aria-hidden="true" /></div>
            <div><h3>About, Why Choose Us &amp; Process</h3><p>Edit the supporting homepage text and page content.</p></div>
            <a href="#homepage-supporting-copy" className="admin-homepage-section-action">Edit supporting copy</a>
          </article>
          <article className="admin-homepage-section-card">
            <div className="admin-homepage-section-icon"><i className="fa-solid fa-phone-volume" aria-hidden="true" /></div>
            <div><h3>Contact Call-to-Action</h3><p>Update the contact prompt shown on the homepage.</p></div>
            <a href="#homepage-contact-cta" className="admin-homepage-section-action">Edit contact prompt</a>
          </article>
        </div>
        <p className="admin-homepage-order-note">
          Homepage section order is currently defined by the site layout. Section-wide enable/disable and drag reordering are not available in the existing content system.
        </p>
      </section>

      <form onSubmit={handleSubmit}>
        {/* HERO SECTION CARD */}
        <div className="admin-card" id="homepage-hero-copy">
          <div className="admin-card-header">
            <div>
              <h3>Hero Banner Section</h3>
              <p className="admin-card-subtitle">
                The first thing visitors see at the very top of the home page.
              </p>
            </div>
          </div>

          <div className="admin-card-body">
            <div className="admin-form-group">
              <label htmlFor="heroHeading">
                Hero Heading <span className="admin-required">*</span>
              </label>
              <input
                id="heroHeading"
                name="heroHeading"
                type="text"
                value={form.heroHeading}
                onChange={handleChange}
                maxLength={55}
                required
              />
              <CharCounter current={form.heroHeading.length} max={55} />
            </div>

            <div className="admin-form-group">
              <label htmlFor="heroDescription">
                Hero Description <span className="admin-required">*</span>
              </label>
              <textarea
                id="heroDescription"
                name="heroDescription"
                rows={3}
                value={form.heroDescription}
                onChange={handleChange}
                maxLength={160}
                required
              />
              <CharCounter current={form.heroDescription.length} max={160} />
            </div>

            <div className="admin-form-group">
              <label htmlFor="heroButtonText">
                Hero Button Text <span className="admin-required">*</span>
              </label>
              <input
                id="heroButtonText"
                name="heroButtonText"
                type="text"
                value={form.heroButtonText}
                onChange={handleChange}
                maxLength={22}
                required
              />
              <CharCounter current={form.heroButtonText.length} max={22} />
            </div>
          </div>
        </div>

        {/* ABOUT US PREVIEW CARD */}
        <div className="admin-card" id="homepage-supporting-copy">
          <div className="admin-card-header">
            <div>
              <h3>Home "About Us" Section</h3>
              <p className="admin-card-subtitle">
                Brief introductory section on the home page linking to the full About page.
              </p>
            </div>
          </div>

          <div className="admin-card-body">
            <div className="admin-form-group">
              <label htmlFor="aboutTitle">
                Section Title <span className="admin-required">*</span>
              </label>
              <input
                id="aboutTitle"
                name="aboutTitle"
                type="text"
                value={form.aboutTitle}
                onChange={handleChange}
                maxLength={45}
                required
              />
              <CharCounter current={form.aboutTitle.length} max={45} />
            </div>

            <div className="admin-form-group">
              <label htmlFor="aboutDescription">
                Section Description <span className="admin-required">*</span>
              </label>
              <textarea
                id="aboutDescription"
                name="aboutDescription"
                rows={4}
                value={form.aboutDescription}
                onChange={handleChange}
                maxLength={300}
                required
              />
              <CharCounter current={form.aboutDescription.length} max={300} />
            </div>
          </div>
        </div>

        {/* SERVICES & FEATURED PROJECTS HEADINGS */}
        <div className="admin-card" id="homepage-service-project-copy">
          <div className="admin-card-header">
            <div>
              <h3>Services & Featured Projects Intro</h3>
              <p className="admin-card-subtitle">
                Section headings and summaries shown beside your Services and Featured Projects sliders.
              </p>
            </div>
          </div>
          <div className="admin-card-body">
            <div className="admin-grid-2-col">
              <div className="admin-form-group">
                <label htmlFor="servicesEyebrow">Services Eyebrow</label>
                <input id="servicesEyebrow" name="servicesEyebrow" type="text" value={form.servicesEyebrow} onChange={handleChange} maxLength={40} />
              </div>
              <div className="admin-form-group">
                <label htmlFor="featuredProjectsEyebrow">Featured Projects Eyebrow</label>
                <input id="featuredProjectsEyebrow" name="featuredProjectsEyebrow" type="text" value={form.featuredProjectsEyebrow} onChange={handleChange} maxLength={40} />
              </div>
            </div>
            <div className="admin-grid-2-col">
              <div className="admin-form-group">
                <label htmlFor="servicesTitle">Services Heading</label>
                <textarea id="servicesTitle" name="servicesTitle" rows={3} value={form.servicesTitle} onChange={handleChange} maxLength={80} />
              </div>
              <div className="admin-form-group">
                <label htmlFor="featuredProjectsTitle">Featured Projects Heading</label>
                <textarea id="featuredProjectsTitle" name="featuredProjectsTitle" rows={3} value={form.featuredProjectsTitle} onChange={handleChange} maxLength={80} />
              </div>
            </div>
            <div className="admin-grid-2-col">
              <div className="admin-form-group">
                <label htmlFor="servicesDescription">Services Description</label>
                <textarea id="servicesDescription" name="servicesDescription" rows={3} value={form.servicesDescription} onChange={handleChange} maxLength={240} />
              </div>
              <div className="admin-form-group">
                <label htmlFor="featuredProjectsDescription">Featured Projects Description</label>
                <textarea id="featuredProjectsDescription" name="featuredProjectsDescription" rows={3} value={form.featuredProjectsDescription} onChange={handleChange} maxLength={240} />
              </div>
            </div>
          </div>
        </div>

        {/* WHY CHOOSE RCC & PROCESS PREVIEW */}
        <div className="admin-card" id="homepage-process-copy">
          <div className="admin-card-header">
            <div>
              <h3>Why Choose RCC & Process Sections</h3>
              <p className="admin-card-subtitle">
                Customize the Why Choose RCC and Process Preview headings on the home page.
              </p>
            </div>
          </div>
          <div className="admin-card-body">
            <div className="admin-grid-2-col">
              <div className="admin-form-group">
                <label htmlFor="whyChooseEyebrow">Why Choose Eyebrow</label>
                <input id="whyChooseEyebrow" name="whyChooseEyebrow" type="text" value={form.whyChooseEyebrow} onChange={handleChange} maxLength={40} />
              </div>
              <div className="admin-form-group">
                <label htmlFor="whyChooseButtonText">Why Choose Button Text</label>
                <input id="whyChooseButtonText" name="whyChooseButtonText" type="text" value={form.whyChooseButtonText} onChange={handleChange} maxLength={25} />
              </div>
            </div>
            <div className="admin-grid-2-col">
              <div className="admin-form-group">
                <label htmlFor="whyChooseTitle">Why Choose Heading</label>
                <textarea id="whyChooseTitle" name="whyChooseTitle" rows={3} value={form.whyChooseTitle} onChange={handleChange} maxLength={80} />
              </div>
              <div className="admin-form-group">
                <label htmlFor="whyChooseDescription">Why Choose Description</label>
                <textarea id="whyChooseDescription" name="whyChooseDescription" rows={3} value={form.whyChooseDescription} onChange={handleChange} maxLength={240} />
              </div>
            </div>
            <div className="admin-grid-2-col">
              <div className="admin-form-group">
                <label htmlFor="processEyebrow">Process Eyebrow</label>
                <input id="processEyebrow" name="processEyebrow" type="text" value={form.processEyebrow} onChange={handleChange} maxLength={40} />
              </div>
              <div className="admin-form-group">
                <label htmlFor="processTitle">Process Heading</label>
                <textarea id="processTitle" name="processTitle" rows={2} value={form.processTitle} onChange={handleChange} maxLength={80} />
              </div>
            </div>
            <div className="admin-form-group">
              <label htmlFor="processDescription">Process Description</label>
              <textarea id="processDescription" name="processDescription" rows={2} value={form.processDescription} onChange={handleChange} maxLength={240} />
            </div>
          </div>
        </div>

        {/* STICKY BOTTOM ACTIONS */}
        <div className="admin-sticky-actions">
          <button
            type="submit"
            className="admin-btn-primary"
            disabled={saving}
          >
            <i className="fa-solid fa-floppy-disk" />
            <span>{saving ? "Saving Changes..." : "Save Changes"}</span>
          </button>
        </div>
      </form>

      <section className="admin-card" id="homepage-contact-cta">
        <div className="admin-card-header">
          <div>
            <h3>Contact Call-to-Action</h3>
            <p className="admin-card-subtitle">Text displayed in the homepage contact prompt.</p>
          </div>
        </div>
        <div className="admin-card-body">
          <form onSubmit={handleContactCtaSubmit}>
            <div className="admin-form-group">
              <label htmlFor="contactCtaTitle">Section heading</label>
              <input
                id="contactCtaTitle"
                maxLength={100}
                value={contactCta.title}
                onChange={(event) => setContactCta((current) => ({ ...current, title: event.target.value }))}
                required
              />
            </div>
            <div className="admin-form-group">
              <label htmlFor="contactCtaDescription">Supporting text</label>
              <textarea
                id="contactCtaDescription"
                rows={3}
                maxLength={320}
                value={contactCta.description}
                onChange={(event) => setContactCta((current) => ({ ...current, description: event.target.value }))}
                required
              />
            </div>
            <button type="submit" className="admin-btn-primary" disabled={savingContactCta || !contactSettingsLoaded}>
              <i className="fa-solid fa-floppy-disk" aria-hidden="true" />
              <span>{savingContactCta ? "Saving…" : "Save Contact Section"}</span>
            </button>
            {!contactSettingsLoaded && <p className="admin-input-hint" role="alert">Contact settings could not be loaded. Reload the page before editing so existing values are not overwritten.</p>}
          </form>
        </div>
      </section>
      <PageSettingsEditor pageKey="home" pageLabel="Homepage" bannerKey={null} />
    </div>
  );
}
