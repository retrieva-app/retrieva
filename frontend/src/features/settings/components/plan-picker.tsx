'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Check, Loader2 } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { billingApi, type SelfServeBand } from '@/shared/api/billing';
import { getErrorMessage } from '@/shared/api/client';

const BANDS: { band: SelfServeBand; name: string; price: string; estate: string }[] = [
  { band: 'starter', name: 'Starter', price: '€499/mo', estate: 'Up to 25 providers' },
  { band: 'growth', name: 'Growth', price: '€999/mo', estate: '26 to 100 providers' },
  { band: 'scale', name: 'Scale', price: '€1,999/mo', estate: '101 to 250 providers' },
];

/** The smallest band whose limit covers the estate, or 'enterprise' past 250. Null if unknown. */
function recommend(count?: number): SelfServeBand | 'enterprise' | null {
  if (count == null) return null;
  if (count <= 25) return 'starter';
  if (count <= 100) return 'growth';
  if (count <= 250) return 'scale';
  return 'enterprise';
}

type BandCardProps = {
  name: string;
  price: string;
  estate: string;
  recommended: boolean;
  pending: boolean;
  onChoose: () => void;
};

function BandCard({ name, price, estate, recommended, pending, onChoose }: BandCardProps) {
  return (
    <Card className={cn(recommended && 'ring-2 ring-primary')}>
      <CardContent className="flex flex-col gap-2 p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold">{name}</span>
          {recommended && <Badge variant="outline">Fits your estate</Badge>}
        </div>
        <div className="font-display text-2xl font-bold tracking-tight">{price}</div>
        <p className="text-xs text-muted-foreground">{estate}</p>
        <Button size="sm" className="mt-2" disabled={pending} onClick={onChoose}>
          {pending ? (
            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
          ) : (
            <Check className="mr-1.5 h-3.5 w-3.5" />
          )}
          Choose {name}
        </Button>
      </CardContent>
    </Card>
  );
}

/** Self-serve plan picker: three Supervised bands → Stripe Checkout. Managed/Enterprise go to sales. */
export function PlanPicker({ providerCount }: { providerCount?: number }) {
  const recommended = useMemo(() => recommend(providerCount), [providerCount]);
  const checkout = useMutation({
    mutationFn: (band: SelfServeBand) => billingApi.createCheckoutSession(band),
    onSuccess: (res) => {
      const url = res.data?.url;
      if (url) window.location.href = url;
      else toast.error('Could not start checkout. Please try again.');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const estateLine =
    typeof providerCount === 'number'
      ? `You currently have ${providerCount} provider${providerCount === 1 ? '' : 's'} in your register.`
      : 'Pick the band that fits your estate.';

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-semibold">Choose your plan</h3>
        <p className="text-sm text-muted-foreground">Priced by your third-party estate. {estateLine}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {BANDS.map((b) => (
          <BandCard
            key={b.band}
            name={b.name}
            price={b.price}
            estate={b.estate}
            recommended={recommended === b.band}
            pending={checkout.isPending && checkout.variables === b.band}
            onChoose={() => checkout.mutate(b.band)}
          />
        ))}
      </div>
      {recommended === 'enterprise' && (
        <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm text-muted-foreground">
          You have more than 250 providers.{' '}
          <Link href="/contact" className="font-medium text-primary hover:underline">
            Talk to us about Enterprise
          </Link>
          .
        </div>
      )}
    </div>
  );
}
