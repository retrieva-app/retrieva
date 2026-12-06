import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/theme/theme-toggle';

export const metadata: Metadata = {
  title: 'Legal Notice (Mentions légales) | Retrieva',
  description: 'Publisher, publication director and hosting details for the Retrieva website (French LCEN Art. 6).',
};

// Last updated: set this to the date you publish/review this notice.
const LAST_UPDATED = '[effective date: set on publication]';

type Section = { h: string; p?: string[]; list?: string[] };

// French LCEN (Loi pour la confiance dans l'économie numérique) Art. 6-III requires a commercial
// website to publish the publisher's identity, the publication director, and the host. Bracketed
// fields MUST be completed with the real legal entity before production use. This is a template and
// should be reviewed by qualified counsel.
const SECTIONS: Section[] = [
  {
    h: '1. Publisher of the website (Éditeur)',
    p: [
      'This website is published by [legal entity name / sole trader], [legal form, e.g. SAS or auto-entrepreneur], [share capital if a company], with its registered office at [registered address].',
      'Registration: [SIREN / RCS number]. Intra-community VAT: [VAT number]. Contact: contact@retrieva.online.',
    ],
  },
  {
    h: '2. Publication director (Directeur de la publication)',
    p: [
      'The publication director is [full name], in their capacity as [role].',
    ],
  },
  {
    h: '3. Hosting (Hébergeur)',
    p: [
      'This website is hosted by Vercel Inc., 340 S Lemon Ave #4133, Walnut, CA 91789, USA (vercel.com). [Verify the current host name and address before publication.]',
      'Application data is processed on EU-region infrastructure. See the Privacy Policy for the full list of sub-processors and international-transfer safeguards.',
    ],
  },
  {
    h: '4. Intellectual property',
    p: [
      'The Retrieva name, logo, interface, text and other content are protected by intellectual-property law. No reproduction, representation or reuse is permitted without prior written consent, except as allowed by applicable law.',
    ],
  },
  {
    h: '5. Personal data and cookies',
    p: [
      'How we process personal data and what browser storage we use is described in our Privacy Policy. You can exercise your rights, including a complaint to the CNIL, as set out there.',
    ],
  },
  {
    h: '6. Terms of use',
    p: [
      'Your access to and use of the service is governed by our Terms of Service.',
    ],
  },
  {
    h: '7. Contact',
    p: [
      'For any legal or privacy question: contact@retrieva.online (general) or privacy@retrieva.online (data protection).',
      'This document is a template and should be reviewed by qualified counsel before production use; every bracketed field must be completed with the publisher\'s real legal details.',
    ],
  },
];

export default function LegalPage() {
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
              <Button>Start free</Button>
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

        <h1 className="text-3xl font-bold mb-2">Legal Notice</h1>
        <p className="text-sm text-muted-foreground mb-1">Mentions légales (French LCEN Art. 6)</p>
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
          See also our{' '}
          <Link href="/privacy" className="text-primary hover:underline">Privacy Policy</Link>
          {' '}and{' '}
          <Link href="/terms" className="text-primary hover:underline">Terms of Service</Link>.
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
