import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Container from "../../components/common/Container";
import Icon from "../../components/common/Icon";
import SEO from "../../components/common/SEO";
import api from "../../services/api";
import "../../styles/projects.css";

export default function UpcomingStayTuned() {
  const { slug } = useParams();
  const [project, setProject] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await api.getProjectBySlug(slug);
        if (active) setProject(data);
      } catch {
        // Keep clean Stay Tuned screen even if project isn't loaded
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [slug]);

  const title = project?.title || "Upcoming Project";
  const location = project?.location || "";

  return (
    <>
      <SEO
        title={`${title} — Stay Tuned | RCC Infrastructure`}
        description={`Stay tuned for ${title} by RCC Infrastructure. Something new is on the way.`}
      />

      <section className="stay-tuned-page">
        <Container className="stay-tuned-container">
          <div className="stay-tuned-grid">
            <div className="stay-tuned-content">
              <h1 className="stay-tuned-title">
                Stay <span>Tuned</span>
              </h1>

              <p className="stay-tuned-subtitle">
                {project?.title
                  ? `${project.title}${location ? ` · ${location}` : ""} — Something new is on the way.`
                  : "Something new is on the way."}
              </p>

              <div className="stay-tuned-actions">
                <Link to="/projects" className="btn">
                  <Icon name="arrowLeft" size={17} />
                  <span>Back to Projects</span>
                </Link>
              </div>
            </div>

            <div className="stay-tuned-visual" aria-hidden="true">
              <img
                src="/images/stay-tuned-building.webp"
                alt=""
                width={1024}
                height={576}
                fetchPriority="high"
                decoding="async"
                className="stay-tuned-building-img"
              />
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
