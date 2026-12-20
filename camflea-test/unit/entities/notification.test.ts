import { describe, expect, it } from "vitest";

import { countUnreadNotifications } from "@/entities/notification";

describe("entities/notification", () => {
  it("counts unread notifications accurately", () => {
    expect(
      countUnreadNotifications([
        { is_read: false },
        { is_read: true },
        { is_read: false },
      ]),
    ).toBe(2);
    expect(countUnreadNotifications([])).toBe(0);
  });
});
