import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterContextProvider } from "@tanstack/react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

const apiMocks = vi.hoisted(() => ({
  sellerReviews: vi.fn(),
  publicStudentProfile: vi.fn(),
  sendMessage: vi.fn(),
  currentUserId: vi.fn(),
}));

vi.mock("@/lib/camflea-api", () => ({
  camfleaApi: {
    sellerReviews: apiMocks.sellerReviews,
    publicStudentProfile: apiMocks.publicStudentProfile,
    sendMessage: apiMocks.sendMessage,
  },
  currentUserId: apiMocks.currentUserId,
  resolvePhotoUrls: vi.fn(async () => []),
}));

import { routeTree } from "@/routeTree.gen";
import { PublicStudentProfile } from "@/features/profiles/public-student-profile";

const studentId = "00000000-0000-4000-8000-000000000001";
const viewerId = "00000000-0000-4000-8000-000000000002";

const student = {
  user_id: studentId,
  first_name: "Ari",
  last_name: "Student",
  school: "Columban College",
  program: "Computer Science",
  year_level: "2nd year",
  profile_image: null,
  bio: "I like useful finds.",
};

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
  seller_id: studentId,
  created_at: "2026-12-01T00:00:00.000Z",
  updated_at: "2026-12-01T00:00:00.000Z",
};

function prepareProfile(
  profile: Record<string, unknown> | null = student,
  listings: Record<string, unknown>[] = [listing],
) {
  apiMocks.publicStudentProfile.mockResolvedValue({ profile, listings });
  apiMocks.currentUserId.mockResolvedValue(viewerId);
}

function renderProfile() {
  const router = createRouter({
    routeTree,
    context: { queryClient: new QueryClient() },
    history: createMemoryHistory({ initialEntries: [`/students/${studentId}`] }),
  });
  return {
    router,
    ...render(
      <RouterContextProvider router={router}>
        <PublicStudentProfile studentId={studentId} />
      </RouterContextProvider>,
    ),
  };
}

describe("PublicStudentProfile", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    apiMocks.sellerReviews.mockResolvedValue({ reviews: [] });
  });

  it("shows the seller's recent feedback without buyer identifiers", async () => {
    prepareProfile();
    apiMocks.sellerReviews.mockResolvedValue({reviews: [
      {rating: 5, message: "Quick pickup", created_at: "2026-12-12"},
      {rating: 4, message: "Helpful", created_at: "2026-12-13"},
    ]});
    renderProfile();
    fireEvent.click(await screen.findByText(/4\.5 \/ 5 · Recent seller reviews/));
    expect(screen.getByText("Quick pickup")).toBeVisible();
    expect(apiMocks.sellerReviews).toHaveBeenCalledWith(studentId);
  });

  it("shows a loading state while the profile request is pending", () => {
    apiMocks.publicStudentProfile.mockReturnValue(new Promise(() => {}));
    apiMocks.currentUserId.mockResolvedValue(viewerId);

    renderProfile();

    expect(screen.getByRole("status")).toHaveTextContent("Loading student profile");
  });

  it("offers sign-in when the visitor is signed out", async () => {
    apiMocks.publicStudentProfile.mockRejectedValue(new Error("Sign in to continue."));
    apiMocks.currentUserId.mockResolvedValue(null);

    renderProfile();

    expect(
      await screen.findByRole("heading", { name: "Sign in to view student profiles" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/auth");
  });

  it("shows an unavailable state when the profile does not exist", async () => {
    prepareProfile(null, []);

    renderProfile();

    expect(await screen.findByRole("heading", { name: "Student profile unavailable" })).toBeVisible();
  });

  it("retries a failed profile request", async () => {
    apiMocks.publicStudentProfile
      .mockRejectedValueOnce(new Error("Network request failed"))
      .mockResolvedValueOnce({ profile: student, listings: [] });
    apiMocks.currentUserId.mockResolvedValue(viewerId);

    renderProfile();

    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("heading", { name: "Ari Student" })).toBeVisible();
    expect(apiMocks.publicStudentProfile).toHaveBeenCalledTimes(2);
  });

  it("shows approved profile fields and available listings without private data or invented ratings", async () => {
    prepareProfile(
      {
        ...student,
        email: "private@example.test",
        is_banned: true,
        rating: 5,
      },
      [listing],
    );

    renderProfile();

    expect(await screen.findByRole("heading", { name: "Ari Student" })).toBeVisible();
    expect(screen.getByText("Columban College")).toBeVisible();
    expect(screen.getByText("Computer Science")).toBeVisible();
    expect(screen.getByText("2nd year")).toBeVisible();
    expect(screen.getByText("I like useful finds.")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Calculus book" })).toBeVisible();
    expect(screen.queryByText("private@example.test")).not.toBeInTheDocument();
    expect(screen.queryByText(/banned|rating|stars/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/\b[0-9]+\s+(items|ratings|reviews)\b/i)).not.toBeInTheDocument();
  });

  it("shows a plain empty state when the student has no available listings", async () => {
    prepareProfile(student, []);

    renderProfile();

    expect(await screen.findByRole("heading", { name: "Ari Student" })).toBeVisible();
    expect(screen.getByText("No available items right now.")).toBeVisible();
  });

  it("sends a trimmed message and announces success", async () => {
    prepareProfile();
    apiMocks.sendMessage.mockResolvedValue({ ok: true });

    renderProfile();

    fireEvent.change(await screen.findByRole("textbox", { name: "Message to Ari Student" }), {
      target: { value: "  Hello about your book.  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() => expect(apiMocks.sendMessage).toHaveBeenCalledWith(studentId, "Hello about your book."));
    expect(await screen.findByRole("status")).toHaveTextContent("Message sent.");
  });

  it("keeps the message and reports a send failure accessibly", async () => {
    prepareProfile();
    apiMocks.sendMessage.mockRejectedValue(new Error("Request failed"));

    renderProfile();

    const textbox = await screen.findByRole("textbox", { name: "Message to Ari Student" });
    fireEvent.change(textbox, { target: { value: "Could we meet at the library?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Your message couldn’t be sent. Please try again.",
    );
    expect(textbox).toHaveValue("Could we meet at the library?");
  });

  it("shows edit access and no message form on the owner's profile", async () => {
    prepareProfile(student, [listing]);
    apiMocks.currentUserId.mockResolvedValue(studentId);

    renderProfile();

    expect(await screen.findByRole("heading", { name: "Ari Student" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Edit profile" })).toHaveAttribute("href", "/profile");
    expect(screen.queryByRole("link", { name: "Ari Student" })).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Message to Ari Student" })).not.toBeInTheDocument();
  });
});
