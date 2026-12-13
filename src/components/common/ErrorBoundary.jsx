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
            <h1 id="error-boundary-title">Something went wrong.</h1>
            <p>This page couldn’t load. Please try again.</p>
            <div className="error-boundary-actions">
              <button
                type="button"
                className="error-boundary-reload"
                onClick={this.handleReload}
              >
                Try again
              </button>
              <a href="/" className="error-boundary-home">
                Return home
              </a>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
