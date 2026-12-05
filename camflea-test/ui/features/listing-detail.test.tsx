import { render, screen } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterContextProvider } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { AccountStatusProvider } from "@/components/account-status-context";
import { ListingDetail } from "@/features/listings/listing-detail";
import { routeTree } from "@/routeTree.gen";

function renderListingDetail(element: ReactElement) {
  const router = createRouter({
    routeTree,
    context: { queryClient: new QueryClient() },
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  return render(<RouterContextProvider router={router}>{element}</RouterContextProvider>);
}

describe("ListingDetail", () => {
  it("shows the item, price, meet-up location, and unavailable status", () => {
    renderListingDetail(
      <ListingDetail
        listing={{
          id: "1",
          title: "Calculus book",
          description: "Notes included",
          category: "Books & School Supplies",
          condition: "Good",
          meeting_place: "Library",
          photos: [],
          price_type: "hidden",
          price: null,
          price_min: null,
          price_max: null,
          status: "sold",
          seller_id: "seller",
          created_at: "2026-01-01",
          updated_at: "2026-01-01",
        }}
        seller="Ari Student"
      />,
    );
    expect(
      screen.getByRole("heading", { name: "Calculus book" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Price hidden")).toBeInTheDocument();
    expect(screen.getByText(/Library/)).toBeInTheDocument();
    expect(screen.getByText(/sold/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ari Student" })).toHaveAttribute(
      "href",
      "/students/seller",
    );
  });

  it("uses the resolved photo URL for the selected image", async () => {
    renderListingDetail(
      <ListingDetail
        listing={{
          id: "1",
          title: "Calculator",
          description: "Works well",
          category: "Books & School Supplies",
          condition: "Good",
          meeting_place: "Library",
          photos: ["https://cdn.example.test/calculator.png"],
          price_type: "single",
          price: 100,
          price_min: null,
          price_max: null,
          status: "available",
          seller_id: "seller",
          created_at: "2026-01-01",
          updated_at: "2026-01-01",
        }}
      />,
    );

    await screen.findByRole("img", { name: "Calculator photo 1" });
    const images = [...document.querySelectorAll("img")];
    expect(images).toHaveLength(1);
    expect(images.every((image) => image.getAttribute("src") === "https://cdn.example.test/calculator.png")).toBe(true);
  });

  it("disables purchase and seller messaging for a restricted account", () => {
    renderListingDetail(
      <AccountStatusProvider
        value={{
          status: "restricted",
          reason: null,
          restrictionExpiresAt: null,
          warningCount: 1,
        }}
      >
        <ListingDetail
          listing={{
            id: "1",
            title: "Calculator",
            description: "Works well",
            category: "Books & School Supplies",
            condition: "Good",
            meeting_place: "Library",
            photos: [],
            price_type: "single",
            price: 100,
            price_min: null,
            price_max: null,
            status: "available",
            seller_id: "seller",
            created_at: "2026-01-01",
            updated_at: "2026-01-01",
          }}
        />
      </AccountStatusProvider>,
    );

    expect(screen.getByRole("button", { name: "Message seller" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Purchase" })).toBeDisabled();
    expect(screen.getByText(/cannot message or purchase/i)).toBeInTheDocument();
  });
});
