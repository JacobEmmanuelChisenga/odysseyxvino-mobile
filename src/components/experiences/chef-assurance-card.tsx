import { StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/ui/app-icon';
import { Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';

const BRAND = 'Odyssey X Vino';

type Variant = 'detail' | 'compact';

export function ChefAssuranceCard({ variant = 'detail' }: { variant?: Variant }) {
  const compact = variant === 'compact';

  return (
    <View style={[styles.card, compact && styles.cardCompact]}>
      <View style={styles.iconWrap}>
        <AppIcon name="person" size={compact ? 20 : 24} color={Brand.primary} />
      </View>
      <View style={styles.copy}>
        <Text style={[styles.kicker, compact && styles.kickerCompact]}>Private chef included</Text>
        <Text style={[styles.title, compact && styles.titleCompact]}>
          Assigned by {BRAND} for your event
        </Text>
        <Text style={styles.body}>
          Our team matches a qualified chef to your date, menu, and location. We’ll notify you in My
          Experiences when your chef is confirmed—no need to choose a name at checkout.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
    backgroundColor: Brand.cream,
    borderRadius: 16,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  cardCompact: {
    gap: Spacing.two,
    padding: Spacing.two,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Brand.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Brand.border,
  },
  copy: {
    flex: 1,
    gap: 6,
  },
  kicker: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  kickerCompact: {
    fontSize: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: Brand.ink,
    lineHeight: 22,
  },
  titleCompact: {
    fontSize: 15,
  },
  body: {
    fontSize: 14,
    color: Brand.charcoal,
    lineHeight: 21,
  },
});