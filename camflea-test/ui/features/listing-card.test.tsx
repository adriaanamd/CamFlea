import { render, screen } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterContextProvider } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { ListingCard } from "@/features/listings/listing-card";
import { routeTree } from "@/routeTree.gen";

const listing = {
  id: "00000000-0000-4000-8000-000000000003",
  title: "Calculus book",
  description: "Notes included",
  category: "Books & School Supplies",
  condition: "Good",
  meeting_place: "Library",
  photos: [],
  price_type: "single",
  price: 100,
  price_min: null,
  price_max: null,
  status: "available",
  seller_id: "00000000-0000-4000-8000-000000000001",
  created_at: "2026-12-01T00:00:00.000Z",
  updated_at: "2026-12-01T00:00:00.000Z",
} as const;

function renderListingCard() {
  const router = createRouter({
    routeTree,
    context: { queryClient: new QueryClient() },
    history: createMemoryHistory({ initialEntries: ["/browse"] }),
  });
  return render(
    <RouterContextProvider router={router}>
      <ListingCard listing={listing} seller="Ari Student" />
    </RouterContextProvider>,
  );
}

describe("ListingCard", () => {
  it("links the seller identity to the public student profile without nesting links", () => {
    const { container } = renderListingCard();

    expect(screen.getByRole("link", { name: "Ari Student" })).toHaveAttribute(
      "href",
      `/students/${listing.seller_id}`,
    );
    expect(container.querySelector("a a")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Calculus book/ })).toHaveAttribute(
      "href",
      `/listing/${listing.id}`,
    );
  });
});
