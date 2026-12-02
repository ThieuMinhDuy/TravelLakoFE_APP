import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { AppText, AppIcon } from '@components/common';
import { colors, fontFamilies } from '@theme';
import { DIARY_FILTERS, type DiaryFilter } from '../diaryHelpers';
import { DiaryBottomSheet } from './DiaryBottomSheet';

interface DiaryFilterSheetProps {
  visible: boolean;
  value: DiaryFilter;
  counts: Record<DiaryFilter, number>;
  onSelect: (filter: DiaryFilter) => void;
  onClose: () => void;
}

/** Sheet lọc nhật ký theo trạng thái: Tất cả / Đã viết / Chưa viết */
export const DiaryFilterSheet: React.FC<DiaryFilterSheetProps> = ({
  visible,
  value,
  counts,
  onSelect,
  onClose,
}) => (
  <DiaryBottomSheet visible={visible} title="Lọc nhật ký" onClose={onClose}>
    {DIARY_FILTERS.map((item) => {
      const isSelected = value === item.id;
      return (
        <TouchableOpacity
          key={item.id}
          style={[styles.option, isSelected && styles.optionActive]}
          activeOpacity={0.8}
          onPress={() => {
            onSelect(item.id);
            onClose();
          }}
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
  </DiaryBottomSheet>
);

const styles = StyleSheet.create({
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
});
