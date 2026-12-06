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
