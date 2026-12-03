import React, { useCallback, useState } from 'react';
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
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { ScreenWrapper, AppText, AppIcon, EmptyState } from '@components/common';
import { colors, fontFamilies } from '@theme';
import { SCREEN_NAMES } from '@constants/screenNames';
import { favoriteService } from '@services';
import type { FavoriteItem, Place, PlaceItemType } from '@appTypes';
import { FavoritePlaceCard } from './FavoritePlaceCard';

type TypeFilter = 'all' | PlaceItemType;

// Các chip lọc theo loại địa điểm
const FILTERS: { id: TypeFilter; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'Attraction', label: 'Điểm tham quan' },
  { id: 'Hotel', label: 'Khách sạn' },
  { id: 'Restaurant', label: 'Nhà hàng' },
  { id: 'Cafe', label: 'Quán cafe' },
];

/**
 * Màn Yêu thích: danh sách địa điểm đã lưu (GET /api/favorites),
 * lọc theo loại, bỏ lưu (DELETE /api/favorites/:id), bấm để xem chi tiết.
 */
export const FavoritesScreen: React.FC = () => {
  const navigation = useNavigation<any>();

  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedType, setSelectedType] = useState<TypeFilter>('all');
  const [hasError, setHasError] = useState(false);

  // Tải danh sách yêu thích
  const loadFavorites = useCallback(async () => {
    try {
      const data = await favoriteService.getFavorites();
      // Chỉ giữ các bản ghi có thông tin địa điểm (itemId đã được backend populate)
      const validFavorites = data.filter((fav) => fav.itemId && typeof fav.itemId === 'object');
      // Địa điểm lưu gần nhất lên đầu
      validFavorites.sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime(),
      );
      setFavorites(validFavorites);
      setHasError(false);
    } catch {
      setHasError(true);
    }
    setIsLoading(false);
    setIsRefreshing(false);
  }, []);

  // Mỗi lần mở màn thì tải lại (để thấy thay đổi từ Home / Chi tiết địa điểm)
  useFocusEffect(
    useCallback(() => {
      loadFavorites();
    }, [loadFavorites]),
  );

  const onRefresh = () => {
    setIsRefreshing(true);
    loadFavorites();
  };

  // Bỏ lưu một địa điểm
  const handleRemove = (favorite: FavoriteItem) => {
    const place = favorite.itemId as Place;
    Alert.alert('Bỏ lưu địa điểm này?', `"${place.name}" sẽ bị xóa khỏi danh sách yêu thích.`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Bỏ lưu',
        style: 'destructive',
        onPress: async () => {
          const success = await favoriteService.removeFavorite(favorite._id);
          if (success) {
            setFavorites((prev) => prev.filter((item) => item._id !== favorite._id));
          } else {
            Alert.alert('Lỗi', 'Không thể bỏ lưu, vui lòng thử lại.');
          }
        },
      },
    ]);
  };

  // Mở chi tiết địa điểm
  const handleOpenPlace = (favorite: FavoriteItem) => {
    const place = favorite.itemId as Place;
    navigation.navigate(SCREEN_NAMES.PLACE_DETAIL, {
      placeId: place._id,
      placeType: favorite.itemType,
      initialPlace: { ...place, itemType: favorite.itemType },
    });
  };

  const goToHome = () => {
    navigation.navigate(SCREEN_NAMES.MAIN_TAB, { screen: SCREEN_NAMES.HOME_TAB });
  };

  // Đếm số địa điểm theo từng loại
  const countByType = (type: TypeFilter) =>
    type === 'all' ? favorites.length : favorites.filter((f) => f.itemType === type).length;

  // Danh sách sau khi lọc theo loại
  const filteredFavorites =
    selectedType === 'all'
      ? favorites
      : favorites.filter((fav) => fav.itemType === selectedType);

  // Phần đầu danh sách: số lượng + chip lọc
  const listHeader = (
    <View>
      <AppText style={styles.subtitle}>{favorites.length} địa điểm đã lưu</AppText>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        {FILTERS.map((item) => {
          const isSelected = selectedType === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.chip, isSelected && styles.chipActive]}
              activeOpacity={0.8}
              onPress={() => setSelectedType(item.id)}
            >
              <AppText style={[styles.chipText, isSelected && styles.chipTextActive]}>
                {item.label} ({countByType(item.id)})
              </AppText>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );

  const renderContent = () => {
    if (isLoading) {
      return (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.primary.main} />
          <AppText style={styles.loadingText}>Đang tải danh sách yêu thích...</AppText>
        </View>
      );
    }

    if (hasError && favorites.length === 0) {
      return (
        <EmptyState
          title="Không kết nối được máy chủ"
          description="Vui lòng kiểm tra kết nối mạng và thử lại."
          actionTitle="Thử lại"
          onAction={() => {
            setIsLoading(true);
            loadFavorites();
          }}
          style={styles.centerBox}
        />
      );
    }

    if (favorites.length === 0) {
      return (
        <EmptyState
          title="Bạn chưa lưu địa điểm nào"
          description="Nhấn trái tim ở địa điểm bạn thích để tìm lại tại đây."
          actionTitle="Khám phá địa điểm"
          onAction={goToHome}
          style={styles.centerBox}
        />
      );
    }

    return (
      <FlatList
        data={filteredFavorites}
        keyExtractor={(item) => item._id}
        numColumns={2}
        columnWrapperStyle={styles.columnWrapper}
        renderItem={({ item }) => (
          <FavoritePlaceCard
            place={item.itemId as Place}
            type={item.itemType}
            onPress={() => handleOpenPlace(item)}
            onRemovePress={() => handleRemove(item)}
          />
        )}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          <AppText style={styles.emptyFilterText}>
            Chưa có địa điểm nào thuộc loại này.
          </AppText>
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={[colors.primary.main]}
            tintColor={colors.primary.main}
          />
        }
      />
    );
  };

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
        <AppText style={styles.headerTitle}>Yêu thích</AppText>
        <View style={styles.headerSide} />
      </View>

      {renderContent()}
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
  subtitle: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 13,
    color: '#64748B',
    marginBottom: 12,
  },
  chipsRow: {
    gap: 8,
    paddingBottom: 16,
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
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  columnWrapper: {
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  emptyFilterText: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 14,
    color: colors.text.muted,
    textAlign: 'center',
    marginTop: 40,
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
