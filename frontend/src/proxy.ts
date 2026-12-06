import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Public paths that don't require authentication
// Note: We use exact match for '/' to avoid matching all routes
const publicPaths = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/pricing', // public marketing — must be reachable without an account
  '/contact', // public marketing — must be reachable without an account
  '/privacy', // legal — linked from login/register, must be reachable without an account
  '/terms', // legal — linked from login/register, must be reachable without an account
  '/legal', // legal notice (mentions légales): public, must be reachable without an account
  '/q', // public vendor questionnaire form (no auth required)
  '/v', // public vendor evidence-upload form (token-based, no auth required)
];

// Admin-only paths
const adminPaths = ['/admin'];

/**
 * Decode JWT payload without verification (verification happens on backend)
 * This is just for route protection heuristics
 */
function decodeJWTPayload(token: string): { role?: string; exp?: number } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = JSON.parse(atob(parts[1]));
    return payload;
  } catch {
    return null;
  }
}

// Auth-only public paths (redirect authenticated users away from these)
const authOnlyPaths = ['/login', '/register', '/forgot-password', '/reset-password', '/verify-email'];

function matchesPath(paths: string[], pathname: string): boolean {
  return paths.some((path) => pathname.startsWith(path));
}

// Boundary-aware match: the path exactly, or a child segment (`/p/...`) — NOT a longer sibling name.
// Prevents `/register` (the auth-only signup page) from swallowing `/register-of-information` (a real
// dashboard route), which would otherwise redirect every authenticated user away from the Register.
function matchesPathBoundary(paths: string[], pathname: string): boolean {
  return paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

function getTokens(request: NextRequest) {
  return {
    accessToken: request.cookies.get('accessToken')?.value,
    refreshToken: request.cookies.get('refreshToken')?.value,
  };
}

function isTokenLive(payload: { exp?: number } | null): boolean {
  return !!payload?.exp && payload.exp * 1000 > Date.now();
}

// If on an auth page and the user is authenticated with a live token, redirect to the app home
// (the Command Center). Keep in sync with APP_HOME_ROUTE in shared/lib/navigation.
function authOnlyRedirect(request: NextRequest, accessToken: string | undefined): NextResponse | null {
  if (!accessToken) return null;
  if (!isTokenLive(decodeJWTPayload(accessToken))) return null;
  return NextResponse.redirect(new URL('/overview', request.url));
}

// If an admin path and the user is not an admin, redirect to home.
function adminRedirect(request: NextRequest, accessToken: string | undefined): NextResponse | null {
  if (!accessToken) return null;
  const payload = decodeJWTPayload(accessToken);
  if (payload?.role === 'admin') return null;
  return NextResponse.redirect(new URL('/', request.url));
}

// --- Security headers / Content-Security-Policy (XSS defence-in-depth) ---------------------
// The frontend is the HTML surface browsers render, so the CSP lives here (the backend's
// helmet CSP only guards the JSON API). script-src is the real XSS control: 'self' + a
// per-request nonce + 'strict-dynamic' (lets Next's nonce'd bootstrap load its own chunks);
// NO 'unsafe-inline' for scripts. style-src keeps 'unsafe-inline' (Tailwind/Next inject inline
// styles; style-based XSS is low-risk and CSP style-nonces are fragile with Next).

const STATIC_SECURITY_HEADERS: Record<string, string> = {
  'X-Frame-Options': 'DENY', // clickjacking (mirrors frame-ancestors 'none')
  'X-Content-Type-Options': 'nosniff', // no MIME sniffing to text/html
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-DNS-Prefetch-Control': 'off',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

// The browser calls the API (and websocket/SSE) cross-origin via window.__ENV__.API_URL — the SAME
// env resolution as runtime-env.ts (API_URL → NEXT_PUBLIC_API_URL → the localhost dev fallback). The
// connect-src MUST list those origins or every fetch/XHR/EventSource/WebSocket is blocked (proven live).
function connectSrc(): string {
  const api = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3007/api/v1';
  const ws = process.env.WS_URL || process.env.NEXT_PUBLIC_WS_URL || api;
  const origins = new Set<string>(["'self'"]);
  for (const u of [api, ws]) {
    try {
      origins.add(new URL(u).origin);
    } catch {
      /* ignore an unparseable URL */
    }
  }
  // EventSource/SSE is http(s) (covered above); websockets need the ws/wss scheme of the same host.
  try {
    const host = new URL(ws).host;
    origins.add(`ws://${host}`);
    origins.add(`wss://${host}`);
  } catch {
    /* ignore */
  }
  return [...origins].join(' ');
}

function buildCsp(nonce: string): string {
  const dev = process.env.NODE_ENV !== 'production';
  // dev needs 'unsafe-eval' for Next HMR / React Refresh; prod stays strict. (HMR's websocket is
  // same-origin → covered by 'self'.)
  const scriptExtra = dev ? " 'unsafe-eval'" : '';
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${scriptExtra}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src ${connectSrc()}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    'upgrade-insecure-requests',
  ].join('; ');
}

function applySecurityHeaders(res: NextResponse, csp: string): NextResponse {
  res.headers.set('Content-Security-Policy', csp);
  for (const [k, v] of Object.entries(STATIC_SECURITY_HEADERS)) res.headers.set(k, v);
  return res;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Per-request nonce → the CSP script-src and (via the request header) Next's SSR, so the
  // inline window.__ENV__ bootstrap in layout.tsx and Next's own scripts are nonce-allowed.
  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp(nonce);

  // Get tokens from cookies. The access token cookie lives 15 min; the refresh
  // token cookie lives 7 days. A present refresh token means the client can
  // silently mint a new access token — so an expired access token must NOT bounce
  // the user to login.
  const { accessToken, refreshToken } = getTokens(request);

  // Check if path is public (exact match for '/', startsWith for others)
  const isPublicPath = pathname === '/' || matchesPath(publicPaths, pathname);

  if (matchesPathBoundary(authOnlyPaths, pathname)) {
    const redirect = authOnlyRedirect(request, accessToken);
    if (redirect) return applySecurityHeaders(redirect, csp);
  }

  // If protected path and the user has NO way to authenticate (neither a valid
  // access token nor a refresh token), redirect to login. When only the access
  // token is gone but a refresh token survives, let the request through — the
  // client's AuthProvider / axios interceptor will refresh transparently.
  if (!isPublicPath && !accessToken && !refreshToken) {
    const loginUrl = new URL('/login', request.url);
    // Store the original URL to redirect back after login
    loginUrl.searchParams.set('callbackUrl', pathname);
    return applySecurityHeaders(NextResponse.redirect(loginUrl), csp);
  }

  if (matchesPath(adminPaths, pathname)) {
    const redirect = adminRedirect(request, accessToken);
    if (redirect) return applySecurityHeaders(redirect, csp);
  }

  // Pass-through: propagate the nonce + CSP on the REQUEST headers so Next's SSR reads them
  // and stamps the nonce onto its own scripts; set the CSP + headers on the response too.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);
  return applySecurityHeaders(
    NextResponse.next({ request: { headers: requestHeaders } }),
    csp,
  );
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder files
     */
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\..*|_next).*)',
  ],
};
