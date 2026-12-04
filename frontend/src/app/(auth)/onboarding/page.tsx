'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { Loader2, Building2, Network, Plus, Trash2, Check } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuthStore } from '@/lib/stores/auth-store';
import { organizationsApi } from '@/shared/api/organizations';
import { arrangementsApi } from '@/features/arrangements/api/arrangements';
import { getErrorMessage } from '@/shared/api';
import { useAuthSession } from '@/lib/hooks';

const onboardingSchema = z.object({
  name: z.string().min(2, 'Organization name must be at least 2 characters').max(100),
  industry: z.enum(['insurance', 'banking', 'investment', 'payments', 'other']),
  country: z.string().max(100).optional(),
});

type OnboardingFormData = z.infer<typeof onboardingSchema>;
type Structure = 'single' | 'group';
type EntityRow = { name: string; country: string };

export default function OnboardingPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user, isAuthenticated, isInitialized } = useAuthStore();
  const { syncCurrentUser } = useAuthSession();
  const [error, setError] = useState<string | null>(null);
  const [structure, setStructure] = useState<Structure>('single');
  const [entities, setEntities] = useState<EntityRow[]>([
    { name: '', country: '' },
    { name: '', country: '' },
  ]);

  // Redirect if not authenticated
  useEffect(() => {
    if (isInitialized && !isAuthenticated) {
      router.replace('/login');
    }
    // If user already has an org, skip onboarding
    if (isInitialized && isAuthenticated && user?.organizationId) {
      router.replace('/overview');
    }
  }, [isInitialized, isAuthenticated, user?.organizationId, router]);

  const form = useForm<OnboardingFormData>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: { name: '', industry: 'other', country: '' },
  });

  const { isSubmitting } = form.formState;

  const setEntity = (i: number, field: keyof EntityRow, value: string) =>
    setEntities((rows) => rows.map((r, idx) => (idx === i ? { ...r, [field]: value } : r)));
  const addEntity = () => setEntities((rows) => [...rows, { name: '', country: '' }]);
  const removeEntity = (i: number) => setEntities((rows) => rows.filter((_, idx) => idx !== i));

  const onSubmit = async (data: OnboardingFormData) => {
    setError(null);
    const groupRows = entities
      .map((e) => ({ name: e.name.trim(), country: e.country.trim() }))
      .filter((e) => e.name);
    if (structure === 'group' && groupRows.length === 0) {
      setError(t('auth.onboarding.entities.atLeastOne'));
      return;
    }
    try {
      await organizationsApi.create({
        name: data.name,
        industry: data.industry,
        country: data.country || '',
      });
      await syncCurrentUser();
      // Reflect the chosen shape as real legal entities (the DORA financial-entity dimension):
      // a single entity, or each of the group's country entities — they roll up into one Register.
      if (structure === 'single') {
        await arrangementsApi.createLegalEntity({ name: data.name, country: data.country || undefined });
      } else {
        for (const e of groupRows) {
          await arrangementsApi.createLegalEntity({ name: e.name, country: e.country || undefined });
        }
      }
      toast.success(t('auth.onboarding.toastSuccess', { name: data.name }));
      router.push('/overview');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (!isInitialized || !isAuthenticated) {
    return null;
  }

  const STRUCTURES: { value: Structure; icon: React.ReactNode }[] = [
    { value: 'single', icon: <Building2 className="h-5 w-5" /> },
    { value: 'group', icon: <Network className="h-5 w-5" /> },
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <Building2 className="h-10 w-10 mx-auto text-primary" />
        <h2 className="text-2xl font-semibold tracking-tight">{t('auth.onboarding.title')}</h2>
        <p className="text-sm text-muted-foreground">{t('auth.onboarding.subtitle')}</p>
      </div>

      {error && (
        <div className="bg-destructive/10 border border-destructive/20 text-destructive text-sm rounded-md p-3">
          {error}
        </div>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('auth.onboarding.orgName')}</FormLabel>
                <FormControl>
                  <Input placeholder={t('auth.onboarding.orgNamePlaceholder')} disabled={isSubmitting} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="industry"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('auth.onboarding.industry')}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isSubmitting}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder={t('auth.onboarding.industryPlaceholder')} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="insurance">{t('auth.onboarding.industries.insurance')}</SelectItem>
                    <SelectItem value="banking">{t('auth.onboarding.industries.banking')}</SelectItem>
                    <SelectItem value="investment">{t('auth.onboarding.industries.investment')}</SelectItem>
                    <SelectItem value="payments">{t('auth.onboarding.industries.payments')}</SelectItem>
                    <SelectItem value="other">{t('auth.onboarding.industries.other')}</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="country"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('auth.onboarding.country')}{' '}
                  <span className="text-muted-foreground">({t('auth.onboarding.optional')})</span>
                </FormLabel>
                <FormControl>
                  <Input placeholder={t('auth.onboarding.countryPlaceholder')} disabled={isSubmitting} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Structure — single entity vs a group of legal entities (the DORA financial-entity dimension) */}
          <div className="space-y-2">
            <FormLabel>{t('auth.onboarding.structure.label')}</FormLabel>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {STRUCTURES.map((s) => {
                const selected = structure === s.value;
                return (
                  <button
                    type="button"
                    key={s.value}
                    onClick={() => setStructure(s.value)}
                    disabled={isSubmitting}
                    className={`text-left rounded-lg border p-3 transition-colors ${
                      selected ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-primary">{s.icon}</span>
                      {selected && <Check className="h-4 w-4 text-primary" />}
                    </div>
                    <div className="text-sm font-medium">{t(`auth.onboarding.structure.${s.value}`)}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {t(`auth.onboarding.structure.${s.value}Hint`)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Group entities list */}
          {structure === 'group' && (
            <div className="space-y-3 rounded-lg border border-border p-4">
              <div>
                <FormLabel>{t('auth.onboarding.entities.label')}</FormLabel>
                <p className="text-xs text-muted-foreground mt-0.5">{t('auth.onboarding.entities.hint')}</p>
              </div>
              <div className="space-y-2">
                {entities.map((e, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Input
                      placeholder={t('auth.onboarding.entities.namePlaceholder')}
                      value={e.name}
                      onChange={(ev) => setEntity(i, 'name', ev.target.value)}
                      disabled={isSubmitting}
                      className="flex-1"
                    />
                    <Input
                      placeholder={t('auth.onboarding.entities.countryPlaceholder')}
                      value={e.country}
                      onChange={(ev) => setEntity(i, 'country', ev.target.value)}
                      disabled={isSubmitting}
                      className="w-28 sm:w-32"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeEntity(i)}
                      disabled={isSubmitting || entities.length <= 1}
                      aria-label={t('auth.onboarding.entities.remove')}
                    >
                      <Trash2 className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </div>
                ))}
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addEntity} disabled={isSubmitting} className="gap-1.5">
                <Plus className="h-4 w-4" />
                {t('auth.onboarding.entities.add')}
              </Button>
            </div>
          )}

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {t('auth.onboarding.creating')}
              </>
            ) : (
              t('auth.onboarding.create')
            )}
          </Button>
        </form>
      </Form>
    </div>
  );
}
