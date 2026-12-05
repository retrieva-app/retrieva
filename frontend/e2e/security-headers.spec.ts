import { test, expect } from '@playwright/test';

/**
 * E2E — Security headers (runtime, belt-and-suspenders)
 *
 * Complements the proxy unit guard (src/tests/proxy.headers.test.ts): that asserts the
 * middleware *logic*; this boots a REAL page and asserts the LIVE response headers + that
 * the nonce'd inline bootstrap actually executes under the strict CSP (so a policy that
 * looks right but breaks the app, or a build that drops the middleware, is caught).
 *
 * The CI e2e server runs `next dev` (dev adds 'unsafe-eval' for HMR) — so we assert the
 * invariants that hold in BOTH dev and prod: a per-request nonce, 'strict-dynamic', and
 * NO 'unsafe-inline' in script-src, plus the hardening headers.
 */
test.describe('security headers (runtime)', () => {
  test('the document response carries a strict CSP + hardening headers', async ({ page }) => {
    const response = await page.goto('/login');
    expect(response, 'navigation response present').not.toBeNull();
    const headers = response!.headers();

    const csp = headers['content-security-policy'] ?? '';
    const scriptSrc = csp.split(';').find((d) => d.trim().startsWith('script-src')) ?? '';
    expect(scriptSrc).toMatch(/'nonce-[^']+'/); // per-request nonce
    expect(scriptSrc).toContain("'strict-dynamic'");
    expect(scriptSrc).not.toContain("'unsafe-inline'"); // the regression that re-opens XSS
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("base-uri 'self'");

    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['referrer-policy']).toBeTruthy();
    expect(headers['permissions-policy']).toBeTruthy();
  });

  test('the nonce bootstrap executes and no script-src CSP violation fires on load', async ({ page }) => {
    const scriptViolations: string[] = [];
    page.on('console', (msg) => {
      const t = msg.text();
      if (msg.type() === 'error' && /content security policy/i.test(t) && /script/i.test(t)) {
        scriptViolations.push(t);
      }
    });

    await page.goto('/login');
    await page.waitForLoadState('domcontentloaded');

    // window.__ENV__ is set ONLY by the nonce'd inline bootstrap in layout.tsx — if the strict
    // CSP had blocked it (bad nonce / missing nonce), this would be undefined and the app broken.
    const bootstrapRan = await page.evaluate(
      () => typeof (window as unknown as { __ENV__?: unknown }).__ENV__ !== 'undefined',
    );
    expect(bootstrapRan, 'nonce bootstrap executed under the strict CSP').toBe(true);
    expect(scriptViolations, 'no script-src CSP violations on load').toEqual([]);
  });
});
