import { useCallback, useEffect, useMemo, useState } from "react";
import { useOptionalAccountStatus } from "@/components/account-status-context";
import { camfleaApi, currentUserId, subscribeToTables } from "@/lib/camflea-api";
import type { Tables } from "@/integrations/supabase/types";
import { listConversations, listThread, markThreadRead, sendMessage } from "./api";
import { ConversationList, type Conversation } from "./conversation-list";
import { MessageThread } from "./message-thread";
import { refreshOnMessageEvent } from "./realtime";
type Message = Tables<"marketplace_messages">;
export function MessagePage() {
  const accountStatus = useOptionalAccountStatus();
  const messagesDisabled = accountStatus ? !accountStatus.canUseMarketplace : false;
  const [rows, setRows] = useState<Message[]>([]);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [listingTitles, setListingTitles] = useState<Record<string, string>>({});
  const [userId, setUserId] = useState("");
  const [selected, setSelected] = useState("");
  const [mobileThread, setMobileThread] = useState(false);
  const [error, setError] = useState("");
  const reload = useCallback(async () => {
    try {
      const messages = await listConversations();
      setRows(messages);
      setError("");
    } catch {
      setError("Unable to load your conversations. Please retry.");
    }
  }, []);
  useEffect(() => {
    let alive = true;
    void currentUserId().then((id) => {
      if (alive) setUserId(id ?? "");
    });
    void reload();
    return () => {
      alive = false;
    };
  }, [reload]);
  const conversations = useMemo(() => {
    if (!userId) return [];
    const map = new Map<string, Message[]>();
    for (const row of rows) {
      const other = row.sender_id === userId ? row.recipient_id : row.sender_id;
      if (!map.has(other)) map.set(other, []);
      map.get(other)!.push(row);
    }
    return [...map]
      .map(([participantId, messages]) => {
        const listingId = [...messages].reverse().find((row) => row.listing_id)?.listing_id;
        const conversation: Conversation = {
          participantId,
          name: profiles[participantId] ?? "Campus student",
          messages,
        };
        if (listingId) {
          return {
            ...conversation,
            listingTitle: listingTitles[listingId] ?? "Listing unavailable",
          };
        }
        return conversation;
      })
      .sort((a, b) => b.messages.at(-1)!.created_at.localeCompare(a.messages.at(-1)!.created_at));
  }, [rows, userId, profiles, listingTitles]);
  useEffect(() => {
    if (!selected && conversations.length) setSelected(conversations[0]!.participantId);
  }, [selected, conversations]);
  const conversation = conversations.find((item) => item.participantId === selected);
  const refreshThread = useCallback(async () => {
    if (!selected || !userId) return;
    const thread = await listThread(selected);
    const ids = new Set(thread.map((row) => row.id));
    setRows((current) => [...current.filter((row) => !ids.has(row.id)), ...thread]);
    const unread = thread.some((row) => row.recipient_id === userId && !row.is_read);
    if (unread) {
      await markThreadRead(selected);
    }
  }, [selected, userId]);
  useEffect(() => {
    if (!selected) return;
    void refreshThread().catch(() => setError("Unable to refresh this conversation."));
    return subscribeToTables(
      `messages-${selected}`,
      ["marketplace_messages"],
      refreshOnMessageEvent(() => {
        void refreshThread().catch(() => setError("Unable to refresh this conversation."));
      }),
    );
  }, [selected, refreshThread]);
  async function submit(body: string, photo?: File) {
    if (messagesDisabled || !selected) return;
    await sendMessage(
      selected,
      body,
      conversation?.messages.find((row) => row.listing_id)?.listing_id ?? undefined,
      photo,
    );
    await reload();
  }
  useEffect(() => {
    const ids = [...new Set(rows.flatMap((row) => [row.sender_id, row.recipient_id]))].filter(
      (id) => id !== userId,
    );
    if (!ids.length) return;
    void camfleaApi
      .profileNames(ids)
      .then(setProfiles)
      .catch(() => undefined);
  }, [rows, userId]);
  useEffect(() => {
    const ids = [
      ...new Set(rows.map((row) => row.listing_id).filter((id): id is string => Boolean(id))),
    ];
    if (!ids.length) return;
    void camfleaApi
      .listingTitles(ids)
      .then(setListingTitles)
      .catch(() => undefined);
  }, [rows]);
  return (
    <main className="messages-page content-view">
      <header className="page-heading content-heading">
        <div>
          <p className="eyebrow">BETTER DEALS START WITH A NOTE</p>
          <h1>Messages</h1>
          <p className="page-intro">Ask a question, find a meet-up time, make it easy.</p>
        </div>
      </header>
      {error && (
        <div role="alert">
          <p>{error}</p>
          <button onClick={() => void reload()}>Retry</button>
        </div>
      )}
      <div className="message-grid">
        <div className={mobileThread && selected ? "hidden md:block" : "block"}>
          <ConversationList
            conversations={conversations}
            selectedId={selected}
            onSelect={(id) => {
              setSelected(id);
              setMobileThread(true);
            }}
          />
        </div>
        {conversation && (
          <div className={mobileThread ? "block" : "hidden md:block"}>
            <MessageThread
              key={selected}
              participantName={conversation.name}
              {...(conversation.listingTitle ? { listingTitle: conversation.listingTitle } : {})}
              messages={conversation.messages}
              onBack={() => setMobileThread(false)}
              onSend={submit}
              currentUserId={userId}
              disabled={messagesDisabled}
            />
          </div>
        )}
      </div>
    </main>
  );
}
