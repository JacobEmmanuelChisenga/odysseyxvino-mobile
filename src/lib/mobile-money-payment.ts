import { paymentsApi } from '@/services/api';
import type { Payment } from '@/services/api/types';

export type MobileMoneyPaymentResult =
  | { outcome: 'successful'; payment: Payment }
  | { outcome: 'failed'; payment: Payment; reason?: string }
  | { outcome: 'pending'; payment: Payment; message: string };

const TERMINAL = new Set(['successful', 'failed', 'cancelled']);

export async function completeMobileMoneyCollection(
  payment: Payment,
  options?: { pollAttempts?: number; pollIntervalMs?: number },
): Promise<MobileMoneyPaymentResult> {
  if (payment.mock) {
    const resolved = await paymentsApi.mockResolve(payment.transaction_reference, 'successful');
    return { outcome: 'successful', payment: resolved.payment };
  }

  const attempts = options?.pollAttempts ?? 24;
  const intervalMs = options?.pollIntervalMs ?? 5000;

  for (let i = 0; i < attempts; i++) {
    const { data: current } = await paymentsApi.status(payment.transaction_reference);
    if (current.status === 'successful') {
      return { outcome: 'successful', payment: current };
    }
    if (TERMINAL.has(current.status)) {
      return { outcome: 'failed', payment: current, reason: current.provider_status ?? undefined };
    }
    if (i < attempts - 1) {
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }
  }

  const { data: last } = await paymentsApi.status(payment.transaction_reference);

  return {
    outcome: 'pending',
    payment: last,
    message:
      payment.instructions ??
      'Approve the mobile money prompt on your phone, then check your order again.',
  };
}

/** @deprecated use completeMobileMoneyCollection */
export const completeMomoCollection = completeMobileMoneyCollection;