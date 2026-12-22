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
import { PlaceImage } from '@components/PlaceImage';
import { colors, fontFamilies, shadows } from '@theme';
import { SCREEN_NAMES } from '@constants/screenNames';
import { reviewService } from '@services';
import type { MyReview, Place, PlaceItemType } from '@appTypes';

type TypeFilter = 'all' | PlaceItemType;

// Các chip lọc theo loại địa điểm
const FILTERS: { id: TypeFilter; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'Attraction', label: 'Điểm tham quan' },
  { id: 'Hotel', label: 'Khách sạn' },
  { id: 'Restaurant', label: 'Nhà hàng' },
  { id: 'Cafe', label: 'Quán cafe' },
];

// Tên hiển thị ngắn gọn cho badge loại địa điểm
const TYPE_LABELS: Record<PlaceItemType, string> = {
  Attraction: 'Tham quan',
  Hotel: 'Khách sạn',
  Restaurant: 'Nhà hàng',
  Cafe: 'Quán cafe',
};

const getPlaceCityName = (review: MyReview): string => {
  const city = review.itemId?.city;
  if (city && typeof city === 'object' && city.name) {
    return city.name;
  }
  return review.itemId?.address || '';
};

/**
 * Màn Đánh giá của tôi (GET /api/reviews/me):
 * xem danh sách đánh giá đã viết, lọc theo loại địa điểm, xóa đánh giá và mở chi tiết địa điểm.
 */
export const MyReviewsScreen: React.FC = () => {
  const navigation = useNavigation<any>();

  const [reviews, setReviews] = useState<MyReview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedType, setSelectedType] = useState<TypeFilter>('all');
  const [hasError, setHasError] = useState(false);

  // Tải danh sách đánh giá của tôi
  const loadMyReviews = useCallback(async () => {
    try {
      const data = await reviewService.getMyReviews();
      // Chỉ giữ các review có thông tin địa điểm (đã populate)
      const validReviews = data.filter((rev) => rev.itemId && typeof rev.itemId === 'object');
      setReviews(validReviews);
      setHasError(false);
    } catch {
      setHasError(true);
    }
    setIsLoading(false);
    setIsRefreshing(false);
  }, []);

  // Tải lại mỗi khi mở màn (để thấy thay đổi vừa viết/xóa ở Chi tiết địa điểm)
  useFocusEffect(
    useCallback(() => {
      loadMyReviews();
    }, [loadMyReviews]),
  );

  const onRefresh = () => {
    setIsRefreshing(true);
    loadMyReviews();
  };

  // Xóa đánh giá của mình
  const handleDelete = (review: MyReview) => {
    Alert.alert(
      'Xóa đánh giá này?',
      `Đánh giá của bạn cho "${review.itemId.name}" sẽ bị xóa vĩnh viễn.`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            const success = await reviewService.deleteReview(review._id);
            if (success) {
              setReviews((prev) => prev.filter((item) => item._id !== review._id));
            } else {
              Alert.alert('Lỗi', 'Không thể xóa đánh giá, vui lòng thử lại.');
            }
          },
        },
      ],
    );
  };

  // Mở chi tiết địa điểm
  const handleOpenPlace = (review: MyReview) => {
    const place = review.itemId;
    const cityObj = place.city && typeof place.city === 'object' ? place.city : null;
    const initialPlace: Place = {
      _id: place._id,
      name: place.name,
      description: '',
      images: place.images || [],
      address: place.address || '',
      city: cityObj ? cityObj._id : typeof place.city === 'string' ? place.city : undefined,
      cityName: cityObj?.name,
      rating: place.rating,
      itemType: review.itemType,
    };

    navigation.navigate(SCREEN_NAMES.PLACE_DETAIL, {
      placeId: place._id,
      placeType: review.itemType,
      initialPlace,
    });
  };

  const goToHome = () => {
    navigation.navigate(SCREEN_NAMES.MAIN_TAB, { screen: SCREEN_NAMES.HOME_TAB });
  };

  // Đếm số đánh giá theo loại
  const countByType = (type: TypeFilter) =>
    type === 'all' ? reviews.length : reviews.filter((r) => r.itemType === type).length;

  const filteredReviews =
    selectedType === 'all'
      ? reviews
      : reviews.filter((rev) => rev.itemType === selectedType);

  const listHeader = (
    <View>
      <AppText style={styles.subtitle}>{reviews.length} đánh giá đã viết</AppText>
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

  const renderReviewCard = ({ item }: { item: MyReview }) => {
    const imageUrl = item.itemId.images?.[0] || null;
    const locationText = getPlaceCityName(item);

    return (
      <View style={styles.card}>
        {/* Phần đầu: thông tin địa điểm (bấm để xem chi tiết) */}
        <TouchableOpacity
          style={styles.placeRow}
          activeOpacity={0.8}
          onPress={() => handleOpenPlace(item)}
        >
          <PlaceImage uri={imageUrl} style={styles.placeImage} iconSize={22} />
          <View style={styles.placeInfo}>
            <AppText style={styles.placeName} numberOfLines={1}>
              {item.itemId.name}
            </AppText>
            {locationText ? (
              <View style={styles.locationRow}>
                <AppIcon name="location" size={10} color={colors.text.muted} />
                <AppText style={styles.locationText} numberOfLines={1}>
                  {locationText}
                </AppText>
              </View>
            ) : null}
            <View style={styles.typeBadge}>
              <AppText style={styles.typeText}>{TYPE_LABELS[item.itemType]}</AppText>
            </View>
          </View>
        </TouchableOpacity>

        {/* Hàng sao + ngày viết + nút xóa */}
        <View style={styles.ratingBar}>
          <View style={styles.starsGroup}>
            {[1, 2, 3, 4, 5].map((starIdx) => (
              <AppIcon
                key={starIdx}
                name={starIdx <= item.rating ? 'star' : 'starRegular'}
                size={13}
                color="#FBBF24"
              />
            ))}
            <AppText style={styles.dateText}>
              {new Date(item.createdAt).toLocaleDateString('vi-VN')}
            </AppText>
          </View>

          <TouchableOpacity
            onPress={() => handleDelete(item)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <AppText style={styles.deleteText}>Xóa</AppText>
          </TouchableOpacity>
        </View>

        {/* Nội dung bình luận */}
        <AppText style={styles.commentText}>{item.comment}</AppText>
      </View>
    );
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.primary.main} />
          <AppText style={styles.loadingText}>Đang tải đánh giá của bạn...</AppText>
        </View>
      );
    }

    if (hasError && reviews.length === 0) {
      return (
        <EmptyState
          title="Không kết nối được máy chủ"
          description="Vui lòng kiểm tra kết nối mạng và thử lại."
          actionTitle="Thử lại"
          onAction={() => {
            setIsLoading(true);
            loadMyReviews();
          }}
          style={styles.centerBox}
        />
      );
    }

    if (reviews.length === 0) {
      return (
        <EmptyState
          title="Bạn chưa viết đánh giá nào"
          description="Khám phá địa điểm và chia sẻ trải nghiệm thực tế của bạn."
          actionTitle="Khám phá địa điểm"
          onAction={goToHome}
          style={styles.centerBox}
        />
      );
    }

    return (
      <FlatList
        data={filteredReviews}
        keyExtractor={(item) => item._id}
        renderItem={renderReviewCard}
        ItemSeparatorComponent={ItemSeparator}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          <AppText style={styles.emptyFilterText}>
            Chưa có đánh giá nào thuộc loại này.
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
        <AppText style={styles.headerTitle}>Đánh giá của tôi</AppText>
        <View style={styles.headerSide} />
      </View>

      {renderContent()}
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
  separator: {
    height: 12,
  },
  card: {
    padding: 14,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EEF2F7',
    ...shadows.sm,
  },
  placeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  placeImage: {
    width: 64,
    height: 64,
    borderRadius: 14,
  },
  placeInfo: {
    flex: 1,
    marginLeft: 12,
  },
  placeName: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 15,
    color: '#0F172A',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  locationText: {
    flex: 1,
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 12,
    color: '#64748B',
  },
  typeBadge: {
    alignSelf: 'flex-start',
    marginTop: 5,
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
  ratingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  starsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  dateText: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 12,
    color: '#94A3B8',
    marginLeft: 8,
  },
  deleteText: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 13,
    color: colors.status.error,
  },
  commentText: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 14,
    lineHeight: 20,
    color: '#334155',
    marginTop: 8,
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
