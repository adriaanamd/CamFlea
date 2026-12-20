import { beforeEach, describe, expect, it, vi } from "vitest";

const invokeMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api/transport", () => ({
  invokeFunction: invokeMock,
}));

import { reportApi } from "@/entities/report";
import { feedbackApi } from "@/entities/feedback";

describe("entities/report & entities/feedback", () => {
  beforeEach(() => {
    invokeMock.mockReset();
  });

  it("loads staff reports and report evidence via Edge Functions", async () => {
    invokeMock.mockResolvedValueOnce({ allowed: true, reports: [] });
    await reportApi.staffReports("open", 2);
    expect(invokeMock).toHaveBeenCalledWith("staff-reports", {
      searchParams: { status: "open", page: "2" },
    });

    invokeMock.mockResolvedValueOnce({ urls: [] });
    await reportApi.reportEvidence("rep-1");
    expect(invokeMock).toHaveBeenLastCalledWith("report-evidence", {
      searchParams: { reportId: "rep-1" },
    });
  });

  it("loads seller reviews via feedback Edge Function", async () => {
    invokeMock.mockResolvedValueOnce({ reviews: [] });
    await feedbackApi.sellerReviews("seller-1");
    expect(invokeMock).toHaveBeenCalledWith("feedback", {
      searchParams: { sellerId: "seller-1" },
    });
  });
});
