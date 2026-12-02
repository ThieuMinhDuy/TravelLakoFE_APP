import React from 'react';
import { View, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import { faHeart as faHeartSolid } from '@fortawesome/free-solid-svg-icons';
import { faHeart as faHeartRegular } from '@fortawesome/free-regular-svg-icons';
import { AppText, AppIcon } from '@components/common';
import type { AppIconName } from '@components/common';
import { colors, fontFamilies, shadows } from '@theme';
import type { Place, PlaceItemType } from '@appTypes';

// Tên hiển thị và icon theo loại địa điểm
const TYPE_LABELS: Record<PlaceItemType, string> = {
  Attraction: 'Tham quan',
  Hotel: 'Khách sạn',
  Restaurant: 'Nhà hàng',
  Cafe: 'Quán cafe',
};

const TYPE_ICONS: Record<PlaceItemType, AppIconName> = {
  Attraction: 'compass',
  Hotel: 'hotel',
  Restaurant: 'utensils',
  Cafe: 'cafe',
};

// Giá hiển thị theo loại địa điểm, không có giá thì trả về chuỗi rỗng
const getPriceLabel = (place: Place, type: PlaceItemType): string => {
  if (type === 'Hotel' && place.pricePerNight) {
    return `${place.pricePerNight.toLocaleString('vi-VN')} đ/đêm`;
  }
  if (type === 'Attraction' && place.admissionFee !== undefined && place.admissionFee !== null) {
    return place.admissionFee === 0
      ? 'Miễn phí'
      : `${place.admissionFee.toLocaleString('vi-VN')} đ/vé`;
  }
  if ((type === 'Restaurant' || type === 'Cafe') && place.price) {
    return `~${place.price.toLocaleString('vi-VN')} đ`;
  }
  return '';
};

interface PlaceListCardProps {
  place: Place;
  isFavorite: boolean;
  onPress: () => void;
  onFavoritePress: () => void;
}

/** Thẻ địa điểm dạng ngang trong màn danh sách địa điểm */
export const PlaceListCard: React.FC<PlaceListCardProps> = ({
  place,
  isFavorite,
  onPress,
  onFavoritePress,
}) => {
  const type: PlaceItemType = place.itemType || 'Attraction';
  const imageUrl = place.images && place.images.length > 0 ? place.images[0] : null;
  const locationText = place.cityName || place.address || '';
  const priceLabel = getPriceLabel(place, type);
  const hasRating = !!place.rating && place.rating > 0;

  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.88} onPress={onPress}>
      {/* Ảnh địa điểm */}
      {imageUrl ? (
        <Image source={{ uri: imageUrl }} style={styles.image} resizeMode="cover" />
      ) : (
        <View style={[styles.image, styles.imagePlaceholder]}>
          <AppIcon name={TYPE_ICONS[type]} size={24} color="#5B7DB1" />
        </View>
      )}

      {/* Thông tin */}
      <View style={styles.body}>
        <AppText style={styles.name} numberOfLines={2}>
          {place.name}
        </AppText>

        {locationText ? (
          <View style={styles.row}>
            <AppIcon name="location" size={10} color={colors.text.muted} />
            <AppText style={styles.locationText} numberOfLines={1}>
              {locationText}
            </AppText>
          </View>
        ) : null}

        <View style={styles.typeBadge}>
          <AppText style={styles.typeText}>{TYPE_LABELS[type]}</AppText>
        </View>

        {hasRating || priceLabel ? (
          <View style={styles.bottomRow}>
            {hasRating ? (
              <View style={styles.row}>
                <AppIcon name="star" size={10} color="#F59E0B" />
                <AppText style={styles.ratingText}>
                  {place.rating!.toFixed(1)}
                  {place.numReviews ? ` (${place.numReviews})` : ''}
                </AppText>
              </View>
            ) : (
              <View />
            )}
            {priceLabel ? (
              <AppText style={styles.priceText} numberOfLines={1}>
                {priceLabel}
              </AppText>
            ) : null}
          </View>
        ) : null}
      </View>

      {/* Nút yêu thích */}
      <TouchableOpacity
        style={styles.heartButton}
        activeOpacity={0.8}
        onPress={onFavoritePress}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <FontAwesomeIcon
          icon={isFavorite ? faHeartSolid : faHeartRegular}
          size={15}
          color={isFavorite ? '#EF4444' : '#64748B'}
        />
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EEF2F7',
    ...shadows.sm,
  },
  image: {
    width: 100,
    height: 100,
    borderRadius: 16,
  },
  imagePlaceholder: {
    backgroundColor: '#DCE7F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    marginLeft: 14,
    marginRight: 26,
  },
  name: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 15,
    lineHeight: 20,
    color: '#0F172A',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  locationText: {
    flex: 1,
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 12,
    color: '#64748B',
  },
  typeBadge: {
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: colors.primary.soft,
  },
  typeText: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 10,
    color: colors.primary.main,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  ratingText: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 12,
    color: '#334155',
  },
  priceText: {
    flexShrink: 1,
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 12,
    color: colors.primary.main,
    marginTop: 4,
    marginLeft: 8,
  },
  heartButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
