import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, StyleSheet, RefreshControl, TouchableOpacity, Alert } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { ScreenWrapper, AppText, EmptyState } from '@components/common';
import { colors, fontFamilies } from '@theme';
import {
  HomeHeader,
  HomeHero,
  HomeSearchBar,
  WhereToVisitSection,
  PopularDestinationsSection,
  AITripBanner,
  FeaturedHotelsSection,
  CulinarySection,
  TravelTipsSection,
} from './components';
import { cityService, placeService, favoriteService } from '@services';
import { SCREEN_NAMES } from '@constants/screenNames';
import type { City, Place, FilterState } from '@appTypes';
import { DEFAULT_FILTER_STATE } from '@appTypes';

// Tên loại địa điểm để hiện trong dòng "Đang lọc"
const TYPE_LABELS: Record<FilterState['type'], string> = {
  all: '',
  attraction: 'Tham quan',
  hotel: 'Khách sạn',
  restaurant: 'Nhà hàng',
  cafe: 'Quán cafe',
};

const formatMoney = (value: number) => `${value.toLocaleString('vi-VN')}đ`;

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<any>();

  // State quản lý dữ liệu từ các API
  const [cities, setCities] = useState<City[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [hotels, setHotels] = useState<Place[]>([]);
  const [restaurants, setRestaurants] = useState<Place[]>([]);
  const [cafes, setCafes] = useState<Place[]>([]);

  // Map: placeId -> favoriteId (_id bản ghi favorite, cần để gọi DELETE /favorites/:id)
  const [favoriteMap, setFavoriteMap] = useState<Map<string, string>>(new Map());
  const favoriteIds = useMemo(() => new Set(favoriteMap.keys()), [favoriteMap]);
  // Địa điểm đang lưu / bỏ lưu (chặn bấm tim liên tục)
  const [savingPlaceId, setSavingPlaceId] = useState<string | null>(null);

  // State bộ lọc và tìm kiếm
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null);
  const [activeFilters, setActiveFilters] = useState<FilterState>(DEFAULT_FILTER_STATE);

  // State loading & lỗi
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isPlacesLoading, setIsPlacesLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  // ---------------------------------------------------------------------------
  // Tải dữ liệu
  // ---------------------------------------------------------------------------

  /**
   * Tải địa điểm theo bộ lọc:
   * 1. Chỉ chọn thành phố (không kèm bộ lọc khác) -> GET /places/search?city=...
   * 2. Có bộ lọc -> GET /places/{type}?city=...&stars=...&minPrice=...&maxPrice=...&minFee=...&maxFee=...&cuisineType=...
   */
  const loadPlacesWithFilters = useCallback(async (filters: FilterState) => {
    setIsPlacesLoading(true);
    try {
      const cityId = filters.city || undefined;
      const minPrice = filters.minPrice > 0 ? filters.minPrice : undefined;
      const maxPrice =
        filters.maxPrice < DEFAULT_FILTER_STATE.maxPrice ? filters.maxPrice : undefined;

      const hasSpecificFilter =
        filters.stars !== null ||
        minPrice !== undefined ||
        maxPrice !== undefined ||
        filters.cuisineType !== null ||
        filters.type !== 'all';

      if (!hasSpecificFilter && cityId) {
        const categorized = await placeService.searchPlacesCategorized({ city: cityId });
        setPlaces(categorized.attractions);
        setHotels(categorized.hotels);
        setRestaurants(categorized.restaurants);
        setCafes(categorized.cafes);
      } else {
        const isAll = filters.type === 'all';
        const [fetchedAttractions, fetchedHotels, fetchedRestaurants, fetchedCafes] =
          await Promise.all([
            isAll || filters.type === 'attraction'
              ? placeService.getPlaces('attraction', { city: cityId, minFee: minPrice, maxFee: maxPrice })
              : Promise.resolve([]),
            isAll || filters.type === 'hotel'
              ? placeService.getHotels({
                  city: cityId,
                  stars: filters.stars || undefined,
                  minPrice,
                  maxPrice,
                })
              : Promise.resolve([]),
            isAll || filters.type === 'restaurant'
              ? placeService.getRestaurants({
                  city: cityId,
                  cuisineType: filters.cuisineType || undefined,
                  minPrice,
                  maxPrice,
                })
              : Promise.resolve([]),
            isAll || filters.type === 'cafe'
              ? placeService.getCafes({ city: cityId, minPrice, maxPrice })
              : Promise.resolve([]),
          ]);

        setPlaces(fetchedAttractions);
        setHotels(fetchedHotels);
        setRestaurants(fetchedRestaurants);
        setCafes(fetchedCafes);
      }
    } catch {
      Alert.alert('Lỗi', 'Không tải được địa điểm. Vui lòng kiểm tra kết nối và thử lại.');
    }
    setIsPlacesLoading(false);
  }, []);

  // Tải dữ liệu ban đầu: thành phố + 4 loại địa điểm
  const loadInitialData = useCallback(async () => {
    try {
      const [fetchedCities, fetchedAttractions, fetchedHotels, fetchedRestaurants, fetchedCafes] =
        await Promise.all([
          cityService.getCities(),
          placeService.getPlaces('attraction'),
          placeService.getHotels(),
          placeService.getRestaurants(),
          placeService.getCafes(),
        ]);

      setCities(fetchedCities);
      setPlaces(fetchedAttractions);
      setHotels(fetchedHotels);
      setRestaurants(fetchedRestaurants);
      setCafes(fetchedCafes);
      setHasError(false);
    } catch {
      setHasError(true);
    }
    setIsLoading(false);
    setIsRefreshing(false);
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Tải danh sách yêu thích (GET /api/favorites)
  const loadFavorites = useCallback(async () => {
    try {
      const fetchedFavorites = await favoriteService.getFavorites();
      const favMap = new Map<string, string>();
      fetchedFavorites.forEach((fav) => {
        const placeId = typeof fav.itemId === 'string' ? fav.itemId : fav.itemId?._id;
        if (placeId && fav._id) {
          favMap.set(placeId, fav._id);
        }
      });
      setFavoriteMap(favMap);
    } catch {
      // Lỗi mạng: giữ trạng thái tim hiện tại
    }
  }, []);

  // Mỗi lần quay lại Home thì tải lại yêu thích
  // (để thấy thay đổi vừa làm ở màn Yêu thích / Chi tiết địa điểm)
  useFocusEffect(
    useCallback(() => {
      loadFavorites();
    }, [loadFavorites]),
  );

  // Kéo để làm mới: xóa bộ lọc và tải lại từ đầu
  const onRefresh = () => {
    setIsRefreshing(true);
    setSelectedCityId(null);
    setActiveFilters(DEFAULT_FILTER_STATE);
    setSearchQuery('');
    loadInitialData();
    loadFavorites();
  };

  const handleRetry = () => {
    setIsLoading(true);
    loadInitialData();
    loadFavorites();
  };

  // ---------------------------------------------------------------------------
  // Yêu thích
  // ---------------------------------------------------------------------------
  const handleBookmarkPress = async (place: Place) => {
    // Đang lưu / bỏ lưu địa điểm này thì bỏ qua lần bấm mới
    if (savingPlaceId === place._id) return;
    setSavingPlaceId(place._id);

    const favoriteId = favoriteMap.get(place._id);

    if (favoriteId) {
      // Đã lưu -> bỏ lưu
      const success = await favoriteService.removeFavorite(favoriteId);
      if (success) {
        const newMap = new Map(favoriteMap);
        newMap.delete(place._id);
        setFavoriteMap(newMap);
      } else {
        Alert.alert('Lỗi', 'Không thể bỏ lưu địa điểm, vui lòng thử lại.');
      }
    } else {
      // Chưa lưu -> lưu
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
  // Bộ lọc, thành phố, tìm kiếm
  // ---------------------------------------------------------------------------

  // Bấm 1 thành phố ở "Bạn muốn đi du lịch ở đâu?" -> lọc ngay tại Home
  const handleCityPress = (city: City) => {
    const newCityId = selectedCityId === city._id ? null : city._id;
    const updated = { ...activeFilters, city: newCityId };
    setSelectedCityId(newCityId);
    setActiveFilters(updated);
    loadPlacesWithFilters(updated);
  };

  // Mở màn hình bộ lọc
  const handleOpenFilter = () => {
    navigation.navigate(SCREEN_NAMES.FILTER, {
      currentFilters: { ...activeFilters, city: selectedCityId },
      onApply: (newFilters: FilterState) => {
        setActiveFilters(newFilters);
        setSelectedCityId(newFilters.city);
        loadPlacesWithFilters(newFilters);
      },
    });
  };

  // Xóa toàn bộ bộ lọc
  const handleResetFilters = () => {
    setSelectedCityId(null);
    setActiveFilters(DEFAULT_FILTER_STATE);
    setSearchQuery('');
    loadPlacesWithFilters(DEFAULT_FILTER_STATE);
  };

  // Bấm Tìm trên bàn phím -> mở màn Places, tìm theo từ khóa (không dấu, cả tên thành phố)
  const handleSearchSubmit = () => {
    const keyword = searchQuery.trim();
    if (!keyword) return;
    navigation.navigate(SCREEN_NAMES.PLACES, { keyword, cityId: selectedCityId });
  };

  // "Xem tất cả" -> mở màn Places, lọc sẵn theo loại và thành phố đang chọn
  const openPlacesScreen = (type: FilterState['type']) => {
    navigation.navigate(SCREEN_NAMES.PLACES, { type, cityId: selectedCityId });
  };

  // Mở chi tiết địa điểm
  const handlePlacePress = (place: Place) => {
    navigation.navigate(SCREEN_NAMES.PLACE_DETAIL, {
      placeId: place._id,
      placeType: place.itemType || 'Attraction',
      initialPlace: place,
    });
  };

  // ---------------------------------------------------------------------------
  // Dữ liệu hiển thị
  // ---------------------------------------------------------------------------
  const activeCity = cities.find((c) => c._id === selectedCityId) || null;
  const filterType = activeFilters.type;

  // Mỗi loại chỉ hiện ở đúng 1 mục (không lặp danh sách)
  const showPopular = filterType === 'all' || filterType === 'attraction';
  const showHotels = filterType === 'all' || filterType === 'hotel';
  const showCulinary =
    filterType === 'all' || filterType === 'restaurant' || filterType === 'cafe';

  // Tóm tắt bộ lọc đang dùng, vd: "Đà Nẵng · Khách sạn · 4 sao · ≤ 2.000.000đ"
  const filterSummaryParts: string[] = [];
  if (activeCity) filterSummaryParts.push(activeCity.name);
  if (filterType !== 'all') filterSummaryParts.push(TYPE_LABELS[filterType]);
  if (activeFilters.stars) filterSummaryParts.push(`${activeFilters.stars} sao`);
  if (activeFilters.cuisineType) filterSummaryParts.push(activeFilters.cuisineType);
  const hasMinPrice = activeFilters.minPrice > 0;
  const hasMaxPrice = activeFilters.maxPrice < DEFAULT_FILTER_STATE.maxPrice;
  if (hasMinPrice && hasMaxPrice) {
    filterSummaryParts.push(
      `${formatMoney(activeFilters.minPrice)} – ${formatMoney(activeFilters.maxPrice)}`,
    );
  } else if (hasMaxPrice) {
    filterSummaryParts.push(`≤ ${formatMoney(activeFilters.maxPrice)}`);
  } else if (hasMinPrice) {
    filterSummaryParts.push(`≥ ${formatMoney(activeFilters.minPrice)}`);
  }
  const isFiltering = filterSummaryParts.length > 0;

  return (
    <ScreenWrapper
      scrollable
      noPadding
      backgroundColor="#FFFFFF"
      safeAreaEdges={['top']}
      isLoading={isLoading}
      loadingMessage="Đang tải dữ liệu khám phá..."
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
      {/* 1. Header: avatar, Cài đặt, Yêu thích */}
      <HomeHeader
        favoriteCount={favoriteMap.size}
        onFavoritePress={() => navigation.navigate(SCREEN_NAMES.FAVORITES)}
      />

      {/* 2. Tiêu đề */}
      <HomeHero />

      {/* 3. Tìm kiếm & bộ lọc: bấm Tìm -> màn Places; nút lọc -> FilterScreen */}
      <View>
        <HomeSearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={handleSearchSubmit}
          onFilterPress={handleOpenFilter}
        />
        {isFiltering && <View style={styles.filterDot} pointerEvents="none" />}
      </View>

      {/* Dòng tóm tắt bộ lọc đang dùng */}
      {isFiltering && (
        <View style={styles.filterSummaryRow}>
          <AppText style={styles.filterSummaryText} numberOfLines={2}>
            Đang lọc: {filterSummaryParts.join(' · ')}
          </AppText>
          <TouchableOpacity activeOpacity={0.7} onPress={handleResetFilters}>
            <AppText style={styles.clearFilterText}>Xóa bộ lọc</AppText>
          </TouchableOpacity>
        </View>
      )}

      {hasError ? (
        // Lỗi mạng khi tải dữ liệu ban đầu
        <EmptyState
          title="Không kết nối được máy chủ"
          description="Vui lòng kiểm tra kết nối mạng và thử lại."
          actionTitle="Thử lại"
          onAction={handleRetry}
        />
      ) : (
        <>
          {/* 4. Thành phố: bấm để lọc ngay tại Home */}
          <WhereToVisitSection
            cities={cities}
            selectedCityId={selectedCityId}
            onCityPress={handleCityPress}
            onSeeAllPress={() => navigation.navigate(SCREEN_NAMES.CITIES)}
          />

          {/* 5. Điểm tham quan */}
          {showPopular && (
            <PopularDestinationsSection
              places={places}
              title={activeCity ? `Nổi bật tại ${activeCity.name}` : 'Điểm đến thịnh hành'}
              isLoading={isPlacesLoading}
              favoriteIds={favoriteIds}
              onPlacePress={handlePlacePress}
              onBookmarkPress={handleBookmarkPress}
              onSeeAllPress={() => openPlacesScreen('attraction')}
              onResetCityFilter={isFiltering ? handleResetFilters : undefined}
            />
          )}

          {/* 6. Banner AI */}
          <AITripBanner />

          {/* 7. Khách sạn */}
          {showHotels && (
            <FeaturedHotelsSection
              hotels={hotels}
              title={activeCity ? `Khách sạn tại ${activeCity.name}` : 'Khách sạn & Khu nghỉ dưỡng'}
              isLoading={isPlacesLoading}
              favoriteIds={favoriteIds}
              onHotelPress={handlePlacePress}
              onBookmarkPress={handleBookmarkPress}
              onSeeAllPress={() => openPlacesScreen('hotel')}
            />
          )}

          {/* 8. Nhà hàng & quán cafe */}
          {showCulinary && (
            <CulinarySection
              restaurants={restaurants}
              cafes={cafes}
              title={activeCity ? `Ẩm thực tại ${activeCity.name}` : 'Ẩm thực & Quán Cafe'}
              isLoading={isPlacesLoading}
              favoriteIds={favoriteIds}
              onPlacePress={handlePlacePress}
              onBookmarkPress={handleBookmarkPress}
              onSeeAllPress={(activeTab) => openPlacesScreen(activeTab)}
              preferredTab={
                filterType === 'cafe'
                  ? 'cafe'
                  : filterType === 'restaurant'
                    ? 'restaurant'
                    : undefined
              }
            />
          )}

          {/* 9. Cẩm nang du lịch */}
          <TravelTipsSection />
        </>
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 0,
    paddingVertical: 0,
    paddingBottom: 120, // Chừa không gian cho floating Bottom Navigation Bar
  },
  // Chấm báo đang lọc trên nút filter
  filterDot: {
    position: 'absolute',
    top: 2,
    right: 22,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary.main,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  filterSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 20,
    marginTop: -12,
    marginBottom: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: colors.primary.soft,
    borderWidth: 1,
    borderColor: colors.primary.border,
  },
  filterSummaryText: {
    flex: 1,
    fontFamily: fontFamilies.sfProText.medium,
    fontSize: 13,
    color: colors.primary.dark,
  },
  clearFilterText: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 13,
    color: colors.primary.main,
  },
});
