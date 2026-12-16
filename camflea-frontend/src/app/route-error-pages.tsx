import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

export function NotFoundComponent() {
  return (
    <main className="camflea-standalone-state">
      <section className="camflea-state-card">
        <img src="/camflea-assets/logo.png" alt="CamFlea" />
        <span className="eyebrow">CAMFLEA MARKETPLACE</span>
        <strong className="camflea-state-code">404</strong>
        <h1>That page wandered off.</h1>
        <p>The page you’re looking for doesn’t exist or has moved.</p>
        <Link to="/browse" className="camflea-state-action">
          Browse listings
        </Link>
      </section>
    </main>
  );
}

export function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();

  return (
    <main className="camflea-standalone-state">
      <section className="camflea-state-card">
        <img src="/camflea-assets/logo.png" alt="CamFlea" />
        <span className="eyebrow">A SMALL DETOUR</span>
        <h1>This page didn’t load.</h1>
        <p>Something went wrong on our end. Try again or head back to the marketplace.</p>
        <div className="camflea-state-actions">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="camflea-state-action"
          >
            Try again
          </button>
          <Link to="/browse" className="camflea-state-action camflea-state-action-secondary">
            Browse listings
          </Link>
        </div>
      </section>
    </main>
  );
}
