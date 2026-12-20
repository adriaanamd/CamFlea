import { invokeFunction } from "@/shared/api/transport";
import type { Message } from "../model/message";

export const messageApi = {
  listConversations: () => invokeFunction<Message[]>("messages-list", {}),
  listThread: (participantId: string) =>
    invokeFunction<Message[]>("messages-list", { searchParams: { participantId } }),
};
