import { ArrowLeft } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { agreements } from "@/features/legal/agreements";

export type LegalDocument = (typeof agreements)[number]["key"];

export function LegalPage({ document }: { document: LegalDocument }) {
  const content = agreements.find((item) => item.key === document) ?? agreements[0];
  return (
    <main className="content-view mx-auto max-w-3xl space-y-6">
      <Link
        to="/auth"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
      >
        <ArrowLeft size={16} aria-hidden="true" /> Back to CamFlea
      </Link>
      <header className="page-heading">
        <div>
          <p className="eyebrow">CAMFLEA COMMUNITY GUIDE</p>
          <h1>{content.title}</h1>
          <p className="page-intro">Please read this document before using the marketplace.</p>
        </div>
      </header>
      <article className="form-section space-y-4">
        {content.lines.map((line, index) => (
          <p
            key={index}
            className={
              index === 0
                ? "font-semibold text-foreground"
                : "leading-relaxed text-muted-foreground"
            }
          >
            {line}
          </p>
        ))}
      </article>
    </main>
  );
}
