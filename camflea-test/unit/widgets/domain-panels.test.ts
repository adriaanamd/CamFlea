import { describe, expect, it } from "vitest";

import { ConversationList, MessageComposer, MessageThread } from "@/widgets/chat-panel";
import { NotificationList } from "@/widgets/notification-panel";
import { TransactionList } from "@/widgets/transaction-dashboard";

describe("domain composition widgets", () => {
  it("exports chat, notification, and transaction panel components", () => {
    expect(typeof ConversationList).toBe("function");
    expect(typeof MessageComposer).toBe("function");
    expect(typeof MessageThread).toBe("function");
    expect(typeof NotificationList).toBe("function");
    expect(typeof TransactionList).toBe("function");
  });
});
