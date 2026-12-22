import React from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { AppText, AppIcon } from '@components/common';
import { colors, fontFamilies } from '@theme';
import { DIARY_FILTERS, type DiaryFilter } from '../diaryHelpers';
import { DiaryBottomSheet } from './DiaryBottomSheet';

/** Năm đang chọn: 1 năm cụ thể hoặc 'all' (tất cả các năm) */
export type DiaryYearFilter = number | 'all';

interface DiaryFilterSheetProps {
  visible: boolean;
  /** Trạng thái viết nhật ký đang chọn */
  value: DiaryFilter;
  counts: Record<DiaryFilter, number>;
  onSelect: (filter: DiaryFilter) => void;
  /** Các năm có chuyến đã đi (mới nhất trước) */
  years: number[];
  selectedYear: DiaryYearFilter;
  onSelectYear: (year: DiaryYearFilter) => void;
  onClose: () => void;
}

/** Sheet lọc nhật ký: theo năm và theo trạng thái (Tất cả / Chưa viết / Đã viết) */
export const DiaryFilterSheet: React.FC<DiaryFilterSheetProps> = ({
  visible,
  value,
  counts,
  onSelect,
  years,
  selectedYear,
  onSelectYear,
  onClose,
}) => {
  const yearOptions: DiaryYearFilter[] = ['all', ...years];

  return (
    <DiaryBottomSheet visible={visible} title="Lọc nhật ký" onClose={onClose}>
      {/* Năm */}
      <AppText style={styles.sectionLabel}>Năm</AppText>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.yearRow}
      >
        {yearOptions.map((year) => {
          const isSelected = selectedYear === year;
          return (
            <TouchableOpacity
              key={String(year)}
              style={[styles.yearChip, isSelected && styles.yearChipActive]}
              activeOpacity={0.8}
              onPress={() => onSelectYear(year)}
            >
              <AppText style={[styles.yearText, isSelected && styles.optionTextActive]}>
                {year === 'all' ? 'Tất cả' : year}
              </AppText>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Trạng thái viết nhật ký */}
      <AppText style={styles.sectionLabel}>Trạng thái</AppText>
      {DIARY_FILTERS.map((item) => {
        const isSelected = value === item.id;
        return (
          <TouchableOpacity
            key={item.id}
            style={[styles.option, isSelected && styles.optionActive]}
            activeOpacity={0.8}
            onPress={() => onSelect(item.id)}
          >
            <AppText style={[styles.optionText, isSelected && styles.optionTextActive]}>
              {item.label}
            </AppText>
            <View style={styles.optionRight}>
              <AppText style={[styles.countText, isSelected && styles.optionTextActive]}>
                {counts[item.id]}
              </AppText>
              {isSelected && <AppIcon name="check" size={13} color={colors.primary.main} />}
            </View>
          </TouchableOpacity>
        );
      })}

      <TouchableOpacity style={styles.doneButton} activeOpacity={0.85} onPress={onClose}>
        <AppText style={styles.doneText}>Xong</AppText>
      </TouchableOpacity>
    </DiaryBottomSheet>
  );
};

const styles = StyleSheet.create({
  sectionLabel: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 13,
    color: '#64748B',
    marginBottom: 10,
  },
  yearRow: {
    gap: 8,
    paddingBottom: 18,
  },
  yearChip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  yearChipActive: {
    borderColor: colors.primary.main,
    backgroundColor: '#E0F2FE',
  },
  yearText: {
    fontFamily: fontFamilies.sfProText.medium,
    fontSize: 14,
    color: '#334155',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    marginBottom: 10,
  },
  optionActive: {
    borderColor: colors.primary.main,
    backgroundColor: '#E0F2FE',
  },
  optionText: {
    fontFamily: fontFamilies.sfProText.medium,
    fontSize: 15,
    color: '#334155',
  },
  optionTextActive: {
    fontFamily: fontFamilies.sfProText.bold,
    color: colors.primary.main,
  },
  optionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  countText: {
    fontFamily: fontFamilies.sfProText.medium,
    fontSize: 14,
    color: '#64748B',
  },
  doneButton: {
    marginTop: 8,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary.main,
  },
  doneText: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 15,
    color: '#FFFFFF',
  },
});
