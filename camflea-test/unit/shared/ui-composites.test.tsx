import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StatusPill } from "@/shared/ui/feedback/status-pill";
import { EmptyState } from "@/shared/ui/layout/empty-state";
import { PageTitle } from "@/shared/ui/layout/page-title";

describe("shared/ui feedback and layout primitives", () => {
  it("renders StatusPill, EmptyState, and PageTitle", () => {
    render(
      <div>
        <PageTitle eyebrow="MARKETPLACE" title="Campus finds" subtitle="Trade locally" />
        <StatusPill status="available" />
        <EmptyState icon={<span />} title="Nothing yet" copy="Check back soon." />
      </div>,
    );

    expect(screen.getByText("Campus finds")).toBeInTheDocument();
    expect(screen.getByText("available")).toBeInTheDocument();
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
  });
});
