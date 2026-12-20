import { describe, expect, it } from "vitest";

import { AuthPage } from "@/pages/auth";
import { BrowsePage } from "@/pages/browse";
import { LandingPage } from "@/pages/landing";
import { LegalPage } from "@/pages/legal";
import { ListingPage } from "@/pages/listing";
import { SellPage } from "@/pages/sell";
import { PublicStudentProfile } from "@/pages/student-profile";
import { AdminDashboard } from "@/pages/admin";

describe("pages layer complete surface", () => {
  it("exports every route screen from dedicated src/pages slices", () => {
    expect(typeof AuthPage).toBe("function");
    expect(typeof BrowsePage).toBe("function");
    expect(typeof LandingPage).toBe("function");
    expect(typeof LegalPage).toBe("function");
    expect(typeof ListingPage).toBe("function");
    expect(typeof SellPage).toBe("function");
    expect(typeof PublicStudentProfile).toBe("function");
    expect(typeof AdminDashboard).toBe("function");
  });
});
