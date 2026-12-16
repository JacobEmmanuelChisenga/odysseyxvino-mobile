/** Client idempotency keys for checkout/payment (safe retries, no double charges). */
export function createIdempotencyKey(scope: string): string {
  const rand = Math.random().toString(36).slice(2, 14);
  return `${scope}_${Date.now().toString(36)}_${rand}`;
}