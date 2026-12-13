import { useState, useEffect } from "react";
import PageHero from "../../components/common/PageHero";
import Container from "../../components/common/Container";
import SectionHeading from "../../components/common/SectionHeading";
import ProjectCard from "../../components/sections/shared/ProjectCard";
import ContactCTA from "../../components/sections/home/ContactCTA";
import Icon from "../../components/common/Icon";
import SEO from "../../components/common/SEO";
import { useSiteContent } from "../../hooks/useSiteContent";
import api from "../../services/api";
import "../../styles/projects.css";

const PAGE_SIZE = 6;
const PROJECT_STATUSES = ["All", "Upcoming", "Ongoing", "Completed", "Planned"];

export default function Projects() {
  const { content } = useSiteContent();
  const pageSeo = content?.pageSeo?.projects || {};
  const [projectList, setProjectList] = useState([]);
  const [activeCategory, setActiveCategory] = useState("All");
  const [activeStatus, setActiveStatus] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProjects, setTotalProjects] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [categoryChips, setCategoryChips] = useState(["All"]);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    async function load() {
      try {
        const response = await api.getProjects({
          page: currentPage,
          limit: PAGE_SIZE,
          ...(activeCategory !== "All" && { category: activeCategory }),
          ...(activeStatus !== "All" && { status: activeStatus }),
          ...(searchTerm.trim() && { search: searchTerm.trim() }),
        });
        if (!active) return;
        if (Array.isArray(response?.data)) {
          setProjectList(response.data);
          setTotalProjects(response.total ?? response.data.length);
          setTotalPages(response.pages ?? 1);
        }
      } catch (loadError) {
        if (!active) return;
        setError("Projects are temporarily unavailable. Please try again.");
        console.error("Failed to load projects.", loadError);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [activeCategory, activeStatus, currentPage, reloadKey, searchTerm]);

  useEffect(() => {
    let active = true;

    async function loadCategories() {
      try {
        const response = await api.get("/public/categories?activeOnly=true");
        if (active && Array.isArray(response?.data)) {
          setCategoryChips(["All", ...response.data.map((category) => category.name)]);
        }
      } catch (categoryError) {
        console.error("Failed to load project categories.", categoryError);
      }
    }

    loadCategories();
    return () => {
      active = false;
    };
  }, []);

  const handleResetFilters = () => {
    setActiveCategory("All");
    setActiveStatus("All");
    setSearchTerm("");
    setCurrentPage(1);
  };

  return (
    <>
      <SEO
        title={pageSeo.metaTitle || "Our Projects"}
        description={pageSeo.metaDescription || "Browse RCC Infrastructure's portfolio of residential, commercial, renovation, and civil construction projects across Mangalore and Karnataka."}
        ogImage={pageSeo.ogImage}
      />

      <PageHero
        pageKey="projects"
        eyebrow="Our Portfolio"
        title="Featured Projects"
        description="Explore our construction work and the principles of quality, planning, and execution behind every project."
        breadcrumb={[
          { label: "Home", to: "/" },
          { label: "Projects" },
        ]}
      />

      <section className="section projects-page">
        <Container>
          <div className="projects-page-header">
            <SectionHeading
              eyebrow="Our Work"
              title={
                <>
                  Projects That Reflect
                  <br />
                  <span className="text-red">Our Commitment.</span>
                </>
              }
              description="Browse our project portfolio by status, category, or search."
            />
          </div>

          {/* Centered Search Bar with Pill Corners */}
          <div className="projects-search-wrapper projects-search-centered">
            <div className="projects-search-box projects-search-pill">
              <Icon name="search" size={18} className="projects-search-icon" />
              <input
                type="text"
                placeholder="Search projects by title, location, or keyword..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Search projects"
              />
              {searchTerm && (
                <button
                  type="button"
                  className="projects-search-clear"
                  onClick={() => {
                    setSearchTerm("");
                    setCurrentPage(1);
                  }}
                  aria-label="Clear search"
                >
                  <Icon name="x" size={16} />
                </button>
              )}
            </div>
          </div>

          <div className="projects-status-filters" aria-label="Filter by project status">
            {PROJECT_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                className={`projects-status-btn ${activeStatus === status ? "active" : ""}`}
                onClick={() => {
                  setActiveStatus(status);
                  setCurrentPage(1);
                }}
                aria-pressed={activeStatus === status}
              >
                {status === "All" ? "All Statuses" : status}
              </button>
            ))}
          </div>

          {/* Dynamic Category Filter Chips */}
          <div className="projects-category-chips" aria-label="Filter by project category">
            {categoryChips.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`projects-cat-chip ${activeCategory === cat ? "active" : ""}`}
                onClick={() => {
                  setActiveCategory(cat);
                  setCurrentPage(1);
                }}
                aria-pressed={activeCategory === cat}
              >
                {cat}
              </button>
            ))}
          </div>

          {(activeCategory !== "All" || activeStatus !== "All" || searchTerm) && (
            <div className="projects-results-meta">
              <button
                type="button"
                className="projects-reset-link"
                onClick={handleResetFilters}
              >
                Clear all filters
              </button>
            </div>
          )}

          {loading ? (
            <div className="projects-grid" aria-hidden="true">
              {Array.from({ length: 6 }, (_, idx) => (
                <div className="rcc-skeleton-card" key={`proj-skel-${idx}`}>
                  <div className="rcc-skeleton-media rcc-skeleton-shimmer" />
                  <div className="rcc-skeleton-line rcc-skeleton-shimmer" />
                  <div className="rcc-skeleton-line rcc-skeleton-line-short rcc-skeleton-shimmer" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="projects-empty" role="alert">
              <h3>{error}</h3>
              <button type="button" className="btn" onClick={() => setReloadKey((key) => key + 1)}>
                Try Again
              </button>
            </div>
          ) : projectList.length > 0 ? (
            <>
              <div className="projects-grid">
                {projectList.map((project) => (
                  <ProjectCard key={project.id || project.slug} project={project} />
                ))}
              </div>

              {totalPages > 1 && (
                <nav className="projects-pagination" aria-label="Project pages">
                  <span className="projects-pagination-summary">
                    Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                    {Math.min(currentPage * PAGE_SIZE, totalProjects)} of {totalProjects} projects
                  </span>
                  <div className="projects-pagination-controls">
                    <button
                      type="button"
                      onClick={() => setCurrentPage((page) => page - 1)}
                      disabled={currentPage === 1}
                    >
                      Previous
                    </button>
                    <span aria-current="page">Page {currentPage} of {totalPages}</span>
                    <button
                      type="button"
                      onClick={() => setCurrentPage((page) => page + 1)}
                      disabled={currentPage >= totalPages}
                    >
                      Next
                    </button>
                  </div>
                </nav>
              )}
            </>
          ) : (
            <div className="projects-empty">
              <h3>No projects match your current filters.</h3>
              <p>Try adjusting your search query, status, or category selection.</p>
              <button
                type="button"
                className="btn"
                onClick={handleResetFilters}
              >
                View All Projects
              </button>
            </div>
          )}
        </Container>
      </section>

      <ContactCTA />
    </>
  );
}
