export type MobileMoneyPaymentMethod = 'mtn_momo' | 'airtel_money';

export const MOBILE_MONEY_METHODS: readonly MobileMoneyPaymentMethod[] = [
  'mtn_momo',
  'airtel_money',
] as const;

export function isMobileMoneyMethod(value: string): value is MobileMoneyPaymentMethod {
  return value === 'mtn_momo' || value === 'airtel_money';
}

export function mobileMoneyLabel(method: MobileMoneyPaymentMethod): string {
  return method === 'airtel_money' ? 'Airtel Money' : 'MTN MoMo';
}

export function mobileMoneyPhoneLabel(method: MobileMoneyPaymentMethod): string {
  return method === 'airtel_money' ? 'Airtel Money phone' : 'MTN MoMo phone';
}