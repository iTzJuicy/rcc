import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "@fortawesome/fontawesome-free/css/all.min.css";

// Core critical fonts & shared layout styles only
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/playfair-display/latin-400.css";
import "@fontsource/playfair-display/latin-600.css";

import "./styles/variables.css";
import "./styles/global.css";
import "./styles/typography.css";
import "./styles/utilities.css";
import "./styles/common.css";
import "./styles/navbar.css";
import "./styles/footer.css";
import "./styles/responsive.css";

const PRELOAD_RETRY_KEY = "rcc-vite-preload-retry-at";
const PRELOAD_RETRY_WINDOW_MS = 30_000;

window.addEventListener("vite:preloadError", (event) => {
  const now = Date.now();
  let lastRetryAt;

  try {
    lastRetryAt = Number(window.sessionStorage.getItem(PRELOAD_RETRY_KEY) || 0);
    if (now - lastRetryAt < PRELOAD_RETRY_WINDOW_MS) return;
    window.sessionStorage.setItem(PRELOAD_RETRY_KEY, String(now));
  } catch (error) {
    console.error("Unable to prepare a retry for a failed app chunk.", error);
    return;
  }

  event.preventDefault();
  window.location.reload();
});

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Defer error monitoring initialization until after initial page load & idle
window.addEventListener(
  "load",
  () => {
    window.setTimeout(() => {
      import("./services/sentry")
        .then(({ initFrontendMonitoring }) => initFrontendMonitoring())
        .catch(() => {});
    }, 3500);
  },
  { once: true }
);
