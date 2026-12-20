import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRouter,
  RouterContextProvider,
} from "@tanstack/react-router";
import type { ReactElement } from "react";
import * as api from "@/lib/camflea-api";
import { describe, expect, it, vi } from "vitest";
import { AccountStatusProvider } from "@/entities/student/ui/account-status-context";
import { ListingDetail } from "@/features/listings/listing-detail";
import { routeTree } from "@/routeTree.gen";

function renderListingDetail(element: ReactElement) {
  const router = createRouter({
    routeTree,
    context: { queryClient: new QueryClient() },
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  return render(
    <RouterContextProvider router={router}>{element}</RouterContextProvider>,
  );
}

describe("ListingDetail", () => {
  it("connects the default listing actions to the selected item and seller", async () => {
    vi.spyOn(api, "currentUserId").mockResolvedValue("buyer");
    const message = vi
      .spyOn(api.camfleaApi, "sendMessage")
      .mockResolvedValue({ ok: true });
    const report = vi
      .spyOn(api.camfleaApi, "submitReport")
      .mockResolvedValue({ ok: true });
    const cart = vi
      .spyOn(api.camfleaApi, "addToCart")
      .mockResolvedValue({ ok: true });
    try {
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
      const click = (name: string) =>
        fireEvent.click(screen.getByRole("button", { name }));
      click("Message seller");
      fireEvent.change(screen.getByLabelText("Message"), {
        target: { value: "Still available?" },
      });
      click("Send message");
      await waitFor(() =>
        expect(message).toHaveBeenCalledWith("seller", "Still available?", "1"),
      );
      click("Report listing");
      fireEvent.change(screen.getByLabelText("Reason for report"), {
        target: { value: "Duplicate" },
      });
      click("Submit report");
      await waitFor(() =>
        expect(report).toHaveBeenCalledWith("1", "seller", "Duplicate"),
      );
      click("Purchase");
      click("Add to cart");
      await waitFor(() => expect(cart).toHaveBeenCalledWith("1"));
    } finally {
      vi.restoreAllMocks();
    }
  });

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
    expect(
      images.every(
        (image) =>
          image.getAttribute("src") ===
          "https://cdn.example.test/calculator.png",
      ),
    ).toBe(true);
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

    expect(
      screen.getByRole("button", { name: "Message seller" }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "Purchase" })).toBeDisabled();
    expect(screen.getByText(/cannot message or purchase/i)).toBeInTheDocument();
  });

  it("cycles through multiple listing photos and opens the expanded lightbox", async () => {
    renderListingDetail(
      <ListingDetail
        listing={{
          id: "1",
          title: "Desk Lamp",
          description: "Warm LED lamp",
          category: "Home & Dorm",
          condition: "Like new",
          meeting_place: "Main Gate",
          photos: [
            "https://cdn.example.test/lamp-1.png",
            "https://cdn.example.test/lamp-2.png",
          ],
          price_type: "single",
          price: 350,
          price_min: null,
          price_max: null,
          status: "available",
          seller_id: "seller",
          created_at: "2026-01-01",
          updated_at: "2026-01-01",
        }}
      />,
    );

    expect(await screen.findByText("1 / 2")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next listing photo" }));
    expect(screen.getByText("2 / 2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Open photo larger/i }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });
});
