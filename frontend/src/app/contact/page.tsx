import Link from 'next/link';
import { ArrowLeft, Mail, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/theme/theme-toggle';

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-primary" />
            <span className="font-bold text-xl">Retrieva</span>
          </Link>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Link href="/pricing">
              <Button variant="ghost">Pricing</Button>
            </Link>
            <Link href="/login">
              <Button variant="ghost">Sign In</Button>
            </Link>
            <Link href="/register">
              <Button>Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 container mx-auto px-4 py-16 max-w-xl">
        <Link
          href="/pricing"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-8"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to pricing
        </Link>

        <div className="text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-primary/10 text-primary mb-6">
            <ShieldCheck className="h-7 w-7" />
          </div>

          <h1 className="text-3xl font-bold mb-4">Book a DORA diagnostic</h1>
          <p className="text-muted-foreground max-w-md mx-auto mb-8">
            In a 20-minute call, bring one vendor contract export (PDF or DOCX). We run it through
            Retrieva live and show you a cited DORA gap report against Articles 28 to 30. No prep, and
            nothing to send in advance. Evaluating Managed or Enterprise? We scope it with you on the
            same call.
          </p>

          <a href="mailto:sales@retrieva.online?subject=DORA%20diagnostic%20request&body=Hi%20Retrieva%2C%0A%0AI%27d%20like%20to%20book%20a%2020-minute%20DORA%20diagnostic.%0A%0ACompany%3A%0ARole%3A%0AOne%20vendor%20I%27d%20bring%3A%0A">
            <Button size="lg" className="gap-2 mb-3">
              <Mail className="h-4 w-4" />
              Request your diagnostic
            </Button>
          </a>

          <p className="text-sm text-muted-foreground mb-8">
            sales@retrieva.online · we reply within 1 business day.
          </p>

          <div className="mx-auto max-w-md text-left rounded-xl border bg-card/50 p-5 text-sm text-muted-foreground">
            <div className="font-semibold text-foreground mb-3">What happens next</div>
            <ol className="space-y-2 list-decimal pl-5">
              <li>We pick a 20-minute slot by email.</li>
              <li>You bring one vendor contract (PDF or DOCX). Nothing else to prepare.</li>
              <li>On the call we produce a cited gap report on your data and agree the next step.</li>
            </ol>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="container mx-auto px-4 text-center text-muted-foreground text-sm">
          <p>
            &copy; {new Date().getFullYear()} Retrieva.{' '}
            <span className="opacity-60">
              Built for DORA (Regulation EU 2022/2554) compliance.
            </span>
          </p>
          <nav className="mt-3 flex items-center justify-center gap-4 text-xs">
            <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
            <Link href="/terms" className="hover:text-foreground">Terms</Link>
            <Link href="/legal" className="hover:text-foreground">Legal notice</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
