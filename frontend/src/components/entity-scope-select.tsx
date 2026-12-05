'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Building2 } from 'lucide-react';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { arrangementsApi } from '@/features/arrangements/api/arrangements';

/** Sentinel for the consolidated group-wide view (no entity filter). */
export const GROUP_SCOPE = 'group';

/** Resolve a selector value to the `legalEntityId` the API expects (null = consolidated group view). */
export const scopeToEntityId = (scope: string): string | null => (scope === GROUP_SCOPE ? null : scope);

/**
 * Register / Concentration scope selector (RTV-120): the consolidated group view, or one legal entity's
 * own view. Shared so both surfaces stay in sync; the backend enforces the caller's entity scope.
 */
export function EntityScopeSelect({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
}) {
  const { t } = useTranslation();
  const { data } = useQuery({
    queryKey: ['legal-entities'],
    queryFn: async () => (await arrangementsApi.listLegalEntities()).data?.legalEntities ?? [],
  });
  const entities = data ?? [];
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger size="sm" className="w-[220px]" aria-label={label ?? t('entityScope.scope')}>
        <Building2 className="h-4 w-4 text-muted-foreground" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={GROUP_SCOPE}>{t('entityScope.group')}</SelectItem>
        {entities.map((e) => (
          <SelectItem key={e.id} value={e.id}>
            {e.name}
            {e.isGroupEntity ? ` (${t('entityScope.hqTag')})` : ''}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
