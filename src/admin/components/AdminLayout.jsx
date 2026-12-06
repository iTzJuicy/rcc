import { useState, useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import "@fortawesome/fontawesome-free/css/all.min.css";
import "../../styles/admin.css";
import "../../styles/admin-tailwind.css";
import AdminSidebar from "./AdminSidebar";
import AdminHeader from "./AdminHeader";
import api from "../../services/api";
import ErrorBoundary from "../../components/common/ErrorBoundary";

const PAGE_TITLES = {
  "/admin": "Dashboard Overview",
  "/admin/home-content": "Homepage Management",
  "/admin/about-content": "About Page",
  "/admin/services": "Services Catalog",
  "/admin/services/new": "Add New Service",
  "/admin/projects": "Projects Portfolio",
  "/admin/projects/new": "Add New Project",
  "/admin/categories": "Project Categories",
  "/admin/categories/new": "Add New Category",
  "/admin/testimonials": "Client Testimonials",
  "/admin/testimonials/new": "Add New Testimonial",
  "/admin/stats": "Impact Statistics",
  "/admin/stats/new": "Add New Stat",
  "/admin/expertise": "Expertise Page",
  "/admin/process-faq": "Process Page & FAQs",
  "/admin/page-banners": "Legal & Default Banners",
  "/admin/media": "Media Library",
  "/admin/enquiries": "Client Enquiries & Quotations",
  "/admin/settings": "Site Settings & Branding",
  "/admin/users": "Team & Access Control",
  "/admin/change-password": "Change Password",
  "/admin/help": "Help & Documentation Guide",
  "/admin/page-settings/services": "Services Page Settings",
  "/admin/page-settings/projects": "Projects Page Settings",
  "/admin/page-settings/contact": "Contact Page Settings",
  "/admin/page-settings/privacy": "Privacy Policy Page Settings",
  "/admin/page-settings/terms": "Terms & Conditions Page Settings",
};

function getPageTitle(pathname) {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];
  if (/^\/admin\/projects\/edit\/[^/]+$/.test(pathname)) return "Edit Project";
  if (/^\/admin\/services\/edit\/[^/]+$/.test(pathname)) return "Edit Service";
  if (/^\/admin\/categories\/[^/]+\/edit$/.test(pathname)) return "Edit Category";
  if (/^\/admin\/testimonials\/[^/]+\/edit$/.test(pathname)) return "Edit Testimonial";
  if (/^\/admin\/stats\/[^/]+\/edit$/.test(pathname)) return "Edit Statistic";
  return "Admin Panel";
}

export default function AdminLayout() {
  const location = useLocation();
  const [newEnquiries, setNewEnquiries] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [statsError, setStatsError] = useState("");

  useEffect(() => {
    async function loadStats() {
      try {
        setStatsError("");
        const res = await api.adminGetDashboard();
        if (res?.data?.stats?.newEnquiries !== undefined) {
          setNewEnquiries(res.data.stats.newEnquiries);
        }
      } catch (err) {
        setStatsError(err.message || "Unable to refresh enquiry notifications.");
      }
    }
    loadStats();
  }, [location.pathname]);

  const currentTitle = getPageTitle(location.pathname);

  return (
    <div className="admin-body">
      <div className="admin-shell">
        <AdminSidebar
          newEnquiriesCount={newEnquiries}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />
        <div className="admin-main">
          <AdminHeader
            title={currentTitle}
            onToggleMobile={() => setMobileMenuOpen(!mobileMenuOpen)}
          />
          <main className="admin-content">
            {location.pathname !== "/admin" && (
              <nav className="admin-breadcrumbs" aria-label="Breadcrumb">
                <Link to="/admin">Overview</Link>
                <i className="fa-solid fa-chevron-right" aria-hidden="true" />
                <span aria-current="page">{currentTitle}</span>
              </nav>
            )}
            {statsError && (
              <div className="admin-toast-banner error" role="status">
                <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
                <span>{statsError}</span>
              </div>
            )}
            <ErrorBoundary
              key={location.pathname}
              fallback={
                <div className="admin-toast-banner error" role="alert">
                  This admin page encountered an error. Reload the page to try again.
                </div>
              }
            >
              <Outlet />
            </ErrorBoundary>
          </main>
        </div>
      </div>
    </div>
  );
}
