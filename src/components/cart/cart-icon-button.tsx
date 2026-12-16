import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/ui/app-icon';
import { Brand, CardShadow } from '@/constants/brand';
import { toCart } from '@/lib/routes';

export function CartIconButton({ count = 0 }: { count?: number }) {
  return (
    <Pressable
      onPress={() => router.push(toCart())}
      style={styles.btn}
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `Cart, ${count} items` : 'Cart'}
    >
      <AppIcon name="cart" size={20} color={Brand.ink} />
      {count > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{count > 9 ? '9+' : count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Brand.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Brand.border,
    ...CardShadow,
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: Brand.primary,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: Brand.white,
    fontSize: 10,
    fontWeight: '700',
  },
});
