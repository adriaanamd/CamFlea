import { render, screen } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterContextProvider } from "@tanstack/react-router";
import { describe, expect, it, vi } from "vitest";
import { OwnedListings } from "@/features/listings/owned-listings";
import type { Listing } from "@/lib/camflea-api";
import { routeTree } from "@/routeTree.gen";

function renderWithRouter(ui: React.ReactElement) {
  const router = createRouter({
    routeTree,
    context: { queryClient: new QueryClient() },
    history: createMemoryHistory({ initialEntries: ["/profile"] }),
  });
  return render(<RouterContextProvider router={router}>{ui}</RouterContextProvider>);
}

const listings: Listing[] = [
  {
    id: "l-1",
    title: "Graphing Calculator",
    description: "Works great",
    category: "Books & School Supplies",
    condition: "Good",
    meeting_place: "Library",
    price_type: "single",
    price: 800,
    price_min: null,
    price_max: null,
    photos: [],
    seller_id: "me",
    status: "available",
    created_at: "2026-11-24T00:00:00.000Z",
    updated_at: "2026-11-24T00:00:00.000Z",
  },
  {
    id: "l-2",
    title: "Old Lamp",
    description: "Removed item",
    category: "Home & Dorm",
    condition: "Fair",
    meeting_place: "Gate",
    price_type: "single",
    price: 200,
    price_min: null,
    price_max: null,
    photos: [],
    seller_id: "me",
    status: "removed",
    created_at: "2026-11-20T00:00:00.000Z",
    updated_at: "2026-11-20T00:00:00.000Z",
  },
];

describe("OwnedListings", () => {
  it("renders active listings inside the profile shop card and hides removed ones", () => {
    renderWithRouter(<OwnedListings listings={listings} refresh={vi.fn()} />);

    expect(screen.getByRole("region", { name: "My listings" })).toBeInTheDocument();
    expect(screen.getByText("Graphing Calculator")).toBeInTheDocument();
    expect(screen.queryByText("Old Lamp")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove" })).toBeInTheDocument();
  });
});
