'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  MessageSquare,
  Pin,
  PinOff,
  Plus,
  Loader2,
  Trash2,
  CheckSquare,
  Square,
  X,
  Search,
  Globe,
  Building2,
  Clock,
  History,
} from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/onboarding/EmptyState';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { conversationsApi } from '@/shared/api';
import { useWorkspaceListQuery } from '@/lib/hooks';
import { destructiveActionClasses } from '@/lib/styles/status-colors';
import { cn } from '@/shared/utils';
import type { Conversation } from '@/types';
import {
  buildHistoryView,
  conversationScope,
  relativeTime,
  workspaceNameMap,
  type BucketKey,
  type ConversationScope,
} from './conversation-history.helpers';

/** True if any of the given boolean flags is set. */
function anyTrue(...flags: boolean[]): boolean {
  return flags.some(Boolean);
}

const BUCKET_LABEL: Record<BucketKey, string> = {
  today: 'chat.list.groups.today',
  yesterday: 'chat.list.groups.yesterday',
  week: 'chat.list.groups.week',
  older: 'chat.list.groups.older',
};

/** The scope pill — org-wide (default copilot) or the vendor a conversation is pinned to. */
function ScopeChip({ scope }: { scope: ConversationScope }) {
  const { t } = useTranslation();
  if (scope.kind === 'org') {
    return (
      <Badge variant="outline" className="gap-1 font-normal">
        <Globe className="h-3 w-3" />
        {t('chat.list.orgWide')}
      </Badge>
    );
  }
  return (
    <Badge variant="secondary" className="gap-1 font-normal">
      <Building2 className="h-3 w-3" />
      {scope.name ?? t('chat.list.vendor')}
    </Badge>
  );
}

interface RowHandlers {
  onOpen: (id: string) => void;
  onToggleSelect: (id: string) => void;
  onDelete: (id: string, event: React.MouseEvent) => void;
  onTogglePin: (conversation: Conversation, event: React.MouseEvent) => void;
}

interface RowProps extends RowHandlers {
  conversation: Conversation;
  scope: ConversationScope;
  selectionMode: boolean;
  selected: boolean;
}

/** Hover-revealed pin + delete actions for a row. */
function RowActions({ conversation, onDelete, onTogglePin }: Omit<RowProps, 'scope' | 'selectionMode' | 'selected' | 'onOpen' | 'onToggleSelect'>) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 shrink-0 text-muted-foreground"
        aria-label={conversation.isPinned ? t('chat.list.unpin') : t('chat.list.pin')}
        onClick={(event) => onTogglePin(conversation, event)}
      >
        {conversation.isPinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className={cn('h-8 w-8 shrink-0', destructiveActionClasses)}
        aria-label={t('common.delete')}
        onClick={(event) => onDelete(conversation.id, event)}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}

/** A single dense conversation row: title, scope, message count, relative time, hover actions. */
function ConversationRow(props: RowProps) {
  const { conversation, scope, selectionMode, selected, onOpen, onToggleSelect } = props;
  const { t } = useTranslation();
  const rel = relativeTime(conversation.lastMessageAt || conversation.updatedAt);
  const relLabel =
    rel.key === 'chat.list.time.date'
      ? new Date(conversation.lastMessageAt || conversation.updatedAt).toLocaleDateString()
      : t(rel.key, { count: rel.count });

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => (selectionMode ? onToggleSelect(conversation.id) : onOpen(conversation.id))}
      onKeyDown={(event) => event.key === 'Enter' && onOpen(conversation.id)}
      className="group flex items-center gap-3 rounded-lg border border-transparent px-3 py-2.5 cursor-pointer hover:bg-muted/60 hover:border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {selectionMode ? (
        <button
          onClick={(event) => {
            event.stopPropagation();
            onToggleSelect(conversation.id);
          }}
          className="shrink-0"
          aria-label={t('chat.list.select')}
        >
          {selected ? (
            <CheckSquare className="h-4 w-4 text-primary" />
          ) : (
            <Square className="h-4 w-4 text-muted-foreground" />
          )}
        </button>
      ) : (
        <MessageSquare className="h-4 w-4 shrink-0 text-muted-foreground" />
      )}

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate font-medium">{conversation.title}</span>
          {conversation.isPinned && <Pin className="h-3.5 w-3.5 shrink-0 text-primary" />}
        </div>
        <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
          <ScopeChip scope={scope} />
          <span>{t('chat.messageCount', { count: conversation.messageCount })}</span>
          <span aria-hidden>·</span>
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {relLabel}
          </span>
        </div>
      </div>

      {!selectionMode && <RowActions conversation={conversation} onDelete={props.onDelete} onTogglePin={props.onTogglePin} />}
    </div>
  );
}

/** A labelled section (Pinned / Today / …) wrapping a list of rows. */
function HistorySection({
  title,
  icon: Icon,
  items,
  names,
  handlers,
  selectionMode,
  selectedIds,
}: {
  title: string;
  icon: typeof Pin;
  items: Conversation[];
  names: Map<string, string>;
  handlers: RowHandlers;
  selectionMode: boolean;
  selectedIds: Set<string>;
}) {
  return (
    <section>
      <h2 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        {title}
      </h2>
      <div className="space-y-1">
        {items.map((conversation) => (
          <ConversationRow
            key={conversation.id}
            conversation={conversation}
            scope={conversationScope(conversation, names)}
            selectionMode={selectionMode}
            selected={selectedIds.has(conversation.id)}
            {...handlers}
          />
        ))}
      </div>
    </section>
  );
}

/** The dashed "N empty drafts — clear" affordance (hidden when there are none). */
function EmptyDraftsNotice({ count, pending, onClear }: { count: number; pending: boolean; onClear: () => void }) {
  const { t } = useTranslation();
  if (count === 0) return null;
  return (
    <div className="flex items-center justify-between rounded-lg border border-dashed border-border px-3 py-2 text-sm text-muted-foreground">
      <span>{t('chat.list.emptyDrafts', { count })}</span>
      <Button variant="ghost" size="sm" onClick={onClear} disabled={pending}>
        {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
        {t('chat.list.clearDrafts')}
      </Button>
    </div>
  );
}

/** Page header: title + select-mode toggle + new-chat. */
function HistoryHeader({
  hasAny,
  selectionMode,
  onToggleSelectionMode,
  onNewChat,
}: {
  hasAny: boolean;
  selectionMode: boolean;
  onToggleSelectionMode: () => void;
  onNewChat: () => void;
}) {
  const { t } = useTranslation();
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="page-title">{t('chat.list.title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('chat.list.subtitle')}</p>
      </div>
      <div className="flex items-center gap-2">
        {hasAny && (
          <Button variant={selectionMode ? 'secondary' : 'outline'} onClick={onToggleSelectionMode}>
            {selectionMode ? <X className="mr-2 h-4 w-4" /> : <CheckSquare className="mr-2 h-4 w-4" />}
            {selectionMode ? t('common.cancel') : t('chat.list.select')}
          </Button>
        )}
        <Button onClick={onNewChat}>
          <Plus className="mr-2 h-4 w-4" />
          {t('chat.list.newChat')}
        </Button>
      </div>
    </header>
  );
}

/** The search box (shown only once there are conversations). */
function HistorySearch({ show, value, onChange }: { show: boolean; value: string; onChange: (value: string) => void }) {
  const { t } = useTranslation();
  if (!show) return null;
  return (
    <div className="relative mb-4">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={t('chat.list.searchPlaceholder')}
        className="pl-9"
        aria-label={t('chat.list.searchPlaceholder')}
      />
    </div>
  );
}

/** Bulk-selection toolbar (select all / deselect / delete selected). */
function SelectionToolbar({
  count,
  pending,
  onSelectAll,
  onDeselectAll,
  onDelete,
}: {
  count: number;
  pending: boolean;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="mb-4 flex items-center justify-between rounded-lg bg-muted p-3">
      <div className="flex items-center gap-4">
        <span className="text-sm font-medium">{t('chat.list.selectedCount', { count })}</span>
        <Button variant="ghost" size="sm" onClick={onSelectAll}>
          {t('chat.list.selectAll')}
        </Button>
        <Button variant="ghost" size="sm" onClick={onDeselectAll}>
          {t('chat.list.deselectAll')}
        </Button>
      </div>
      <Button variant="destructive" size="sm" onClick={onDelete} disabled={pending}>
        {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
        {t('chat.list.deleteSelected')}
      </Button>
    </div>
  );
}

/** Confirmation dialog for single or bulk deletion. */
function DeleteConfirmDialog({
  open,
  onOpenChange,
  single,
  count,
  deleting,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  single: boolean;
  count: number;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { t } = useTranslation();
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {single ? t('chat.list.deleteOne') : t('chat.list.deleteMany', { count })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {single ? t('chat.list.deleteOneDesc') : t('chat.list.deleteManyDesc', { count })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onCancel}>{t('common.cancel')}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className={destructiveActionClasses} disabled={deleting}>
            {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : t('common.delete')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function ConversationsPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: workspaces, isLoading: workspacesLoading } = useWorkspaceListQuery();
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [conversationToDelete, setConversationToDelete] = useState<string | null>(null);

  // ORG-WIDE conversation history (the copilot is org-wide; history is not scoped to a vendor).
  const { data, isLoading, error } = useQuery({
    queryKey: ['conversations'],
    queryFn: async () => (await conversationsApi.list({ limit: 100 })).data?.conversations || [],
  });

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ['conversations'] });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => conversationsApi.delete(id),
    onSuccess: () => {
      invalidate();
      toast.success(t('chat.list.toast.deleted'));
      setConversationToDelete(null);
    },
    onError: () => toast.error(t('chat.list.toast.deleteFailed')),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) => conversationsApi.bulkDelete(ids),
    onSuccess: (response) => {
      invalidate();
      toast.success(t('chat.list.toast.bulkDeleted', { count: response.data?.deletedCount || 0 }));
      setSelectedIds(new Set());
      setIsSelectionMode(false);
      setDeleteDialogOpen(false);
    },
    onError: () => toast.error(t('chat.list.toast.bulkDeleteFailed')),
  });

  const pinMutation = useMutation({
    mutationFn: ({ id, isPinned }: { id: string; isPinned: boolean }) =>
      conversationsApi.togglePin(id, isPinned),
    onSuccess: invalidate,
    onError: () => toast.error(t('chat.list.toast.pinFailed')),
  });

  const names = workspaceNameMap(workspaces);
  const view = buildHistoryView(data, search);
  const hasAny = (data?.length ?? 0) > 0;
  const isDeleting = anyTrue(deleteMutation.isPending, bulkDeleteMutation.isPending);
  const showSelectionBar = isSelectionMode && selectedIds.size > 0;
  const confirmingSingle = Boolean(conversationToDelete);

  const toggleSelection = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const handleDeleteClick = (id: string, event: React.MouseEvent) => {
    event.stopPropagation();
    setConversationToDelete(id);
    setDeleteDialogOpen(true);
  };

  const handleTogglePin = (conversation: Conversation, event: React.MouseEvent) => {
    event.stopPropagation();
    pinMutation.mutate({ id: conversation.id, isPinned: !conversation.isPinned });
  };

  const confirmDelete = () => {
    if (conversationToDelete) deleteMutation.mutate(conversationToDelete);
    else if (selectedIds.size > 0) bulkDeleteMutation.mutate(Array.from(selectedIds));
  };

  const rowHandlers: RowHandlers = {
    onOpen: (id) => router.push(`/conversations/${id}`),
    onToggleSelect: toggleSelection,
    onDelete: handleDeleteClick,
    onTogglePin: handleTogglePin,
  };

  if (workspacesLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl p-6">
      <HistoryHeader
        hasAny={hasAny}
        selectionMode={isSelectionMode}
        onToggleSelectionMode={() => {
          setIsSelectionMode(!isSelectionMode);
          if (isSelectionMode) setSelectedIds(new Set());
        }}
        onNewChat={() => router.push('/chat')}
      />

      <HistorySearch show={hasAny} value={search} onChange={setSearch} />

      {showSelectionBar && (
        <SelectionToolbar
          count={selectedIds.size}
          pending={bulkDeleteMutation.isPending}
          onSelectAll={() => setSelectedIds(new Set(collectIds(view)))}
          onDeselectAll={() => setSelectedIds(new Set())}
          onDelete={() => setDeleteDialogOpen(true)}
        />
      )}

      <HistoryBody
        state={{ isLoading, error: Boolean(error), hasAny, view, search }}
        names={names}
        handlers={rowHandlers}
        selectionMode={isSelectionMode}
        selectedIds={selectedIds}
        onNewChat={() => router.push('/chat')}
        onClearDrafts={() => bulkDeleteMutation.mutate(view.emptyDrafts.map((draft) => draft.id))}
        clearingDrafts={bulkDeleteMutation.isPending}
      />

      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        single={confirmingSingle}
        count={selectedIds.size}
        deleting={isDeleting}
        onCancel={() => {
          setDeleteDialogOpen(false);
          setConversationToDelete(null);
        }}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

/** All currently-visible (non-draft) conversation ids, for "select all". */
function collectIds(view: ReturnType<typeof buildHistoryView>): string[] {
  return [...view.pinned, ...view.groups.flatMap((group) => group.items)].map((c) => c.id);
}

interface BodyState {
  isLoading: boolean;
  error: boolean;
  hasAny: boolean;
  view: ReturnType<typeof buildHistoryView>;
  search: string;
}

/** Renders the mutually-exclusive body: loading / error / empty / no-results / grouped list. */
function HistoryBody({
  state,
  names,
  handlers,
  selectionMode,
  selectedIds,
  onNewChat,
  onClearDrafts,
  clearingDrafts,
}: {
  state: BodyState;
  names: Map<string, string>;
  handlers: RowHandlers;
  selectionMode: boolean;
  selectedIds: Set<string>;
  onNewChat: () => void;
  onClearDrafts: () => void;
  clearingDrafts: boolean;
}) {
  const { t } = useTranslation();
  const { isLoading, error, hasAny, view, search } = state;

  if (isLoading) {
    return (
      <div className="space-y-2">
        {[...Array(6)].map((_, index) => (
          <Skeleton key={index} className="h-14 w-full rounded-lg" />
        ))}
      </div>
    );
  }
  if (error) {
    return <div className="py-12 text-center text-destructive">{t('chat.list.failedLoad')}</div>;
  }
  if (!hasAny) {
    return (
      <EmptyState
        icon={MessageSquare}
        heading={t('chat.list.empty.heading')}
        description={t('chat.list.empty.description')}
        cta={t('chat.list.empty.cta')}
        onAction={onNewChat}
        hint={t('chat.list.empty.hint')}
      />
    );
  }

  const noResults = view.totalVisible === 0;
  return (
    <div className="space-y-6">
      <EmptyDraftsNotice count={view.emptyDrafts.length} pending={clearingDrafts} onClear={onClearDrafts} />
      {noResults ? (
        <div className="py-10 text-center text-sm text-muted-foreground">
          {search ? t('chat.list.noResults', { query: search }) : t('chat.list.allEmpty')}
        </div>
      ) : (
        <>
          {view.pinned.length > 0 && (
            <HistorySection
              title={t('chat.list.pinnedShort')}
              icon={Pin}
              items={view.pinned}
              names={names}
              handlers={handlers}
              selectionMode={selectionMode}
              selectedIds={selectedIds}
            />
          )}
          {view.groups.map((group) => (
            <HistorySection
              key={group.key}
              title={t(BUCKET_LABEL[group.key])}
              icon={group.key === 'older' ? History : Clock}
              items={group.items}
              names={names}
              handlers={handlers}
              selectionMode={selectionMode}
              selectedIds={selectedIds}
            />
          ))}
        </>
      )}
    </div>
  );
}
