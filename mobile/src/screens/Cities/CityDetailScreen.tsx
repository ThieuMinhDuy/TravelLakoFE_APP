import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  Image,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Linking,
} from 'react-native';
import { useNavigation, useRoute, useFocusEffect, RouteProp } from '@react-navigation/native';
import { ScreenWrapper, AppText, AppIcon, EmptyState } from '@components/common';
import type { AppIconName } from '@components/common';
import { colors, fontFamilies, shadows } from '@theme';
import { SCREEN_NAMES } from '@constants/screenNames';
import type { RootStackParamList } from '@navigation/types';
import { cityService, placeService, favoriteService } from '@services';
import type { City, Place, PlaceType } from '@appTypes';
import { PlaceListCard } from '@screens/Places/PlaceListCard';

// Số địa điểm hiển thị trong mục "Khám phá quanh ..."
const PREVIEW_COUNT = 6;

// Các ô thống kê theo loại địa điểm
const TYPE_STATS: { type: PlaceType; label: string; icon: AppIconName }[] = [
  { type: 'attraction', label: 'Tham quan', icon: 'compass' },
  { type: 'hotel', label: 'Khách sạn', icon: 'hotel' },
  { type: 'restaurant', label: 'Nhà hàng', icon: 'utensils' },
  { type: 'cafe', label: 'Quán cafe', icon: 'cafe' },
];

const EMPTY_PLACES: Record<PlaceType, Place[]> = {
  attraction: [],
  hotel: [],
  restaurant: [],
  cafe: [],
};

/**
 * Màn chi tiết thành phố (GET /api/cities/:id):
 * ảnh, giới thiệu, bản đồ, số địa điểm theo loại và các địa điểm nổi bật.
 */
export const CityDetailScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<RootStackParamList, 'CityDetailScreen'>>();
  const { cityId, initialCity } = route.params;

  const [city, setCity] = useState<City | null>(initialCity || null);
  const [placesByType, setPlacesByType] = useState<Record<PlaceType, Place[]>>(EMPTY_PLACES);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

  // Map: placeId -> favoriteId
  const [favoriteMap, setFavoriteMap] = useState<Map<string, string>>(new Map());
  // Địa điểm đang lưu / bỏ lưu (chặn bấm tim liên tục)
  const [savingPlaceId, setSavingPlaceId] = useState<string | null>(null);

  // ---------------------------------------------------------------------------
  // Tải dữ liệu thành phố + địa điểm của thành phố
  // ---------------------------------------------------------------------------
  const loadData = useCallback(async () => {
    try {
      const [detail, attractions, hotels, restaurants, cafes] = await Promise.all([
        cityService.getCityDetail(cityId),
        placeService.getPlaces('attraction', { city: cityId }),
        placeService.getPlaces('hotel', { city: cityId }),
        placeService.getPlaces('restaurant', { city: cityId }),
        placeService.getPlaces('cafe', { city: cityId }),
      ]);

      if (detail) {
        setCity(detail);
        setHasError(false);
      } else {
        setHasError(true);
      }
      setPlacesByType({
        attraction: attractions,
        hotel: hotels,
        restaurant: restaurants,
        cafe: cafes,
      });
    } catch {
      setHasError(true);
    }
    setIsLoading(false);
    setIsRefreshing(false);
  }, [cityId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setIsRefreshing(true);
    loadData();
    loadFavorites();
  };

  // ---------------------------------------------------------------------------
  // Yêu thích
  // ---------------------------------------------------------------------------
  const loadFavorites = useCallback(async () => {
    try {
      const favorites = await favoriteService.getFavorites();
      const map = new Map<string, string>();
      favorites.forEach((fav) => {
        const placeId = typeof fav.itemId === 'string' ? fav.itemId : fav.itemId?._id;
        if (placeId) {
          map.set(placeId, fav._id);
        }
      });
      setFavoriteMap(map);
    } catch {
      // Lỗi mạng: giữ trạng thái tim hiện tại
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadFavorites();
    }, [loadFavorites]),
  );

  const handleFavoritePress = async (place: Place) => {
    // Đang lưu / bỏ lưu địa điểm này thì bỏ qua lần bấm mới
    if (savingPlaceId === place._id) return;
    setSavingPlaceId(place._id);

    const favoriteId = favoriteMap.get(place._id);

    if (favoriteId) {
      const success = await favoriteService.removeFavorite(favoriteId);
      if (success) {
        const newMap = new Map(favoriteMap);
        newMap.delete(place._id);
        setFavoriteMap(newMap);
      } else {
        Alert.alert('Lỗi', 'Không thể bỏ lưu địa điểm, vui lòng thử lại.');
      }
    } else {
      const newFavoriteId = await favoriteService.addFavorite(
        place.itemType || 'Attraction',
        place._id,
      );
      if (newFavoriteId) {
        const newMap = new Map(favoriteMap);
        newMap.set(place._id, newFavoriteId);
        setFavoriteMap(newMap);
      } else {
        Alert.alert('Lỗi', 'Không thể lưu địa điểm, vui lòng thử lại.');
      }
    }

    setSavingPlaceId(null);
  };

  // ---------------------------------------------------------------------------
  // Điều hướng
  // ---------------------------------------------------------------------------
  const openPlaces = (type: PlaceType | 'all') => {
    navigation.navigate(SCREEN_NAMES.PLACES, { type, cityId });
  };

  const handleOpenPlace = (place: Place) => {
    navigation.navigate(SCREEN_NAMES.PLACE_DETAIL, {
      placeId: place._id,
      placeType: place.itemType || 'Attraction',
      initialPlace: place,
    });
  };

  const handleOpenMap = () => {
    if (!city?.coordinates) return;
    const { lat, lng } = city.coordinates;
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`).catch(() => {
      Alert.alert('Lỗi', 'Không mở được bản đồ trên thiết bị này.');
    });
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  const header = (
    <View style={styles.header}>
      <TouchableOpacity
        style={styles.headerSide}
        activeOpacity={0.7}
        onPress={() => navigation.goBack()}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <AppIcon name="chevronLeft" size={18} color="#0F172A" />
      </TouchableOpacity>
      <AppText style={styles.headerTitle} numberOfLines={1}>
        {city?.name || 'Thành phố'}
      </AppText>
      <View style={styles.headerSide} />
    </View>
  );

  // Chưa có dữ liệu thành phố: đang tải hoặc lỗi
  if (!city) {
    return (
      <ScreenWrapper noPadding backgroundColor="#FFFFFF" safeAreaEdges={['top']} header={header}>
        {isLoading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={colors.primary.main} />
            <AppText style={styles.loadingText}>Đang tải thành phố...</AppText>
          </View>
        ) : (
          <EmptyState
            title="Chưa xem được thành phố này"
            description={hasError ? 'Vui lòng kiểm tra kết nối và thử lại.' : undefined}
            actionTitle="Thử lại"
            onAction={() => {
              setIsLoading(true);
              loadData();
            }}
            style={styles.centerBox}
          />
        )}
      </ScreenWrapper>
    );
  }

  const allPlaces = [
    ...placesByType.attraction,
    ...placesByType.hotel,
    ...placesByType.restaurant,
    ...placesByType.cafe,
  ];
  // 6 địa điểm nổi bật: rating cao nhất lên đầu (không có rating thì xếp cuối)
  const previewPlaces = [...allPlaces]
    .sort((a, b) => (b.rating || 0) - (a.rating || 0))
    .slice(0, PREVIEW_COUNT);
  const hasCoordinates = Boolean(city.coordinates?.lat && city.coordinates?.lng);
  const isDescriptionLong = (city.description || '').length > 180;

  return (
    <ScreenWrapper
      scrollable
      noPadding
      backgroundColor="#FFFFFF"
      safeAreaEdges={['top']}
      header={header}
      contentContainerStyle={styles.scrollContent}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          colors={[colors.primary.main]}
          tintColor={colors.primary.main}
        />
      }
    >
      {/* 1. Ảnh thành phố */}
      {city.image ? (
        <Image source={{ uri: city.image }} style={styles.cover} resizeMode="cover" />
      ) : (
        <View style={[styles.cover, styles.coverPlaceholder]}>
          <AppIcon name="location" size={34} color="#5B7DB1" />
          <AppText style={styles.coverPlaceholderText}>Chưa có ảnh</AppText>
        </View>
      )}

      {/* 2. Tên thành phố */}
      <AppText style={styles.cityName}>{city.name}</AppText>
      {city.country ? <AppText style={styles.country}>{city.country}</AppText> : null}

      {/* 3. Giới thiệu */}
      <AppText style={styles.sectionTitle}>Giới thiệu</AppText>
      <AppText
        style={styles.description}
        numberOfLines={isDescriptionExpanded ? undefined : 4}
      >
        {city.description || 'Thông tin giới thiệu thành phố đang được cập nhật.'}
      </AppText>
      {isDescriptionLong && (
        <TouchableOpacity activeOpacity={0.7} onPress={() => setIsDescriptionExpanded((v) => !v)}>
          <AppText style={styles.linkText}>
            {isDescriptionExpanded ? 'Thu gọn' : 'Xem thêm'}
          </AppText>
        </TouchableOpacity>
      )}

      {/* 4. Nút mở bản đồ (chỉ khi có tọa độ) */}
      {hasCoordinates && (
        <TouchableOpacity style={styles.mapButton} activeOpacity={0.8} onPress={handleOpenMap}>
          <AppIcon name="location" size={14} color={colors.primary.main} />
          <AppText style={styles.mapButtonText}>Mở bản đồ</AppText>
        </TouchableOpacity>
      )}

      {/* 5. Số địa điểm theo loại (bấm để xem danh sách) */}
      <View style={styles.statsRow}>
        {TYPE_STATS.map((item) => (
          <TouchableOpacity
            key={item.type}
            style={styles.statBox}
            activeOpacity={0.8}
            onPress={() => openPlaces(item.type)}
          >
            <AppIcon name={item.icon} size={16} color={colors.primary.main} />
            <AppText style={styles.statCount}>
              {isLoading ? '–' : placesByType[item.type].length}
            </AppText>
            <AppText style={styles.statLabel} numberOfLines={1}>
              {item.label}
            </AppText>
          </TouchableOpacity>
        ))}
      </View>

      {/* 6. Địa điểm nổi bật */}
      <View style={styles.sectionHeaderRow}>
        <AppText style={styles.sectionTitleNoMargin} numberOfLines={1}>
          Khám phá quanh {city.name}
        </AppText>
        {allPlaces.length > 0 && (
          <TouchableOpacity activeOpacity={0.7} onPress={() => openPlaces('all')}>
            <AppText style={styles.linkText}>Xem tất cả</AppText>
          </TouchableOpacity>
        )}
      </View>

      {isLoading ? (
        <ActivityIndicator size="small" color={colors.primary.main} style={styles.placesLoading} />
      ) : previewPlaces.length === 0 ? (
        <AppText style={styles.emptyText}>
          Các địa điểm tại {city.name} đang được cập nhật.
        </AppText>
      ) : (
        previewPlaces.map((place) => (
          <View key={`${place.itemType}-${place._id}`} style={styles.placeItem}>
            <PlaceListCard
              place={place}
              isFavorite={favoriteMap.has(place._id)}
              onPress={() => handleOpenPlace(place)}
              onFavoritePress={() => handleFavoritePress(place)}
            />
          </View>
        ))
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
  },
  headerSide: {
    minWidth: 60,
    height: 32,
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 18,
    color: '#0F172A',
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 13,
    color: '#64748B',
    marginTop: 12,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 32,
  },
  cover: {
    width: '100%',
    height: 230,
    borderRadius: 26,
    backgroundColor: '#DCE7F7',
  },
  coverPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverPlaceholderText: {
    fontFamily: fontFamilies.sfProText.medium,
    fontSize: 13,
    color: '#5B7DB1',
    marginTop: 8,
  },
  cityName: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 28,
    lineHeight: 34,
    color: '#0F172A',
    marginTop: 16,
  },
  country: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 14,
    color: '#64748B',
    marginTop: 2,
  },
  sectionTitle: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 18,
    color: colors.primary.main,
    marginTop: 20,
    marginBottom: 8,
  },
  description: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 15,
    lineHeight: 23,
    color: '#334155',
  },
  linkText: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 14,
    color: colors.primary.main,
    marginTop: 4,
  },
  mapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.primary.border,
    backgroundColor: colors.primary.soft,
  },
  mapButtonText: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 14,
    color: colors.primary.main,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 20,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EEF2F7',
    ...shadows.sm,
  },
  statCount: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 18,
    color: '#0F172A',
    marginTop: 4,
  },
  statLabel: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 11,
    color: '#64748B',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 24,
    marginBottom: 12,
  },
  sectionTitleNoMargin: {
    flex: 1,
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 18,
    color: '#0F172A',
  },
  placesLoading: {
    marginTop: 20,
  },
  emptyText: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 14,
    color: colors.text.muted,
  },
  placeItem: {
    marginBottom: 12,
  },
});
