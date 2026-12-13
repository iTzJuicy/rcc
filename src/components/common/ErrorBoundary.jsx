import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
    import("../../services/sentry")
      .then(({ captureException }) => captureException(error, errorInfo))
      .catch(() => {});
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <main
          className="error-boundary-wrapper"
          role="alert"
          aria-labelledby="error-boundary-title"
        >
          <div className="error-boundary-shell">
            <header className="error-boundary-brand">
              <span className="error-boundary-brand-mark" aria-hidden="true">
                R
              </span>
              <span className="error-boundary-brand-name">
                <strong>RCC</strong>
                <small>INFRASTRUCTURE</small>
              </span>
              <span className="error-boundary-status">
                <span aria-hidden="true" />
                TEMPORARY INTERRUPTION
              </span>
            </header>

            <section className="error-boundary-card">
              <div className="error-boundary-art" aria-hidden="true">
                <span className="error-boundary-art-index">RCC / 01</span>
                <svg viewBox="0 0 420 300" fill="none">
                  <path d="M45 246h330M72 246V118l98-58v186M170 246V96l112-44v194M282 246V133l66-35v148" />
                  <path d="M91 141h25m-25 28h25m-25 28h25m83-92h29m-29 31h29m-29 31h29m-29 31h29m71-45h19m-19 29h19m-19 29h19" />
                  <path className="error-boundary-art-accent" d="M42 246h336M170 60v-23m0 0h62m-62 0v23" />
                  <path d="M58 118h32m80-58 45 18m67-26 48 32" />
                </svg>
                <span className="error-boundary-art-caption">
                  QUALITY · CARE · COMMITMENT
                </span>
              </div>

              <div className="error-boundary-content">
                <p className="error-boundary-eyebrow">A MOMENTARY SETBACK</p>
                <h1 id="error-boundary-title">Let’s get you back on track.</h1>
                <p className="error-boundary-description">
                  This page didn’t load as expected. Give it another try, or
                  head back to the RCC home page.
                </p>

                <div className="error-boundary-actions">
                  <button
                    type="button"
                    className="error-boundary-reload"
                    onClick={this.handleReload}
                  >
                    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <path d="M16.5 9.2A6.6 6.6 0 0 0 5 5.3L3.5 6.8M3.5 6.8V3.5m0 3.3h3.3M3.5 10.8A6.6 6.6 0 0 0 15 14.7l1.5-1.5m0 0v3.3m0-3.3h-3.3" />
                    </svg>
                    Try again
                  </button>
                  <a href="/" className="error-boundary-home">
                    Return home
                    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <path d="M4 10h12m-5-5 5 5-5 5" />
                    </svg>
                  </a>
                </div>

                <p className="error-boundary-help">
                  If the problem continues, wait a moment and try once more.
                </p>
              </div>
            </section>

            <footer className="error-boundary-footer">
              <span>RCC Infrastructure</span>
              <span>Building spaces. Creating legacies.</span>
            </footer>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
