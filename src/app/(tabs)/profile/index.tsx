import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HomeSectionHeader } from '@/components/home/home-section-header';
import { ProfileHeaderCard } from '@/components/profile/profile-header-card';
import { ProfileMenuGroup, ProfileMenuItem } from '@/components/profile/profile-menu-item';
import { PrimaryButton, SecondaryButton } from '@/components/ui/forms';
import { AppIcon } from '@/components/ui/app-icon';
import { AppMarket, AppName, Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { wineLogo } from '@/lib/assets';
import { href } from '@/lib/href';
import { toExperiences, toMyExperiences } from '@/lib/routes';
import { clearOnboardingFlags } from '@/lib/onboarding';

export default function ProfileScreen() {
  const { user, token, logout } = useAuth();
  const signedIn = Boolean(token && user);

  async function onLogout() {
    await logout();
    await clearOnboardingFlags();
    router.replace(href('/(auth)/login'));
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.pageHeader}>
          <Text style={styles.title}>Profile</Text>
          <Text style={styles.subtitle}>
            {signedIn ? 'Manage your account and preferences' : 'Sign in to save orders and checkout'}
          </Text>
        </View>

        {signedIn ? (
          <ProfileHeaderCard />
        ) : (
          <View style={styles.guestCard}>
            <View style={styles.guestIcon}>
              <AppIcon name="profile" size={28} color={Brand.primary} />
            </View>
            <Text style={styles.guestTitle}>Welcome to {AppName}</Text>
            <Text style={styles.guestBody}>
              Sign in to track orders, manage addresses, and complete checkout.
            </Text>
            <PrimaryButton title="Sign in" onPress={() => router.push(href('/(auth)/login'))} />
            <SecondaryButton title="Create account" onPress={() => router.push(href('/(auth)/register'))} />
          </View>
        )}

        {signedIn ? (
          <>
            <HomeSectionHeader title="Your account" />
            <ProfileMenuGroup>
              <ProfileMenuItem
                label="Edit Profile"
                icon="pencil"
                onPress={() => router.push(href('/profile/edit'))}
              />
              <ProfileMenuItem
                label="My Addresses"
                icon="map"
                onPress={() => router.push(href('/addresses'))}
              />
              <ProfileMenuItem
                label="Notifications"
                icon="bell"
                onPress={() => router.push(href('/notifications'))}
              />
            </ProfileMenuGroup>

            <HomeSectionHeader title="Activity" />
            <ProfileMenuGroup>
              <ProfileMenuItem
                label="My Orders"
                icon="orders"
                onPress={() => router.push(href('/(tabs)/orders'))}
              />
              <ProfileMenuItem
                label="My Experiences"
                icon="sparkles"
                onPress={() => router.push(toMyExperiences())}
              />
              <ProfileMenuItem
                label="My Wishlist"
                icon="heart"
                onPress={() => router.push(href('/wishlist'))}
              />
              <ProfileMenuItem
                label="Community & Chat"
                icon="message"
                onPress={() => router.push(href('/(tabs)/community'))}
              />
            </ProfileMenuGroup>

            <HomeSectionHeader title="Legal" />
            <ProfileMenuGroup>
              <ProfileMenuItem
                label="Terms of Service"
                icon="box"
                onPress={() => router.push(href('/legal/terms'))}
              />
              <ProfileMenuItem
                label="Privacy Policy"
                icon="lock"
                onPress={() => router.push(href('/legal/privacy'))}
              />
            </ProfileMenuGroup>

            <HomeSectionHeader title="Session" />
            <ProfileMenuGroup>
              <ProfileMenuItem
                label="Log out"
                icon="person"
                onPress={onLogout}
              />
              <ProfileMenuItem
                label="Delete account"
                icon="profile"
                destructive
                onPress={() => router.push(href('/profile/delete-account'))}
              />
            </ProfileMenuGroup>
          </>
        ) : (
          <>
            <HomeSectionHeader title="Explore" />
            <ProfileMenuGroup>
              <ProfileMenuItem
                label="Browse Shop"
                icon="shop"
                onPress={() => router.push(href('/(tabs)/shop'))}
              />
              <ProfileMenuItem
                label="Experiences"
                icon="experience"
                onPress={() => router.push(toExperiences())}
              />
            </ProfileMenuGroup>
          </>
        )}

        <View style={styles.footer}>
          <Image source={wineLogo} style={styles.footerLogo} contentFit="contain" />
          <Text style={styles.footerBrand}>{AppName}</Text>
          <Text style={styles.footerVersion}>Wine, dine & experiences in {AppMarket}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.cream },
  content: {
    paddingHorizontal: Spacing.four,
    paddingBottom: 110,
  },
  pageHeader: {
    paddingTop: Spacing.two,
    marginBottom: Spacing.three,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: Brand.ink,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: Brand.muted,
    marginTop: 4,
  },
  guestCard: {
    backgroundColor: Brand.white,
    borderRadius: 22,
    padding: Spacing.four,
    marginBottom: Spacing.three,
    gap: Spacing.two,
    alignItems: 'stretch',
    ...CardShadow,
  },
  guestIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Brand.creamDark,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: Spacing.one,
  },
  guestTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Brand.ink,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  guestBody: {
    fontSize: 14,
    color: Brand.muted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Spacing.two,
  },
  footer: {
    alignItems: 'center',
    marginTop: Spacing.four,
    gap: 4,
  },
  footerLogo: {
    width: 32,
    height: 32,
    opacity: 0.7,
  },
  footerBrand: {
    fontSize: 14,
    fontWeight: '700',
    color: Brand.muted,
  },
  footerVersion: {
    fontSize: 12,
    color: Brand.muted,
  },
});
