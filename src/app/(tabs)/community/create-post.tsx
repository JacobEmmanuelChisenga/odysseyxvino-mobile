import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ui/screen-header';
import { AppIcon } from '@/components/ui/app-icon';
import { ErrorText, Field, PrimaryButton } from '@/components/ui/forms';
import { Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { href } from '@/lib/href';
import { storageUrl } from '@/lib/media';
import { catalogApi, communityApi } from '@/services/api';
import type { Wine } from '@/services/api/types';
import { authErrorMessage } from '@/lib/auth-errors';

const TYPES = [
  { id: 'drinking', label: "What I'm drinking" },
  { id: 'pairing', label: 'Food pairing' },
  { id: 'recommendation', label: 'Recommendation' },
  { id: 'question', label: 'Ask community' },
];

export default function CreatePostScreen() {
  const { wineId, postId } = useLocalSearchParams<{ wineId?: string; postId?: string }>();
  const editingId = postId ? Number(postId) : null;
  const isEditing = editingId !== null && !Number.isNaN(editingId);
  const { token } = useAuth();
  const [body, setBody] = useState('');
  const [selectedType, setSelectedType] = useState(TYPES[0].id);
  const [selectedWine, setSelectedWine] = useState<Wine | null>(null);
  const [wines, setWines] = useState<Wine[]>([]);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
  const [imageRemoved, setImageRemoved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [booting, setBooting] = useState(isEditing);
  const [showWinePicker, setShowWinePicker] = useState(false);

  useEffect(() => {
    void catalogApi
      .listWines({ page: 1 })
      .then((res) => setWines(res.data ?? []))
      .catch(() => {});
    if (wineId) {
      void catalogApi
        .showWine(Number(wineId))
        .then((res) => setSelectedWine(res.data))
        .catch(() => {});
    }
  }, [wineId]);

  useEffect(() => {
    if (!isEditing || !editingId) return;

    communityApi.showPost(editingId).then((res) => {
      const post = res.data;
      setBody(post.content ?? '');
      setSelectedType(post.post_type ?? TYPES[0].id);
      if (post.wine?.id) {
        catalogApi.showWine(post.wine.id).then((wineRes) => setSelectedWine(wineRes.data));
      }
      const mediaPath = post.media?.[0]?.image_path;
      if (mediaPath) {
        setExistingImageUrl(storageUrl(mediaPath) ?? null);
      }
    }).finally(() => setBooting(false));
  }, [isEditing, editingId]);

  async function pickImage() {
    try {
      const ImagePicker = await import('expo-image-picker');
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission needed', 'Allow photo access to share images.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.85,
      });
      if (!result.canceled && result.assets[0]?.uri) {
        setImageUri(result.assets[0].uri);
        setImageRemoved(false);
      }
    } catch {
      Alert.alert('Photos unavailable', 'Image picker is not available on this build yet.');
    }
  }

  function removePhoto() {
    if (imageUri) {
      setImageUri(null);
      return;
    }
    setExistingImageUrl(null);
    setImageRemoved(true);
  }

  const previewUri = imageUri ?? (imageRemoved ? null : existingImageUrl);
  const hasPhoto = Boolean(previewUri);

  async function submit() {
    if (!token) {
      router.push(href('/(auth)/login'));
      return;
    }
    if (!body.trim() && !hasPhoto) {
      setError('Write something or add a photo.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const payload = {
        content: body.trim(),
        post_type: selectedType,
        wine_id: selectedWine?.id ?? null,
        imageUri: imageUri ?? undefined,
        removeImage: isEditing && imageRemoved && !imageUri,
      };

      if (isEditing && editingId) {
        await communityApi.updatePost(editingId, payload);
        Alert.alert('Updated', 'Your post was saved.', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      } else {
        await communityApi.createPost({
          content: payload.content,
          post_type: payload.post_type,
          wine_id: selectedWine?.id,
          imageUri: payload.imageUri,
        });
        Alert.alert('Posted', 'Shared with the community.', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      }
    } catch (e) {
      setError(authErrorMessage(e, 'Could not save post. Check your connection and try again.'));
    } finally {
      setLoading(false);
    }
  }

  if (booting) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title={isEditing ? 'Edit post' : 'New post'} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={isEditing ? 'Edit post' : 'New post'}
        subtitle={isEditing ? 'Update what you shared' : "What's in your glass?"}
      />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <ErrorText message={error} />

        <View style={styles.types}>
          {TYPES.map((t) => (
            <Pressable
              key={t.id}
              style={[styles.typeBtn, selectedType === t.id && styles.typeBtnActive]}
              onPress={() => setSelectedType(t.id)}
            >
              <Text style={[styles.typeText, selectedType === t.id && styles.typeTextActive]}>
                {t.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Field
          label="Your post"
          value={body}
          onChangeText={setBody}
          multiline
          placeholder="Friday night sorted 🍷"
        />

        {previewUri ? (
          <View style={styles.previewWrap}>
            <Image source={{ uri: previewUri }} style={styles.preview} />
            <Pressable onPress={removePhoto} style={styles.removePhoto}>
              <Text style={styles.removePhotoText}>Remove photo</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.actionsRow}>
          <Pressable style={styles.actionChip} onPress={pickImage}>
            <AppIcon name="sparkles" size={16} color={Brand.primary} />
            <Text style={styles.actionChipText}>Photo</Text>
          </Pressable>
          <Pressable style={styles.actionChip} onPress={() => setShowWinePicker((v) => !v)}>
            <AppIcon name="wine" size={16} color={Brand.primary} />
            <Text style={styles.actionChipText}>
              {selectedWine ? selectedWine.name : 'Tag wine'}
            </Text>
          </Pressable>
          {selectedWine ? (
            <Pressable
              style={styles.actionChip}
              onPress={() => setSelectedWine(null)}
            >
              <Text style={styles.actionChipText}>Clear wine</Text>
            </Pressable>
          ) : null}
        </View>

        {showWinePicker ? (
          <View style={styles.wineList}>
            {wines.slice(0, 8).map((wine) => (
              <Pressable
                key={wine.id}
                style={[styles.wineRow, selectedWine?.id === wine.id && styles.wineRowActive]}
                onPress={() => {
                  setSelectedWine(wine);
                  setShowWinePicker(false);
                }}
              >
                <Text style={styles.wineRowText} numberOfLines={1}>{wine.name}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <PrimaryButton
          title={isEditing ? 'Save changes' : 'Post'}
          onPress={submit}
          loading={loading}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.cream },
  body: { padding: Spacing.four, paddingBottom: 80 },
  types: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: Spacing.three },
  typeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Brand.border,
    backgroundColor: Brand.white,
  },
  typeBtnActive: { backgroundColor: Brand.primary, borderColor: Brand.primary },
  typeText: { fontSize: 13, fontWeight: '600', color: Brand.ink },
  typeTextActive: { color: Brand.white },
  previewWrap: { marginBottom: Spacing.three, gap: 8 },
  preview: {
    width: '100%',
    height: 220,
    borderRadius: 16,
    backgroundColor: Brand.creamDark,
  },
  removePhoto: { alignSelf: 'flex-start' },
  removePhotoText: { color: Brand.primary, fontWeight: '700', fontSize: 13 },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: Spacing.three },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.white,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  actionChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: Brand.charcoal,
    maxWidth: 180,
  },
  wineList: {
    backgroundColor: Brand.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Brand.border,
    marginBottom: Spacing.three,
    overflow: 'hidden',
  },
  wineRow: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Brand.border,
  },
  wineRowActive: { backgroundColor: Brand.cream },
  wineRowText: { fontWeight: '600', color: Brand.ink },
});
