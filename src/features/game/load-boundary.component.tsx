import { Component, type ReactNode, Suspense } from "react";

/** Props of {@link LoadBoundary}. */
interface LoadBoundaryProps {
  /** Lazy content. */
  children: ReactNode;
  /** Goes back to where the content was opened. */
  onBack: () => void;
}

/** State of {@link LoadBoundary}. */
interface LoadBoundaryState {
  /** Loading or showing the content failed. */
  failed: boolean;
}

/**
 * Shows a still text while a game is loaded, and a way out when that fails, e.g.
 * offline before the service worker has stored all games.
 */
export class LoadBoundary extends Component<LoadBoundaryProps, LoadBoundaryState> {
  override state: LoadBoundaryState = { failed: false };

  /** Switches to the error text. */
  static getDerivedStateFromError(): LoadBoundaryState {
    return { failed: true };
  }

  override render() {
    if (this.state.failed) {
      return (
        <div className="notice" role="alert">
          <h2>This game could not be loaded</h2>
          <p>Go online once so the tablet can store it, then try again.</p>
          <div className="row">
            <button type="button" onClick={this.props.onBack}>
              Back
            </button>
            <button type="button" className="pri" onClick={() => window.location.reload()}>
              Reload
            </button>
          </div>
        </div>
      );
    }

    return (
      <Suspense
        fallback={
          <div className="notice" role="status">
            Loading…
          </div>
        }
      >
        {this.props.children}
      </Suspense>
    );
  }
}
