import { Link, useParams } from "react-router-dom";
import HowToUse from "../components/HowToUse";
import PageSettingsEditor from "../components/PageSettingsEditor";

const PAGE_OPTIONS = {
  services: { label: "Services Page", description: "Manage the services listing page image and search preview. Individual services are managed separately." },
  projects: { label: "Projects Page", description: "Manage the projects listing page image and search preview. Individual project records are managed separately." },
  contact: { label: "Contact Page", description: "Manage the image and search preview for your Contact page." },
  privacy: { label: "Privacy Policy Page", description: "Manage the banner image and search preview for your Privacy Policy page." },
  terms: { label: "Terms & Conditions Page", description: "Manage the banner image and search preview for your Terms & Conditions page." },
};

export default function PageSettingsPage() {
  const { pageKey } = useParams();
  const page = PAGE_OPTIONS[pageKey];
  const recordTip = pageKey === "services"
    ? "Individual service details are managed in Manage Records > Services."
    : pageKey === "projects"
      ? "Individual project details are managed in Manage Records > Projects."
      : pageKey === "privacy" || pageKey === "terms"
        ? "The legal wording is maintained separately; contact your website administrator before making legal changes."
        : "This page's content and contact information are managed in their existing website sections.";

  if (!page) {
    return <div className="admin-toast-banner error" role="alert">This page does not have editable settings.</div>;
  }

  return (
    <div className="admin-page-container">
      <HowToUse
        title={`About the ${page.label}`}
        tips={[
          page.description,
          "The banner and search preview are saved separately from the page's main content.",
          recordTip,
        ]}
      />
      <div className="admin-page-intro">
        <p>{page.description}</p>
        {pageKey === "services" && <Link className="admin-btn-secondary" to="/admin/services">Manage Services</Link>}
        {pageKey === "projects" && <Link className="admin-btn-secondary" to="/admin/projects">Manage Projects</Link>}
      </div>
      <PageSettingsEditor pageKey={pageKey} pageLabel={page.label} />
    </div>
  );
}
