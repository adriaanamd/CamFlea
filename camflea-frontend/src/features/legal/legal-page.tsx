import { Link } from "@tanstack/react-router";

import { CamFleaPageShell } from "@/components/camflea-page-shell";
import { agreements } from "@/components/signup-agreements";

export type LegalDocument = (typeof agreements)[number]["key"];

export function LegalPage({ document }: { document: LegalDocument }) {
  const content = agreements.find((item) => item.key === document) ?? agreements[0];
  return (
    <CamFleaPageShell>
      <main className="content-view mx-auto max-w-3xl space-y-8">
        <Link to="/auth" className="text-sm font-semibold text-primary hover:underline">
          Back to CamFlea
        </Link>
        <header className="page-heading">
          <p className="eyebrow">CAMFLEA COMMUNITY GUIDE</p>
          <h1>{content.title}</h1>
          <p className="page-intro">Please read this document before using the marketplace.</p>
        </header>
        <article className="form-section space-y-4">
          {content.lines.map((line, index) => (
            <p
              key={index}
              className={index === 0 ? "font-semibold" : "leading-relaxed text-muted-foreground"}
            >
              {line}
            </p>
          ))}
        </article>
      </main>
    </CamFleaPageShell>
  );
}
