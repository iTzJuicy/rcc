import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/auth";
import { useSiteSettings } from "../../context/siteSettings";

export default function AdminSidebar({
  newEnquiriesCount = 0,
  mobileOpen = false,
  onCloseMobile = () => {},
}) {
  const { user, logout } = useAuth();
  const settings = useSiteSettings();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate("/admin/login");
  };

  const isSuper = !user?.role || user?.role === "superadmin" || user?.role === "admin";
  const perms = user?.permissions || {};
  const navGroups = [
    {
      heading: "Homepage",
      icon: "fa-solid fa-house",
      show: isSuper || perms.settings,
      items: [
        { to: "/admin/home-content", label: "Homepage overview", icon: "fa-solid fa-table-cells-large" },
        { to: "/admin/home-content#homepage-hero-copy", label: "Hero section", icon: "fa-solid fa-panorama" },
        { to: "/admin/home-content#homepage-statistics", label: "Statistics & achievements", icon: "fa-solid fa-chart-column", show: isSuper || perms.stats !== false },
        { to: "/admin/home-content#homepage-featured-projects", label: "Featured projects", icon: "fa-solid fa-building", show: isSuper || perms.projects !== false },
        { to: "/admin/home-content#homepage-services-section", label: "Services section", icon: "fa-solid fa-helmet-safety", show: isSuper || perms.services !== false },
        { to: "/admin/home-content#homepage-testimonials", label: "Testimonials", icon: "fa-solid fa-comment-dots", show: isSuper || perms.testimonials !== false },
        { to: "/admin/home-content#homepage-supporting-copy", label: "Other homepage sections", icon: "fa-solid fa-list-check" },
        { to: "/admin/home-content#homepage-contact-cta", label: "Contact prompt", icon: "fa-solid fa-phone-volume" },
      ],
    },
    {
      heading: "Website Pages",
      icon: "fa-solid fa-file-lines",
      show: isSuper || perms.settings,
      items: [
        { to: "/admin/about-content", label: "About page", icon: "fa-solid fa-building-user" },
        { to: "/admin/page-settings/services", label: "Services page", icon: "fa-solid fa-helmet-safety" },
        { to: "/admin/page-settings/projects", label: "Projects page", icon: "fa-solid fa-city" },
        { to: "/admin/expertise", label: "Expertise page", icon: "fa-solid fa-award" },
        { to: "/admin/process-faq", label: "Process page & FAQs", icon: "fa-solid fa-list-check" },
        { to: "/admin/page-settings/contact", label: "Contact page", icon: "fa-solid fa-address-card" },
        { to: "/admin/page-settings/privacy", label: "Privacy policy", icon: "fa-solid fa-shield-halved" },
        { to: "/admin/page-settings/terms", label: "Terms & conditions", icon: "fa-solid fa-file-contract" },
        { to: "/admin/page-banners", label: "Default site banner", icon: "fa-solid fa-image" },
      ],
    },
    {
      heading: "Manage Records",
      icon: "fa-solid fa-folder-open",
      show: true,
      items: [
        { to: "/admin/projects", label: "Projects", icon: "fa-solid fa-building", show: isSuper || perms.projects !== false },
        { to: "/admin/services", label: "Services", icon: "fa-solid fa-helmet-safety", show: isSuper || perms.services !== false },
        { to: "/admin/testimonials", label: "Testimonials", icon: "fa-solid fa-comment-dots", show: isSuper || perms.testimonials !== false },
        { to: "/admin/categories", label: "Project categories", icon: "fa-solid fa-tags", show: isSuper || perms.categories !== false },
      ],
    },
    {
      heading: "Enquiries",
      icon: "fa-solid fa-envelope",
      show: isSuper || perms.enquiries !== false,
      items: [
        {
          to: "/admin/enquiries",
          label: "All enquiries",
          icon: "fa-solid fa-inbox",
          badge: newEnquiriesCount > 0 ? newEnquiriesCount : null,
        },
      ],
    },
    {
      heading: "Media Library",
      icon: "fa-solid fa-images",
      show: isSuper || perms.media !== false,
      items: [
        { to: "/admin/media", label: "Images and files", icon: "fa-solid fa-photo-film" },
      ],
    },
    {
      heading: "Settings & Access",
      icon: "fa-solid fa-sliders",
      show: true,
      items: [
        { to: "/admin/settings", label: "Website settings", icon: "fa-solid fa-gear", show: isSuper || perms.settings },
        { to: "/admin/users", label: "Users & permissions", icon: "fa-solid fa-users-gear", show: isSuper || perms.users },
        { to: "/admin/change-password", label: "Security", icon: "fa-solid fa-shield-halved" },
        { to: "/admin/help", label: "Help & guide", icon: "fa-solid fa-circle-question" },
      ],
    },
  ];

  const isItemActive = (item) => {
    const [itemPath, itemHash = ""] = item.to.split("#");
    if (location.pathname !== itemPath) return false;
    if (itemHash) return location.hash === `#${itemHash}`;
    if (location.hash) return false;
    return itemPath === "/admin"
      ? location.pathname === "/admin"
      : location.pathname === itemPath || location.pathname.startsWith(`${itemPath}/`);
  };

  const activeGroup = navGroups.find((group) => group.items.some(isItemActive))?.heading;
  const [openGroup, setOpenGroup] = useState(activeGroup || "");

  useEffect(() => {
    if (activeGroup) setOpenGroup(activeGroup);
  }, [activeGroup]);

  return (
    <>
      {mobileOpen && (
        <div className="admin-sidebar-backdrop" onClick={onCloseMobile} aria-hidden="true" />
      )}

      <aside className={`admin-sidebar ${mobileOpen ? "mobile-open" : ""}`}>
        <div className="admin-sidebar-header">
          <Link to="/admin" className="admin-brand-link" onClick={onCloseMobile}>
            <img
              src={settings?.logoUrl || "/images/logo.webp"}
              alt="RCC Infrastructure"
              className="admin-sidebar-logo"
            />
            <span className="admin-brand-badge">CLIENT CMS</span>
          </Link>
        </div>

        <nav className="admin-sidebar-nav" aria-label="Admin navigation">
          <NavLink
            to="/admin"
            end
            onClick={onCloseMobile}
            className={({ isActive }) => `admin-nav-item admin-nav-dashboard ${isActive ? "active" : ""}`}
          >
            <div className="admin-nav-left">
              <i className="fa-solid fa-gauge-high" aria-hidden="true" />
              <span>Dashboard</span>
            </div>
          </NavLink>

          {navGroups.map((group) => {
            const visibleItems = group.items.filter((item) => item.show !== false);
            if (!group.show || visibleItems.length === 0) return null;
            const isOpen = openGroup === group.heading;

            return (
              <section className="admin-nav-group" key={group.heading}>
                <button
                  type="button"
                  className="admin-nav-heading"
                  aria-expanded={isOpen}
                  onClick={() => setOpenGroup((current) => current === group.heading ? "" : group.heading)}
                >
                  <span><i className={group.icon} aria-hidden="true" />{group.heading}</span>
                  <i className={`fa-solid ${isOpen ? "fa-chevron-down" : "fa-chevron-right"}`} aria-hidden="true" />
                </button>
                {isOpen && visibleItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={onCloseMobile}
                    className={() => `admin-nav-item ${isItemActive(item) ? "active" : ""}`}
                  >
                    <div className="admin-nav-left">
                      <i className={item.icon} aria-hidden="true" />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && <span className="admin-nav-badge">{item.badge}</span>}
                  </NavLink>
                ))}
              </section>
            );
          })}
        </nav>

        <div className="admin-sidebar-footer">
          <div className="admin-user-info">
            <div className="admin-user-avatar">{user?.name ? user.name.charAt(0).toUpperCase() : "A"}</div>
            <div className="admin-user-details">
              <div className="admin-user-name">{user?.name || "Administrator"}</div>
              <div className="admin-user-role">{isSuper ? "Administrator" : user?.role || "Staff"}</div>
            </div>
          </div>
          <button type="button" className="admin-logout-btn" onClick={handleLogout} title="Sign out">
            <i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
