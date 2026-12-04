/**
 * Pure view-model helpers for the conversation history page: date bucketing, search filtering,
 * empty-draft separation, and relative-time + scope-name resolution. Kept framework-free so the
 * grouping logic is unit-testable without rendering.
 */
import type { Conversation } from '@/types';

export type BucketKey = 'today' | 'yesterday' | 'week' | 'older';

export interface HistoryGroup {
  key: BucketKey;
  items: Conversation[];
}

export interface HistoryView {
  /** Pinned, substantive (>0 messages), query-matching conversations — always shown first. */
  pinned: Conversation[];
  /** Unpinned substantive conversations, bucketed by recency (empty buckets dropped). */
  groups: HistoryGroup[];
  /** 0-message shells — hidden from the list, surfaced only as a one-click "clear" affordance. */
  emptyDrafts: Conversation[];
  /** Count of substantive conversations matching the query (drives the no-results branch). */
  totalVisible: number;
}

const DAY_MS = 86_400_000;
const BUCKET_ORDER: BucketKey[] = ['today', 'yesterday', 'week', 'older'];

/** Midnight (local) of the given date, as epoch ms. */
function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** The timestamp a conversation should sort/bucket by (last activity, falling back to update). */
function activityDate(conversation: Conversation): string {
  return conversation.lastMessageAt || conversation.updatedAt;
}

/** Which recency bucket an ISO timestamp falls into, relative to `now`. */
export function dateBucket(iso: string, now: Date = new Date()): BucketKey {
  const day = startOfDay(new Date(iso));
  const today = startOfDay(now);
  if (day >= today) return 'today';
  if (day >= today - DAY_MS) return 'yesterday';
  if (day >= today - 7 * DAY_MS) return 'week';
  return 'older';
}

/** A translatable relative-time descriptor (the component resolves `key`/`count` via i18n). */
export function relativeTime(iso: string, now: Date = new Date()): { key: string; count?: number } {
  const minutes = Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return { key: 'chat.list.time.now' };
  if (minutes < 60) return { key: 'chat.list.time.minutesAgo', count: minutes };
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return { key: 'chat.list.time.hoursAgo', count: hours };
  const days = Math.floor(hours / 24);
  if (days === 1) return { key: 'chat.list.time.yesterday' };
  if (days < 7) return { key: 'chat.list.time.daysAgo', count: days };
  return { key: 'chat.list.time.date' };
}

/** Case-insensitive title match; empty query matches everything. */
function matchesQuery(conversation: Conversation, query: string): boolean {
  if (!query) return true;
  return conversation.title.toLowerCase().includes(query);
}

/** Build the full history view-model from the raw list + the current search query. */
export function buildHistoryView(
  data: Conversation[] | undefined,
  query: string,
  now: Date = new Date(),
): HistoryView {
  const all = data ?? [];
  const emptyDrafts = all.filter((conversation) => conversation.messageCount === 0);
  const normalizedQuery = query.trim().toLowerCase();
  const matched = all.filter(
    (conversation) => conversation.messageCount > 0 && matchesQuery(conversation, normalizedQuery),
  );
  const pinned = matched.filter((conversation) => conversation.isPinned);
  const rest = matched.filter((conversation) => !conversation.isPinned);
  const groups = BUCKET_ORDER.map((key) => ({
    key,
    items: rest.filter((conversation) => dateBucket(activityDate(conversation), now) === key),
  })).filter((group) => group.items.length > 0);
  return { pinned, groups, emptyDrafts, totalVisible: matched.length };
}

/** Map workspace id → display name, for resolving a conversation's vendor scope. */
export function workspaceNameMap(
  workspaces: { id: string; name: string }[] | undefined,
): Map<string, string> {
  return new Map((workspaces ?? []).map((workspace) => [workspace.id, workspace.name]));
}

/** A conversation's retrieval scope: the org-wide copilot, or one vendor (name may be unresolved). */
export type ConversationScope = { kind: 'org' } | { kind: 'vendor'; name: string | null };

/** Resolve a conversation's scope — a missing workspaceId is org-wide, not an unknown vendor. */
export function conversationScope(
  conversation: Conversation,
  names: Map<string, string>,
): ConversationScope {
  if (!conversation.workspaceId) return { kind: 'org' };
  return { kind: 'vendor', name: names.get(conversation.workspaceId) ?? null };
}
