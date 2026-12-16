import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterContextProvider } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";

import { BrowsePage } from "@/features/browse/catalog/browse-page";
import type { BrowsePageData } from "@/features/browse/catalog/browse-page";
import { routeTree } from "@/routeTree.gen";

function renderBrowsePage(element: ReactElement) {
  const router = createRouter({
    routeTree,
    context: { queryClient: new QueryClient() },
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  return render(<RouterContextProvider router={router}>{element}</RouterContextProvider>);
}

const data: BrowsePageData = {
  listings: [
    {
      id: "book-1",
      title: "Calculus book",
      description: "Clean textbook",
      category: "books & school supplies",
      condition: "gently used",
      meeting_place: "Library",
      price_type: "single",
      price: 500,
      price_min: null,
      price_max: null,
      photos: [],
      seller_id: "seller-1",
      status: "available",
      created_at: "2026-11-10T00:00:00.000Z",
      updated_at: "2026-11-10T00:00:00.000Z",
    },
  ],
  sellers: { "seller-1": { name: "Alex Student", school: "Campus" } },
};

describe("BrowsePage", () => {
  it("loads real listing cards and filters them by search text", async () => {
    const loadListings = vi.fn().mockResolvedValue(data);
    renderBrowsePage(<BrowsePage loadListings={loadListings} />);

    expect(
      await screen.findByRole("link", { name: /Calculus book/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("Alex Student")).toBeInTheDocument();

    fireEvent.change(
      screen.getByRole("searchbox", { name: "Search listings" }),
      {
        target: { value: "nonexistent" },
      },
    );

    await waitFor(() =>
      expect(
        screen.queryByRole("link", { name: /Calculus book/i }),
      ).not.toBeInTheDocument(),
    );
    expect(screen.getByText(/No listings match/)).toBeInTheDocument();
  });

  it("keeps filters in a collapsible navbar above the catalog", async () => {
    renderBrowsePage(<BrowsePage listings={data.listings} />);

    const showFilters = screen.getByRole("button", { name: /Show filters/i });
    expect(document.getElementById("browse-filter-panel")).toHaveAttribute("hidden");

    fireEvent.click(showFilters);

    expect(screen.getByRole("button", { name: /Hide filters/i })).toBeInTheDocument();
    expect(document.getElementById("browse-filter-panel")).not.toHaveAttribute("hidden");
    expect(screen.getByLabelText("Condition")).toBeInTheDocument();
  });

  it("clears empty search filters and opens the Ask CamFlea dialog", async () => {
    renderBrowsePage(<BrowsePage listings={data.listings} />);

    fireEvent.change(screen.getByRole("searchbox", { name: "Search listings" }), {
      target: { value: "nonexistent" },
    });
    expect(await screen.findByText(/No listings match/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(await screen.findByRole("link", { name: /Calculus book/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Ask CamFlea" }));
    expect(await screen.findByLabelText("Your question")).toBeInTheDocument();
  });
});
