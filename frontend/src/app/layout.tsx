import type { Metadata } from 'next';
import { Space_Grotesk, Inter, JetBrains_Mono } from 'next/font/google';
import { cookies, headers } from 'next/headers';
import './globals.css';
import { Analytics } from '@vercel/analytics/next';
import { Providers } from '@/shared/providers';
import { getServerSessionUser } from '@/shared/server/auth-session';
import { SUPPORTED_LANGUAGES, LANGUAGE_STORAGE_KEY } from '@/shared/i18n/constants';

/** Resolve the UI language SERVER-side from the `retrieva_lang` cookie (so SSR matches the client). */
async function resolveServerLanguage(): Promise<string> {
  const value = (await cookies()).get(LANGUAGE_STORAGE_KEY)?.value?.slice(0, 2);
  return value && (SUPPORTED_LANGUAGES as readonly string[]).includes(value) ? value : 'en';
}

// Bold modern-sans brand direction (WHOOP-like): Space Grotesk for display headlines,
// Inter for body. Replaces the previous Cormorant serif / DM Sans pairing.
const spaceGrotesk = Space_Grotesk({
  variable: '--font-display',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const inter = Inter({
  variable: '--font-sans',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
  weight: ['400', '500'],
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://retrieva.kanmegne.com'),
  title: 'Retrieva: DORA Compliance Platform',
  description:
    'A production SaaS that automates third-party ICT-risk assessment for financial entities: document analysis against DORA, AI-scored questionnaires, a compliance copilot, and one-click EBA Register of Information export.',
  openGraph: {
    type: 'website',
    url: 'https://retrieva.kanmegne.com',
    siteName: 'Retrieva',
    title: 'Retrieva: DORA Compliance Platform',
    description:
      'Automate third-party ICT-risk assessment for financial entities: DORA document analysis, AI-scored questionnaires, a compliance copilot, and one-click EBA Register of Information export.',
    images: [
      { url: '/og-image.png', width: 1200, height: 630, alt: 'Retrieva: DORA compliance, AI-powered' },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Retrieva: DORA Compliance Platform',
    description:
      'DORA compliance, AI-powered: third-party ICT-risk assessment, AI-scored questionnaires, one-click EBA Register.',
    images: ['/og-image.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialUserPromise = getServerSessionUser();

  return <RootLayoutContent initialUserPromise={initialUserPromise}>{children}</RootLayoutContent>;
}

async function RootLayoutContent({
  children,
  initialUserPromise,
}: Readonly<{
  children: React.ReactNode;
  initialUserPromise: Promise<Awaited<ReturnType<typeof getServerSessionUser>>>;
}>) {
  const [initialUser, lang, nonce] = await Promise.all([
    initialUserPromise,
    resolveServerLanguage(),
    headers().then((h) => h.get('x-nonce') ?? undefined),
  ]);

  return (
    <html lang={lang} suppressHydrationWarning>
      <body
        className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable} font-sans antialiased`}
      >
        {/* Runtime env: this layout renders dynamically (auth-session uses cookies()
            + noStore()), so the SERVER reads API_URL from the container env at request
            time and injects window.__ENV__ before hydration. One image serves every
            environment (Kargo promotes the same artifact dev->prod). Read via getApiUrl(). */}
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: `window.__ENV__=${JSON.stringify({
              API_URL: process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? '',
              // Scope-down flags (AUD-P1): default OFF, mirror the backend env gates so the nav only
              // shows what the backend serves. Reversible per deployment (no rebuild). See runtime-env.ts.
              FEATURES: {
                chat: String(process.env.CHAT_ENABLED).toLowerCase() === 'true',
                billing: String(process.env.BILLING_ENABLED).toLowerCase() === 'true',
              },
            })};`,
          }}
        />
        <Providers initialUser={initialUser ?? undefined} authResolved={!!initialUser} initialLanguage={lang} nonce={nonce}>
          {children}
        </Providers>
        {/* Vercel Web Analytics: cookieless, first-party (served from /_vercel/insights on Vercel),
            no PII. Inert off-Vercel. Funnel events are fired via track() on the CTAs. */}
        <Analytics />
      </body>
    </html>
  );
}
