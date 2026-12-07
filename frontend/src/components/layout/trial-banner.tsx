'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Clock, AlertTriangle, ArrowRight } from 'lucide-react';

import { cn } from '@/lib/utils';
import { organizationsApi } from '@/shared/api/organizations';
import { getFeatureFlags } from '@/lib/runtime-env';

function daysLeftUntil(trialEndsAt: string | null | undefined): number | null {
  if (!trialEndsAt) return null;
  const ms = new Date(trialEndsAt).getTime() - Date.now();
  return Math.ceil(ms / 86_400_000);
}

type BannerState = { message: string; urgent: boolean } | null;

function resolveState(
  t: ReturnType<typeof useTranslation>['t'],
  planStatus: string | undefined,
  daysLeft: number | null,
): BannerState {
  if (!planStatus || planStatus === 'active') return null;
  const ended = planStatus !== 'trialing' || daysLeft === null || daysLeft <= 0;
  if (ended) return { message: t('trialBanner.ended'), urgent: true };
  if (daysLeft === 1) return { message: t('trialBanner.lastDay'), urgent: true };
  return { message: t('trialBanner.daysLeft', { count: daysLeft }), urgent: daysLeft <= 5 };
}

/**
 * Proactive conversion nudge across the app during the 20-day trial. Only renders when the billing
 * feature is enabled (so it never points at a dead-end while Stripe is not yet wired), and never for
 * an active paid plan. Links to the in-app plan picker.
 */
export function TrialBanner() {
  const { t } = useTranslation();
  const { data: org } = useQuery({ queryKey: ['org'], queryFn: organizationsApi.getMe });

  if (!getFeatureFlags().billing) return null;
  const organization = org?.data?.organization;
  const state = resolveState(t, organization?.planStatus, daysLeftUntil(organization?.trialEndsAt));
  if (!state) return null;

  return (
    <div
      className={cn(
        'flex items-center justify-center gap-3 border-b px-4 py-2 text-sm',
        state.urgent
          ? 'border-destructive/30 bg-destructive/10 text-foreground'
          : 'border-primary/20 bg-primary/5 text-foreground',
      )}
    >
      {state.urgent ? (
        <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" />
      ) : (
        <Clock className="h-4 w-4 shrink-0 text-primary" />
      )}
      <span className="truncate">{state.message}</span>
      <Link
        href="/settings/billing"
        className="inline-flex shrink-0 items-center gap-1 font-medium text-primary hover:underline"
      >
        {t('trialBanner.cta')}
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
