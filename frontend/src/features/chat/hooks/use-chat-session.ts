'use client';

import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { conversationsApi } from '@/features/chat/api/conversations';
import { usePermissions } from '@/shared/hooks/use-permissions';
import { useStreaming } from '@/features/chat/hooks/use-streaming';
import {
  setPendingFirstMessage,
  takePendingFirstMessage,
} from '@/features/chat/lib/pending-first-message';
import type { Conversation, Message } from '@/types';

const EMPTY_MESSAGES: Message[] = [];

/**
 * The vendor a chat turn is scoped to, or null for the ORG-WIDE copilot (the default). The copilot
 * no longer derives its scope from a globally-selected "active workspace" (the switcher was retired);
 * a vendor is scoped only EXPLICITLY — via the route (?workspaceId=) or an @vendor mention — so the
 * default copilot answers across the whole org (all authorised vendors + the DORA KB + live register).
 */
export type ScopedWorkspace = { id: string; name: string } | null;

function buildUserMessage(messageId: string, conversationId: string, question: string): Message {
  return {
    id: messageId,
    conversationId,
    role: 'user',
    content: question,
    createdAt: new Date().toISOString(),
    feedback: null,
  };
}

/** Drop a trailing empty assistant placeholder before a retry/regenerate re-stream. */
function dropTrailingEmptyAssistant(messages: Message[]): Message[] {
  const lastMessage = messages[messages.length - 1];
  if (lastMessage?.role === 'assistant' && !lastMessage.content) {
    return messages.slice(0, -1);
  }
  return messages;
}

/** Find the user message preceding a given assistant message id, or null if not regenerable. */
function findUserMessageToRegenerate(messages: Message[], messageId: string): Message | null {
  const messageIndex = messages.findIndex((message) => message.id === messageId);
  if (messageIndex <= 0) return null;

  const userMessage = messages[messageIndex - 1];
  if (userMessage?.role !== 'user') return null;
  return userMessage;
}

interface SendDispatchDeps {
  canQuery: boolean;
  scopedWorkspace: ScopedWorkspace;
  conversation?: Conversation;
  setPendingQuestion: (value: string | null) => void;
  createConversationMutation: ReturnType<typeof useCreateConversationMutation>;
  sendWithConversation: (question: string, conversationId: string, workspaceId: string | null) => void;
}

/**
 * First-message handoff (issue #397): when this conversation page mounts right
 * after being created on /chat, send the stashed question once. takePending…
 * clears it, so StrictMode's double-invoke can't double-send.
 */
function usePendingFirstMessageHandoff(
  conversationId: string | undefined,
  send: (question: string, conversationId: string, workspaceId: string | null) => void
): void {
  useEffect(() => {
    if (!conversationId) return;
    const handoff = takePendingFirstMessage(conversationId);
    if (handoff) {
      send(handoff.question, conversationId, handoff.workspaceId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);
}

interface RegenerateDeps {
  localMessages: Message[];
  setLocalMessages: Dispatch<SetStateAction<Message[]>>;
  conversation?: Conversation;
  startStreaming: ReturnType<typeof useStreaming>['startStreaming'];
  scopedWorkspace: ScopedWorkspace;
}

/** Drop the last assistant message and re-stream the preceding user message. */
function regenerate(messageId: string, deps: RegenerateDeps): void {
  const { localMessages, setLocalMessages, conversation, startStreaming, scopedWorkspace } = deps;
  const userMessage = findUserMessageToRegenerate(localMessages, messageId);
  if (!userMessage) return;

  setLocalMessages((prev) => prev.slice(0, -1));
  if (conversation?.id) {
    void startStreaming(userMessage.content, conversation.id, scopedWorkspace?.id);
  }
}

/** Validate + route a send: permission/workspace guards, then create-conversation or stream. */
function dispatchSend(question: string, deps: SendDispatchDeps): void {
  const { canQuery, scopedWorkspace, conversation, setPendingQuestion, createConversationMutation, sendWithConversation } = deps;
  if (!canQuery) {
    toast.error('You do not have permission to ask questions');
    return;
  }

  // Org-wide DORA Copilot (Phase 1): a workspace is NO LONGER required. When one
  // is active (e.g. launched from a vendor page) it is passed through as context;
  // otherwise the copilot answers org-wide (workspaceId = null).
  if (!conversation) {
    setPendingQuestion(question);
    createConversationMutation.mutate(question);
    return;
  }

  sendWithConversation(question, conversation.id, scopedWorkspace?.id ?? null);
}

interface UseChatSessionOptions {
  conversation?: Conversation;
  messages?: Message[];
  /** The explicitly-scoped vendor, or null/undefined for the org-wide copilot (the default). */
  scopedWorkspace?: ScopedWorkspace;
  onConversationCreated?: (conversation: Conversation) => void;
  onMessageAdded?: (message: Message) => void;
}

function useCreateConversationMutation(opts: {
  scopedWorkspace: ScopedWorkspace;
  pendingQuestion: string | null;
  setPendingQuestion: (value: string | null) => void;
  onConversationCreated?: (conversation: Conversation) => void;
}) {
  const { scopedWorkspace, pendingQuestion, setPendingQuestion, onConversationCreated } = opts;
  return useMutation({
    mutationFn: async (question: string) => {
      // Org-wide DORA Copilot (Phase 1): workspace is optional. When present the
      // conversation is pinned to it (contextual); when absent it is created
      // workspace-less and the copilot answers org-wide.
      const response = await conversationsApi.create({
        workspaceId: scopedWorkspace?.id,
        title: question.slice(0, 50) + (question.length > 50 ? '...' : ''),
      });
      return response.data?.conversation;
    },
    onSuccess: (newConversation) => {
      if (!newConversation) return;

      // Stash the question BEFORE navigating: onConversationCreated unmounts this
      // page, so sending here would abort the stream. The destination conversation
      // page picks it up on mount and sends it (issue #397).
      if (pendingQuestion) {
        setPendingFirstMessage({
          conversationId: newConversation.id,
          question: pendingQuestion,
          workspaceId: scopedWorkspace?.id ?? null,
        });
        setPendingQuestion(null);
      }
      onConversationCreated?.(newConversation);
    },
    onError: () => {
      toast.error('Failed to create conversation');
      setPendingQuestion(null);
    },
  });
}

function useChatStreaming(opts: {
  conversation?: Conversation;
  canViewSourcesRef: MutableRefObject<boolean>;
  optimisticUserMessageIdRef: MutableRefObject<string | null>;
  setLocalMessages: Dispatch<SetStateAction<Message[]>>;
  onMessageAdded?: (message: Message) => void;
  queryClient: ReturnType<typeof useQueryClient>;
}) {
  const {
    conversation,
    canViewSourcesRef,
    optimisticUserMessageIdRef,
    setLocalMessages,
    onMessageAdded,
    queryClient,
  } = opts;
  return useStreaming({
    onComplete: (content, sources) => {
      optimisticUserMessageIdRef.current = null;
      const assistantMessage: Message = {
        id: `temp-${Date.now()}`,
        conversationId: conversation?.id || '',
        role: 'assistant',
        content,
        sources: canViewSourcesRef.current ? sources : undefined,
        createdAt: new Date().toISOString(),
        feedback: null,
      };
      setLocalMessages((prev) => [...prev, assistantMessage]);
      onMessageAdded?.(assistantMessage);

      if (conversation?.id) {
        void queryClient.invalidateQueries({ queryKey: ['conversation', conversation.id] });
      }
    },
    onError: (error) => {
      if (optimisticUserMessageIdRef.current) {
        setLocalMessages((prev) =>
          prev.filter((message) => message.id !== optimisticUserMessageIdRef.current)
        );
        optimisticUserMessageIdRef.current = null;
      }
      toast.error(error);
    },
  });
}

function useFeedbackMutation(opts: {
  conversation?: Conversation;
  setLocalMessages: Dispatch<SetStateAction<Message[]>>;
}) {
  const { conversation, setLocalMessages } = opts;
  return useMutation({
    mutationFn: async ({
      messageId,
      feedback,
    }: {
      messageId: string;
      feedback: 'positive' | 'negative' | null;
    }) => {
      if (!conversation?.id) return;
      await conversationsApi.submitFeedback(conversation.id, messageId, { feedback });
    },
    onSuccess: (_, { messageId, feedback }) => {
      setLocalMessages((prev) =>
        prev.map((message) => (message.id === messageId ? { ...message, feedback } : message))
      );
    },
    onError: () => {
      toast.error('Failed to submit feedback');
    },
  });
}

function useChatHandlers({
  conversation,
  scopedWorkspace,
  canQuery,
  localMessages,
  setLocalMessages,
  optimisticUserMessageIdRef,
  startStreaming,
  createConversationMutation,
  feedbackMutation,
  setPendingQuestion,
}: {
  conversation?: Conversation;
  scopedWorkspace: ScopedWorkspace;
  canQuery: boolean;
  localMessages: Message[];
  setLocalMessages: Dispatch<SetStateAction<Message[]>>;
  optimisticUserMessageIdRef: MutableRefObject<string | null>;
  startStreaming: ReturnType<typeof useStreaming>['startStreaming'];
  createConversationMutation: ReturnType<typeof useCreateConversationMutation>;
  feedbackMutation: ReturnType<typeof useFeedbackMutation>;
  setPendingQuestion: (value: string | null) => void;
}) {
  const lastQuestionRef = useRef<{
    question: string;
    conversationId: string;
    workspaceId: string | null;
  } | null>(null);
  const [hasLastQuestion, setHasLastQuestion] = useState(false);

  const handleSendWithConversation = useCallback(
    async (question: string, conversationId: string, workspaceId: string | null) => {
      lastQuestionRef.current = { question, conversationId, workspaceId };
      setHasLastQuestion(true);
      const messageId = `user-${Date.now()}`;
      optimisticUserMessageIdRef.current = messageId;
      setLocalMessages((prev) => [...prev, buildUserMessage(messageId, conversationId, question)]);
      void startStreaming(question, conversationId, workspaceId ?? undefined);
    },
    [startStreaming, optimisticUserMessageIdRef, setLocalMessages]
  );

  usePendingFirstMessageHandoff(conversation?.id, (q, cId, wsId) =>
    void handleSendWithConversation(q, cId, wsId)
  );

  const handleSend = useCallback(
    async (question: string) => {
      dispatchSend(question, {
        canQuery,
        scopedWorkspace,
        conversation,
        setPendingQuestion,
        createConversationMutation,
        sendWithConversation: (q, cId, wsId) => void handleSendWithConversation(q, cId, wsId),
      });
    },
    [scopedWorkspace, canQuery, conversation, createConversationMutation, handleSendWithConversation, setPendingQuestion]
  );

  const handleRetry = useCallback(() => {
    if (!lastQuestionRef.current) {
      toast.error('No previous question to retry');
      return;
    }

    const { question, conversationId, workspaceId } = lastQuestionRef.current;
    setLocalMessages(dropTrailingEmptyAssistant);
    void startStreaming(question, conversationId, workspaceId ?? undefined);
  }, [startStreaming, setLocalMessages]);

  const handleFeedback = useCallback(
    (messageId: string, feedback: 'positive' | 'negative' | null) => {
      feedbackMutation.mutate({ messageId, feedback });
    },
    [feedbackMutation]
  );

  const handleRegenerate = (messageId: string) =>
    regenerate(messageId, { localMessages, setLocalMessages, conversation, startStreaming, scopedWorkspace });

  return { hasLastQuestion, handleSend, handleRetry, handleFeedback, handleRegenerate };
}

export function useChatSession({
  conversation,
  messages,
  scopedWorkspace = null,
  onConversationCreated,
  onMessageAdded,
}: UseChatSessionOptions) {
  const queryClient = useQueryClient();
  const { canQuery, canViewSources } = usePermissions();
  const canViewSourcesRef = useRef(canViewSources);
  const stableMessages = messages ?? EMPTY_MESSAGES;
  const [localMessages, setLocalMessages] = useState<Message[]>(stableMessages);
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const optimisticUserMessageIdRef = useRef<string | null>(null);

  useEffect(() => {
    canViewSourcesRef.current = canViewSources;
  }, [canViewSources]);

  useEffect(() => {
    if (stableMessages.length > 0 || localMessages.length > 0) {
      // Keep the optimistic message buffer aligned with server-driven message resets.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLocalMessages(stableMessages);
    }
  }, [stableMessages, localMessages.length]);

  const {
    content: streamingContent,
    status: streamingStatus,
    sources: streamingSources,
    isStreaming,
    error: streamingError,
    startStreaming,
    stopStreaming,
  } = useChatStreaming({
    conversation,
    canViewSourcesRef,
    optimisticUserMessageIdRef,
    setLocalMessages,
    onMessageAdded,
    queryClient,
  });

  const createConversationMutation = useCreateConversationMutation({
    scopedWorkspace,
    pendingQuestion,
    setPendingQuestion,
    onConversationCreated,
  });

  const feedbackMutation = useFeedbackMutation({ conversation, setLocalMessages });

  const { hasLastQuestion, handleSend, handleRetry, handleFeedback, handleRegenerate } =
    useChatHandlers({
      conversation,
      scopedWorkspace,
      canQuery,
      localMessages,
      setLocalMessages,
      optimisticUserMessageIdRef,
      startStreaming,
      createConversationMutation,
      feedbackMutation,
      setPendingQuestion,
    });

  return {
    scopedWorkspace,
    canQuery,
    canViewSources,
    localMessages,
    streamingContent,
    streamingStatus,
    streamingSources,
    streamingError,
    isStreaming,
    isLoading:
      createConversationMutation.isPending || (isStreaming && streamingContent.length === 0),
    hasLastQuestion,
    handleSend,
    handleRetry,
    handleFeedback,
    handleRegenerate,
    stopStreaming,
  };
}
