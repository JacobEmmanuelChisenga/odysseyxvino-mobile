import { StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/ui/app-icon';
import { Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import type { ExperienceBooking } from '@/services/api/types';

type TimelineStep = {
  key: string;
  label: string;
  state: 'done' | 'current' | 'upcoming';
};

function buildTimeline(booking: ExperienceBooking): TimelineStep[] {
  if (booking.status === 'cancelled') {
    return [
      { key: 'submitted', label: 'Booking submitted', state: 'done' },
      { key: 'cancelled', label: 'Booking cancelled', state: 'current' },
    ];
  }

  const paid = booking.payment_status === 'paid';
  const needsChef = booking.assignment_status !== 'not_required';
  const chefAssigned =
    booking.assignment_status === 'assigned' ||
    booking.assignment_status === 'accepted' ||
    Boolean(booking.chef?.name);
  const completed = booking.status === 'completed';
  const inProgress = booking.status === 'in_progress' || booking.status === 'preparing';
  const confirmed =
    booking.status === 'confirmed' || inProgress || completed;

  const steps: TimelineStep[] = [
    { key: 'submitted', label: 'Booking submitted', state: 'done' },
    {
      key: 'paid',
      label: paid ? 'Payment confirmed' : 'Awaiting payment',
      state: paid ? 'done' : 'current',
    },
  ];

  if (needsChef) {
    steps.push({
      key: 'chef',
      label: chefAssigned
        ? booking.chef?.name
          ? `Chef confirmed · ${booking.chef.name}`
          : 'Chef confirmed by Odyssey X Vino'
        : 'Odyssey X Vino is selecting your chef',
      state: chefAssigned ? 'done' : paid ? 'current' : 'upcoming',
    });
  }

  steps.push({
    key: 'confirmed',
    label: 'Experience confirmed',
    state: completed || inProgress ? 'done' : confirmed ? 'current' : paid && (!needsChef || chefAssigned) ? 'current' : 'upcoming',
  });

  steps.push({
    key: 'completed',
    label: 'Experience completed',
    state: completed ? 'done' : inProgress ? 'current' : 'upcoming',
  });

  return steps;
}

export function ExperienceBookingTimeline({ booking }: { booking: ExperienceBooking }) {
  const steps = buildTimeline(booking);

  return (
    <View style={styles.wrap}>
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        return (
          <View key={step.key} style={styles.row}>
            <View style={styles.markerCol}>
              <View
                style={[
                  styles.marker,
                  step.state === 'done' && styles.markerDone,
                  step.state === 'current' && styles.markerCurrent,
                  step.state === 'upcoming' && styles.markerUpcoming,
                ]}
              >
                {step.state === 'done' ? (
                  <AppIcon name="checkmark" size={12} color={Brand.white} />
                ) : step.state === 'current' ? (
                  <AppIcon name="circle-filled" size={10} color={Brand.white} />
                ) : (
                  <AppIcon name="circle" size={10} color={Brand.muted} />
                )}
              </View>
              {!isLast ? (
                <View style={[styles.connector, step.state === 'done' && styles.connectorDone]} />
              ) : null}
            </View>
            <Text
              style={[
                styles.label,
                step.state === 'done' && styles.labelDone,
                step.state === 'current' && styles.labelCurrent,
              ]}
            >
              {step.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 0 },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
    marginBottom: Spacing.two,
    minHeight: 36,
  },
  markerCol: { alignItems: 'center', width: 28 },
  marker: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.white,
    borderWidth: 2,
    borderColor: Brand.border,
  },
  markerDone: { backgroundColor: Brand.success, borderColor: Brand.success },
  markerCurrent: { backgroundColor: Brand.primary, borderColor: Brand.primary },
  markerUpcoming: { backgroundColor: Brand.white, borderColor: Brand.border },
  connector: {
    width: 2,
    flex: 1,
    minHeight: 24,
    backgroundColor: Brand.border,
    marginTop: 2,
  },
  connectorDone: { backgroundColor: Brand.success },
  label: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    color: Brand.muted,
    paddingTop: 3,
    lineHeight: 21,
    paddingRight: Spacing.one,
  },
  labelDone: { color: Brand.ink, fontWeight: '600' },
  labelCurrent: { color: Brand.primary, fontWeight: '700' },
});
