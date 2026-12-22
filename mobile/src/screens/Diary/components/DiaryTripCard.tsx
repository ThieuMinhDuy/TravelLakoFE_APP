import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import { faImage } from '@fortawesome/free-regular-svg-icons';
import { AppText, AppIcon } from '@components/common';
import { colors, fontFamilies, shadows } from '@theme';
import type { DiaryTrip } from '@appTypes';
import { DiaryCoverImage } from './DiaryCoverImage';
import {
  getCityName,
  getDiaryCover,
  getDiaryPhotoCount,
  getTripDays,
  hasDiaryContent,
} from '../diaryHelpers';

interface DiaryCardProps {
  trip: DiaryTrip;
  onPress: (trip: DiaryTrip) => void;
}

/**
 * Thẻ lớn cho bài nhật ký mới nhất: ảnh bìa full thẻ,
 * pill số ngày góc trên, khối thông tin tối mờ ở đáy.
 */
export const DiaryFeaturedCard: React.FC<DiaryCardProps> = ({ trip, onPress }) => {
  const cityName = getCityName(trip);
  const photoCount = getDiaryPhotoCount(trip);
  const cover = getDiaryCover(trip);

  return (
    <TouchableOpacity
      style={styles.featuredCard}
      activeOpacity={0.9}
      onPress={() => onPress(trip)}
    >
      <DiaryCoverImage
        uri={cover}
        style={[styles.featuredImage, !cover && styles.featuredPlaceholder]}
        iconSize={30}
        emptyLabel="Chưa có ảnh"
      />

      <View style={styles.dayPill}>
        <AppText style={styles.dayPillText}>{getTripDays(trip)} ngày</AppText>
      </View>

      <View style={styles.featuredOverlay}>
        <AppText style={styles.featuredTitle} numberOfLines={2}>
          {trip.title}
        </AppText>
        <View style={styles.featuredMetaRow}>
          {cityName ? (
            <View style={styles.featuredLocation}>
              <AppIcon name="location" size={11} color="rgba(255,255,255,0.85)" />
              <AppText style={styles.featuredMetaText} numberOfLines={1}>
                {cityName}
              </AppText>
            </View>
          ) : (
            <View style={styles.flexOne} />
          )}
          <View style={styles.featuredPhotoCount}>
            <FontAwesomeIcon icon={faImage} size={11} color="rgba(255,255,255,0.85)" />
            <AppText style={styles.featuredMetaText}>{photoCount}</AppText>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

/**
 * Thẻ ngang gọn cho các bài nhật ký còn lại:
 * ảnh vuông bên trái, tên chuyến, thành phố, trích ghi chú, trạng thái + số ảnh.
 */
export const DiaryCompactCard: React.FC<DiaryCardProps> = ({ trip, onPress }) => {
  const cityName = getCityName(trip);
  const photoCount = getDiaryPhotoCount(trip);
  const notes = trip.diary?.notes?.trim() ?? '';
  const written = hasDiaryContent(trip);

  return (
    <TouchableOpacity
      style={styles.compactCard}
      activeOpacity={0.88}
      onPress={() => onPress(trip)}
    >
      <DiaryCoverImage uri={getDiaryCover(trip)} style={styles.compactThumb} iconSize={22} />

      <View style={styles.compactBody}>
        <AppText style={styles.compactTitle} numberOfLines={2}>
          {trip.title}
        </AppText>

        {cityName ? (
          <View style={styles.compactLocation}>
            <AppIcon name="location" size={10} color={colors.text.muted} />
            <AppText style={styles.compactLocationText} numberOfLines={1}>
              {cityName}
            </AppText>
          </View>
        ) : null}

        <AppText
          style={[styles.compactExcerpt, !notes && styles.compactExcerptEmpty]}
          numberOfLines={2}
        >
          {notes || 'Chưa có ghi chép cho chuyến đi này.'}
        </AppText>

        <View style={styles.compactFooter}>
          <View style={[styles.statusChip, written ? styles.statusWritten : styles.statusEmpty]}>
            <AppText
              style={[styles.statusText, written ? styles.statusTextWritten : styles.statusTextEmpty]}
            >
              {written ? 'Đã viết' : 'Chưa viết'}
            </AppText>
          </View>
          <AppText style={styles.photoCountText}>{photoCount} ảnh</AppText>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  // ---------------- Thẻ lớn ----------------
  featuredCard: {
    height: 260,
    borderRadius: 26,
    overflow: 'hidden',
    backgroundColor: '#DCE7F7',
    ...shadows.md,
  },
  featuredImage: {
    ...StyleSheet.absoluteFill,
  },
  featuredPlaceholder: {
    paddingBottom: 80,
  },
  dayPill: {
    position: 'absolute',
    top: 14,
    left: 14,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
  },
  dayPillText: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 12,
    color: colors.primary.main,
  },
  featuredOverlay: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 18,
    backgroundColor: 'rgba(30, 41, 59, 0.78)',
  },
  featuredTitle: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 17,
    lineHeight: 22,
    color: '#FFFFFF',
  },
  featuredMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  featuredLocation: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginRight: 10,
  },
  featuredPhotoCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  featuredMetaText: {
    flexShrink: 1,
    fontFamily: fontFamilies.sfProText.medium,
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.85)',
  },
  // ---------------- Thẻ gọn ----------------
  compactCard: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EEF2F7',
    ...shadows.sm,
  },
  compactThumb: {
    width: 96,
    height: 96,
    borderRadius: 16,
  },
  compactBody: {
    flex: 1,
    marginLeft: 14,
    justifyContent: 'center',
  },
  compactTitle: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 15,
    lineHeight: 20,
    color: '#0F172A',
  },
  compactLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  compactLocationText: {
    flex: 1,
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 12,
    color: '#64748B',
  },
  compactExcerpt: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 12,
    lineHeight: 17,
    color: '#334155',
    marginTop: 5,
  },
  compactExcerptEmpty: {
    color: colors.text.muted,
    fontStyle: 'italic',
  },
  compactFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  statusChip: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
  },
  statusWritten: {
    backgroundColor: colors.primary.soft,
  },
  statusEmpty: {
    backgroundColor: colors.sand.light,
  },
  statusText: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 11,
  },
  statusTextWritten: {
    color: colors.primary.main,
  },
  statusTextEmpty: {
    color: colors.sand.dark,
  },
  photoCountText: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 12,
    color: '#64748B',
  },
});
