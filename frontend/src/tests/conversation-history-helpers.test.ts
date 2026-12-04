/**
 * Frontend Tests — conversation history view-model helpers
 *
 * Pure grouping logic for the redesigned /conversations page: empty-draft separation, search
 * filtering, pinned-first ordering, recency bucketing, relative-time, and scope resolution.
 */
import { describe, it, expect } from 'vitest';
import {
  buildHistoryView,
  dateBucket,
  relativeTime,
  conversationScope,
  workspaceNameMap,
} from '@/features/chat/components/conversation-history.helpers';
import type { Conversation } from '@/types';

const NOW = new Date('2026-12-04T12:00:00Z');

function conv(overrides: Partial<Conversation>): Conversation {
  return {
    id: overrides.id ?? 'c1',
    title: overrides.title ?? 'Untitled',
    workspaceId: overrides.workspaceId ?? '',
    userId: 'u1',
    isPinned: overrides.isPinned ?? false,
    messageCount: overrides.messageCount ?? 2,
    lastMessageAt: overrides.lastMessageAt ?? NOW.toISOString(),
    createdAt: overrides.createdAt ?? NOW.toISOString(),
    updatedAt: overrides.updatedAt ?? NOW.toISOString(),
  };
}

/** Midday, `daysAgo` local days before NOW — timezone-robust (bucketing is by LOCAL day). */
function localDaysAgo(daysAgo: number): string {
  const d = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate(), 12, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString();
}

describe('dateBucket', () => {
  it('buckets by recency relative to now (local day)', () => {
    expect(dateBucket(localDaysAgo(0), NOW)).toBe('today');
    expect(dateBucket(localDaysAgo(1), NOW)).toBe('yesterday');
    expect(dateBucket(localDaysAgo(4), NOW)).toBe('week');
    expect(dateBucket(localDaysAgo(40), NOW)).toBe('older');
  });
});

describe('relativeTime', () => {
  it('returns a translatable descriptor scaled to the gap', () => {
    expect(relativeTime('2026-12-04T11:59:40Z', NOW)).toEqual({ key: 'chat.list.time.now' });
    expect(relativeTime('2026-12-04T11:30:00Z', NOW)).toEqual({ key: 'chat.list.time.minutesAgo', count: 30 });
    expect(relativeTime('2026-12-04T09:00:00Z', NOW)).toEqual({ key: 'chat.list.time.hoursAgo', count: 3 });
    expect(relativeTime('2026-12-03T10:00:00Z', NOW)).toEqual({ key: 'chat.list.time.yesterday' });
    expect(relativeTime('2026-10-01T10:00:00Z', NOW)).toEqual({ key: 'chat.list.time.date' });
  });
});

describe('buildHistoryView', () => {
  it('hides 0-message drafts from the list but exposes them for clearing', () => {
    const data = [conv({ id: 'a', messageCount: 0 }), conv({ id: 'b', messageCount: 2 })];
    const view = buildHistoryView(data, '', NOW);
    expect(view.emptyDrafts.map((d) => d.id)).toEqual(['a']);
    expect(view.totalVisible).toBe(1);
    expect(view.groups.flatMap((g) => g.items).map((c) => c.id)).toEqual(['b']);
  });

  it('puts pinned conversations in their own bucket, filtered by search', () => {
    const data = [
      conv({ id: 'p', title: 'DORA Article 30', isPinned: true }),
      conv({ id: 'r', title: 'Concentration risk' }),
    ];
    const view = buildHistoryView(data, 'dora', NOW);
    expect(view.pinned.map((c) => c.id)).toEqual(['p']);
    expect(view.groups.flatMap((g) => g.items)).toHaveLength(0); // 'r' filtered out by query
    expect(view.totalVisible).toBe(1);
  });

  it('drops empty recency buckets and orders them newest-first', () => {
    const data = [
      conv({ id: 'today', lastMessageAt: localDaysAgo(0) }),
      conv({ id: 'week', lastMessageAt: localDaysAgo(4) }),
    ];
    const view = buildHistoryView(data, '', NOW);
    expect(view.groups.map((g) => g.key)).toEqual(['today', 'week']);
  });
});

describe('conversationScope', () => {
  const names = workspaceNameMap([{ id: 'w1', name: 'Datadog' }]);

  it('is org-wide when there is no workspace', () => {
    expect(conversationScope(conv({ workspaceId: '' }), names)).toEqual({ kind: 'org' });
  });

  it('resolves a vendor name, and stays vendor-scoped even if the name is unknown', () => {
    expect(conversationScope(conv({ workspaceId: 'w1' }), names)).toEqual({ kind: 'vendor', name: 'Datadog' });
    expect(conversationScope(conv({ workspaceId: 'w9' }), names)).toEqual({ kind: 'vendor', name: null });
  });
});
