import { useState, useEffect, useCallback } from "react";
import { SiteSettingsContext, defaultSettings } from "./siteSettings";
import api from "../services/api";

function readInitialSettings() {
  try {
    const raw = localStorage.getItem("rcc_pub_cache_v1:/public/settings");
    if (!raw) return defaultSettings;
    const parsed = JSON.parse(raw);
    const data = parsed?.data?.data;
    if (data && typeof data === "object") {
      return {
        ...defaultSettings,
        ...data,
        socialLinks: {
          ...defaultSettings.socialLinks,
          ...(data.socialLinks || {}),
        },
      };
    }
  } catch {
    // Ignore storage errors
  }
  return defaultSettings;
}

export function SiteSettingsProvider({ children }) {
  const [settings, setSettings] = useState(readInitialSettings);
  const [loading, setLoading] = useState(true);

  const fetchSettings = useCallback(async () => {
    try {
      const data = await api.getSiteSettings();
      if (data && typeof data === "object") {
        setSettings((prev) => ({
          ...prev,
          ...data,
          socialLinks: {
            ...prev.socialLinks,
            ...(data.socialLinks || {}),
          },
        }));
      }
    } catch (err) {
      console.error("Failed to load site settings; showing neutral defaults.", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  return (
    <SiteSettingsContext.Provider value={{ settings, refreshSettings: fetchSettings, loading }}>
      {children}
    </SiteSettingsContext.Provider>
  );
}
