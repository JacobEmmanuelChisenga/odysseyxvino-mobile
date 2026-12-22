import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Constants from 'expo-constants';
import MapView, { Marker, type Region } from 'react-native-maps';

import { AppIcon } from '@/components/ui/app-icon';
import { Brand, Field, PrimaryButton } from '@/components/ui/forms';
import { CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { captureCurrentLocationAddress } from '@/lib/current-location';
import { defaultMapCenter, searchPlaces, type GeocodeResult } from '@/lib/geocode';

function canRenderNativeMap(): boolean {
  if (Platform.OS === 'ios') return true;
  if (Platform.OS !== 'android') return false;
  const apiKey = Constants.expoConfig?.android?.config?.googleMaps?.apiKey;
  return typeof apiKey === 'string' && apiKey.trim().length > 0;
}

export type AddressFormValues = {
  label: string;
  province: string;
  city: string;
  area: string;
  address_line: string;
  landmark: string;
  delivery_instructions: string;
  latitude: number | null;
  longitude: number | null;
  place_id?: string;
  formatted_address?: string;
  is_default: boolean;
};

type AddressFormProps = {
  initial?: Partial<AddressFormValues>;
  submitLabel?: string;
  loading?: boolean;
  /** Request GPS + reverse geocode when the form mounts (e.g. checkout with no saved address). */
  autoLocateOnMount?: boolean;
  onSubmit: (values: AddressFormValues) => Promise<void>;
};

const LABEL_OPTIONS = ['Home', 'Work', 'Other'];

export function AddressForm({
  initial,
  submitLabel = 'Save address',
  loading = false,
  autoLocateOnMount = false,
  onSubmit,
}: AddressFormProps) {
  const [label, setLabel] = useState(initial?.label ?? 'Home');
  const [province, setProvince] = useState(initial?.province ?? '');
  const [city, setCity] = useState(initial?.city ?? '');
  const [area, setArea] = useState(initial?.area ?? '');
  const [addressLine, setAddressLine] = useState(initial?.address_line ?? '');
  const [landmark, setLandmark] = useState(initial?.landmark ?? '');
  const [instructions, setInstructions] = useState(initial?.delivery_instructions ?? '');
  const [isDefault, setIsDefault] = useState(initial?.is_default ?? false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<GeocodeResult[]>([]);
  const [coords, setCoords] = useState({
    latitude: initial?.latitude ?? defaultMapCenter().latitude,
    longitude: initial?.longitude ?? defaultMapCenter().longitude,
  });
  const [locating, setLocating] = useState(false);
  const [locateHint, setLocateHint] = useState<string | null>(null);

  const mapRegion = useMemo<Region>(
    () => ({
      latitude: coords.latitude,
      longitude: coords.longitude,
      latitudeDelta: 0.04,
      longitudeDelta: 0.04,
    }),
    [coords.latitude, coords.longitude],
  );
  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 3) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const results = await searchPlaces(searchQuery);
        setSearchResults(results);
      } finally {
        setSearching(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  function applyGeocodeResult(result: GeocodeResult) {
    setCoords({ latitude: result.latitude, longitude: result.longitude });
    if (result.province) setProvince(result.province);
    if (result.city) setCity(result.city);
    if (result.area) setArea(result.area);
    if (result.address_line) setAddressLine(result.address_line);
  }

  async function useCurrentLocation() {
    setLocating(true);
    setLocateHint(null);
    try {
      const captured = await captureCurrentLocationAddress();
      if (!captured.ok) {
        const hints: Record<typeof captured.reason, string> = {
          web: 'Location is not available on web.',
          permission_denied: 'Allow location access to use your current position.',
          position_unavailable: 'Could not read GPS. Try again or enter your address.',
          geocode_failed: 'Got GPS but could not resolve the address. Adjust the pin or type your area.',
        };
        setLocateHint(hints[captured.reason]);
        return;
      }
      applyGeocodeResult(captured.result);
      setLocateHint('Location updated from GPS.');
    } finally {
      setLocating(false);
    }
  }

  useEffect(() => {
    if (!autoLocateOnMount || Platform.OS === 'web') return;
    void useCurrentLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount when enabled
  }, [autoLocateOnMount]);

  function applySearchResult(result: GeocodeResult) {
    setCoords({ latitude: result.latitude, longitude: result.longitude });
    if (result.province) setProvince(result.province);
    if (result.city) setCity(result.city);
    if (result.area) setArea(result.area);
    if (result.address_line) setAddressLine(result.address_line);
    setSearchQuery('');
    setSearchResults([]);
  }

  async function handleSubmit() {
    await onSubmit({
      label: label.trim() || 'Home',
      province: province.trim(),
      city: city.trim(),
      area: area.trim(),
      address_line: addressLine.trim(),
      landmark: landmark.trim(),
      delivery_instructions: instructions.trim(),
      latitude: coords.latitude,
      longitude: coords.longitude,
      formatted_address: addressLine.trim(),
      is_default: isDefault,
    });
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.sectionLabel}>Address label</Text>
      <View style={styles.labelRow}>
        {LABEL_OPTIONS.map((option) => (
          <Pressable
            key={option}
            onPress={() => setLabel(option)}
            style={[styles.labelChip, label === option && styles.labelChipActive]}
          >
            <Text style={[styles.labelChipText, label === option && styles.labelChipTextActive]}>
              {option}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.sectionLabel}>Search for your location</Text>
      <View style={styles.searchRow}>
        <AppIcon name="search" size={18} color={Brand.muted} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Plot 123, street and area"
          placeholderTextColor={Brand.muted}
          style={styles.searchInput}
        />
        {searching ? <ActivityIndicator color={Brand.primary} size="small" /> : null}
      </View>

      {searchResults.length > 0 ? (
        <View style={styles.searchResults}>
          {searchResults.map((result, index) => (
            <Pressable key={`${result.latitude}-${index}`} onPress={() => applySearchResult(result)}>
              <Text style={styles.searchResultText}>{result.formatted_address}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {canRenderNativeMap() ? (
        <View style={styles.mapWrap}>
          <MapView style={styles.map} region={mapRegion}>
            <Marker
              coordinate={coords}
              draggable
              onDragEnd={(event) => setCoords(event.nativeEvent.coordinate)}
            />
          </MapView>
          <Pressable style={styles.mapAction} onPress={useCurrentLocation} disabled={locating}>
            {locating ? (
              <ActivityIndicator color={Brand.primary} size="small" />
            ) : (
              <AppIcon name="location" size={16} color={Brand.primary} />
            )}
            <Text style={styles.mapActionText}>
              {locating ? 'Getting your location…' : 'Use current location'}
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.mapPlaceholder}>
          <Text style={styles.mapPlaceholderText}>
            {Platform.OS === 'web'
              ? 'Map preview is available on mobile. Enter your address details below.'
              : 'Map preview needs a Google Maps key. Use current location or enter your address details below.'}
          </Text>
          {Platform.OS !== 'web' ? (
            <Pressable style={styles.mapAction} onPress={useCurrentLocation} disabled={locating}>
              {locating ? (
                <ActivityIndicator color={Brand.primary} size="small" />
              ) : (
                <AppIcon name="location" size={16} color={Brand.primary} />
              )}
              <Text style={styles.mapActionText}>
                {locating ? 'Getting your location…' : 'Use current location'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      )}

      {locateHint ? <Text style={styles.locateHint}>{locateHint}</Text> : null}

      <Field label="Province" value={province} onChangeText={setProvince} />
      <Field label="City" value={city} onChangeText={setCity} />
      <Field label="Area" value={area} onChangeText={setArea} placeholder="Kabulonga" />
      <Field
        label="Address / landmark"
        value={addressLine}
        onChangeText={setAddressLine}
        placeholder="Plot 123, Kabulonga"
      />
      <Field
        label="Nearby landmark (optional)"
        value={landmark}
        onChangeText={setLandmark}
        placeholder="Near Arcades"
      />
      <Field
        label="Delivery instructions"
        value={instructions}
        onChangeText={setInstructions}
        placeholder="Call when you arrive"
        multiline
      />

      <Pressable style={styles.defaultRow} onPress={() => setIsDefault((value) => !value)}>
        <View style={[styles.checkbox, isDefault && styles.checkboxActive]}>
          {isDefault ? <AppIcon name="checkmark" size={12} color={Brand.white} /> : null}
        </View>
        <Text style={styles.defaultText}>Set as default address</Text>
      </Pressable>

      <PrimaryButton title={submitLabel} onPress={handleSubmit} loading={loading} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.two },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Brand.charcoal,
    marginTop: Spacing.one,
  },
  labelRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  labelChip: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: Brand.border,
    backgroundColor: Brand.white,
  },
  labelChipActive: {
    backgroundColor: Brand.primary,
    borderColor: Brand.primary,
  },
  labelChipText: {
    color: Brand.charcoal,
    fontWeight: '700',
    fontSize: 13,
  },
  labelChipTextActive: {
    color: Brand.white,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Brand.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Brand.border,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    ...CardShadow,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: Brand.ink,
  },
  searchResults: {
    backgroundColor: Brand.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Brand.border,
    overflow: 'hidden',
  },
  searchResultText: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    color: Brand.ink,
    fontSize: 13,
    borderBottomWidth: 1,
    borderBottomColor: Brand.border,
  },
  mapWrap: {
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Brand.border,
    backgroundColor: Brand.white,
    ...CardShadow,
  },
  map: {
    height: 180,
    width: '100%',
  },
  mapAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: Brand.border,
    backgroundColor: Brand.cream,
  },
  mapActionText: {
    color: Brand.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  mapPlaceholder: {
    backgroundColor: Brand.white,
    borderRadius: 18,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  mapPlaceholderText: {
    color: Brand.muted,
    fontSize: 13,
    lineHeight: 18,
  },
  locateHint: {
    color: Brand.muted,
    fontSize: 12,
    lineHeight: 17,
  },
  defaultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: Spacing.one,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: Brand.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.white,
  },
  checkboxActive: {
    backgroundColor: Brand.primary,
    borderColor: Brand.primary,
  },
  defaultText: {
    color: Brand.charcoal,
    fontWeight: '600',
    fontSize: 14,
  },
});
