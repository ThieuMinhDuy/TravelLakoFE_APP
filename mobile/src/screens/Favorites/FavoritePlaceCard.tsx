import React from 'react';
import { View, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import { faHeart } from '@fortawesome/free-solid-svg-icons';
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

// Lấy tên thành phố: backend trả city dạng object { _id, name }
const getCityName = (place: Place): string => {
  const city: any = place.city;
  if (city && typeof city === 'object' && city.name) {
    return city.name;
  }
  return place.address || '';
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

interface FavoritePlaceCardProps {
  place: Place;
  type: PlaceItemType;
  onPress: () => void;
  onRemovePress: () => void;
}

/** Thẻ địa điểm trong màn Yêu thích (lưới 2 cột) */
export const FavoritePlaceCard: React.FC<FavoritePlaceCardProps> = ({
  place,
  type,
  onPress,
  onRemovePress,
}) => {
  const imageUrl = place.images && place.images.length > 0 ? place.images[0] : null;
  const cityName = getCityName(place);
  const priceLabel = getPriceLabel(place, type);
  const hasRating = !!place.rating && place.rating > 0;

  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.88} onPress={onPress}>
      {/* Ảnh địa điểm */}
      <View style={styles.imageBox}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]}>
            <AppIcon name={TYPE_ICONS[type]} size={26} color="#5B7DB1" />
          </View>
        )}

        {/* Nút bỏ lưu */}
        <TouchableOpacity
          style={styles.heartButton}
          activeOpacity={0.8}
          onPress={onRemovePress}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <FontAwesomeIcon icon={faHeart} size={14} color="#EF4444" />
        </TouchableOpacity>

        {/* Loại địa điểm */}
        <View style={styles.typeBadge}>
          <AppText style={styles.typeText}>{TYPE_LABELS[type]}</AppText>
        </View>
      </View>

      {/* Thông tin */}
      <View style={styles.body}>
        <AppText style={styles.name} numberOfLines={2}>
          {place.name}
        </AppText>

        {cityName ? (
          <View style={styles.row}>
            <AppIcon name="location" size={10} color={colors.text.muted} />
            <AppText style={styles.cityText} numberOfLines={1}>
              {cityName}
            </AppText>
          </View>
        ) : null}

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
            ) : null}
            {priceLabel ? (
              <AppText style={styles.priceText} numberOfLines={1}>
                {priceLabel}
              </AppText>
            ) : null}
          </View>
        ) : null}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EEF2F7',
    ...shadows.sm,
  },
  imageBox: {
    width: '100%',
    height: 130,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    backgroundColor: '#DCE7F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  typeBadge: {
    position: 'absolute',
    left: 10,
    bottom: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
  },
  typeText: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 10,
    color: '#FFFFFF',
  },
  body: {
    padding: 12,
  },
  name: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 14,
    lineHeight: 19,
    color: '#0F172A',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  cityText: {
    flex: 1,
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 12,
    color: '#64748B',
  },
  bottomRow: {
    marginTop: 4,
  },
  ratingText: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 12,
    color: '#334155',
  },
  priceText: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 12,
    color: colors.primary.main,
    marginTop: 4,
  },
});
