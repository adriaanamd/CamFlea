import { camfleaApi } from "@/lib/camflea-api";

export const listConversations = () => camfleaApi.messages();
export const listThread = (participantId: string) => camfleaApi.messages(participantId);
export const sendMessage = (recipientId: string, body: string, listingId?: string, photo?: File) =>
  camfleaApi.sendMessage(recipientId, body, listingId, photo);
export const markThreadRead = (senderId: string) => camfleaApi.markThreadRead(senderId);
