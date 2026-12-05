'use client';

import { useQuery } from '@tanstack/react-query';
import { concentrationApi } from '@/features/concentration/api/concentration';

export function useConcentrationAnalysisQuery(legalEntityId?: string | null) {
  return useQuery({
    queryKey: ['concentration', 'analysis', legalEntityId ?? 'group'],
    queryFn: async () => (await concentrationApi.getAnalysis(legalEntityId)).data ?? null,
  });
}

export function useConcentrationGraphQuery(legalEntityId?: string | null) {
  return useQuery({
    queryKey: ['concentration', 'graph', legalEntityId ?? 'group'],
    queryFn: async () => (await concentrationApi.getGraph(legalEntityId)).data ?? null,
  });
}

export function useCriticalFunctionsQuery() {
  return useQuery({
    queryKey: ['concentration', 'functions'],
    queryFn: async () => (await concentrationApi.listFunctions()).data?.functions ?? [],
  });
}

export function useDependenciesQuery() {
  return useQuery({
    queryKey: ['concentration', 'dependencies'],
    queryFn: async () => (await concentrationApi.listDependencies()).data?.dependencies ?? [],
  });
}
