import { ArrowLeft } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { agreements } from "@/features/legal/agreements";

export type LegalDocument = (typeof agreements)[number]["key"];

const SECTION_HEADINGS = new Set([
  "Warnable Offenses",
  "Restrictable Offenses",
  "Bannable Offenses",
]);

function renderLineWithEmail(text: string) {
  const match = text.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
  if (!match) return text;
  const email = match[0];
  const [before, after] = text.split(email);
  return (
    <>
      {before}
      <a
        href={`mailto:${email}`}
        className="break-all font-medium text-primary underline underline-offset-2"
      >
        {email}
      </a>
      {after}
    </>
  );
}

export function LegalPage({ document }: { document: LegalDocument }) {
  const content = agreements.find((item) => item.key === document) ?? agreements[0];
  return (
    <main className="content-view mx-auto max-w-3xl space-y-5">
      <Link
        to="/auth"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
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
      <article className="form-section space-y-3.5">
        {content.lines.map((line, index) => {
          if (SECTION_HEADINGS.has(line)) {
            return (
              <h2
                key={index}
                className="pt-3 font-[var(--font-display)] text-lg font-semibold text-foreground"
              >
                {line}
              </h2>
            );
          }
          if (line.startsWith("- ")) {
            return (
              <p
                key={index}
                className="pl-5 text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]"
              >
                • {renderLineWithEmail(line.slice(2))}
              </p>
            );
          }
          return (
            <p
              key={index}
              className={
                index === 0
                  ? "font-semibold text-foreground [overflow-wrap:anywhere]"
                  : "leading-relaxed text-muted-foreground [overflow-wrap:anywhere]"
              }
            >
              {renderLineWithEmail(line)}
            </p>
          );
        })}
      </article>
    </main>
  );
}
