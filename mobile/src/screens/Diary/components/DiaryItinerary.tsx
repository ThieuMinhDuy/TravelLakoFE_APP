import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { AppText, AppIcon } from '@components/common';
import { colors, fontFamilies, shadows } from '@theme';
import { formatDate } from '@utils';
import type { DiaryTripDetail, Place, PlaceItemType } from '@appTypes';
import { getTripPlaceCount } from '../diaryHelpers';

const PLACE_TYPE_LABELS: Record<PlaceItemType, string> = {
  Attraction: 'Điểm tham quan',
  Hotel: 'Khách sạn',
  Restaurant: 'Nhà hàng',
  Cafe: 'Quán cafe',
};

interface DiaryItineraryProps {
  trip: DiaryTripDetail;
  onPlacePress: (place: Place, placeType: PlaceItemType) => void;
}

/**
 * Tóm tắt lịch trình theo từng ngày (chỉ đọc) bên dưới khung viết nhật ký,
 * giúp người dùng nhớ lại các điểm đến đã đi qua.
 */
export const DiaryItinerary: React.FC<DiaryItineraryProps> = ({ trip, onPlacePress }) => {
  const totalPlaces = getTripPlaceCount(trip);

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <AppIcon name="schedule" size={15} color={colors.primary.main} />
        <AppText style={styles.title}>Lịch trình gợi nhớ ({totalPlaces} điểm)</AppText>
      </View>

      {totalPlaces === 0 ? (
        <AppText style={styles.emptyText}>Chuyến đi này chưa có địa điểm nào trong lịch trình.</AppText>
      ) : (
        trip.schedule.map((day) => (
          <View key={day._id || `day-${day.day}`} style={styles.day}>
            <AppText style={styles.dayTitle}>
              Ngày {day.day}
              {day.date ? ` · ${formatDate(day.date)}` : ''}
            </AppText>

            {day.places.length === 0 ? (
              <AppText style={styles.emptyDayText}>Chưa có địa điểm trong ngày này.</AppText>
            ) : (
              day.places.map((item) => {
                const place =
                  item.placeId && typeof item.placeId === 'object' ? item.placeId : null;
                const typeLabel = PLACE_TYPE_LABELS[item.placeType] || item.placeType;

                return (
                  <TouchableOpacity
                    key={item._id}
                    style={styles.place}
                    activeOpacity={place ? 0.7 : 1}
                    disabled={!place}
                    onPress={() => place && onPlacePress(place, item.placeType)}
                  >
                    <View style={styles.timelineDot} />
                    <View style={styles.placeBody}>
                      <View style={styles.placeTopRow}>
                        <AppText
                          style={[styles.placeName, !place && styles.placeNameMuted]}
                          numberOfLines={1}
                        >
                          {place?.name || 'Địa điểm không còn khả dụng'}
                        </AppText>
                        {item.visited && (
                          <View style={styles.visitedBadge}>
                            <AppIcon name="check" size={8} color={colors.nature.dark} />
                            <AppText style={styles.visitedText}>Đã ghé</AppText>
                          </View>
                        )}
                      </View>
                      <AppText style={styles.placeType}>{typeLabel}</AppText>
                      {item.note ? (
                        <AppText style={styles.placeNote}>"{item.note}"</AppText>
                      ) : null}
                    </View>
                    {place && <AppIcon name="chevronRight" size={11} color={colors.text.muted} />}
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        ))
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EEF2F7',
    ...shadows.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  title: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 18,
    color: '#0F172A',
  },
  emptyText: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 13,
    color: '#64748B',
  },
  day: {
    marginBottom: 12,
  },
  dayTitle: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 13,
    color: colors.primary.main,
    marginBottom: 6,
  },
  emptyDayText: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 12,
    color: colors.text.muted,
    marginLeft: 16,
  },
  place: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  timelineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary.border,
    marginRight: 10,
  },
  placeBody: {
    flex: 1,
    marginRight: 8,
  },
  placeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  placeName: {
    flexShrink: 1,
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 14,
    color: '#0F172A',
  },
  placeNameMuted: {
    color: colors.text.muted,
  },
  visitedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: colors.nature.light,
  },
  visitedText: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 10,
    color: colors.nature.dark,
  },
  placeType: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  placeNote: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 12,
    fontStyle: 'italic',
    color: '#475569',
    marginTop: 3,
  },
});
