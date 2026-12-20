import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";

describe("shared/ui primitives", () => {
  it("renders Button and Badge from shared/ui", () => {
    render(
      <div>
        <Button type="button">Save item</Button>
        <Badge>Available</Badge>
      </div>,
    );

    expect(screen.getByRole("button", { name: "Save item" })).toBeInTheDocument();
    expect(screen.getByText("Available")).toBeInTheDocument();
  });
});
