import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../../services/api";
import Icon from "../../components/common/Icon";
import HowToUse from "../components/HowToUse";
import Button from "../components/ui/Button";

const INITIAL_SETTINGS = {
  siteName: "RCC Infrastructure",
  tagline: "Quality Construction & Development",
  logo: "/images/logo.webp",
  favicon: "/images/logo.webp",
  phone: "",
  secondaryPhone: "",
  email: "",
  address: "Mangaluru, Karnataka, India",
  mapEmbedUrl: "",
  showLocationMap: true,
  showQuotationBooking: true,
  socialLinks: { facebook: "", instagram: "", linkedin: "", whatsapp: "" },
  defaultSeo: {
    metaTitle: "RCC Infrastructure | Quality Construction & Development",
    metaDescription: "RCC Infrastructure delivers dependable construction and development solutions in Mangalore, Karnataka.",
    ogImage: "/images/impact.webp",
  },
};

const TABS = [
  { id: "company", label: "Company & Contact", icon: "fa-building" },
  { id: "branding", label: "Branding", icon: "fa-image" },
  { id: "social", label: "Social Media", icon: "fa-share-nodes" },
  { id: "seo", label: "SEO", icon: "fa-magnifying-glass-chart" },
];

export default function SiteSettings() {
  const [settings, setSettings] = useState(INITIAL_SETTINGS);
  const [activeTab, setActiveTab] = useState("company");
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [uploadingField, setUploadingField] = useState("");
  const [alert, setAlert] = useState({ type: "", text: "" });

  useEffect(() => {
    if (searchParams.get("tab") === "seo") setActiveTab("seo");
  }, [searchParams]);

  useEffect(() => {
    async function load() {
      try {
        const res = await api.adminGetSettings();
        if (res?.data) {
          setSettings((current) => ({
            ...current,
            ...res.data,
            socialLinks: { ...current.socialLinks, ...res.data.socialLinks },
            defaultSeo: { ...current.defaultSeo, ...res.data.defaultSeo },
          }));
        }
      } catch (err) {
        setAlert({ type: "error", text: err.message || "Unable to load website settings." });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const selectTab = (tab) => {
    setActiveTab(tab);
    const next = new URLSearchParams(searchParams);
    if (tab === "seo") next.set("tab", "seo");
    else next.delete("tab");
    setSearchParams(next, { replace: true });
  };

  const setField = (field, value) => {
    setSettings((current) => ({ ...current, [field]: value }));
  };

  const setNestedField = (group, field, value) => {
    setSettings((current) => ({
      ...current,
      [group]: { ...current[group], [field]: value },
    }));
  };

  const handleAssetUpload = async (field, file) => {
    if (!file) return;
    setUploadingField(field);
    setAlert({ type: "", text: "" });
    try {
      const res = await api.adminUploadMedia(file, { title: file.name });
      if (!res?.data?.url) throw new Error("Upload did not return an image URL.");
      setField(field, res.data.url);
      setAlert({ type: "success", text: `${field === "logo" ? "Company logo" : "Favicon"} uploaded. Save settings to publish the change.` });
    } catch (err) {
      setAlert({ type: "error", text: err.message || "Failed to upload branding image." });
    } finally {
      setUploadingField("");
    }
  };

  const handleSeoImageUpload = async (file) => {
    if (!file) return;
    setUploadingField("seoImage");
    setAlert({ type: "", text: "" });
    try {
      const res = await api.adminUploadMedia(file, { title: file.name });
      if (!res?.data?.url) throw new Error("Upload did not return an image URL.");
      setNestedField("defaultSeo", "ogImage", res.data.url);
      setAlert({ type: "success", text: "Social preview image uploaded. Save settings to publish the change." });
    } catch (err) {
      setAlert({ type: "error", text: err.message || "Failed to upload social preview image." });
    } finally {
      setUploadingField("");
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSavingSettings(true);
    setAlert({ type: "", text: "" });
    try {
      await api.adminUpdateSettings(settings);
      setAlert({ type: "success", text: "Website settings saved successfully." });
    } catch (err) {
      setAlert({ type: "error", text: err.message || "Failed to save website settings." });
    } finally {
      setSavingSettings(false);
    }
  };

  if (loading) {
    return <div className="admin-loading-state" role="status">Loading website settings…</div>;
  }

  return (
    <div className="admin-page-container">
      <HowToUse
        title="Manage Website Settings"
        tips={[
          "Update company-wide contact details and social profiles here.",
          "Upload a logo or favicon, or reuse an existing image URL.",
          "Company story text is edited under Pages & Content; section copy is edited under Homepage.",
        ]}
      />
      {alert.text && (
        <div className={`admin-toast-banner ${alert.type === "error" ? "error" : "success"}`} role={alert.type === "error" ? "alert" : "status"}>
          {alert.text}
        </div>
      )}

      <div className="admin-settings-tabs" role="tablist" aria-label="Website settings sections">
        {TABS.map((tab) => (
          <button
            type="button"
            role="tab"
            id={`settings-tab-${tab.id}`}
            aria-selected={activeTab === tab.id}
            aria-controls={`settings-panel-${tab.id}`}
            key={tab.id}
            className={activeTab === tab.id ? "active" : ""}
            onClick={() => selectTab(tab.id)}
          >
            <i className={`fa-solid ${tab.icon}`} aria-hidden="true" />
            {tab.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSave}>
        {activeTab === "company" && (
          <section className="admin-card" role="tabpanel" id="settings-panel-company" aria-labelledby="settings-tab-company">
            <div className="admin-card-header">
              <div><h3>Company Information & Contact</h3><p>Details used across the website footer and contact page.</p></div>
            </div>
            <div className="admin-card-body">
              <div className="admin-grid-2-col">
                <div className="admin-form-group">
                  <label htmlFor="settings-site-name">Company name</label>
                  <input id="settings-site-name" value={settings.siteName || ""} onChange={(event) => setField("siteName", event.target.value)} />
                </div>
                <div className="admin-form-group">
                  <label htmlFor="settings-tagline">Short description / tagline</label>
                  <input id="settings-tagline" value={settings.tagline || ""} onChange={(event) => setField("tagline", event.target.value)} />
                </div>
                <div className="admin-form-group">
                  <label htmlFor="settings-phone">Primary phone number</label>
                  <input id="settings-phone" type="tel" value={settings.phone || ""} onChange={(event) => setField("phone", event.target.value)} />
                </div>
                <div className="admin-form-group">
                  <label htmlFor="settings-secondary-phone">Secondary phone number</label>
                  <input id="settings-secondary-phone" type="tel" value={settings.secondaryPhone || ""} onChange={(event) => setField("secondaryPhone", event.target.value)} placeholder="Optional secondary contact number" />
                </div>
                <div className="admin-form-group">
                  <label htmlFor="settings-email">Contact email</label>
                  <input id="settings-email" type="email" value={settings.email || ""} onChange={(event) => setField("email", event.target.value)} />
                </div>
              </div>
              <div className="admin-form-group">
                <label htmlFor="settings-address">Office address</label>
                <textarea id="settings-address" rows="2" value={settings.address || ""} onChange={(event) => setField("address", event.target.value)} />
              </div>
              <div className="admin-form-group">
                <label htmlFor="settings-map">Map embed URL</label>
                <input id="settings-map" type="url" value={settings.mapEmbedUrl || ""} onChange={(event) => setField("mapEmbedUrl", event.target.value)} placeholder="https://www.google.com/maps/embed?..." />
              </div>
              <label className="admin-toggle-label">
                <input type="checkbox" checked={settings.showLocationMap !== false} onChange={(event) => setField("showLocationMap", event.target.checked)} />
                <span>Show the location map on the Contact page</span>
              </label>
              <label className="admin-toggle-label">
                <input type="checkbox" checked={settings.showQuotationBooking !== false} onChange={(event) => setField("showQuotationBooking", event.target.checked)} />
                <span>Show Request Quotation / Booking button on project pages</span>
              </label>
              <p className="admin-settings-note">
                Full company story is managed in <Link to="/admin/about-content">Pages &amp; Content</Link>. The current settings data does not include an established year or alternate phone.
              </p>
            </div>
          </section>
        )}

        {activeTab === "branding" && (
          <section className="admin-card" role="tabpanel" id="settings-panel-branding" aria-labelledby="settings-tab-branding">
            <div className="admin-card-header">
              <div><h3>Branding Assets</h3><p>Choose the primary logo and browser tab icon used by the website.</p></div>
            </div>
            <div className="admin-card-body admin-branding-grid">
              {[
                { field: "logo", label: "Primary company logo", accept: "image/png,image/jpeg,image/webp,image/avif" },
                { field: "favicon", label: "Favicon", accept: "image/png,image/jpeg,image/webp,image/avif" },
              ].map(({ field, label, accept }) => (
                <div className="admin-branding-asset" key={field}>
                  <h4>{label}</h4>
                  <div className={`admin-branding-preview ${field === "favicon" ? "favicon" : ""}`}>
                    {settings[field] ? <img src={settings[field]} alt={`${label} preview`} /> : <span>No image selected</span>}
                  </div>
                  <div className="admin-form-group">
                    <label htmlFor={`settings-${field}-url`}>Image URL</label>
                    <input id={`settings-${field}-url`} value={settings[field] || ""} onChange={(event) => setField(field, event.target.value)} />
                  </div>
                  <label className="admin-btn-secondary admin-settings-upload">
                    <i className="fa-solid fa-cloud-arrow-up" aria-hidden="true" />
                    {uploadingField === field ? "Uploading…" : "Upload image"}
                    <input
                      type="file"
                      accept={accept}
                      hidden
                      disabled={Boolean(uploadingField)}
                      onChange={(event) => {
                        handleAssetUpload(field, event.target.files?.[0]);
                        event.target.value = "";
                      }}
                    />
                  </label>
                </div>
              ))}
              <p className="admin-settings-note">Uploaded assets are stored using the existing media library storage. Save settings after selecting an asset.</p>
            </div>
          </section>
        )}

        {activeTab === "social" && (
          <section className="admin-card" role="tabpanel" id="settings-panel-social" aria-labelledby="settings-tab-social">
            <div className="admin-card-header">
              <div><h3>Social Media Links</h3><p>Enter the company profiles shown on the public website.</p></div>
            </div>
            <div className="admin-card-body">
              <div className="admin-grid-2-col">
                {[
                  ["facebook", "Facebook page URL"],
                  ["instagram", "Instagram profile URL"],
                  ["linkedin", "LinkedIn page URL"],
                  ["whatsapp", "WhatsApp number or link"],
                ].map(([field, label]) => (
                  <div className="admin-form-group" key={field}>
                    <label htmlFor={`social-${field}`}>{label}</label>
                    <input
                      id={`social-${field}`}
                      type={field === "whatsapp" ? "text" : "url"}
                      value={settings.socialLinks?.[field] || ""}
                      onChange={(event) => setNestedField("socialLinks", field, event.target.value)}
                    />
                  </div>
                ))}
              </div>
              <p className="admin-settings-note">Only Facebook, Instagram, LinkedIn and WhatsApp links are supported by the current website settings.</p>
            </div>
          </section>
        )}

        {activeTab === "seo" && (
          <section className="admin-card" role="tabpanel" id="settings-panel-seo" aria-labelledby="settings-tab-seo">
            <div className="admin-card-header">
              <div><h3>Default Search & Social Preview</h3><p>Fallback metadata for public pages that do not have page-specific SEO.</p></div>
            </div>
            <div className="admin-card-body">
              <div className="admin-form-group">
                <label htmlFor="seo-title">Default meta title</label>
                <input id="seo-title" maxLength={70} value={settings.defaultSeo?.metaTitle || ""} onChange={(event) => setNestedField("defaultSeo", "metaTitle", event.target.value)} />
                <div className="admin-input-hint">Keep titles concise and descriptive (up to 70 characters).</div>
              </div>
              <div className="admin-form-group">
                <label htmlFor="seo-description">Default meta description</label>
                <textarea id="seo-description" rows="4" maxLength={320} value={settings.defaultSeo?.metaDescription || ""} onChange={(event) => setNestedField("defaultSeo", "metaDescription", event.target.value)} />
                <div className="admin-input-hint">Summarize the company clearly (up to 320 characters).</div>
              </div>
              <div className="admin-form-group">
                <label htmlFor="seo-image">Social sharing image URL</label>
                <input id="seo-image" value={settings.defaultSeo?.ogImage || ""} onChange={(event) => setNestedField("defaultSeo", "ogImage", event.target.value)} />
              </div>
              <label className="admin-btn-secondary admin-settings-upload">
                <i className="fa-solid fa-cloud-arrow-up" aria-hidden="true" />
                {uploadingField === "seoImage" ? "Uploading…" : "Upload social sharing image"}
                <input type="file" accept="image/png,image/jpeg,image/webp,image/avif" hidden disabled={Boolean(uploadingField)} onChange={(event) => { handleSeoImageUpload(event.target.files?.[0]); event.target.value = ""; }} />
              </label>
              {settings.defaultSeo?.ogImage && (
                <div className="admin-seo-image-preview"><img src={settings.defaultSeo.ogImage} alt="Social preview image" /></div>
              )}
            </div>
          </section>
        )}

        <div className="admin-sticky-actions">
          <Link to="/admin/change-password" className="admin-btn-outline">
            <i className="fa-solid fa-shield-halved" aria-hidden="true" /> Security
          </Link>
          <Button type="submit" disabled={savingSettings || Boolean(uploadingField)}>
            <i className="fa-solid fa-floppy-disk" aria-hidden="true" />
            {savingSettings ? "Saving…" : "Save Website Settings"}
          </Button>
        </div>
      </form>

      {activeTab === "company" && (
        <section className="admin-card admin-settings-legal">
          <div className="admin-card-header"><div><h3>Public Legal Pages</h3><p>Open the published policy pages to review them.</p></div></div>
          <div className="admin-card-body admin-settings-legal-links">
            <a href="/privacy-policy" target="_blank" rel="noreferrer">Privacy Policy <Icon name="arrowUpRight" size={14} /></a>
            <a href="/terms-and-conditions" target="_blank" rel="noreferrer">Terms &amp; Conditions <Icon name="arrowUpRight" size={14} /></a>
          </div>
        </section>
      )}
    </div>
  );
}
