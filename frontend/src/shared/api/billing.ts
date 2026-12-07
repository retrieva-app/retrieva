import apiClient from '@/shared/api/client';
import type { ApiResponse } from '@/types';

export type SelfServeBand = 'starter' | 'growth' | 'scale';

export interface PlanUsage {
  plan: string;
  providerCount: number;
  limit: number | null;
  overLimit: boolean;
}

export const billingApi = {
  /** Provider count vs the plan's limit — drives the over-limit upgrade prompt. */
  getUsage: async () => {
    const response = await apiClient.get<ApiResponse<PlanUsage>>('/billing/usage');
    return response.data;
  },
  createPortalSession: async () => {
    const response = await apiClient.post<ApiResponse<{ url: string }>>('/billing/portal');
    return response.data;
  },
  /** Start self-serve Checkout for a Supervised band. Returns the Stripe Checkout URL to redirect to. */
  createCheckoutSession: async (band: SelfServeBand) => {
    const response = await apiClient.post<ApiResponse<{ url: string }>>('/billing/checkout', { band });
    return response.data;
  },
};
