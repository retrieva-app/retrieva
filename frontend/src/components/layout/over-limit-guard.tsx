'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { billingApi } from '@/shared/api/billing';
import { getFeatureFlags } from '@/lib/runtime-env';

const cap = (s?: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

/**
 * "Allow + upgrade prompt" enforcement: we never block adding a provider, but when the org is over
 * its plan's provider limit we show a persistent banner across the app and pop an upgrade modal once
 * per session. Gated on the billing feature flag. Source of truth: GET /billing/usage.
 */
export function OverLimitGuard() {
  const { t } = useTranslation();
  const billingOn = getFeatureFlags().billing;
  const { data } = useQuery({
    queryKey: ['billing-usage'],
    queryFn: () => billingApi.getUsage().then((r) => r.data),
    enabled: billingOn,
    refetchOnWindowFocus: false,
  });
  const over = !!data?.overLimit;
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (!over || typeof window === 'undefined') return;
    const key = 'retrieva.overLimitPrompt';
    if (window.sessionStorage.getItem(key)) return;
    window.sessionStorage.setItem(key, '1');
     
    // usage first reports over-limit; the signal is async (query), so an effect is the only place to react.
    setModalOpen(true);
  }, [over]);

  if (!billingOn || !over || !data) return null;

  const msg = t('planLimit.banner', { count: data.providerCount, limit: data.limit, plan: cap(data.plan) });

  return (
    <>
      <div className="flex items-center justify-center gap-3 border-b border-destructive/30 bg-destructive/10 px-4 py-2 text-sm">
        <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" />
        <span className="truncate">{msg}</span>
        <Link
          href="/settings/billing"
          className="inline-flex shrink-0 items-center gap-1 font-medium text-primary hover:underline"
        >
          {t('planLimit.cta')}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('planLimit.modalTitle')}</DialogTitle>
            <DialogDescription>{msg}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              {t('planLimit.later')}
            </Button>
            <Link href="/settings/billing">
              <Button onClick={() => setModalOpen(false)}>{t('planLimit.cta')}</Button>
            </Link>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
