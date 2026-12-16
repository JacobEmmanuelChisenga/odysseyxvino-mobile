import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Platform, StyleSheet, View } from 'react-native';

import { Brand } from '@/constants/brand';

export type AppIconName =
  | 'home'
  | 'shop'
  | 'experience'
  | 'orders'
  | 'profile'
  | 'bell'
  | 'cart'
  | 'location'
  | 'pencil'
  | 'box'
  | 'sparkles'
  | 'heart'
  | 'heart-filled'
  | 'map'
  | 'message'
  | 'plus'
  | 'minus'
  | 'checkmark'
  | 'checkmark-circle'
  | 'star'
  | 'star-filled'
  | 'person'
  | 'wine'
  | 'creditcard'
  | 'phone'
  | 'chevron-right'
  | 'chevron-left'
  | 'circle'
  | 'circle-filled'
  | 'search'
  | 'calendar'
  | 'clock'
  | 'lock';

const ICONS: Record<AppIconName, SymbolViewProps['name']> = {
  home: { ios: 'house.fill', android: 'home', web: 'home' },
  shop: { ios: 'bag.fill', android: 'shopping_bag', web: 'shopping_bag' },
  experience: { ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' },
  orders: { ios: 'shippingbox.fill', android: 'inventory_2', web: 'inventory_2' },
  profile: { ios: 'person.fill', android: 'person', web: 'person' },
  bell: { ios: 'bell.fill', android: 'notifications', web: 'notifications' },
  cart: { ios: 'cart.fill', android: 'shopping_cart', web: 'shopping_cart' },
  location: { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' },
  pencil: { ios: 'pencil', android: 'edit', web: 'edit' },
  box: { ios: 'shippingbox.fill', android: 'inventory_2', web: 'inventory_2' },
  sparkles: { ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' },
  heart: { ios: 'heart', android: 'favorite_border', web: 'favorite_border' },
  'heart-filled': { ios: 'heart.fill', android: 'favorite', web: 'favorite' },
  map: { ios: 'map.fill', android: 'map', web: 'map' },
  message: { ios: 'bubble.left.and.bubble.right.fill', android: 'chat', web: 'chat' },
  plus: { ios: 'plus', android: 'add', web: 'add' },
  minus: { ios: 'minus', android: 'remove', web: 'remove' },
  checkmark: { ios: 'checkmark', android: 'check', web: 'check' },
  'checkmark-circle': { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  star: { ios: 'star', android: 'star_border', web: 'star_border' },
  'star-filled': { ios: 'star.fill', android: 'star', web: 'star' },
  person: { ios: 'person.fill', android: 'person', web: 'person' },
  wine: { ios: 'wineglass.fill', android: 'local_bar', web: 'local_bar' },
  creditcard: { ios: 'creditcard.fill', android: 'credit_card', web: 'credit_card' },
  phone: { ios: 'phone.fill', android: 'phone', web: 'phone' },
  'chevron-right': { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  'chevron-left': { ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' },
  circle: { ios: 'circle', android: 'radio_button_unchecked', web: 'radio_button_unchecked' },
  'circle-filled': { ios: 'circle.fill', android: 'radio_button_checked', web: 'radio_button_checked' },
  search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  calendar: { ios: 'calendar', android: 'calendar_today', web: 'calendar_today' },
  clock: { ios: 'clock.fill', android: 'schedule', web: 'schedule' },
  lock: { ios: 'lock.fill', android: 'lock', web: 'lock' },
};

type Props = {
  name: AppIconName;
  size?: number;
  color?: string;
};

export function AppIcon({ name, size = 22, color = Brand.ink }: Props) {
  if (Platform.OS === 'web') {
    return (
      <View style={[styles.webWrap, { width: size, height: size }]}>
        <SymbolView name={ICONS[name]} size={size} tintColor={color} />
      </View>
    );
  }

  return <SymbolView name={ICONS[name]} size={size} tintColor={color} />;
}

const styles = StyleSheet.create({
  webWrap: { alignItems: 'center', justifyContent: 'center' },
});
