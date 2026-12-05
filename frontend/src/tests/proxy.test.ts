import { describe, it, expect } from 'vitest';
import { proxy } from '@/proxy';
import type { NextRequest } from 'next/server';

/**
 * Minimal NextRequest stand-in: proxy() only reads `nextUrl.pathname`,
 * `url`, and `cookies.get(name)?.value`.
 */
function makeReq(pathname: string, cookies: Record<string, string> = {}): NextRequest {
  return {
    nextUrl: { pathname },
    url: `https://app.test${pathname}`,
    cookies: {
      get: (name: string) =>
        cookies[name] !== undefined ? { value: cookies[name] } : undefined,
    },
  } as unknown as NextRequest;
}

const location = (res: Response) => res.headers.get('location');

describe('proxy middleware — refresh-aware route guard', () => {
  it('redirects to login on a protected path with no tokens', () => {
    const res = proxy(makeReq('/chat'));
    expect(location(res)).toContain('/login');
    expect(location(res)).toContain('callbackUrl=%2Fchat');
  });

  it('allows a protected path when only a refresh token survives (access expired)', () => {
    // This is the core fix: a missing access token must NOT bounce the user to
    // login while a 7-day refresh token is still present.
    const res = proxy(makeReq('/chat', { refreshToken: 'r' }));
    expect(location(res)).toBeNull();
  });

  it('allows a protected path with an access token', () => {
    const res = proxy(makeReq('/chat', { accessToken: 'a' }));
    expect(location(res)).toBeNull();
  });

  it('allows public paths without any token', () => {
    expect(location(proxy(makeReq('/login')))).toBeNull();
    expect(location(proxy(makeReq('/')))).toBeNull();
  });

  // A live access token = an authenticated user (exp in the future → isTokenLive true).
  const liveToken = () =>
    `h.${Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url')}.s`;

  it('redirects an authenticated user AWAY from the auth-only /register (signup) page', () => {
    expect(location(proxy(makeReq('/register', { accessToken: liveToken() })))).toContain('/overview');
  });

  it('does NOT redirect /register-of-information — the auth-only /register prefix must not swallow it', () => {
    // Regression: `/register-of-information`.startsWith('/register') wrongly matched the signup page,
    // bouncing every authenticated user to /overview (the Register was unreachable).
    expect(location(proxy(makeReq('/register-of-information', { accessToken: liveToken() })))).toBeNull();
  });
});
