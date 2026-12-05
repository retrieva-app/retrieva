import { describe, it, expect } from 'vitest';
import { proxy } from '@/proxy';
import type { NextRequest } from 'next/server';

/**
 * CI header-regression guard (XSS / clickjacking defence-in-depth).
 *
 * The security headers + Content-Security-Policy are emitted by the proxy middleware
 * (`src/proxy.ts`). This suite asserts the policy stays strict so a future edit that
 * weakens or drops a header fails CI — it runs in the existing `frontend-test` vitest
 * job, which gates the `CI Success` required check. See the XSS assessment: the frontend
 * is the HTML surface browsers render, so this is where the CSP must live.
 */
function makeReq(pathname: string, cookies: Record<string, string> = {}): NextRequest {
  return {
    nextUrl: { pathname },
    url: `https://app.test${pathname}`,
    headers: new Headers(),
    cookies: {
      get: (name: string) => (cookies[name] !== undefined ? { value: cookies[name] } : undefined),
    },
  } as unknown as NextRequest;
}

// A rendered (authenticated pass-through) response must carry the CSP + nonce.
const passthrough = () => proxy(makeReq('/overview', { accessToken: 'a' }));
const csp = (res: Response) => res.headers.get('content-security-policy') ?? '';
const directive = (policy: string, name: string) =>
  policy.split(';').find((d) => d.trim().startsWith(name))?.trim() ?? '';

describe('proxy middleware — security header regression guard', () => {
  it('emits a Content-Security-Policy on rendered responses', () => {
    expect(csp(passthrough())).not.toBe('');
  });

  it('script-src is nonce-based + strict-dynamic and carries NO unsafe-inline', () => {
    const scriptSrc = directive(csp(passthrough()), 'script-src');
    expect(scriptSrc).toMatch(/'nonce-[^']+'/); // per-request nonce
    expect(scriptSrc).toContain("'strict-dynamic'");
    expect(scriptSrc).not.toContain("'unsafe-inline'"); // the regression that would re-open XSS
    expect(scriptSrc).not.toContain('*');
  });

  it('locks down the dangerous directives', () => {
    const policy = csp(passthrough());
    expect(policy).toMatch(/default-src 'self'/);
    expect(policy).toContain("object-src 'none'");
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).toContain("base-uri 'self'");
  });

  it('connect-src is scoped (self at minimum, never a wildcard)', () => {
    const connect = directive(csp(passthrough()), 'connect-src');
    expect(connect).toContain("'self'");
    expect(connect).not.toContain('*');
  });

  it('sets the anti-clickjacking / MIME / referrer / permissions headers', () => {
    const res = passthrough();
    expect(res.headers.get('x-frame-options')).toBe('DENY');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('referrer-policy')).toBeTruthy();
    expect(res.headers.get('permissions-policy')).toBeTruthy();
  });

  it('applies the CSP + headers to REDIRECT responses too (the login bounce)', () => {
    const res = proxy(makeReq('/chat')); // no token → redirect to /login
    expect(res.headers.get('location')).toContain('/login');
    expect(csp(res)).toContain('script-src');
    expect(res.headers.get('x-frame-options')).toBe('DENY');
  });

  it('issues a fresh, unguessable nonce per request', () => {
    const nonceOf = (res: Response) => (csp(res).match(/'nonce-([^']+)'/) ?? [])[1];
    const a = nonceOf(passthrough());
    const b = nonceOf(passthrough());
    expect(a).toBeTruthy();
    expect(a).not.toBe(b); // per-request, not a static baked value
  });
});
