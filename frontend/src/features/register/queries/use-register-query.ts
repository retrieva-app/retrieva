'use client';

import { useQuery } from '@tanstack/react-query';
import { registerApi } from '@/features/register/api/register';

export function useRegisterQuery(legalEntityId?: string | null) {
  return useQuery({
    queryKey: ['register', legalEntityId ?? 'group'],
    queryFn: async () => {
      const res = await registerApi.get(legalEntityId);
      return res.data ?? null;
    },
  });
}
