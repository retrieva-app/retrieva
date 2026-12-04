'use client';

import { useCallback, useMemo, useState, type KeyboardEvent } from 'react';

export interface MentionVendor {
  id: string;
  name: string;
}

// The "@token" currently being typed = the text from the last `@` to the end of the message.
// Vendor names contain spaces, so the token deliberately allows them (bounded length); the dropdown
// closes once the query stops matching any vendor.
const MENTION_RE = /@([^@\n]{0,40})$/;
const MAX_RESULTS = 6;

interface UseMentionAutocompleteOptions {
  message: string;
  setMessage: (value: string) => void;
  vendors: MentionVendor[];
  enabled: boolean;
  onScope: (vendor: MentionVendor) => void;
}

/**
 * `@vendor` autocomplete for the chat composer. While the user is typing an `@…` token it exposes the
 * matching vendors; selecting one SCOPES the copilot to that vendor (via `onScope`) and strips the
 * `@token` from the message — the mention is a way to SET the scope, not literal text. Returns a
 * keydown handler that intercepts Arrow/Enter/Tab/Escape ONLY while the dropdown is open, so normal
 * Enter-to-send is untouched otherwise.
 */
export function useMentionAutocomplete({
  message,
  setMessage,
  vendors,
  enabled,
  onScope,
}: UseMentionAutocompleteOptions) {
  const match = enabled ? MENTION_RE.exec(message) : null;
  const query = match ? match[1].trim().toLowerCase() : null;

  const results = useMemo(() => {
    if (query === null) return [];
    return vendors.filter((v) => v.name.toLowerCase().includes(query)).slice(0, MAX_RESULTS);
  }, [query, vendors]);

  // Clamp to the current result set during render (not via a setState-in-effect) so a changed query
  // that shrinks the list can never leave the highlight out of range.
  const [rawActiveIndex, setActiveIndex] = useState(0);
  const activeIndex = rawActiveIndex < results.length ? rawActiveIndex : 0;

  const select = useCallback(
    (vendor: MentionVendor) => {
      setMessage(message.replace(MENTION_RE, ''));
      onScope(vendor);
    },
    [message, setMessage, onScope]
  );

  const open = query !== null && results.length > 0;

  // Returns true when it consumed the key (caller must then NOT submit/tab).
  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLTextAreaElement>): boolean => {
      if (!open) return false;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % results.length);
        return true;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => (i - 1 + results.length) % results.length);
        return true;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        select(results[activeIndex]);
        return true;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setMessage(message.replace(MENTION_RE, ''));
        return true;
      }
      return false;
    },
    [open, results, activeIndex, select, message, setMessage]
  );

  return { open, results, activeIndex, setActiveIndex, select, onKeyDown };
}
