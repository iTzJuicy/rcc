import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import Button from "../components/ui/Button";
import { Card, CardContent, CardHeader } from "../components/ui/Card";

const EMPTY_STATS = {
  totalProjects: 0,
  totalServices: 0,
  totalEnquiries: 0,
  newEnquiries: 0,
  pendingEnquiries: 0,
  totalTestimonials: 0,
};

const STATUS_OPTIONS = ["new", "contacted", "in_progress", "closed", "archived"];

function formatStatus(status = "new") {
  return status
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingEnquiry, setUpdatingEnquiry] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      setError("");
      const res = await api.adminGetDashboard();
      if (!res?.data) throw new Error("Dashboard data was not returned.");
      setData(res.data);
    } catch (err) {
      setError(err.message || "Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleStatusChange = async (enquiryId, status) => {
    setUpdatingEnquiry(enquiryId);
    try {
      await api.adminUpdateEnquiryStatus(enquiryId, status);
      await loadDashboard();
    } catch (err) {
      setError(`Failed to update enquiry status: ${err.message}`);
    } finally {
      setUpdatingEnquiry("");
    }
  };

  const handleExport = async () => {
    try {
      await api.adminExportEnquiries("csv");
    } catch (err) {
      setError(err.message || "Failed to export enquiries.");
    }
  };

  if (loading && !data) {
    return <div className="admin-card"><div className="admin-card-body">Loading dashboard overview...</div></div>;
  }

  const stats = { ...EMPTY_STATS, ...data?.stats };
  const recentEnquiries = data?.recentEnquiries || [];
  const recentProjects = data?.recentProjects || [];
  const canViewEnquiries = data?.permissions?.enquiries === true;
  const cards = [
    { label: "Total Projects", value: stats.totalProjects, icon: "fa-building", color: "admin-stat-icon-blue" },
    { label: "Published Projects", value: stats.totalProjects, icon: "fa-circle-check", color: "admin-stat-icon-indigo", hint: "All project records are public" },
    { label: "Total Services", value: stats.totalServices, icon: "fa-helmet-safety", color: "admin-stat-icon-green" },
    { label: "Total Testimonials", value: stats.totalTestimonials, icon: "fa-comment-dots", color: "admin-stat-icon-indigo" },
    ...(canViewEnquiries ? [
      { label: "New Enquiries", value: stats.newEnquiries, icon: "fa-envelope", color: "admin-stat-icon-amber" },
      { label: "Pending Enquiries", value: stats.pendingEnquiries, icon: "fa-hourglass-half", color: "admin-stat-icon-blue", hint: "Open, including new" },
    ] : []),
  ];

  return (
    <div className="tw-space-y-5">
      {error && (
        <div className="admin-toast-banner error" role="alert">
          <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <section aria-label="Website overview" className="admin-stats-row admin-overview-stats">
        {cards.map((card) => (
          <article className="admin-stat-card" key={card.label}>
            <div>
              <div className="admin-stat-label">{card.label}</div>
              <div className="admin-stat-number">{card.value}</div>
              {card.hint && <div className="admin-stat-hint">{card.hint}</div>}
            </div>
            <div className={`admin-stat-icon-wrap ${card.color}`} aria-hidden="true">
              <i className={`fa-solid ${card.icon}`} />
            </div>
          </article>
        ))}
      </section>

      <div className="admin-quick-actions" aria-label="Quick actions">
        <Link to="/admin/projects/new" className="admin-action-btn">
          <i className="fa-solid fa-plus" aria-hidden="true" /> Add Project
        </Link>
        <Link to="/admin/services/new" className="admin-action-btn">
          <i className="fa-solid fa-plus" aria-hidden="true" /> Add Service
        </Link>
        {canViewEnquiries && (
          <Link to="/admin/enquiries" className="admin-action-btn">
            <i className="fa-solid fa-envelope" aria-hidden="true" /> View Enquiries
            {stats.newEnquiries > 0 && <span className="admin-nav-badge">{stats.newEnquiries}</span>}
          </Link>
        )}
        <Link to="/admin/home-content" className="admin-action-btn">
          <i className="fa-solid fa-house" aria-hidden="true" /> Manage Homepage
        </Link>
        {canViewEnquiries && (
          <Button variant="outline" className="admin-dashboard-export" onClick={handleExport}>
            <i className="fa-solid fa-download" aria-hidden="true" /> Export Enquiries
          </Button>
        )}
      </div>

      <div className="admin-dashboard-grid">
        {canViewEnquiries && <Card className="admin-dashboard-panel">
          <CardHeader className="admin-card-header">
            <div>
              <h3>Recent Enquiries</h3>
              <p>Review and update the latest client requests.</p>
            </div>
            <Link to="/admin/enquiries" className="admin-topbar-link">View all</Link>
          </CardHeader>
          <CardContent className="admin-card-body admin-dashboard-table-content">
            <div className="admin-table-responsive">
              <table className="admin-table">
                <thead>
                  <tr><th>Client</th><th>Enquiry</th><th>Date</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {recentEnquiries.length ? recentEnquiries.map((enquiry) => (
                    <tr key={enquiry._id}>
                      <td>
                        <strong>{enquiry.name}</strong>
                        <div className="admin-dashboard-subtext">{enquiry.email}</div>
                      </td>
                      <td>{enquiry.projectTitle || enquiry.subject || "General enquiry"}</td>
                      <td>{enquiry.createdAt ? new Date(enquiry.createdAt).toLocaleDateString() : "—"}</td>
                      <td>
                        <select
                          aria-label={`Update status for ${enquiry.name}`}
                          value={enquiry.status || "new"}
                          disabled={updatingEnquiry === enquiry._id}
                          onChange={(event) => handleStatusChange(enquiry._id, event.target.value)}
                          className="admin-select-inline"
                        >
                          {STATUS_OPTIONS.map((status) => (
                            <option value={status} key={status}>{formatStatus(status)}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan="4" className="admin-dashboard-empty">No enquiries received yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>}

        <Card className="admin-dashboard-panel">
          <CardHeader className="admin-card-header">
            <div>
              <h3>Recently Updated Projects</h3>
              <p>Latest changes to your project portfolio.</p>
            </div>
            <Link to="/admin/projects" className="admin-topbar-link">View all</Link>
          </CardHeader>
          <CardContent className="admin-card-body">
            {recentProjects.length ? (
              <ul className="admin-recent-project-list">
                {recentProjects.map((project) => (
                  <li className="admin-recent-project" key={project._id}>
                    <img
                      src={project.coverImage || project.image || "/images/card1.webp"}
                      alt=""
                      loading="lazy"
                    />
                    <div className="admin-recent-project-details">
                      <Link to={`/admin/projects/edit/${project._id}`}>{project.title}</Link>
                      <span>{project.status || "Project"} · Updated {new Date(project.updatedAt || project.createdAt).toLocaleDateString()}</span>
                    </div>
                    <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="admin-dashboard-empty-state">
                <i className="fa-solid fa-building" aria-hidden="true" />
                <p>No projects yet.</p>
                <Link to="/admin/projects/new">Add your first project</Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
