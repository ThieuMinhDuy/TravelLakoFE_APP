import React from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { AppText, AppIcon } from '@components/common';
import { colors, fontFamilies } from '@theme';
import type { DiaryTrip } from '@appTypes';
import { formatTripRange, getCityName } from '../diaryHelpers';
import { DiaryBottomSheet } from './DiaryBottomSheet';

interface DiaryPickTripSheetProps {
  visible: boolean;
  /** Các chuyến đã đi nhưng chưa viết nhật ký */
  trips: DiaryTrip[];
  onPick: (trip: DiaryTrip) => void;
  onClose: () => void;
}

/** Sheet "Viết nhật ký cho chuyến nào?" mở từ nút + */
export const DiaryPickTripSheet: React.FC<DiaryPickTripSheetProps> = ({
  visible,
  trips,
  onPick,
  onClose,
}) => (
  <DiaryBottomSheet
    visible={visible}
    title="Viết nhật ký cho chuyến nào?"
    subtitle={
      trips.length > 0
        ? `${trips.length} chuyến đi đã hoàn thành chưa có nhật ký`
        : undefined
    }
    onClose={onClose}
  >
    {trips.length === 0 ? (
      <View style={styles.emptyBox}>
        <AppText style={styles.emptyEmoji}>🎉</AppText>
        <AppText style={styles.emptyTitle}>Tất cả chuyến đi đều đã có nhật ký</AppText>
        <AppText style={styles.emptyText}>
          Khi một chuyến đi mới kết thúc, chuyến đó sẽ xuất hiện tại đây.
        </AppText>
      </View>
    ) : (
      <ScrollView showsVerticalScrollIndicator={false}>
        {trips.map((trip) => {
          const cityName = getCityName(trip);
          return (
            <TouchableOpacity
              key={trip._id}
              style={styles.tripRow}
              activeOpacity={0.8}
              onPress={() => onPick(trip)}
            >
              <View style={styles.tripIcon}>
                <AppIcon name="diary" size={16} color={colors.primary.main} />
              </View>
              <View style={styles.tripInfo}>
                <AppText style={styles.tripTitle} numberOfLines={1}>
                  {trip.title}
                </AppText>
                <AppText style={styles.tripMeta} numberOfLines={1}>
                  {cityName ? `${cityName} · ` : ''}
                  {formatTripRange(trip)}
                </AppText>
              </View>
              <AppIcon name="chevronRight" size={12} color={colors.text.muted} />
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    )}
  </DiaryBottomSheet>
);

const styles = StyleSheet.create({
  tripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  tripIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: colors.primary.soft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  tripInfo: {
    flex: 1,
    marginRight: 8,
  },
  tripTitle: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 15,
    color: '#0F172A',
  },
  tripMeta: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  emptyEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  emptyTitle: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 16,
    color: '#0F172A',
    textAlign: 'center',
  },
  emptyText: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
  },
});
