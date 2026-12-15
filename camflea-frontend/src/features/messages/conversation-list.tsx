import { EyeOff, RotateCcw } from "lucide-react";
import { ConfirmAction } from "@/components/confirm-action";
import { Button } from "@/components/ui/button";
import type { Tables } from "@/integrations/supabase/types";
type Message = Tables<"marketplace_messages">;
export type Conversation = {
  participantId: string;
  name: string;
  listingTitle?: string | undefined;
  messages: Message[];
};
export function ConversationList({
  conversations,
  selectedId,
  onSelect,
  onHide,
  hiddenConversations = [],
  onRestore,
}: {
  conversations: Conversation[];
  selectedId?: string;
  onSelect: (id: string) => void;
  onHide?: (id: string) => void;
  hiddenConversations?: Conversation[];
  onRestore?: (id: string) => void;
}) {
  return (
    <nav aria-label="Conversations" className="conversation-list-panel">
      <h2 className="px-2 py-2 font-semibold">Conversations</h2>
      {conversations.length ? (
        conversations.map((conversation) => (
          <div key={conversation.participantId} className="mb-1 flex items-stretch gap-1">
            <Button
              variant={selectedId === conversation.participantId ? "secondary" : "ghost"}
              className="h-auto min-w-0 flex-1 justify-start whitespace-normal p-3 text-left"
              onClick={() => onSelect(conversation.participantId)}
            >
              <span className="min-w-0">
                <strong className="block">{conversation.name}</strong>
                <span className="block truncate text-xs text-muted-foreground">
                  {conversation.listingTitle ??
                    conversation.messages.at(-1)?.body ??
                    "Conversation"}
                </span>
              </span>
            </Button>
            {onHide ? (
              <ConfirmAction
                title="Hide this conversation?"
                description="It will leave this list on this device. New messages can make it visible again."
                confirmLabel="Hide conversation"
                onConfirm={() => onHide(conversation.participantId)}
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Hide conversation with ${conversation.name}`}
                >
                  <EyeOff size={16} aria-hidden="true" />
                </Button>
              </ConfirmAction>
            ) : null}
          </div>
        ))
      ) : (
        <p className="p-2 text-sm text-muted-foreground">No conversations yet.</p>
      )}
      {hiddenConversations.length > 0 && onRestore ? (
        <details className="mt-4 border-t pt-3">
          <summary className="cursor-pointer px-2 text-sm font-medium text-muted-foreground">
            Hidden conversations ({hiddenConversations.length})
          </summary>
          <div className="mt-2 space-y-1">
            {hiddenConversations.map((conversation) => (
              <div
                key={conversation.participantId}
                className="flex items-center gap-2 px-2 text-sm"
              >
                <span className="min-w-0 flex-1 truncate">{conversation.name}</span>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded px-2 py-1 text-primary hover:bg-accent"
                  onClick={() => onRestore(conversation.participantId)}
                >
                  <RotateCcw size={13} aria-hidden="true" /> Restore
                </button>
              </div>
            ))}
          </div>
        </details>
      ) : null}
    </nav>
  );
}
