import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/theme/theme-toggle';

export const metadata: Metadata = {
  title: 'Privacy Policy — Retrieva',
  description: 'How Retrieva collects, uses and protects personal data (GDPR).',
};

// Last updated — set this to the date you publish/review this policy.
const LAST_UPDATED = '[effective date — set on publication]';

type Section = { h: string; p?: string[]; list?: string[] };

const SECTIONS: Section[] = [
  {
    h: '1. Who we are (data controller)',
    p: [
      'Retrieva ("Retrieva", "we", "us") is a third-party ICT-risk management platform for financial entities, operated by [legal entity name], [registered address], [company registration number].',
      'For any privacy question or to exercise your rights, contact us at privacy@retrieva.online.',
    ],
  },
  {
    h: '2. What data we process',
    list: [
      'Account data — your name, email address and a hashed password (and MFA secret if you enable MFA).',
      'Content you provide — the ICT contracts, security evidence (e.g. SOC 2, ISO, DPAs) and vendor information you upload or enter to run DORA assessments. This may contain personal data of your staff or your vendors’ staff, for which you act as controller and we act as processor.',
      'Usage & technical data — session identifiers, IP address (used for security and per-IP rate limiting) and basic request logs.',
    ],
  },
  {
    h: '3. Why we process it, and our legal basis',
    list: [
      'To provide the service you signed up for — performance of a contract (GDPR Art. 6(1)(b)).',
      'To keep the service secure (authentication, rate limiting, audit logging, abuse prevention) — our legitimate interests (Art. 6(1)(f)).',
      'To send you service emails (verification, password reset, compliance alerts you configured) — contract / legitimate interests.',
      'To comply with our own legal obligations where applicable (Art. 6(1)(c)).',
      'We do not sell your data, and we do not use it for advertising or profiling.',
    ],
  },
  {
    h: '4. Cookies & local storage',
    p: [
      'Retrieva uses only strictly-necessary cookies, functional browser storage, and a cookieless, privacy-friendly analytics (described below). We do not use advertising or third-party tracking cookies, and we set no cookies for analytics, so no cookie-consent banner is required. We list everything here for transparency:',
    ],
    list: [
      'accessToken / refreshToken — httpOnly session cookies that keep you signed in. Strictly necessary; exempt from consent under the ePrivacy Directive.',
      'Language, theme and active-workspace preferences — stored in your browser’s local storage (not cookies), set by your own actions. Functional only.',
      'Vercel Web Analytics: the cookieless, privacy-friendly analytics from our hosting provider. It counts aggregate page views and interface events to help us improve the product; it sets no cookies, collects no personal data, and does no cross-site tracking, so it needs no consent under the ePrivacy Directive.',
      'If we ever introduce advertising or cookie-based tracking, we will ask for your prior consent first and update this policy.',
    ],
  },
  {
    h: '5. Who we share data with (sub-processors)',
    p: [
      'We use a small set of service providers strictly to run the platform. Each processes data only on our instructions:',
    ],
    list: [
      'Cloud hosting & database — runs the application and stores your data.',
      'Resend — delivery of transactional emails (verification, resets, alerts).',
      'Cloudflare — DNS, CDN and inbound email routing.',
      'AI model providers (EU-region) — embeddings and language-model inference are called through a governed gateway (with PII masking and budgets). The platform is also self-hostable with your own models for zero third-party egress.',
      'A full, current list of sub-processors is available on request at privacy@retrieva.online.',
    ],
  },
  {
    h: '6. International transfers',
    p: [
      'We aim to keep processing within the EU/EEA (EU-region models and hosting). Where a provider processes data outside the EEA, we rely on an adequacy decision or EU Standard Contractual Clauses.',
    ],
  },
  {
    h: '7. How long we keep it',
    p: [
      'We keep account data for as long as your account is active. Content you upload is retained to support your DORA audit trail for as long as you keep the arrangement, and is deleted when you delete it. When you delete a vendor/arrangement or close your account, its documents, vector embeddings, assessments and files are purged.',
    ],
  },
  {
    h: '8. How we protect it',
    list: [
      'Strict tenant isolation — enforced at both the database and the vector layers.',
      'Encryption — field-level AES-256-GCM for sensitive data at rest; TLS in transit.',
      'Access controls — least-privilege RBAC, legal-entity isolation, optional MFA, httpOnly session cookies and per-IP rate limiting on credential surfaces.',
      'PII detection on inbound requests and an immutable audit log of material actions.',
    ],
  },
  {
    h: '9. Your rights',
    p: [
      'Under the GDPR you may request access, rectification, erasure, restriction, portability, and object to certain processing. Exercise any right by emailing privacy@retrieva.online; we will respond within the statutory time limits.',
      'You also have the right to lodge a complaint with your supervisory authority (in France, the CNIL).',
    ],
  },
  {
    h: '10. Changes to this policy',
    p: [
      'We may update this policy; we will change the "last updated" date and, for material changes, notify you. This document is a template and should be reviewed by qualified counsel before production use.',
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-primary" />
            <span className="font-bold text-xl">Retrieva</span>
          </Link>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Link href="/login">
              <Button variant="ghost">Sign In</Button>
            </Link>
            <Link href="/register">
              <Button>Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-16 max-w-3xl">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-8"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </Link>

        <h1 className="text-3xl font-bold mb-2">Privacy Policy</h1>
        <p className="text-sm text-muted-foreground mb-10">Last updated: {LAST_UPDATED}</p>

        <div className="space-y-10">
          {SECTIONS.map((s) => (
            <section key={s.h}>
              <h2 className="text-xl font-semibold mb-3">{s.h}</h2>
              {s.p?.map((para, i) => (
                <p key={i} className="text-muted-foreground leading-relaxed mb-3">
                  {para}
                </p>
              ))}
              {s.list && (
                <ul className="list-disc pl-5 space-y-2 text-muted-foreground leading-relaxed">
                  {s.list.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <p className="mt-12 text-sm text-muted-foreground">
          See also our <Link href="/terms" className="text-primary hover:underline">Terms of Service</Link>
          {' '}and <Link href="/legal" className="text-primary hover:underline">Legal Notice</Link>.
        </p>
      </main>

      <footer className="border-t py-8">
        <div className="container mx-auto px-4 text-center text-muted-foreground text-sm">
          <p>
            &copy; {new Date().getFullYear()} Retrieva.{' '}
            <span className="opacity-60">Built for DORA (Regulation EU 2022/2554) compliance.</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
