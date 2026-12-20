import { describe, expect, it } from "vitest";

import { NotificationsPage } from "@/pages/notifications";
import { ProfilePage } from "@/pages/profile";
import { TransactionsPage } from "@/pages/transactions";
import { MessagePage } from "@/pages/messages";

describe("pages layer compositions", () => {
  it("exports marketplace page components from dedicated page slices", () => {
    expect(typeof NotificationsPage).toBe("function");
    expect(typeof ProfilePage).toBe("function");
    expect(typeof TransactionsPage).toBe("function");
    expect(typeof MessagePage).toBe("function");
  });
});
