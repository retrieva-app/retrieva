import apiClient from '@/shared/api/client';
import type { ApiResponse } from '@/types';

export type SelfServeBand = 'starter' | 'growth' | 'scale';

export const billingApi = {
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
