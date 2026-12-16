import { Link } from "@tanstack/react-router";
import { ArrowRight, MessageCircle, Plus, SlidersHorizontal, Tag } from "lucide-react";
import { features, transactionSteps } from "./landing-content";

import { LISTING_CATEGORIES } from "@/lib/domain/listings";

export function LandingInfo() {
  return (
    <>
      {/* How Campus E-Commerce Works */}
      <section
        id="landing-how-it-works"
        className="landing-section"
        aria-labelledby="landing-steps-heading"
      >
        <div className="landing-section-header">
          <div>
            <p className="eyebrow">HOW CAMFLEA WORKS</p>
            <h2 id="landing-steps-heading">From campus cart to in-person hand-off</h2>
          </div>
          <Link to="/auth" className="landing-text-action">
            Create your student account <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <div className="landing-steps-grid">
          {transactionSteps.map(({ step, icon: Icon, title, copy }) => (
            <article key={step} className="landing-step-card">
              <div className="landing-step-top">
                <span className="landing-step-icon" aria-hidden="true">
                  <Icon size={20} />
                </span>
                <span className="landing-step-number">STEP {step}</span>
              </div>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Core Trust Pillars (Why CamFlea) */}
      <section className="landing-features" aria-label="Why CamFlea">
        {features.map(({ icon: Icon, title, copy }) => (
          <article key={title}>
            <span aria-hidden="true">
              <Icon size={22} />
            </span>
            <h2>{title}</h2>
            <p>{copy}</p>
          </article>
        ))}
      </section>

      {/* Seller Merchandising Callout Banner */}
      <section className="landing-section" aria-labelledby="landing-seller-heading">
        <div className="landing-seller-banner">
          <div className="landing-seller-copy">
            <p className="eyebrow">SELL ON YOUR CAMPUS</p>
            <h2 id="landing-seller-heading">Turn extra textbooks & gear into campus cash</h2>
            <p>
              List up to 5 photos, pick your preferred campus meet-up spot, and choose how you price
              your item: set a fixed Peso price, offer a price range, or let buyers message you with
              an offer.
            </p>
            <div className="landing-seller-tags">
              <span>
                <Tag size={14} aria-hidden="true" /> Fixed PHP price
              </span>
              <span>
                <SlidersHorizontal size={14} aria-hidden="true" /> Flexible price range
              </span>
              <span>
                <MessageCircle size={14} aria-hidden="true" /> Discuss price in chat
              </span>
            </div>
          </div>
          <div className="landing-seller-cta">
            <Link to="/auth" className="landing-cta">
              <Plus size={18} aria-hidden="true" />
              <span>Start selling on CamFlea</span>
            </Link>
            <small>Takes less than a minute · Student account required</small>
          </div>
        </div>
      </section>
    </>
  );
}

export function LandingFooter({
  selectCategory,
}: {
  selectCategory: (category: string, scroll?: boolean) => void;
}) {
  return (
    <footer className="landing-footer">
      <div className="landing-footer-grid">
        <div className="landing-footer-brand">
          <img src="/camflea-assets/logo.png" alt="CamFlea" />
          <p>
            The verified student marketplace for campus buying, selling, and safe in-person
            hand-offs.
          </p>
        </div>

        <div className="landing-footer-col">
          <strong>Shop Departments</strong>
          <ul>
            {LISTING_CATEGORIES.map((cat) => (
              <li key={cat}>
                <button type="button" onClick={() => selectCategory(cat, true)}>
                  {cat}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="landing-footer-col">
          <strong>Student Account</strong>
          <ul>
            <li>
              <Link to="/auth">Log in</Link>
            </li>
            <li>
              <Link to="/auth">Create student account</Link>
            </li>
            <li>
              <Link to="/auth">Post an item for sale</Link>
            </li>
            <li>
              <Link to="/auth">My cart & transactions</Link>
            </li>
          </ul>
        </div>

        <div className="landing-footer-col">
          <strong>Campus Safety</strong>
          <ul>
            <li>Meet in well-lit campus landmarks</li>
            <li>Inspect items before confirming receipt</li>
            <li>Keep conversations inside CamFlea chat</li>
            <li>Report suspicious listings to campus staff</li>
          </ul>
        </div>
      </div>
      <div className="landing-footer-bottom">© CamFlea · Buy a little closer.</div>
    </footer>
  );
}
