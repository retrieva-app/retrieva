'use client';

import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { Loader2, MessageSquarePlus } from 'lucide-react';

import { ChatInterface } from '@/components/chat';
import { useWorkspaceListQuery, useWorkspaceQuery } from '@/lib/hooks';
import type { Conversation } from '@/types';

// /chat — blank new conversation page for the org-wide DORA Copilot. It answers over the whole
// org (all authorised vendors + the DORA KB + the live register) with NO vendor required. A vendor
// is scoped only EXPLICITLY — via the route (?workspaceId=, e.g. "Ask AI about this vendor") or the
// @mention dropdown in the composer. ChatInterface creates the conversation on first send, then
// redirects to /conversations/<id> so the URL reflects the saved session.
function NewChatPageContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const routeWorkspaceId = searchParams.get('workspaceId');
  const { isLoading: workspacesLoading } = useWorkspaceListQuery();
  const { data: routeWorkspace, isLoading: routeWsLoading } = useWorkspaceQuery(routeWorkspaceId);

  const handleConversationCreated = (conversation: Conversation) => {
    router.replace(`/conversations/${conversation.id}`);
  };

  if (workspacesLoading || (routeWorkspaceId && routeWsLoading)) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Seed the vendor scope from the route when present (and resolvable); else org-wide.
  const scopedWorkspace =
    routeWorkspaceId && routeWorkspace ? { id: routeWorkspaceId, name: routeWorkspace.name } : null;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center border-b px-4 py-2">
        <MessageSquarePlus className="h-4 w-4 mr-2 text-muted-foreground" />
        <h1 className="text-sm font-medium">{t('chat.newConversation')}</h1>
      </div>
      <div className="flex-1 overflow-hidden">
        <ChatInterface
          scopedWorkspace={scopedWorkspace}
          onConversationCreated={handleConversationCreated}
        />
      </div>
    </div>
  );
}

export function NewChatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <NewChatPageContent />
    </Suspense>
  );
}
