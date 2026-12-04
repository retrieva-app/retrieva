'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, RefreshCw, Building2, X } from 'lucide-react';

import { MessageList } from './message-list';
import { ChatInput } from './chat-input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ChatEmptyState } from '@/features/chat/components/chat-empty-state';
import { useChatSession, type ScopedWorkspace } from '@/features/chat/hooks/use-chat-session';
import { useWorkspaceListQuery } from '@/lib/hooks';
import type { MentionVendor } from '@/features/chat/hooks/use-mention-autocomplete';
import type { Message, Conversation } from '@/types';

interface ChatInterfaceProps {
  conversation?: Conversation;
  messages?: Message[];
  /** The explicitly-scoped vendor, or null for the org-wide copilot (the default). */
  scopedWorkspace?: ScopedWorkspace;
  onConversationCreated?: (conversation: Conversation) => void;
  onMessageAdded?: (message: Message) => void;
}

/** The scope-derived values — concentrates every scoping ternary in one place so the component
 *  body stays branch-light. When scoping is disabled (an existing conversation) the scope is fixed
 *  and the @mention/chip controls are inert. */
function deriveScope(args: {
  scopingEnabled: boolean;
  scope: ScopedWorkspace;
  scopedWorkspace: ScopedWorkspace;
  vendorOptions: MentionVendor[];
  setScope: (v: ScopedWorkspace) => void;
}) {
  const { scopingEnabled, scope, scopedWorkspace, vendorOptions, setScope } = args;
  if (!scopingEnabled) {
    return {
      effectiveScope: scopedWorkspace,
      emptyName: undefined as string | undefined,
      vendors: [] as MentionVendor[],
      onScopeVendor: undefined as ((v: ScopedWorkspace) => void) | undefined,
      chipScope: null as ScopedWorkspace,
    };
  }
  return {
    effectiveScope: scope,
    emptyName: scope?.name,
    vendors: vendorOptions,
    onScopeVendor: setScope,
    chipScope: scope,
  };
}

/** The "Scoped to {vendor}" chip; ✕ clears the scope back to org-wide. */
function VendorScopeChip({ scope, onClear }: { scope: ScopedWorkspace; onClear: () => void }) {
  const { t } = useTranslation();
  if (!scope) return null;
  return (
    <div className="px-4 pt-2">
      <span className="inline-flex items-center gap-1.5 rounded-full border bg-muted/50 px-2.5 py-1 text-xs text-muted-foreground">
        <Building2 className="h-3 w-3" />
        {t('chat.scope.scopedTo', { name: scope.name })}
        <button
          type="button"
          aria-label={t('chat.scope.clear')}
          className="ml-0.5 rounded-full p-0.5 hover:bg-muted"
          onClick={onClear}
        >
          <X className="h-3 w-3" />
        </button>
      </span>
    </div>
  );
}

export function ChatInterface({
  conversation,
  messages,
  scopedWorkspace = null,
  onConversationCreated,
  onMessageAdded,
}: ChatInterfaceProps) {
  const { t } = useTranslation();
  // Vendor scope for THIS composing session — seeded from the route (?workspaceId=), then mutable
  // via the @mention dropdown or the chip's clear (✕). Only meaningful for a NEW chat: once a
  // conversation exists its scope is fixed at creation, so the controls are hidden.
  const [scope, setScope] = useState<ScopedWorkspace>(scopedWorkspace);
  const { data: vendors = [] } = useWorkspaceListQuery();
  const vendorOptions = vendors.map((v) => ({ id: v.id, name: v.name }));
  const { effectiveScope, emptyName, vendors: mentionVendors, onScopeVendor, chipScope } =
    deriveScope({
      scopingEnabled: !conversation,
      scope,
      scopedWorkspace,
      vendorOptions,
      setScope,
    });

  const {
    canQuery,
    canViewSources,
    localMessages,
    streamingContent,
    streamingStatus,
    streamingSources,
    isStreaming,
    streamingError,
    isLoading,
    hasLastQuestion,
    handleSend,
    handleRetry,
    handleFeedback,
    handleRegenerate,
    stopStreaming,
  } = useChatSession({
    conversation,
    messages,
    scopedWorkspace: effectiveScope,
    onConversationCreated,
    onMessageAdded,
  });

  const inputPlaceholder = canQuery
    ? t('chat.ui.input.placeholder')
    : t('chat.ui.input.disabledQuery');

  return (
    <div className="flex h-full flex-col">
      {/* ISSUE #44 FIX: Error alert with retry button */}
      {streamingError && (
        <Alert variant="destructive" className="m-4">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between w-full">
            <span>{streamingError}</span>
            {hasLastQuestion && (
              <Button variant="outline" size="sm" onClick={handleRetry} className="ml-4 shrink-0">
                <RefreshCw className="h-3 w-3 mr-1" />
                {t('chat.ui.retry')}
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Messages */}
      {localMessages.length === 0 && !isStreaming ? (
        <ChatEmptyState workspaceName={emptyName} canQuery={canQuery} onExampleClick={handleSend} />
      ) : (
        <MessageList
          messages={localMessages}
          isLoading={false}
          streamingContent={streamingContent}
          streamingStatus={streamingStatus}
          streamingSources={canViewSources ? streamingSources : undefined}
          isStreaming={isStreaming}
          onFeedback={handleFeedback}
          onRegenerate={handleRegenerate}
        />
      )}

      {/* Vendor scope chip — shows what the copilot is scoped to; ✕ clears back to org-wide */}
      <VendorScopeChip scope={chipScope} onClear={() => setScope(null)} />

      {/* Input */}
      <ChatInput
        onSend={handleSend}
        onStop={stopStreaming}
        isLoading={isLoading}
        isStreaming={isStreaming}
        disabled={!canQuery}
        vendors={mentionVendors}
        onScopeVendor={onScopeVendor}
        placeholder={inputPlaceholder}
      />
    </div>
  );
}
