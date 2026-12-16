import DateTimePicker, {
  type DateTimePickerChangeEvent,
} from '@react-native-community/datetimepicker';
import { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AppIcon } from '@/components/ui/app-icon';
import { Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';

const webInputStyle = {
  flex: 1,
  border: 'none',
  background: 'transparent',
  fontSize: 15,
  fontWeight: 600,
  color: Brand.ink,
  fontFamily: 'system-ui, sans-serif',
  padding: 0,
  minHeight: 24,
  outline: 'none',
} as const;

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function parseYmd(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

function formatYmd(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseTime(value: string): Date {
  const [hours, minutes] = value.split(':').map(Number);
  const date = new Date();
  date.setHours(hours ?? 0, minutes ?? 0, 0, 0);
  return date;
}

function formatTime(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

function formatDisplayDate(value: string): string {
  if (!value) return 'Select date';
  return parseYmd(value).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatDisplayTime(value: string): string {
  if (!value) return 'Select time';
  const date = parseTime(value);
  const hours24 = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 || 12;
  return `${hours12}:${minutes} ${period}`;
}

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function clampDate(year: number, monthIndex: number, day: number, min?: Date, max?: Date): Date {
  const lastDay = daysInMonth(year, monthIndex);
  const next = new Date(year, monthIndex, Math.min(day, lastDay), 12, 0, 0, 0);
  if (min && next < min) return min;
  if (max && next > max) return max;
  return next;
}

type PickerFieldProps = {
  label: string;
  icon: 'calendar' | 'clock';
  displayValue: string;
  onPress: () => void;
};

function PickerField({ label, icon, displayValue, onPress }: PickerFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        onPress={onPress}
        style={styles.pickerBtn}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <View style={styles.iconBadge}>
          <AppIcon name={icon} size={18} color={Brand.primary} />
        </View>
        <Text style={styles.pickerValue} numberOfLines={1}>
          {displayValue}
        </Text>
        <AppIcon name="chevron-right" size={16} color={Brand.muted} />
      </Pressable>
    </View>
  );
}

type YearFirstPickerProps = {
  label: string;
  value: string;
  minimumDate?: Date;
  maximumDate?: Date;
  onConfirm: (value: string) => void;
  onClose: () => void;
};

function YearFirstDatePicker({
  label,
  value,
  minimumDate,
  maximumDate,
  onConfirm,
  onClose,
}: YearFirstPickerProps) {
  const fallback = maximumDate ?? minimumDate ?? new Date();
  const initial = value ? parseYmd(value) : fallback;
  const [year, setYear] = useState(initial.getFullYear());
  const [month, setMonth] = useState(initial.getMonth());
  const [day, setDay] = useState(initial.getDate());
  const [step, setStep] = useState<'year' | 'month' | 'day'>('year');

  const years = useMemo(() => {
    const maxYear = (maximumDate ?? new Date()).getFullYear();
    const minYear = (minimumDate ?? new Date(maxYear - 100, 0, 1)).getFullYear();
    const list: number[] = [];
    for (let next = maxYear; next >= minYear; next -= 1) list.push(next);
    return list;
  }, [maximumDate, minimumDate]);

  const days = useMemo(
    () => Array.from({ length: daysInMonth(year, month) }, (_, index) => index + 1),
    [year, month],
  );

  function applyYear(nextYear: number) {
    const next = clampDate(nextYear, month, day, minimumDate, maximumDate);
    setYear(next.getFullYear());
    setMonth(next.getMonth());
    setDay(next.getDate());
    setStep('month');
  }

  function applyMonth(nextMonth: number) {
    const next = clampDate(year, nextMonth, day, minimumDate, maximumDate);
    setYear(next.getFullYear());
    setMonth(next.getMonth());
    setDay(next.getDate());
    setStep('day');
  }

  function applyDay(nextDay: number) {
    const next = clampDate(year, month, nextDay, minimumDate, maximumDate);
    onConfirm(formatYmd(next));
    onClose();
  }

  const preview = clampDate(year, month, day, minimumDate, maximumDate);

  return (
    <Modal animationType="fade" transparent visible onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{label}</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Text style={styles.modalCancel}>Cancel</Text>
            </Pressable>
          </View>
          <Text style={styles.modalPreview}>
            {preview.toLocaleDateString(undefined, {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </Text>
          <View style={styles.stepRow}>
            <Pressable
              onPress={() => setStep('year')}
              style={[styles.stepChip, step === 'year' && styles.stepChipActive]}
            >
              <Text style={[styles.stepChipText, step === 'year' && styles.stepChipTextActive]}>
                {year}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setStep('month')}
              style={[styles.stepChip, step === 'month' && styles.stepChipActive]}
            >
              <Text style={[styles.stepChipText, step === 'month' && styles.stepChipTextActive]}>
                {MONTHS[month]}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setStep('day')}
              style={[styles.stepChip, step === 'day' && styles.stepChipActive]}
            >
              <Text style={[styles.stepChipText, step === 'day' && styles.stepChipTextActive]}>
                {day}
              </Text>
            </Pressable>
          </View>
          <Text style={styles.stepHint}>
            {step === 'year'
              ? 'Pick a year, then month and day.'
              : step === 'month'
                ? 'Pick a month.'
                : 'Pick a day.'}
          </Text>
          <ScrollView style={styles.optionScroll} contentContainerStyle={styles.optionGrid}>
            {step === 'year'
              ? years.map((nextYear) => (
                  <Pressable
                    key={nextYear}
                    onPress={() => applyYear(nextYear)}
                    style={[styles.optionChip, nextYear === year && styles.optionChipActive]}
                  >
                    <Text
                      style={[styles.optionChipText, nextYear === year && styles.optionChipTextActive]}
                    >
                      {nextYear}
                    </Text>
                  </Pressable>
                ))
              : null}
            {step === 'month'
              ? MONTHS.map((name, index) => (
                  <Pressable
                    key={name}
                    onPress={() => applyMonth(index)}
                    style={[styles.optionChip, index === month && styles.optionChipActive]}
                  >
                    <Text
                      style={[styles.optionChipText, index === month && styles.optionChipTextActive]}
                    >
                      {name}
                    </Text>
                  </Pressable>
                ))
              : null}
            {step === 'day'
              ? days.map((nextDay) => (
                  <Pressable
                    key={nextDay}
                    onPress={() => applyDay(nextDay)}
                    style={[styles.optionChip, styles.dayChip, nextDay === day && styles.optionChipActive]}
                  >
                    <Text
                      style={[styles.optionChipText, nextDay === day && styles.optionChipTextActive]}
                    >
                      {nextDay}
                    </Text>
                  </Pressable>
                ))
              : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export function BookDateField({
  label = 'Date',
  value,
  onChange,
  minimumDate,
  maximumDate,
  yearFirst = false,
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  yearFirst?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const dateValue = value
    ? parseYmd(value)
    : maximumDate ?? minimumDate ?? new Date(Date.now() + 7 * 86400000);

  function handleValueChange(_event: DateTimePickerChangeEvent, selected: Date) {
    if (Platform.OS === 'android') setOpen(false);
    onChange(formatYmd(selected));
  }

  if (Platform.OS === 'web') {
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.pickerBtn}>
          <View style={styles.iconBadge}>
            <AppIcon name="calendar" size={18} color={Brand.primary} />
          </View>
          <input
            type="date"
            value={value}
            min={minimumDate ? formatYmd(minimumDate) : undefined}
            max={maximumDate ? formatYmd(maximumDate) : undefined}
            onChange={(e: { target: { value: string } }) => onChange(e.target.value)}
            style={webInputStyle}
          />
        </View>
      </View>
    );
  }

  return (
    <View>
      <PickerField
        label={label}
        icon="calendar"
        displayValue={formatDisplayDate(value)}
        onPress={() => setOpen(true)}
      />
      {open && yearFirst ? (
        <YearFirstDatePicker
          label={label}
          value={value}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          onConfirm={onChange}
          onClose={() => setOpen(false)}
        />
      ) : null}
      {open && !yearFirst && Platform.OS === 'ios' ? (
        <View style={styles.iosPickerWrap}>
          <DateTimePicker
            mode="date"
            display="spinner"
            value={dateValue}
            minimumDate={minimumDate}
            maximumDate={maximumDate}
            onValueChange={handleValueChange}
            onDismiss={() => setOpen(false)}
            themeVariant="light"
          />
          <Pressable onPress={() => setOpen(false)} style={styles.iosDoneBtn}>
            <Text style={styles.iosDoneText}>Done</Text>
          </Pressable>
        </View>
      ) : null}
      {open && !yearFirst && Platform.OS === 'android' ? (
        <DateTimePicker
          mode="date"
          display="calendar"
          value={dateValue}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          startOnYearSelection
          onValueChange={handleValueChange}
          onDismiss={() => setOpen(false)}
        />
      ) : null}
    </View>
  );
}

export function BookTimeField({
  label = 'Time',
  value,
  onChange,
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const timeValue = parseTime(value || '19:00');

  function handleValueChange(_event: DateTimePickerChangeEvent, selected: Date) {
    if (Platform.OS === 'android') setOpen(false);
    onChange(formatTime(selected));
  }

  if (Platform.OS === 'web') {
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.pickerBtn}>
          <View style={styles.iconBadge}>
            <AppIcon name="clock" size={18} color={Brand.primary} />
          </View>
          <input
            type="time"
            value={value}
            onChange={(e: { target: { value: string } }) => onChange(e.target.value)}
            style={webInputStyle}
          />
        </View>
      </View>
    );
  }

  return (
    <View>
      <PickerField
        label={label}
        icon="clock"
        displayValue={formatDisplayTime(value)}
        onPress={() => setOpen(true)}
      />
      {open && Platform.OS === 'ios' ? (
        <View style={styles.iosPickerWrap}>
          <DateTimePicker
            mode="time"
            display="spinner"
            value={timeValue}
            onValueChange={handleValueChange}
            onDismiss={() => setOpen(false)}
            themeVariant="light"
          />
          <Pressable onPress={() => setOpen(false)} style={styles.iosDoneBtn}>
            <Text style={styles.iosDoneText}>Done</Text>
          </Pressable>
        </View>
      ) : null}
      {open && Platform.OS === 'android' ? (
        <DateTimePicker
          mode="time"
          value={timeValue}
          onValueChange={handleValueChange}
          onDismiss={() => setOpen(false)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Brand.charcoal,
  },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Brand.cream,
    borderRadius: 16,
    paddingHorizontal: Spacing.two,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Brand.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Brand.border,
  },
  pickerValue: {
    flex: 1,
    minWidth: 0,
    fontSize: 15,
    fontWeight: '600',
    color: Brand.ink,
  },
  iosPickerWrap: {
    marginTop: Spacing.two,
    backgroundColor: Brand.cream,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Brand.border,
    overflow: 'hidden',
  },
  iosDoneBtn: {
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Brand.border,
    backgroundColor: Brand.white,
  },
  iosDoneText: {
    color: Brand.primary,
    fontWeight: '700',
    fontSize: 15,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(26, 20, 18, 0.45)',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  modalCard: {
    backgroundColor: Brand.white,
    borderRadius: 20,
    padding: Spacing.three,
    maxHeight: '80%',
    zIndex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Brand.charcoal,
  },
  modalCancel: {
    color: Brand.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  modalPreview: {
    fontSize: 15,
    fontWeight: '600',
    color: Brand.ink,
    marginBottom: Spacing.two,
  },
  stepRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  stepChip: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Brand.border,
    backgroundColor: Brand.cream,
    paddingVertical: 10,
    alignItems: 'center',
  },
  stepChipActive: {
    backgroundColor: Brand.primary,
    borderColor: Brand.primary,
  },
  stepChipText: {
    fontSize: 14,
    fontWeight: '700',
    color: Brand.charcoal,
  },
  stepChipTextActive: {
    color: Brand.white,
  },
  stepHint: {
    fontSize: 12,
    color: Brand.muted,
    marginBottom: Spacing.two,
  },
  optionScroll: {
    maxHeight: 320,
  },
  optionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingBottom: Spacing.two,
  },
  optionChip: {
    minWidth: '30%',
    flexGrow: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Brand.border,
    backgroundColor: Brand.cream,
    paddingVertical: 12,
    alignItems: 'center',
  },
  dayChip: {
    minWidth: 48,
    flexGrow: 0,
    width: 52,
  },
  optionChipActive: {
    backgroundColor: Brand.primary,
    borderColor: Brand.primary,
  },
  optionChipText: {
    fontSize: 15,
    fontWeight: '700',
    color: Brand.charcoal,
  },
  optionChipTextActive: {
    color: Brand.white,
  },
});
