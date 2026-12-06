import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/theme/theme-toggle';

export const metadata: Metadata = {
  title: 'Terms of Service — Retrieva',
  description: 'The terms that govern your use of the Retrieva platform.',
};

const LAST_UPDATED = '[effective date — set on publication]';

type Section = { h: string; p?: string[]; list?: string[] };

const SECTIONS: Section[] = [
  {
    h: '1. Agreement',
    p: [
      'These Terms of Service ("Terms") govern your access to and use of the Retrieva platform ("Retrieva", "the Service"), operated by [legal entity name] ("we", "us"). By creating an account or using the Service, you agree to these Terms. If you are using Retrieva on behalf of an organisation, you confirm you are authorised to bind that organisation.',
    ],
  },
  {
    h: '2. Your account',
    list: [
      'You must provide accurate information and keep your credentials secure.',
      'You are responsible for all activity under your account, and for enabling appropriate access controls (RBAC, MFA) for your team.',
      'You must notify us promptly of any unauthorised use.',
    ],
  },
  {
    h: '3. Acceptable use',
    p: ['You agree not to:'],
    list: [
      'use the Service unlawfully or to infringe the rights of others;',
      'upload content you have no right to process, or that contains malware;',
      'attempt to breach, probe or disrupt the Service, other tenants’ data, or its security controls;',
      'resell or provide the Service to third parties except as permitted by your plan.',
    ],
  },
  {
    h: '4. Your content and data',
    list: [
      'You retain all ownership of the contracts, evidence and data you upload ("Customer Content").',
      'You grant us a limited licence to host and process Customer Content solely to provide the Service to you.',
      'You are responsible for having a lawful basis to upload any personal data contained in Customer Content. Our handling of personal data is described in our Privacy Policy.',
    ],
  },
  {
    h: '5. Our intellectual property',
    p: [
      'Retrieva, its software, models, prompts, templates and content (excluding Customer Content) are owned by us or our licensors. These Terms grant you a non-exclusive, non-transferable right to use the Service; they do not transfer any ownership.',
    ],
  },
  {
    h: '6. Compliance disclaimer — you remain accountable',
    p: [
      'Retrieva is a tool that assists your DORA third-party ICT-risk programme: AI drafts analysis and artefacts, and your authorised officers review, decide and sign off. Retrieva does not provide legal or regulatory advice, does not make regulatory decisions on your behalf, and is not a substitute for your own accountability under DORA (Regulation (EU) 2022/2554) or any other law. You remain responsible for your regulatory obligations and for the decisions you take.',
    ],
  },
  {
    h: '7. Service availability & warranties',
    p: [
      'The Service is provided on an "as is" and "as available" basis. We work to keep it available and accurate, but to the maximum extent permitted by law we disclaim implied warranties of merchantability, fitness for a particular purpose and non-infringement. Any service-level commitments, if applicable, are those stated in your plan.',
    ],
  },
  {
    h: '8. Limitation of liability',
    p: [
      'To the maximum extent permitted by law, neither party is liable for indirect, incidental or consequential damages. Our aggregate liability arising out of or relating to the Service is limited to the amount you paid for the Service in the twelve months preceding the claim. Nothing in these Terms limits liability that cannot be limited by law.',
    ],
  },
  {
    h: '9. Suspension & termination',
    p: [
      'You may stop using the Service and delete your account at any time. We may suspend or terminate access for a material breach of these Terms or to protect the Service or its users. On termination, you may export your data for a reasonable period, after which it is deleted as described in the Privacy Policy.',
    ],
  },
  {
    h: '10. Changes',
    p: [
      'We may update these Terms; we will change the "last updated" date and, for material changes, notify you. Continued use after changes take effect constitutes acceptance.',
    ],
  },
  {
    h: '11. Governing law',
    p: [
      'These Terms are governed by the laws of [jurisdiction], and the courts of [jurisdiction] have exclusive jurisdiction, without prejudice to any mandatory consumer-protection rights. This document is a template and should be reviewed by qualified counsel before production use.',
    ],
  },
  {
    h: '12. Contact',
    p: ['Questions about these Terms: contact@retrieva.online.'],
  },
];

export default function TermsPage() {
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

        <h1 className="text-3xl font-bold mb-2">Terms of Service</h1>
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
          See also our <Link href="/privacy" className="text-primary hover:underline">Privacy Policy</Link>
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
