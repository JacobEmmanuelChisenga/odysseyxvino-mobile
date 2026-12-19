import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddressForm, type AddressFormValues } from '@/components/location/address-form';
import { BookDateField } from '@/components/experiences/book-date-time-fields';
import { CheckoutStepHeader, type CheckoutStep } from '@/components/ui/checkout-steps';
import { AppIcon, type AppIconName } from '@/components/ui/app-icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import {
  Brand,
  ErrorText,
  Field,
  Money,
  PrimaryButton,
  SecondaryButton,
} from '@/components/ui/forms';
import { CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { createIdempotencyKey } from '@/lib/idempotency';
import { href } from '@/lib/href';
import { orderRoute } from '@/lib/routes';
import { completeMobileMoneyCollection } from '@/lib/mobile-money-payment';
import {
  isMobileMoneyMethod,
  mobileMoneyLabel,
  mobileMoneyPhoneLabel,
  type MobileMoneyPaymentMethod,
} from '@/lib/mobile-money-methods';
import { addressApi, cartApi, catalogApi, checkoutApi, ordersApi, paymentsApi, unwrapResource } from '@/services/api';
import { ApiError, type Address, type Cart, type DeliveryEstimate, type DeliveryTimeSlot, type Order, type Promotion } from '@/services/api/types';

type PaymentMethod = MobileMoneyPaymentMethod | 'card';

function defaultDeliveryDate(): string {
  return new Date(Date.now() + 86400000).toISOString().slice(0, 10);
}

function formatDisplayDate(value: string): string {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function CheckoutScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<CheckoutStep>('delivery');
  const [done, setDone] = useState(false);

  const [cart, setCart] = useState<Cart | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [estimate, setEstimate] = useState<DeliveryEstimate | null>(null);
  const [timeSlots, setTimeSlots] = useState<DeliveryTimeSlot[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [selectedTimeSlotId, setSelectedTimeSlotId] = useState<number | null>(null);
  const [deliveryDate, setDeliveryDate] = useState(defaultDeliveryDate());
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('mtn_momo');
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingDeliveryOptions, setLoadingDeliveryOptions] = useState(true);
  const [zoneLoading, setZoneLoading] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  /** paid = Lenco confirmed; pending = awaiting USSD/prompt; unpaid = failed or not completed */
  const [checkoutPaymentState, setCheckoutPaymentState] = useState<'paid' | 'pending' | 'unpaid'>('pending');
  const [checkoutPaymentNote, setCheckoutPaymentNote] = useState<string | null>(null);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [selectedPromotionId, setSelectedPromotionId] = useState<number | null>(null);
  const checkoutIdempotencyKey = useRef(createIdempotencyKey('chk'));

  useEffect(() => {
    loadCheckoutData();
  }, []);

  const selectedAddress = addresses.find((address) => address.id === selectedAddressId);

  useEffect(() => {
    if (!selectedAddressId || !selectedAddress) {
      setEstimate(null);
      return;
    }

    if (selectedAddress.latitude == null || selectedAddress.longitude == null) {
      setEstimate(null);
      setError('Set a map pin on this address so we can assign a dispatch branch.');
      return;
    }

    if (!cart || cart.item_count === 0) {
      setEstimate(null);
      return;
    }

    let cancelled = false;
    (async () => {
      setZoneLoading(true);
      try {
        const next = await checkoutApi.estimate(selectedAddress.latitude as number, selectedAddress.longitude as number);
        if (cancelled) return;
        setEstimate(next);
        setError(next.available ? null : next.message ?? 'We cannot deliver this order to that location.');
      } catch (e) {
        if (cancelled) return;
        setEstimate(null);
        setError(e instanceof ApiError ? e.firstError() : 'Could not calculate delivery for this pin.');
      } finally {
        if (!cancelled) setZoneLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedAddressId, selectedAddress?.latitude, selectedAddress?.longitude, cart?.item_count]);

  async function loadCheckoutData() {
    setLoadingDeliveryOptions(true);
    setError(null);
    try {
      const [cartData, addressRes, slotRes, promoRes] = await Promise.all([
        unwrapResource(await cartApi.get()),
        addressApi.list(),
        checkoutApi.timeSlots(),
        catalogApi.promotions(),
      ]);
      setCart(cartData);
      setAddresses(addressRes.data ?? []);
      const nextSlots = slotRes.data ?? [];
      setTimeSlots(nextSlots);
      setPromotions(promoRes.data ?? []);
      const defaultAddress = addressRes.data?.find((a) => a.is_default) ?? addressRes.data?.[0];
      if (defaultAddress) setSelectedAddressId(defaultAddress.id);
      if (nextSlots[0]) setSelectedTimeSlotId(nextSlots[0].id);
      if (addressRes.data?.length === 0) setShowNewAddressForm(true);
      if (nextSlots.length === 0) {
        setError('Delivery time slots are not configured yet. Tap refresh below.');
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.firstError() : 'Failed to load checkout data');
    } finally {
      setLoadingDeliveryOptions(false);
    }
  }

  const selectedTimeSlot = timeSlots.find((slot) => slot.id === selectedTimeSlotId);
  const deliveryFee = estimate?.available ? (estimate.delivery?.fee ?? 0) : 0;
  const subtotal = cart?.subtotal ?? 0;
  const estimatedTotal = subtotal + deliveryFee;
  const itemCount = cart?.item_count ?? 0;

  const deliveryStepReady =
    selectedAddressId !== null && selectedTimeSlotId !== null && timeSlots.length > 0;
  const deliveryReady = deliveryStepReady && estimate?.available === true;

  async function saveNewAddress(values: AddressFormValues) {
    setSavingAddress(true);
    try {
      const created = await addressApi.create({
        label: values.label,
        province: values.province,
        city: values.city,
        area: values.area || undefined,
        address_line: values.address_line,
        latitude: values.latitude,
        longitude: values.longitude,
        formatted_address: values.formatted_address,
        landmark: values.landmark || undefined,
        delivery_instructions: values.delivery_instructions || undefined,
        is_default: values.is_default || addresses.length === 0,
      });
      setAddresses((prev) => [...prev, created.address]);
      setSelectedAddressId(created.address.id);
      setShowNewAddressForm(false);
    } catch (e) {
      setError(e instanceof ApiError ? e.firstError() : 'Could not save address');
    } finally {
      setSavingAddress(false);
    }
  }

  async function ensureAddress(): Promise<number> {
    if (selectedAddressId) return selectedAddressId;
    throw new ApiError(422, { message: 'Please save a delivery address first.' });
  }

  async function confirmAndPay() {
    if (!isMobileMoneyMethod(paymentMethod)) {
      setInfo('This payment method is not available yet. Please use mobile money.');
      return;
    }

    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const addressId = await ensureAddress();
      if (!estimate?.available || !selectedTimeSlotId) {
        setStep('delivery');
        setError(estimate?.message ?? 'Choose a pinned address that a branch can deliver to.');
        return;
      }
      const result = await checkoutApi.checkout({
        address_id: addressId,
        delivery_date: deliveryDate,
        delivery_time_slot_id: selectedTimeSlotId,
        promotion_id: selectedPromotionId ?? undefined,
        delivery_notes: deliveryNotes.trim() || undefined,
        idempotency_key: checkoutIdempotencyKey.current,
      });
      const placed = result.order;
      setOrder(placed);

      const paymentIdempotencyKey = createIdempotencyKey(`pay_${placed.id}`);
      const requested = await paymentsApi.request({
        phone: phone.trim(),
        amount: placed.total_amount,
        order_id: placed.id,
        payment_method: paymentMethod,
        idempotency_key: paymentIdempotencyKey,
      });
      const paymentOutcome = await completeMobileMoneyCollection(requested.payment);
      const refreshed = await ordersApi.show(placed.id);
      const latestOrder = refreshed.data ?? placed;
      setOrder(latestOrder);

      const isPaid =
        paymentOutcome.outcome === 'successful' || latestOrder.payment_status === 'paid';

      if (isPaid) {
        setCheckoutPaymentState('paid');
        setCheckoutPaymentNote(null);
        setError(null);
        setDone(true);
        return;
      }

      if (paymentOutcome.outcome === 'pending') {
        setCheckoutPaymentState('pending');
        setCheckoutPaymentNote(
          paymentOutcome.message ??
            'Approve the mobile money prompt on your phone. Your order is saved but not paid until Lenco confirms.',
        );
        setError(null);
        setDone(true);
        return;
      }

      setCheckoutPaymentState('unpaid');
      setCheckoutPaymentNote(null);
      setError('Mobile money payment was not completed. Open the order and try again.');
      setDone(true);
    } catch (e) {
      setError(e instanceof ApiError ? e.firstError() : 'Checkout failed');
    } finally {
      setLoading(false);
    }
  }

  function selectPayment(method: PaymentMethod, available: boolean) {
    if (!available) {
      setInfo(
        method === 'card'
          ? 'Card payments will be available soon.'
          : 'This payment method is not available yet.',
      );
      return;
    }
    setInfo(null);
    setPaymentMethod(method);
  }

  if (done && order) {
    const paid =
      checkoutPaymentState === 'paid' ||
      order.payment_status === 'paid';
    const pendingPayment =
      !paid &&
      (checkoutPaymentState === 'pending' || order.payment_status === 'pending');

    const doneTitle = paid
      ? 'Payment received'
      : pendingPayment
        ? 'Order placed — awaiting payment'
        : 'Order saved — payment incomplete';

    const doneSub = paid
      ? 'Your order is confirmed and queued for delivery. Track progress below.'
      : pendingPayment
        ? checkoutPaymentNote ??
          'Approve the mobile money prompt on your phone. We will confirm once Lenco receives your payment.'
        : checkoutPaymentNote ??
          'Your order was created but payment did not complete. Open the order to pay with MTN or Airtel.';

    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title="Checkout" />
        <View style={styles.doneWrap}>
          <View style={styles.doneIcon}>
            <AppIcon
              name={paid ? 'checkmark-circle' : pendingPayment ? 'clock' : 'phone'}
              size={48}
              color={paid ? Brand.success : pendingPayment ? Brand.gold : Brand.danger}
            />
          </View>
          <Text style={styles.doneTitle}>{doneTitle}</Text>
          <Text style={styles.doneNumber}>{order.order_number}</Text>
          <Text style={styles.doneSub}>{doneSub}</Text>
          {!paid ? (
            <Text style={styles.doneHint}>
              Payment status: {order.payment_status ?? checkoutPaymentState}
            </Text>
          ) : null}
          <View style={styles.doneActions}>
            <PrimaryButton
              title={paid ? 'Track order' : 'Open order & pay'}
              onPress={() => router.replace(orderRoute(order.id))}
            />
            <SecondaryButton title="Continue shopping" onPress={() => router.replace(href('/(tabs)/shop'))} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const footerLabel =
    step === 'delivery' ? 'Continue to Payment' : step === 'payment' ? 'Review Order' : 'Confirm & Pay';

  async function onFooterPress() {
    if (step === 'delivery') {
      if (!selectedAddressId) {
        setError(
          addresses.length === 0 || showNewAddressForm
            ? 'Save your delivery address first.'
            : 'Select a delivery address.',
        );
        return;
      }
      if (!selectedTimeSlotId || timeSlots.length === 0) {
        setError('Choose a delivery time slot before continuing.');
        return;
      }

      if (!estimate?.available) {
        setError(estimate?.message ?? 'We cannot deliver this order to that location.');
        return;
      }

      setError(null);
      setStep('payment');
      return;
    }
    if (step === 'payment') {
      setStep('confirm');
      return;
    }
    confirmAndPay();
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Checkout" subtitle={itemCount > 0 ? `${itemCount} items · ${cart?.currency ?? 'ZMW'} ${estimatedTotal.toFixed(2)}` : undefined} />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <CheckoutStepHeader step={step} />
        <ErrorText message={error} />
        {info ? (
          <View style={styles.infoBanner}>
            <Text style={styles.infoText}>{info}</Text>
          </View>
        ) : null}

        {step === 'delivery' && (
          <>
            <SectionTitle title="Delivery address" subtitle="Where should we send your order?" />
            {addresses.length > 0 && !showNewAddressForm ? (
              addresses.map((address) => (
                <SelectCard
                  key={address.id}
                  selected={selectedAddressId === address.id}
                  onPress={() => setSelectedAddressId(address.id)}
                  icon="map"
                  title={address.label}
                  subtitle={`${address.area ? `${address.area}, ` : ''}${address.city}\n${address.address_line}`}
                />
              ))
            ) : (
              <View style={styles.formCard}>
                <AddressForm
                  submitLabel="Save delivery address"
                  loading={savingAddress}
                  autoLocateOnMount={addresses.length === 0}
                  onSubmit={saveNewAddress}
                />
              </View>
            )}

            {addresses.length > 0 ? (
              <Pressable onPress={() => setShowNewAddressForm((value) => !value)} style={styles.addAddressLink}>
                <Text style={styles.addAddressLinkText}>
                  {showNewAddressForm ? 'Use saved address' : '+ Add another address'}
                </Text>
              </Pressable>
            ) : null}

            {estimate?.available && estimate.delivery && estimate.branch ? (
              <View style={styles.feeCard}>
                <View style={styles.feeHeader}>
                  <AppIcon name="location" size={18} color={Brand.primary} />
                  <Text style={styles.feeTitle}>Dispatch</Text>
                </View>
                <Text style={styles.feeAmount}>
                  {estimate.currency} {estimate.delivery.fee.toFixed(2)}
                </Text>
                <Text style={styles.feeHint}>
                  {estimate.branch.name} · {estimate.delivery.zone} · {estimate.delivery.distance_km.toFixed(1)} km
                </Text>
              </View>
            ) : selectedAddressId ? (
              <View style={styles.feeCardMuted}>
                <Text style={styles.feeHint}>
                  {zoneLoading
                    ? 'Finding the nearest branch that can fulfil this cart…'
                    : 'Set a map pin. We assign the nearest branch that can deliver the full cart.'}
                </Text>
              </View>
            ) : null}

            <SectionTitle title="Delivery schedule" subtitle="Choose when we should deliver" />
            <View style={styles.formCard}>
              <BookDateField value={deliveryDate} onChange={setDeliveryDate} minimumDate={new Date()} />
            </View>
            {timeSlots.length > 0 ? (
              timeSlots.map((slot) => (
                <SelectCard
                  key={slot.id}
                  selected={selectedTimeSlotId === slot.id}
                  onPress={() => setSelectedTimeSlotId(slot.id)}
                  icon="clock"
                  title={slot.label}
                  subtitle="Delivery window"
                />
              ))
            ) : (
              <EmptyDeliveryState
                message="No delivery time slots are available. Refresh to load them."
                loading={loadingDeliveryOptions}
                onRetry={loadCheckoutData}
              />
            )}

            <SectionTitle title="Delivery notes" subtitle="Optional instructions for the driver" />
            <View style={styles.formCard}>
              <Field
                label="Notes"
                value={deliveryNotes}
                onChangeText={setDeliveryNotes}
                placeholder="Call when you arrive, gate code, etc."
                multiline
              />
            </View>
          </>
        )}

        {step === 'payment' && (
          <>
            <SectionTitle title="Payment method" subtitle="Pay securely with mobile money" />
            <PaymentOption
              icon="phone"
              label="MTN MoMo"
              hint="Instant approval on your phone"
              selected={paymentMethod === 'mtn_momo'}
              onPress={() => selectPayment('mtn_momo', true)}
            />
            <PaymentOption
              icon="phone"
              label="Airtel Money"
              hint="Approve the prompt on your Airtel line"
              selected={paymentMethod === 'airtel_money'}
              onPress={() => selectPayment('airtel_money', true)}
            />
            <PaymentOption
              icon="creditcard"
              label="Card"
              hint="Coming soon"
              selected={paymentMethod === 'card'}
              onPress={() => selectPayment('card', false)}
              muted
            />

            {isMobileMoneyMethod(paymentMethod) ? (
              <View style={styles.formCard}>
                <Field
                  label={mobileMoneyPhoneLabel(paymentMethod)}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  placeholder="0971234567"
                />
              </View>
            ) : null}

            {promotions.length > 0 && (
              <>
                <SectionTitle title="Promotions" subtitle="Optional savings on this order" />
                <SelectCard
                  selected={selectedPromotionId === null}
                  onPress={() => setSelectedPromotionId(null)}
                  icon="sparkles"
                  title="No promotion"
                  subtitle="Pay the regular total"
                />
                {promotions.map((promo) => (
                  <SelectCard
                    key={promo.id}
                    selected={selectedPromotionId === promo.id}
                    onPress={() => setSelectedPromotionId(promo.id)}
                    icon="sparkles"
                    title={promo.name}
                    subtitle={
                      promo.type === 'percentage' ? `${promo.value}% off` : `${promo.value} off`
                    }
                  />
                ))}
              </>
            )}
          </>
        )}

        {step === 'confirm' && (
          <>
            <SectionTitle title="Review & confirm" subtitle="Check everything before paying" />
            <View style={styles.summaryCard}>
              <SummaryRow
                icon="map"
                label="Deliver to"
                value={
                  selectedAddress
                    ? `${selectedAddress.label} · ${selectedAddress.address_line}`
                    : 'No address selected'
                }
              />
              <SummaryRow
                icon="location"
                label="Delivery fee"
                value={
                  estimate?.available && estimate.delivery
                    ? `${estimate.currency} ${estimate.delivery.fee.toFixed(2)}`
                    : 'Not available'
                }
              />
              <SummaryRow
                icon="box"
                label="When"
                value={`${formatDisplayDate(deliveryDate)} · ${selectedTimeSlot?.label ?? 'Time slot not selected'}`}
              />
              <SummaryRow
                icon="phone"
                label="Payment"
                value={`${isMobileMoneyMethod(paymentMethod) ? mobileMoneyLabel(paymentMethod) : paymentMethod} · ${phone}`}
              />
              {selectedPromotionId ? (
                <SummaryRow
                  icon="sparkles"
                  label="Promotion"
                  value={promotions.find((p) => p.id === selectedPromotionId)?.name ?? ''}
                />
              ) : null}
            </View>

            <View style={styles.totalsCard}>
              <TotalRow label="Subtotal" amount={subtotal} currency={cart?.currency ?? 'ZMW'} />
              <TotalRow label="Delivery" amount={deliveryFee} currency={estimate?.currency ?? cart?.currency ?? 'ZMW'} />
              <View style={styles.totalLine}>
                <Text style={styles.totalLabel}>Total</Text>
                <Money amount={estimatedTotal} currency={cart?.currency ?? 'ZMW'} />
              </View>
            </View>
          </>
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, Spacing.three) }]}>
        {step !== 'delivery' ? (
          <Pressable
            onPress={() => setStep(step === 'confirm' ? 'payment' : 'delivery')}
            style={styles.backChip}
          >
            <AppIcon name="chevron-left" size={16} color={Brand.primary} />
            <Text style={styles.backChipText}>Back</Text>
          </Pressable>
        ) : (
          <View style={styles.backSpacer} />
        )}
        <View style={styles.footerCta}>
          <PrimaryButton
            title={footerLabel}
            onPress={onFooterPress}
            loading={loading || zoneLoading}
            disabled={step === 'delivery' && !deliveryStepReady}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

function EmptyDeliveryState({
  message,
  loading,
  onRetry,
}: {
  message: string;
  loading?: boolean;
  onRetry: () => void;
}) {
  return (
    <View style={styles.emptyCard}>
      <Text style={styles.emptyText}>{message}</Text>
      <SecondaryButton title={loading ? 'Loading…' : 'Refresh options'} onPress={onRetry} />
    </View>
  );
}

function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.sectionTitle}>
      <Text style={styles.heading}>{title}</Text>
      {subtitle ? <Text style={styles.sectionSub}>{subtitle}</Text> : null}
    </View>
  );
}

function SelectCard({
  selected,
  onPress,
  icon,
  title,
  subtitle,
}: {
  selected: boolean;
  onPress: () => void;
  icon: AppIconName;
  title: string;
  subtitle?: string;
}) {
  return (
    <Pressable
      style={[styles.selectCard, selected && styles.selectCardActive]}
      onPress={onPress}
    >
      <View style={[styles.iconWell, selected && styles.iconWellActive]}>
        <AppIcon name={icon} size={18} color={selected ? Brand.white : Brand.primary} />
      </View>
      <View style={styles.selectCopy}>
        <Text style={styles.optionTitle}>{title}</Text>
        {subtitle ? <Text style={styles.optionSub}>{subtitle}</Text> : null}
      </View>
      <View style={[styles.radio, selected && styles.radioActive]}>
        {selected ? <AppIcon name="checkmark" size={12} color={Brand.white} /> : null}
      </View>
    </Pressable>
  );
}

function PaymentOption({
  icon,
  label,
  hint,
  selected,
  onPress,
  muted,
}: {
  icon: AppIconName;
  label: string;
  hint?: string;
  selected: boolean;
  onPress: () => void;
  muted?: boolean;
}) {
  return (
    <Pressable
      style={[
        styles.selectCard,
        selected && styles.selectCardActive,
        muted && styles.paymentMuted,
      ]}
      onPress={onPress}
    >
      <View style={[styles.iconWell, selected && styles.iconWellActive]}>
        <AppIcon name={icon} size={18} color={selected ? Brand.white : Brand.primary} />
      </View>
      <View style={styles.selectCopy}>
        <Text style={styles.optionTitle}>{label}</Text>
        {hint ? <Text style={styles.optionSub}>{hint}</Text> : null}
      </View>
      <View style={[styles.radio, selected && styles.radioActive]}>
        {selected ? <AppIcon name="checkmark" size={12} color={Brand.white} /> : null}
      </View>
    </Pressable>
  );
}

function SummaryRow({
  icon,
  label,
  value,
}: {
  icon: AppIconName;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.summaryRow}>
      <View style={styles.summaryIcon}>
        <AppIcon name={icon} size={16} color={Brand.primary} />
      </View>
      <View style={styles.summaryCopy}>
        <Text style={styles.summaryLabel}>{label}</Text>
        <Text style={styles.summaryValue}>{value}</Text>
      </View>
    </View>
  );
}

function TotalRow({ label, amount, currency }: { label: string; amount: number; currency: string }) {
  return (
    <View style={styles.totalRow}>
      <Text style={styles.totalRowLabel}>{label}</Text>
      <Money amount={amount} currency={currency} />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.cream },
  content: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: 120,
  },
  sectionTitle: {
    marginTop: Spacing.two,
    marginBottom: Spacing.two,
    gap: 4,
  },
  heading: {
    fontSize: 20,
    fontWeight: '700',
    color: Brand.ink,
    letterSpacing: -0.3,
  },
  sectionSub: {
    fontSize: 13,
    color: Brand.muted,
  },
  selectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: Brand.white,
    borderRadius: 20,
    padding: Spacing.three,
    marginBottom: Spacing.two,
    ...CardShadow,
  },
  selectCardActive: {
    borderWidth: 1.5,
    borderColor: Brand.primary,
    backgroundColor: '#FBF4F6',
  },
  iconWell: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Brand.creamDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWellActive: {
    backgroundColor: Brand.primary,
  },
  selectCopy: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  optionTitle: {
    fontWeight: '700',
    color: Brand.ink,
    fontSize: 15,
  },
  optionSub: {
    color: Brand.muted,
    fontSize: 13,
    lineHeight: 18,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: Brand.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    backgroundColor: Brand.primary,
    borderColor: Brand.primary,
  },
  paymentMuted: {
    opacity: 0.72,
  },
  formCard: {
    backgroundColor: Brand.white,
    borderRadius: 20,
    padding: Spacing.three,
    marginBottom: Spacing.two,
    ...CardShadow,
  },
  addAddressLink: {
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  addAddressLinkText: {
    color: Brand.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  feeCard: {
    backgroundColor: '#FBF4F6',
    borderRadius: 18,
    padding: Spacing.three,
    marginBottom: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.border,
    gap: 6,
  },
  feeCardMuted: {
    backgroundColor: Brand.white,
    borderRadius: 18,
    padding: Spacing.three,
    marginBottom: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  feeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  feeTitle: {
    fontWeight: '700',
    color: Brand.ink,
    fontSize: 15,
  },
  feeAmount: {
    fontSize: 22,
    fontWeight: '800',
    color: Brand.primary,
  },
  feeHint: {
    color: Brand.muted,
    fontSize: 13,
    lineHeight: 18,
  },
  emptyCard: {
    backgroundColor: Brand.white,
    borderRadius: 20,
    padding: Spacing.three,
    marginBottom: Spacing.two,
    gap: Spacing.two,
    ...CardShadow,
  },
  emptyText: {
    color: Brand.muted,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  summaryCard: {
    backgroundColor: Brand.white,
    borderRadius: 22,
    padding: Spacing.three,
    marginBottom: Spacing.three,
    gap: Spacing.three,
    ...CardShadow,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'flex-start',
  },
  summaryIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Brand.creamDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryCopy: {
    flex: 1,
    gap: 2,
  },
  summaryLabel: {
    fontSize: 12,
    color: Brand.muted,
    fontWeight: '600',
  },
  summaryValue: {
    fontSize: 15,
    color: Brand.ink,
    fontWeight: '600',
    lineHeight: 20,
  },
  totalsCard: {
    backgroundColor: Brand.white,
    borderRadius: 22,
    padding: Spacing.three,
    gap: 10,
    ...CardShadow,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalRowLabel: {
    color: Brand.charcoal,
    fontSize: 14,
  },
  totalLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.one,
    paddingTop: Spacing.two,
    borderTopWidth: 1,
    borderTopColor: Brand.border,
  },
  totalLabel: {
    fontWeight: '700',
    fontSize: 16,
    color: Brand.ink,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
    backgroundColor: Brand.cream,
    borderTopWidth: 1,
    borderTopColor: Brand.border,
  },
  backChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: Brand.white,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  backChipText: {
    color: Brand.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  backSpacer: {
    width: 0,
  },
  footerCta: {
    flex: 1,
  },
  infoBanner: {
    backgroundColor: '#FFF6E8',
    borderRadius: 14,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    marginBottom: Spacing.two,
  },
  infoText: {
    color: Brand.ink,
    fontSize: 13,
    fontWeight: '600',
  },
  doneWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  doneIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.three,
  },
  doneTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: Brand.ink,
    letterSpacing: -0.4,
  },
  doneNumber: {
    fontSize: 15,
    color: Brand.muted,
    marginTop: Spacing.one,
    fontWeight: '600',
  },
  doneSub: {
    fontSize: 15,
    color: Brand.charcoal,
    marginTop: Spacing.two,
    marginBottom: Spacing.two,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 320,
  },
  doneHint: {
    fontSize: 12,
    fontWeight: '700',
    color: Brand.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: Spacing.four,
  },
  doneActions: {
    width: '100%',
    gap: Spacing.two,
  },
});
