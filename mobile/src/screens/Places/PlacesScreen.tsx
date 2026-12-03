import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useNavigation, useRoute, useFocusEffect, RouteProp } from '@react-navigation/native';
import { ScreenWrapper, AppText, AppIcon, EmptyState } from '@components/common';
import { colors, fontFamilies } from '@theme';
import { SCREEN_NAMES } from '@constants/screenNames';
import type { RootStackParamList } from '@navigation/types';
import { placeService, favoriteService } from '@services';
import { DEFAULT_FILTER_STATE } from '@appTypes';
import type { FilterState, Place, PlaceType } from '@appTypes';
import { normalizeText } from '@utils';
import { HomeSearchBar } from '@screens/Home/components/HomeSearchBar';
import { PlaceListCard } from './PlaceListCard';

// Chip chọn nhanh loại địa điểm
const TYPE_CHIPS: { id: FilterState['type']; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'attraction', label: 'Tham quan' },
  { id: 'hotel', label: 'Khách sạn' },
  { id: 'restaurant', label: 'Nhà hàng' },
  { id: 'cafe', label: 'Quán cafe' },
];

const ALL_TYPES: PlaceType[] = ['attraction', 'hotel', 'restaurant', 'cafe'];

// Tên loại địa điểm, để tìm được theo loại (vd: gõ "khach san")
const TYPE_SEARCH_LABELS: Record<string, string> = {
  Attraction: 'Điểm tham quan',
  Hotel: 'Khách sạn',
  Restaurant: 'Nhà hàng',
  Cafe: 'Quán cafe',
};

/**
 * Màn danh sách địa điểm (GET /api/places/:type):
 * tìm kiếm, lọc theo loại / thành phố / giá / hạng sao / ẩm thực, lưu yêu thích.
 */
export const PlacesScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<RootStackParamList, 'PlacesScreen'>>();

  // Bộ lọc ban đầu lấy từ params (khi mở từ Home / Chi tiết thành phố)
  const [filters, setFilters] = useState<FilterState>({
    ...DEFAULT_FILTER_STATE,
    type: route.params?.type || 'all',
    city: route.params?.cityId || null,
  });
  // Ô tìm kiếm: lọc ngay trên máy khi gõ (không gọi lại API)
  const [searchText, setSearchText] = useState(route.params?.keyword || '');

  const [places, setPlaces] = useState<Place[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasError, setHasError] = useState(false);

  // Map: placeId -> favoriteId (để biết địa điểm nào đã lưu và xóa đúng bản ghi)
  const [favoriteMap, setFavoriteMap] = useState<Map<string, string>>(new Map());
  // Địa điểm đang lưu / bỏ lưu (chặn bấm tim liên tục)
  const [savingPlaceId, setSavingPlaceId] = useState<string | null>(null);

  // ---------------------------------------------------------------------------
  // Tải danh sách địa điểm theo bộ lọc
  // ---------------------------------------------------------------------------
  const loadPlaces = useCallback(async (currentFilters: FilterState) => {
    const city = currentFilters.city || undefined;
    // Giá ở mức mặc định thì không gửi lên API
    const minPrice = currentFilters.minPrice > 0 ? currentFilters.minPrice : undefined;
    const maxPrice =
      currentFilters.maxPrice < DEFAULT_FILTER_STATE.maxPrice ? currentFilters.maxPrice : undefined;

    // "Tất cả" thì gọi cả 4 loại, còn lại chỉ gọi 1 loại
    const types: PlaceType[] = currentFilters.type === 'all' ? ALL_TYPES : [currentFilters.type];

    try {
      const results = await Promise.all(
        types.map((type) =>
          placeService.getPlaces(type, {
            city,
            // Điểm tham quan dùng minFee/maxFee, các loại khác dùng minPrice/maxPrice
            minFee: type === 'attraction' ? minPrice : undefined,
            maxFee: type === 'attraction' ? maxPrice : undefined,
            minPrice: type !== 'attraction' ? minPrice : undefined,
            maxPrice: type !== 'attraction' ? maxPrice : undefined,
            // Hạng sao chỉ cho khách sạn, loại ẩm thực chỉ cho nhà hàng
            stars: type === 'hotel' ? currentFilters.stars || undefined : undefined,
            cuisineType:
              type === 'restaurant' ? currentFilters.cuisineType || undefined : undefined,
          }),
        ),
      );
      setPlaces(results.flat());
      setHasError(false);
    } catch {
      setHasError(true);
    }
    setIsLoading(false);
    setIsRefreshing(false);
  }, []);

  // Tải lại mỗi khi bộ lọc thay đổi
  useEffect(() => {
    setIsLoading(true);
    loadPlaces(filters);
  }, [filters, loadPlaces]);

  const onRefresh = () => {
    setIsRefreshing(true);
    loadPlaces(filters);
    loadFavorites();
  };

  // Lọc theo từ khóa ngay trên máy: không dấu, so với tên + địa chỉ + thành phố + loại
  // ("da nang" ra các địa điểm ở Đà Nẵng, "cau thuan phuoc" ra "Cầu Thuận Phước")
  const keyword = normalizeText(searchText);
  const displayedPlaces = keyword
    ? places.filter((place) => {
        const typeLabel = TYPE_SEARCH_LABELS[place.itemType || ''] || '';
        const searchableText = `${place.name} ${place.address || ''} ${place.cityName || ''} ${typeLabel}`;
        return normalizeText(searchableText).includes(keyword);
      })
    : places;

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

  // Mỗi lần mở màn thì tải lại yêu thích (để khớp với Home / màn Yêu thích)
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
  // Tìm kiếm & bộ lọc
  // ---------------------------------------------------------------------------
  const handleOpenFilter = () => {
    navigation.navigate(SCREEN_NAMES.FILTER, {
      currentFilters: filters,
      onApply: (newFilters: FilterState) => setFilters(newFilters),
    });
  };

  const handleClearFilters = () => {
    setFilters(DEFAULT_FILTER_STATE);
    setSearchText('');
  };

  const handleOpenPlace = (place: Place) => {
    navigation.navigate(SCREEN_NAMES.PLACE_DETAIL, {
      placeId: place._id,
      placeType: place.itemType || 'Attraction',
      initialPlace: place,
    });
  };

  // Có đang lọc gì ngoài loại địa điểm không (để hiện nút "Xóa bộ lọc")
  const isFiltering =
    filters.type !== 'all' ||
    filters.city !== null ||
    filters.stars !== null ||
    filters.cuisineType !== null ||
    filters.minPrice > 0 ||
    filters.maxPrice < DEFAULT_FILTER_STATE.maxPrice ||
    searchText.trim().length > 0;

  // Chấm xanh trên nút lọc khi đang dùng bộ lọc nâng cao
  const hasAdvancedFilter =
    filters.city !== null ||
    filters.stars !== null ||
    filters.cuisineType !== null ||
    filters.minPrice > 0 ||
    filters.maxPrice < DEFAULT_FILTER_STATE.maxPrice;

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  const listHeader = (
    <View style={styles.resultRow}>
      <AppText style={styles.resultText}>{displayedPlaces.length} địa điểm</AppText>
      {isFiltering && (
        <TouchableOpacity activeOpacity={0.7} onPress={handleClearFilters}>
          <AppText style={styles.clearText}>Xóa bộ lọc</AppText>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <ScreenWrapper
      noPadding
      backgroundColor="#FFFFFF"
      safeAreaEdges={['top']}
      dismissKeyboardOnTap={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerSide}
          activeOpacity={0.7}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <AppIcon name="chevronLeft" size={18} color="#0F172A" />
        </TouchableOpacity>
        <AppText style={styles.headerTitle}>Khám phá địa điểm</AppText>
        <View style={styles.headerSide} />
      </View>

      {/* Tìm kiếm + nút lọc */}
      <View>
        <HomeSearchBar
          value={searchText}
          onChangeText={setSearchText}
          onFilterPress={handleOpenFilter}
          placeholder="Tìm địa điểm, địa chỉ, thành phố..."
        />
        {hasAdvancedFilter && <View style={styles.filterDot} pointerEvents="none" />}
      </View>

      {/* Chip chọn loại địa điểm */}
      <View style={styles.chipsWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {TYPE_CHIPS.map((item) => {
            const isSelected = filters.type === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.chip, isSelected && styles.chipActive]}
                activeOpacity={0.8}
                onPress={() => setFilters({ ...filters, type: item.id })}
              >
                <AppText style={[styles.chipText, isSelected && styles.chipTextActive]}>
                  {item.label}
                </AppText>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Danh sách */}
      {isLoading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.primary.main} />
          <AppText style={styles.loadingText}>Đang tìm địa điểm...</AppText>
        </View>
      ) : hasError ? (
        <EmptyState
          title="Không kết nối được máy chủ"
          description="Vui lòng kiểm tra kết nối mạng và thử lại."
          actionTitle="Thử lại"
          onAction={() => {
            setIsLoading(true);
            loadPlaces(filters);
          }}
          style={styles.centerBox}
        />
      ) : (
        <FlatList
          data={displayedPlaces}
          keyExtractor={(item) => `${item.itemType}-${item._id}`}
          renderItem={({ item }) => (
            <PlaceListCard
              place={item}
              isFavorite={favoriteMap.has(item._id)}
              onPress={() => handleOpenPlace(item)}
              onFavoritePress={() => handleFavoritePress(item)}
            />
          )}
          ItemSeparatorComponent={ItemSeparator}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={
            <EmptyState
              title="Không tìm thấy địa điểm phù hợp"
              description="Thử đổi từ khóa hoặc bộ lọc khác."
              actionTitle={isFiltering ? 'Xóa bộ lọc' : undefined}
              onAction={isFiltering ? handleClearFilters : undefined}
            />
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              colors={[colors.primary.main]}
              tintColor={colors.primary.main}
            />
          }
        />
      )}
    </ScreenWrapper>
  );
};

const ItemSeparator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  headerSide: {
    minWidth: 60,
    height: 32,
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 18,
    color: '#0F172A',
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
  // HomeSearchBar có sẵn marginBottom lớn nên kéo hàng chip lên gần hơn
  chipsWrapper: {
    marginTop: -10,
  },
  chipsRow: {
    gap: 8,
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  chipActive: {
    backgroundColor: '#E0F2FE',
    borderColor: colors.primary.main,
  },
  chipText: {
    fontFamily: fontFamilies.sfProText.medium,
    fontSize: 13,
    color: '#64748B',
  },
  chipTextActive: {
    fontFamily: fontFamilies.sfProText.bold,
    color: colors.primary.main,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  resultText: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 14,
    color: '#0F172A',
  },
  clearText: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 13,
    color: colors.primary.main,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  separator: {
    height: 12,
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
});
