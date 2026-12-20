import { useCallback, useEffect, useMemo, useState } from "react";
import { MessageSquare } from "lucide-react";
import { useOptionalAccountStatus } from "@/entities/student/ui/account-status-context";
import { Button } from "@/shared/ui/button";
import { camfleaApi, currentUserId, subscribeToTables } from "@/lib/camflea-api";
import type { Tables } from "@/integrations/supabase/types";
import { listConversations, listThread, markThreadRead, sendMessage } from "./api";
import { ConversationList, type Conversation } from "@/widgets/chat-panel";
import { MessageThread } from "@/widgets/chat-panel";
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
  const [hiddenParticipants, setHiddenParticipants] = useState<string[]>([]);
  const [hiddenReadyFor, setHiddenReadyFor] = useState("");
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
      if (alive) {
        const nextId = id ?? "";
        setUserId(nextId);
        if (nextId) {
          try {
            const stored: unknown = JSON.parse(
              window.localStorage.getItem(`camflea.hidden-conversations.${nextId}`) ?? "[]",
            );
            setHiddenParticipants(
              Array.isArray(stored)
                ? stored.filter((value): value is string => typeof value === "string")
                : [],
            );
          } catch {
            setHiddenParticipants([]);
          }
          setHiddenReadyFor(nextId);
        }
      }
    });
    void reload();
    return () => {
      alive = false;
    };
  }, [reload]);

  useEffect(() => {
    if (!hiddenReadyFor) return;
    window.localStorage.setItem(
      `camflea.hidden-conversations.${hiddenReadyFor}`,
      JSON.stringify(hiddenParticipants),
    );
  }, [hiddenParticipants, hiddenReadyFor]);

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
          unreadCount: messages.filter((row) => row.recipient_id === userId && !row.is_read).length,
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

  const visibleConversations = conversations.filter(
    (conversation) => !hiddenParticipants.includes(conversation.participantId),
  );
  const hiddenConversations = conversations.filter((conversation) =>
    hiddenParticipants.includes(conversation.participantId),
  );

  useEffect(() => {
    if (!selected && visibleConversations.length)
      setSelected(visibleConversations[0]!.participantId);
    if (selected && hiddenParticipants.includes(selected)) setSelected("");
  }, [selected, visibleConversations, hiddenParticipants]);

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

  async function submit(body: string, photos?: File[] | File) {
    if (messagesDisabled || !selected) return;
    const files = photos ? (Array.isArray(photos) ? photos : [photos]) : undefined;
    const activeListingId =
      [...(conversation?.messages ?? [])].reverse().find((row) => row.listing_id)?.listing_id ??
      undefined;
    await sendMessage(selected, body, activeListingId, files);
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

  const showingMobileThread = Boolean(mobileThread && conversation);

  return (
    <section
      aria-labelledby="messages-page-title"
      className={`messages-page content-view${showingMobileThread ? " is-mobile-thread" : ""}`}
    >
      <header className="page-heading content-heading messages-page-heading">
        <div>
          <p className="eyebrow">BETTER DEALS START WITH A NOTE</p>
          <h1 id="messages-page-title">Messages</h1>
          <p className="page-intro">Ask a question, find a meet-up time, make it easy.</p>
        </div>
      </header>

      {error && (
        <div role="alert" className="messages-error-banner">
          <p>{error}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => void reload()}>
            Retry
          </Button>
        </div>
      )}

      <div className="message-grid">
        <div
          className={
            mobileThread && selected
              ? "message-pane-slot hidden min-[901px]:flex"
              : "message-pane-slot flex"
          }
        >
          <ConversationList
            conversations={visibleConversations}
            hiddenConversations={hiddenConversations}
            selectedId={selected}
            onSelect={(id) => {
              setSelected(id);
              setMobileThread(true);
            }}
            onHide={(id) => {
              setHiddenParticipants((current) =>
                current.includes(id) ? current : [...current, id],
              );
              if (selected === id) {
                setSelected("");
                setMobileThread(false);
              }
            }}
            onRestore={(id) =>
              setHiddenParticipants((current) => current.filter((value) => value !== id))
            }
          />
        </div>

        <div
          className={
            showingMobileThread
              ? "message-pane-slot flex"
              : "message-pane-slot hidden min-[901px]:flex"
          }
        >
          {conversation ? (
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
          ) : (
            <section aria-label="No conversation selected" className="message-thread-panel">
              <div className="message-empty-state" role="status">
                <div className="message-empty-icon">
                  <MessageSquare size={20} aria-hidden="true" />
                </div>
                <strong>
                  {visibleConversations.length ? "Select a conversation" : "No messages yet"}
                </strong>
                <span>
                  {visibleConversations.length
                    ? "Pick a thread on the left to read messages and reply."
                    : "Message a seller from any campus listing to start a conversation."}
                </span>
              </div>
            </section>
          )}
        </div>
      </div>
    </section>
  );
}
