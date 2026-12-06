
import { Link } from "react-router-dom";
import Container from "../../common/Container";
import Icon from "../../common/Icon";
import useReveal from "../../../hooks/useReveal";
import { useSiteContent } from "../../../hooks/useSiteContent";

const defaultHighlights = [
  {
    title: "Quality",
    subtitle: "Assurance",
    iconName: "award",
  },
  {
    title: "On-Time",
    subtitle: "Delivery",
    iconName: "clock",
  },
  {
    title: "Modern",
    subtitle: "Infrastructure",
    iconName: "city",
  },
  {
    title: "Sustainable",
    subtitle: "Development",
    iconName: "leaf",
  },
];

const iconFromAbout = {
  "fa-award": "award",
  "fa-clock": "clock",
  "fa-city": "city",
  "fa-leaf": "leaf",
};

function renderWhyTitle(text) {
  const lines = String(text || "").split("\n").filter(Boolean);
  if (lines.length === 0) return null;
  return lines.map((line, idx) => {
    const isLast = idx === lines.length - 1;
    return (
      <span key={idx}>
        {isLast ? <span>{line}</span> : line}
        {!isLast && <br />}
      </span>
    );
  });
}

export default function WhyChooseUs() {
  const { ref, isVisible } = useReveal();
  const { content } = useSiteContent();
  const homeContent = content?.home || {};
  const aboutValues = Array.isArray(content?.about?.values) ? content.about.values : [];

  const eyebrow = homeContent.whyChooseEyebrow || "Why Choose RCC";
  const title = homeContent.whyChooseTitle || "Building Trust.\nCreating the\nFuture.";
  const description =
    homeContent.whyChooseDescription ||
    "We combine quality workmanship, dependable project execution and thoughtful planning to create spaces that stand the test of time.";
  const buttonText = homeContent.whyChooseButtonText || "Discover RCC";

  const highlights =
    aboutValues.length > 0
      ? aboutValues.slice(0, 4).map((val, idx) => {
          const words = String(val.title || "").trim().split(/\s+/);
          const first = words[0] || defaultHighlights[idx]?.title || "";
          const rest = words.slice(1).join(" ") || defaultHighlights[idx]?.subtitle || "";
          return {
            title: first,
            subtitle: rest,
            iconName: iconFromAbout[val.icon] || defaultHighlights[idx]?.iconName || "award",
          };
        })
      : defaultHighlights;

  return (
    <section ref={ref} className={`why-choose-us ${isVisible ? "is-visible" : ""}`} id="why-choose-us">
      <div className="why-choose-us-image">
        <img
          src="/images/card4.webp"
          alt="Construction professionals working on a project"
          loading="lazy"
        />
      </div>

      <Container className="why-choose-us-container">
        <div className="why-choose-us-content reveal-item">
          <p className="eyebrow">{eyebrow}</p>

          <h2 className="why-choose-us-title">
            {renderWhyTitle(title)}
          </h2>

          <p className="why-choose-us-description">
            {description}
          </p>

          <Link to="/about" className="why-choose-us-button">
            <span>{buttonText}</span>
            <Icon name="arrowRight" size={15} />
          </Link>
        </div>

        <div className="why-choose-us-highlights">
          {highlights.map((item, idx) => (
            <div className="why-choose-us-highlight reveal-item" style={{ "--reveal-index": idx }} key={`${item.title}-${idx}`}>
              <span className="why-choose-us-icon">
                <Icon name={item.iconName} size={32} />
              </span>

              <span className="why-choose-us-highlight-text">
                <span>{item.title}</span>
                <span>{item.subtitle}</span>
              </span>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
