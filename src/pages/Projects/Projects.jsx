import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import { Pagination, Autoplay } from "swiper/modules";
import "swiper/css";
import "swiper/css/pagination";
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
const PROJECT_STATUSES = ["All", "Ongoing", "Completed"];

export default function Projects() {
  const { content } = useSiteContent();
  const pageSeo = content?.pageSeo?.projects || {};
  const [projectList, setProjectList] = useState([]);
  const [upcomingProjects, setUpcomingProjects] = useState([]);
  const [upcomingLoading, setUpcomingLoading] = useState(true);
  const [upcomingError, setUpcomingError] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [activeStatus, setActiveStatus] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [categoryChips, setCategoryChips] = useState(["All"]);
  const [reloadKey, setReloadKey] = useState(0);

  const showStayTunedPage =
    !error &&
    activeCategory === "All" &&
    activeStatus === "All" &&
    !searchTerm.trim() &&
    totalPages >= 1;
  const displayTotalPages = showStayTunedPage ? totalPages + 1 : totalPages;
  const isStayTunedPage = showStayTunedPage && currentPage === totalPages + 1;

  useEffect(() => {
    if (isStayTunedPage) {
      setLoading(false);
      return undefined;
    }

    let active = true;
    setLoading(true);
    setError("");

    async function load() {
      try {
        const response = await api.getProjects({
          page: currentPage,
          limit: PAGE_SIZE,
          ...(activeCategory !== "All" && { category: activeCategory }),
          status: activeStatus === "All" ? "Ongoing,Completed" : activeStatus,
          ...(searchTerm.trim() && { search: searchTerm.trim() }),
        });
        if (!active) return;
        if (Array.isArray(response?.data)) {
          setProjectList(response.data);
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
  }, [activeCategory, activeStatus, currentPage, isStayTunedPage, reloadKey, searchTerm]);

  useEffect(() => {
    let active = true;

    async function loadUpcomingProjects() {
      try {
        const response = await api.getProjects({ status: "Upcoming", limit: 100 });
        if (active) setUpcomingProjects(Array.isArray(response?.data) ? response.data : []);
      } catch (loadError) {
        if (!active) return;
        setUpcomingError("Upcoming projects are temporarily unavailable.");
        console.error("Failed to load upcoming projects.", loadError);
      } finally {
        if (active) setUpcomingLoading(false);
      }
    }

    loadUpcomingProjects();
    return () => {
      active = false;
    };
  }, []);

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
          ) : isStayTunedPage ? (
            <>
              <div className="projects-stay-tuned-page" role="status">
                <p className="projects-stay-tuned-eyebrow">More Coming Soon</p>
                <h3>Stay <span>Tuned</span></h3>
                <p>
                  We are actively building and planning new residential and commercial developments across Mangaluru. Check back soon for our latest completed projects.
                </p>
                <div className="projects-stay-tuned-actions">
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setCurrentPage(totalPages)}
                  >
                    <Icon name="arrowLeft" size={16} />
                    <span>Back to Projects</span>
                  </button>
                </div>
              </div>

              {displayTotalPages > 1 && (
                <nav className="projects-pagination" aria-label="Project pages">
                  <div className="projects-pagination-controls">
                    <button
                      type="button"
                      onClick={() => setCurrentPage((page) => page - 1)}
                      disabled={currentPage === 1}
                    >
                      Previous
                    </button>
                    <span aria-current="page">Page {currentPage} of {displayTotalPages}</span>
                    <button
                      type="button"
                      onClick={() => setCurrentPage((page) => page + 1)}
                      disabled={currentPage >= displayTotalPages}
                    >
                      Next
                    </button>
                  </div>
                </nav>
              )}
            </>
          ) : projectList.length > 0 ? (
            <>
              <div className="projects-grid">
                {projectList.map((project) => (
                  <ProjectCard key={project.id || project.slug} project={project} />
                ))}
              </div>

              {displayTotalPages > 1 && (
                <nav className="projects-pagination" aria-label="Project pages">
                  <div className="projects-pagination-controls">
                    <button
                      type="button"
                      onClick={() => setCurrentPage((page) => page - 1)}
                      disabled={currentPage === 1}
                    >
                      Previous
                    </button>
                    <span aria-current="page">Page {currentPage} of {displayTotalPages}</span>
                    <button
                      type="button"
                      onClick={() => setCurrentPage((page) => page + 1)}
                      disabled={currentPage >= displayTotalPages}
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

      <section className="section projects-upcoming-section">
          <div className="projects-upcoming-bg" aria-hidden="true" />
          <Container className="projects-upcoming-container">
            <div className="projects-upcoming-content">
              <div className="projects-upcoming-header">
                <div>
                  <p className="projects-upcoming-eyebrow">
                    <span>COMING SOON</span>
                    <span className="projects-upcoming-eyebrow-line" aria-hidden="true" />
                  </p>
                  <h2 className="projects-upcoming-title">
                    Upcoming <em>Projects</em>
                  </h2>
                  <p className="projects-upcoming-subtitle">
                    Preview our upcoming residential and commercial developments—stay tuned for full project reveals, floor plans, and launch dates.
                  </p>
                  <div className="projects-upcoming-stay-tuned">
                    <h3>Stay Tuned</h3>
                    <p>
                      We are actively building and planning new residential and commercial developments across Mangaluru. Check back soon for our latest completed projects.
                    </p>
                  </div>
                </div>
              </div>

              {upcomingLoading ? (
                <div className="projects-upcoming-skeleton-grid" aria-hidden="true">
                  {Array.from({ length: 2 }, (_, idx) => (
                    <div className="rcc-skeleton-card" key={`upcoming-skel-${idx}`}>
                      <div className="rcc-skeleton-media rcc-skeleton-shimmer-dark" />
                    </div>
                  ))}
                </div>
              ) : upcomingError ? (
                <div className="projects-empty" role="alert">
                  <h3>{upcomingError}</h3>
                </div>
              ) : upcomingProjects.length > 0 ? (
                <Swiper
                  modules={[Pagination, Autoplay]}
                  spaceBetween={22}
                  slidesPerView={1}
                  breakpoints={{
                    768: { slidesPerView: 2 },
                  }}
                  pagination={{ clickable: true }}
                  autoplay={upcomingProjects.length > 2 ? { delay: 4500, disableOnInteraction: true } : false}
                  className="projects-upcoming-swiper"
                >
                  {upcomingProjects.map((project) => (
                    <SwiperSlide key={project.id || project.slug}>
                      <article className="upcoming-card">
                        <Link
                          to={`/projects/upcoming/${project.slug}`}
                          className="upcoming-card-link-wrap"
                          aria-label={`Stay tuned for ${project.title}`}
                        >
                          <img
                            src={project.image}
                            alt={project.title}
                            loading="lazy"
                            className="upcoming-card-img"
                          />
                          <div className="upcoming-card-overlay" aria-hidden="true" />

                          <span className="upcoming-card-badge">
                            <Icon name="calendar" size={13} />
                            <span>Upcoming</span>
                          </span>

                          <div className="upcoming-card-footer">
                            <div className="upcoming-card-meta">
                              <h3>{project.title}</h3>
                              {project.location && (
                                <p>
                                  <Icon name="mapPin" size={13} />
                                  <span>{project.location}</span>
                                </p>
                              )}
                            </div>
                            <span className="upcoming-card-arrow" aria-hidden="true">
                              <Icon name="arrowRight" size={16} />
                            </span>
                          </div>
                        </Link>
                      </article>
                    </SwiperSlide>
                  ))}
                </Swiper>
              ) : (
                <div className="projects-upcoming-empty" role="status">
                  <h3>Stay Tuned</h3>
                </div>
              )}
            </div>
          </Container>
      </section>

      <ContactCTA />
    </>
  );
}
