'use client';

import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { Loader2, MessageSquarePlus } from 'lucide-react';

import { ChatInterface } from '@/components/chat';
import { useWorkspaceListQuery } from '@/lib/hooks';
import type { Conversation } from '@/types';

// /chat — blank new conversation page.
// Org-wide DORA Copilot (Phase 1): usable WITHOUT an active workspace — it answers
// over the org's documents + the DORA KB. A workspace, when active, is passed as
// context by the chat session but is no longer required to start a conversation.
// ChatInterface creates the conversation on first send, then onConversationCreated
// redirects the user to /conversations/<id> so the URL reflects the saved session.
export function NewChatPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const { isLoading: workspacesLoading } = useWorkspaceListQuery();

  const handleConversationCreated = (conversation: Conversation) => {
    router.replace(`/conversations/${conversation.id}`);
  };

  if (workspacesLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center border-b px-4 py-2">
        <MessageSquarePlus className="h-4 w-4 mr-2 text-muted-foreground" />
        <h1 className="text-sm font-medium">{t('chat.newConversation')}</h1>
      </div>
      <div className="flex-1 overflow-hidden">
        <ChatInterface onConversationCreated={handleConversationCreated} />
      </div>
    </div>
  );
}
