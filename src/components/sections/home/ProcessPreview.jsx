
import { Link } from "react-router-dom";
import Container from "../../common/Container";
import Icon from "../../common/Icon";
import useReveal from "../../../hooks/useReveal";
import { useSiteContent } from "../../../hooks/useSiteContent";

const defaultProcessSteps = [
  {
    number: "01",
    title: "Consultation",
    description: "Understanding your needs",
  },
  {
    number: "02",
    title: "Planning",
    description: "Design & approvals",
  },
  {
    number: "03",
    title: "Execution",
    description: "Quality construction",
  },
  {
    number: "04",
    title: "Handover",
    description: "On-time delivery",
  },
];

function renderLines(text) {
  const lines = String(text || "").split("\n");
  return lines.map((line, idx) => (
    <span key={idx}>
      {line}
      {idx < lines.length - 1 && <br />}
    </span>
  ));
}

export default function ProcessPreview() {
  const { ref, isVisible } = useReveal();
  const { content } = useSiteContent();
  const homeContent = content?.home || {};
  const dynamicSteps = Array.isArray(content?.process?.steps) ? content.process.steps : [];

  const eyebrow = homeContent.processEyebrow || "Our Process";
  const title = homeContent.processTitle || "From Vision\nto Reality.";
  const description =
    homeContent.processDescription ||
    "We follow a structured and transparent process to ensure quality construction and timely delivery in every project we undertake.";

  const processSteps =
    dynamicSteps.length > 0
      ? dynamicSteps.slice(0, 4).map((step, idx) => ({
          number: String(idx + 1).padStart(2, "0"),
          title: step.title || defaultProcessSteps[idx]?.title || "",
          description: step.summary || step.description || defaultProcessSteps[idx]?.description || "",
        }))
      : defaultProcessSteps;

  return (
    <section ref={ref} className={`process-preview ${isVisible ? "is-visible" : ""}`} id="process">
      <Container className="process-preview-container">
        <div className="process-preview-header">
          <div className="process-preview-heading">
            <p className="eyebrow">
              {eyebrow}
              <span className="process-eyebrow-line" />
            </p>

            <h2 className="process-preview-title">
              {renderLines(title)}
            </h2>
          </div>

          <div className="process-preview-summary">
            <p>{description}</p>
          </div>

          <Link to="/process" className="process-preview-button">
            <span>Our Process</span>
            <Icon name="arrowRight" size={17} />
          </Link>
        </div>

        <div className="process-timeline">
          <div className="process-timeline-track" />

          {processSteps.map((step, index) => (
            <div className="process-step reveal-item" style={{ "--reveal-index": index }} key={step.number}>
              <span
                className={`process-step-number ${
                  index === 0 ? "active" : ""
                }`}
              >
                {step.number}
              </span>

              <div className="process-step-content">
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
