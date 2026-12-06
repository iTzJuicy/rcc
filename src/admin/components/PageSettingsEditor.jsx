import { useEffect, useState } from "react";
import api from "../../services/api";
import { CONTENT_FALLBACKS, updateCachedSiteContent } from "../../hooks/useSiteContent";

export default function PageSettingsEditor({ pageKey, pageLabel, bannerKey = pageKey }) {
  const pageName = pageLabel.replace(/ page$/i, "");
  const [seoSettings, setSeoSettings] = useState(CONTENT_FALLBACKS.pageSeo[pageKey]);
  const [allSeoSettings, setAllSeoSettings] = useState(CONTENT_FALLBACKS.pageSeo);
  const [banners, setBanners] = useState(CONTENT_FALLBACKS.pageBanners);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [savingSeo, setSavingSeo] = useState(false);
  const [savingBanner, setSavingBanner] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState({ type: "", message: "" });

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get("/public/content/pageSeo"),
      api.get("/public/content/pageBanners"),
    ]).then(([seoResponse, bannerResponse]) => {
      if (!active) return;
      const seoData = seoResponse?.data;
      const bannerData = bannerResponse?.data;
      if (!seoData || !bannerData) throw new Error("Page settings could not be loaded.");
      setAllSeoSettings(seoData);
      setSeoSettings(seoData[pageKey] || CONTENT_FALLBACKS.pageSeo[pageKey]);
      setBanners(bannerData);
    }).catch((error) => {
      if (!active) return;
      setLoadError(error.message || "Page settings could not be loaded.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [pageKey]);

  const saveSeo = async (event) => {
    event.preventDefault();
    setSavingSeo(true);
    setToast({ type: "", message: "" });
    try {
      const updatedSettings = { ...allSeoSettings, [pageKey]: seoSettings };
      const response = await api.put("/admin/content/pageSeo", updatedSettings);
      if (!response?.success) throw new Error(response?.message || "Could not save search settings.");
      setAllSeoSettings(updatedSettings);
      updateCachedSiteContent("pageSeo", updatedSettings);
      setToast({ type: "success", message: `${pageLabel} search settings saved.` });
    } catch (error) {
      setToast({ type: "error", message: error.message || "Could not save search settings." });
    } finally {
      setSavingSeo(false);
    }
  };

  const saveBanner = async (event) => {
    event.preventDefault();
    setSavingBanner(true);
    setToast({ type: "", message: "" });
    try {
      const response = await api.put("/admin/content/pageBanners", banners);
      if (!response?.success) throw new Error(response?.message || "Could not save the page image.");
      updateCachedSiteContent("pageBanners", banners);
      setToast({ type: "success", message: `${pageLabel} page image saved.` });
    } catch (error) {
      setToast({ type: "error", message: error.message || "Could not save the page image." });
    } finally {
      setSavingBanner(false);
    }
  };

  const uploadBanner = async (file) => {
    if (!file || !bannerKey) return;
    setUploading(true);
    setToast({ type: "", message: "" });
    try {
      const data = new FormData();
      data.append("file", file);
      const response = await api.post("/admin/media/upload", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      if (!response?.data?.url) throw new Error("The image upload did not return a file URL.");
      setBanners((current) => ({ ...current, [bannerKey]: response.data.url }));
      setToast({ type: "success", message: `${pageLabel} image uploaded. Save the page image to publish it.` });
    } catch (error) {
      setToast({ type: "error", message: error.message || "Could not upload the page image." });
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return <div id={`${pageKey}-page-settings`} className="admin-loading-state" role="status">Loading {pageLabel} settings...</div>;
  }

  if (loadError) {
    return (
      <div id={`${pageKey}-page-settings`} className="admin-toast-banner error" role="alert">
        <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
        <span>{loadError} Reload this page before editing so existing settings are not overwritten.</span>
      </div>
    );
  }

  const currentBanner = bannerKey
    ? banners[bannerKey] || banners.default || "/images/banner.webp"
    : "";

  return (
    <section id={`${pageKey}-page-settings`} className="admin-page-settings" aria-label={`${pageName} page settings`}>
      {toast.message && (
        <div className={`admin-toast-banner ${toast.type}`} role="status">
          <i className={`fa-solid ${toast.type === "success" ? "fa-circle-check" : "fa-triangle-exclamation"}`} aria-hidden="true" />
          <span>{toast.message}</span>
        </div>
      )}

      <form className="admin-card" onSubmit={saveSeo}>
        <div className="admin-card-header">
          <div>
            <h3>Search and sharing preview</h3>
            <p className="admin-card-subtitle">These details help visitors find this page and control how it appears when shared.</p>
          </div>
        </div>
        <div className="admin-card-body">
          <div className="admin-form-group">
            <label htmlFor={`${pageKey}-meta-title`}>Search title</label>
            <input
              id={`${pageKey}-meta-title`}
              value={seoSettings.metaTitle || ""}
              maxLength={70}
              onChange={(event) => setSeoSettings((current) => ({ ...current, metaTitle: event.target.value }))}
            />
            <p className="admin-input-hint">Aim for 50–60 characters. Leave blank to use the current page title.</p>
          </div>
          <div className="admin-form-group">
            <label htmlFor={`${pageKey}-meta-description`}>Search description</label>
            <textarea
              id={`${pageKey}-meta-description`}
              rows={3}
              value={seoSettings.metaDescription || ""}
              maxLength={320}
              onChange={(event) => setSeoSettings((current) => ({ ...current, metaDescription: event.target.value }))}
            />
            <p className="admin-input-hint">A clear one- or two-sentence summary helps people understand this page before opening it.</p>
          </div>
          <div className="admin-form-group">
            <label htmlFor={`${pageKey}-og-image`}>Social sharing image URL</label>
            <input
              id={`${pageKey}-og-image`}
              value={seoSettings.ogImage || ""}
              maxLength={500}
              onChange={(event) => setSeoSettings((current) => ({ ...current, ogImage: event.target.value }))}
              placeholder="/images/banner.webp"
            />
          </div>
          <button type="submit" className="admin-btn-primary" disabled={savingSeo}>
            <i className="fa-solid fa-floppy-disk" aria-hidden="true" />
            <span>{savingSeo ? "Saving..." : "Save Search Settings"}</span>
          </button>
        </div>
      </form>

      {bannerKey && (
        <form className="admin-card" onSubmit={saveBanner}>
          <div className="admin-card-header">
            <div>
              <h3>Page banner image</h3>
              <p className="admin-card-subtitle">This image appears behind the banner at the top of the {pageName} page.</p>
            </div>
          </div>
          <div className="admin-card-body">
            <div className="admin-banner-preview">
              <img src={currentBanner} alt={`${pageName} page banner preview`} />
            </div>
            <div className="admin-banner-controls">
              <label className="admin-file-upload-btn">
                <i className="fa-solid fa-cloud-arrow-up" aria-hidden="true" />
                <span>{uploading ? "Uploading..." : "Choose a banner image"}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  hidden
                  disabled={uploading}
                  onChange={(event) => {
                    uploadBanner(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
              </label>
              {banners[bannerKey] && (
                <button
                  type="button"
                  className="admin-btn-secondary"
                  onClick={() => setBanners((current) => ({ ...current, [bannerKey]: "" }))}
                >
                  <i className="fa-solid fa-rotate-left" aria-hidden="true" />
                  <span>Use default banner</span>
                </button>
              )}
            </div>
            <div className="admin-form-group">
              <label htmlFor={`${pageKey}-banner-url`}>Banner image URL</label>
              <input
                id={`${pageKey}-banner-url`}
                value={banners[bannerKey] || ""}
                onChange={(event) => setBanners((current) => ({ ...current, [bannerKey]: event.target.value }))}
                placeholder="/images/banner.webp"
              />
            </div>
            <p className="admin-input-hint">If no custom image is set, the website uses its default banner. Recommended size: 1920 x 600 pixels.</p>
            <button type="submit" className="admin-btn-primary" disabled={savingBanner || uploading}>
              <i className="fa-solid fa-floppy-disk" aria-hidden="true" />
              <span>{savingBanner ? "Saving..." : "Save Page Banner"}</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
