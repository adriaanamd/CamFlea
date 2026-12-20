import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AdminApiDocs } from "@/features/admin-api-docs/admin-api-docs";
import { CAMFLEA_API_ENDPOINTS } from "@/features/admin-api-docs/api-docs-spec";

describe("AdminApiDocs", () => {
  it("renders OpenAPI header, KPI totals, and domain tag groups", () => {
    render(<AdminApiDocs />);

    expect(screen.getByRole("heading", { name: "API documentation" })).toBeInTheDocument();
    expect(screen.getByText("OAS 3.1.0")).toBeInTheDocument();
    expect(screen.getByText("CamFlea Marketplace API")).toBeInTheDocument();
    expect(
      screen.getByText((_, node) => node?.textContent === `Showing ${CAMFLEA_API_ENDPOINTS.length} of ${CAMFLEA_API_ENDPOINTS.length}`),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Auth & Security" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Trust, Safety & Admin" })).toBeInTheDocument();
  });

  it("filters endpoints by search query, HTTP method, and access level", () => {
    render(<AdminApiDocs />);

    const searchInput = screen.getByLabelText("Search API endpoints");
    fireEvent.change(searchInput, {
      target: { value: "admin-workspace" },
    });

    expect(screen.getAllByText("/functions/v1/admin-workspace")).toHaveLength(2);
    expect(screen.queryByText("/functions/v1/auth-session")).not.toBeInTheDocument();

    fireEvent.click(
      within(screen.getByRole("group", { name: "HTTP method filter" })).getByRole("button", {
        name: "POST",
      }),
    );
    expect(screen.getAllByText("/functions/v1/admin-workspace")).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    fireEvent.click(
      within(screen.getByRole("group", { name: "HTTP method filter" })).getByRole("button", {
        name: "ALL",
      }),
    );
    fireEvent.change(screen.getByRole("combobox", { name: "Access level" }), {
      target: { value: "admin" },
    });
    expect(
      screen.getByText((_, node) => node?.textContent === `Showing 2 of ${CAMFLEA_API_ENDPOINTS.length}`),
    ).toBeInTheDocument();
  });

  it("toggles security drawer and copies OpenAPI JSON spec", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(<AdminApiDocs />);

    fireEvent.click(screen.getByRole("button", { name: /Authorize & headers/i }));
    expect(screen.getByRole("region", { name: "Security schemes" })).toBeInTheDocument();
    expect(screen.getByText("SupabaseBearerJwt")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Copy OpenAPI JSON/i }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0]?.[0]).toContain('"openapi": "3.1.0"');
  });

  it("expands an endpoint and executes live Try it out request", async () => {
    const executeEndpoint = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      durationMs: 42,
      data: { allowed: true, reports: [{ id: "r1" }] },
    });

    render(<AdminApiDocs executeEndpoint={executeEndpoint} />);

    fireEvent.change(screen.getByLabelText("Search API endpoints"), {
      target: { value: "staff-reports" },
    });

    const getSummary = screen.getByRole("button", {
      name: /GET \/functions\/v1\/staff-reports/i,
    });
    fireEvent.click(getSummary);

    const card = getSummary.closest("article");
    expect(card).not.toBeNull();

    fireEvent.click(within(card!).getByRole("button", { name: "Try it out" }));
    fireEvent.change(within(card!).getByLabelText("status"), {
      target: { value: "open" },
    });
    fireEvent.click(within(card!).getByRole("button", { name: "Execute" }));

    await waitFor(() =>
      expect(executeEndpoint).toHaveBeenCalledWith(
        expect.objectContaining({ id: "staff-reports-get", functionName: "staff-reports" }),
        expect.objectContaining({ status: "open", page: "0" }),
        "",
      ),
    );

    expect(within(card!).getByRole("status")).toHaveTextContent("Server response · 200 OK · 42 ms");
    expect(within(card!).getByRole("status")).toHaveTextContent('"allowed": true');
  });
});
