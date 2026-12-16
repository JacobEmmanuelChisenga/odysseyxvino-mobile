import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/ui/app-icon';
import { AppTagline, Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { wineLogo } from '@/lib/assets';
import { href } from '@/lib/href';

function formatPhone(phone?: string | null): string | null {
  if (!phone) return null;
  if (phone.startsWith('260') && phone.length >= 12) {
    return `+${phone.slice(0, 3)} ${phone.slice(3, 5)} ${phone.slice(5, 8)} ${phone.slice(8)}`;
  }
  return phone;
}

export function ProfileHeaderCard() {
  const { user } = useAuth();
  const nickname = user?.profile?.chat_nickname;
  const phone = formatPhone(user?.phone);
  const verified = user?.profile?.age_verified;

  return (
    <Pressable style={styles.card} onPress={() => router.push(href('/profile/edit'))}>
      <View style={styles.topAccent} />
      <View style={styles.body}>
        <View style={styles.avatarWrap}>
          <Image source={wineLogo} style={styles.avatar} contentFit="contain" />
        </View>
        <View style={styles.info}>
          <Text style={styles.name}>{user?.name ?? 'Guest'}</Text>
          {nickname ? <Text style={styles.nickname}>{nickname}</Text> : null}
          {phone ? <Text style={styles.phone}>{phone}</Text> : null}
          <View style={styles.badges}>
            {verified ? (
              <View style={styles.verifiedBadge}>
                <AppIcon name="checkmark-circle" size={14} color={Brand.success} />
                <Text style={styles.verifiedText}>Age verified</Text>
              </View>
            ) : null}
            <Text style={styles.tagline}>{AppTagline}</Text>
          </View>
        </View>
      </View>
      <View style={styles.editRow}>
        <Pressable
          style={styles.editBtn}
          onPress={() => router.push(href('/profile/edit'))}
          hitSlop={8}
        >
          <AppIcon name="pencil" size={14} color={Brand.white} />
          <Text style={styles.editText}>Edit profile</Text>
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Brand.white,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: Spacing.three,
    ...CardShadow,
  },
  topAccent: {
    height: 4,
    backgroundColor: Brand.primary,
  },
  body: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    paddingTop: Spacing.four,
  },
  avatarWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Brand.creamDark,
    borderWidth: 2,
    borderColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatar: {
    width: 52,
    height: 52,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 22,
    fontWeight: '700',
    color: Brand.ink,
    letterSpacing: -0.3,
  },
  nickname: {
    fontSize: 14,
    fontWeight: '600',
    color: Brand.primary,
  },
  phone: {
    fontSize: 13,
    color: Brand.muted,
    fontWeight: '600',
    marginTop: 2,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Brand.cream,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  verifiedText: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.success,
  },
  tagline: {
    fontSize: 11,
    fontWeight: '600',
    color: Brand.muted,
    letterSpacing: 0.5,
  },
  editRow: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Brand.primary,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: Spacing.three,
  },
  editText: {
    color: Brand.white,
    fontWeight: '700',
    fontSize: 14,
  },
});
