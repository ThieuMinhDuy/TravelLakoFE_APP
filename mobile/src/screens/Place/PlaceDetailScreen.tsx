import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Dimensions,
  FlatList,
  Alert,
  StatusBar,
  RefreshControl,
  Linking,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, AppButton, AppIcon, AppTextInput } from '@components/common';
import { AvatarImage } from '@components/AvatarImage';
import { PlaceImage } from '@components/PlaceImage';
import type { AppIconName } from '@components/common';
import { colors, fontFamilies } from '@theme';
import { RootStackParamList } from '@navigation/types';
import { SCREEN_NAMES } from '@constants/screenNames';
import { QUERY_KEYS } from '@constants/queryKeys';
import { placeService, reviewService, tripService, authService, favoriteService } from '@services';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import { faHeart as faHeartSolid } from '@fortawesome/free-solid-svg-icons';
import { faHeart as faHeartRegular } from '@fortawesome/free-regular-svg-icons';
import { useAuthStore } from '@store/useAuthStore';
import type { Place, PlaceItemType, Review, Trip, User } from '@appTypes';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Giới hạn độ dài bình luận theo BE (POST /api/reviews)
const MAX_REVIEW_LENGTH = 2000;

// Tên và icon theo loại địa điểm
const PLACE_TYPE_LABELS: Record<PlaceItemType, string> = {
  Attraction: 'Điểm tham quan',
  Hotel: 'Khách sạn',
  Restaurant: 'Nhà hàng',
  Cafe: 'Quán cafe',
};

const PLACE_TYPE_ICONS: Record<PlaceItemType, AppIconName> = {
  Attraction: 'compass',
  Hotel: 'hotel',
  Restaurant: 'utensils',
  Cafe: 'cafe',
};

export const PlaceDetailScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const route = useRoute<RouteProp<RootStackParamList, 'PlaceDetailScreen'>>();
  const insets = useSafeAreaInsets();
  const { user: currentUser, updateUser } = useAuthStore();

  const { placeId, placeType, initialPlace } = route.params;

  // State dữ liệu
  const [place, setPlace] = useState<Place | null>(initialPlace || null);
  const [reviews, setReviews] = useState<Review[]>([]);
  // Lỗi khi tải đánh giá (mất mạng) -> hiện thông báo + nút Thử lại
  const [reviewsError, setReviewsError] = useState<boolean>(false);
  const [userProfile, setUserProfile] = useState<User | null>(currentUser);
  const [isLoading, setIsLoading] = useState<boolean>(!initialPlace);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Yêu thích: favoriteId = _id bản ghi favorite (null = chưa lưu)
  const [favoriteId, setFavoriteId] = useState<string | null>(null);
  const [isTogglingFavorite, setIsTogglingFavorite] = useState<boolean>(false);

  // Gallery & UI states
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number>(0);
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState<boolean>(false);
  const [isPhotoViewerVisible, setIsPhotoViewerVisible] = useState<boolean>(false);

  // Add to plan modal state
  const [isPlanModalVisible, setIsPlanModalVisible] = useState<boolean>(false);
  const [myTrips, setMyTrips] = useState<Trip[]>([]);
  const [isLoadingTrips, setIsLoadingTrips] = useState<boolean>(false);
  const [tripsError, setTripsError] = useState<boolean>(false);
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [planNote, setPlanNote] = useState<string>('');
  const [isAddingToPlan, setIsAddingToPlan] = useState<boolean>(false);

  // Write review modal state
  const [isReviewModalVisible, setIsReviewModalVisible] = useState<boolean>(false);
  // 0 = chưa chọn sao, người dùng phải tự chọn từ 1 đến 5
  const [reviewRating, setReviewRating] = useState<number>(0);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);

  // Danh sách hình ảnh: chỉ dùng ảnh thật của địa điểm (không có thì là mảng rỗng)
  const images = place?.images || [];

  // Tải chi tiết địa điểm từ API GET /api/places/:type/:id
  const loadPlaceDetail = useCallback(async () => {
    try {
      const typeLower = placeType.toLowerCase();
      const detail = await placeService.getPlaceById(typeLower, placeId);
      if (detail) {
        setPlace(detail);
      }
    } catch (error) {
      console.warn('Lỗi khi tải chi tiết địa điểm:', error);
    }
  }, [placeId, placeType]);

  // Tải danh sách đánh giá từ API GET /api/reviews/:itemType/:itemId
  const loadReviews = useCallback(async () => {
    try {
      const res = await reviewService.getPlaceReviews(placeType, placeId);
      setReviews(res.reviews || []);
      setReviewsError(false);
    } catch {
      // Lỗi mạng: báo lỗi thay vì giả là "chưa có đánh giá"
      setReviewsError(true);
    }
  }, [placeId, placeType]);

  // Tải thông tin người dùng & avatar từ API GET /api/auth/profile
  const loadUserProfile = useCallback(async () => {
    try {
      const profile = await authService.getProfile();
      if (profile) {
        setUserProfile(profile);
        updateUser(profile);
      }
    } catch {
      // Giữ thông tin từ store nếu offline hoặc lỗi mạng
    }
  }, [updateUser]);

  // Kiểm tra địa điểm này đã được lưu yêu thích chưa (GET /api/favorites)
  const checkFavorite = useCallback(async () => {
    try {
      const favorites = await favoriteService.getFavorites();
      const found = favorites.find((fav) => {
        const favPlaceId = typeof fav.itemId === 'string' ? fav.itemId : fav.itemId?._id;
        return favPlaceId === placeId;
      });
      setFavoriteId(found ? found._id : null);
    } catch {
      // Lỗi mạng: giữ trạng thái tim hiện tại
    }
  }, [placeId]);

  // Khởi tạo dữ liệu
  const initData = useCallback(async () => {
    setIsLoading(true);
    await Promise.all([loadPlaceDetail(), loadReviews(), loadUserProfile(), checkFavorite()]);
    setIsLoading(false);
  }, [loadPlaceDetail, loadReviews, loadUserProfile, checkFavorite]);

  useEffect(() => {
    initData();
  }, [initData]);

  // Bấm nút tim: đã lưu thì bỏ lưu, chưa lưu thì lưu
  const handleToggleFavorite = async () => {
    if (isTogglingFavorite) return;
    setIsTogglingFavorite(true);

    if (favoriteId) {
      const success = await favoriteService.removeFavorite(favoriteId);
      if (success) {
        setFavoriteId(null);
      } else {
        Alert.alert('Lỗi', 'Không thể bỏ lưu địa điểm, vui lòng thử lại.');
      }
    } else {
      const newFavoriteId = await favoriteService.addFavorite(placeType, placeId);
      if (newFavoriteId) {
        setFavoriteId(newFavoriteId);
      } else {
        Alert.alert('Lỗi', 'Không thể lưu địa điểm, vui lòng thử lại.');
      }
    }

    setIsTogglingFavorite(false);
  };

  // Pull to refresh
  const onRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([loadPlaceDetail(), loadReviews(), loadUserProfile(), checkFavorite()]);
    setIsRefreshing(false);
  };

  /**
   * Tính điểm đánh giá sao:
   * Ưu tiên tính từ danh sách reviews (API GET /api/reviews/:itemType/:itemId),
   * nếu không có thì dùng place.rating, không có nữa thì trả về null (chưa có đánh giá)
   */
  const calculatedRating = useMemo(() => {
    if (reviews.length > 0) {
      const sum = reviews.reduce((acc, r) => acc + (r.rating || 0), 0);
      return (sum / reviews.length).toFixed(1);
    }
    if (place?.rating && place.rating > 0) {
      return place.rating.toFixed(1);
    }
    return null;
  }, [reviews, place?.rating]);

  // Tổng số lượng đánh giá
  const totalReviewsCount = useMemo(() => {
    if (reviews.length > 0) return reviews.length;
    return place?.numReviews || 0;
  }, [reviews.length, place?.numReviews]);

  // Định dạng hiển thị giá theo loại địa điểm (kiểm tra kiểu number để giữ đúng giá 0 và tránh lỗi null)
  const formattedPrice = useMemo(() => {
    if (!place) return '';
    if (placeType === 'Hotel' && typeof place.pricePerNight === 'number') {
      return place.pricePerNight === 0
        ? 'Miễn phí'
        : `${place.pricePerNight.toLocaleString('vi-VN')} đ/đêm`;
    }
    if (placeType === 'Attraction' && typeof place.admissionFee === 'number') {
      return place.admissionFee === 0
        ? 'Miễn phí'
        : `${place.admissionFee.toLocaleString('vi-VN')} đ/vé`;
    }
    if ((placeType === 'Restaurant' || placeType === 'Cafe') && typeof place.price === 'number') {
      return place.price === 0
        ? 'Miễn phí'
        : `~${place.price.toLocaleString('vi-VN')} đ`;
    }
    return 'Chưa có giá tham khảo';
  }, [place, placeType]);

  // Tên thành phố (placeService đã tách city populate thành city ID + cityName)
  const cityName = place?.cityName || '';

  // Chuyển sang tab Lịch trình: ScheduleTab nằm trong MainTabNavigator (navigator con),
  // React Navigation 7 không tự navigate vào navigator con theo tên nên phải chỉ rõ navigator cha.
  const goToScheduleTab = () => {
    navigation.navigate(SCREEN_NAMES.MAIN_TAB, { screen: SCREEN_NAMES.SCHEDULE_TAB });
  };

  // Thông tin thêm theo loại (chỉ hiện khi API có): hạng sao khách sạn / loại ẩm thực
  let extraHighlight = '';
  if (placeType === 'Hotel' && place?.stars) {
    extraHighlight = `${place.stars} sao`;
  } else if (placeType === 'Restaurant' && place?.cuisineType) {
    extraHighlight = place.cuisineType;
  }

  // Đánh giá của chính mình (nếu đã viết) — mỗi người chỉ được đánh giá 1 lần
  const myId = userProfile?._id || currentUser?._id;
  const myReview = reviews.find(
    (rev) => Boolean(myId) && typeof rev.user === 'object' && rev.user?._id === myId,
  );

  // Mở Google Maps: ưu tiên tọa độ, không có thì tìm theo địa chỉ
  const hasCoordinates = Boolean(place?.coordinates?.lat && place?.coordinates?.lng);
  const mapAddress = [place?.address, cityName].filter(Boolean).join(', ');
  const handleOpenMap = () => {
    const query = hasCoordinates
      ? `${place?.coordinates?.lat},${place?.coordinates?.lng}`
      : encodeURIComponent(mapAddress);
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`).catch(() => {
      Alert.alert('Lỗi', 'Không mở được bản đồ trên thiết bị này.');
    });
  };

  // Mở modal Add to Plan
  const handleOpenPlanModal = async () => {
    setIsPlanModalVisible(true);
    setIsLoadingTrips(true);
    try {
      const tripsData = await tripService.getMyTrips();
      const combined = [...tripsData.upcoming, ...tripsData.ongoing];
      setMyTrips(combined);
      setTripsError(false);
      if (combined.length > 0) {
        setSelectedTrip(combined[0]);
        setSelectedDay(1);
      }
    } catch {
      // Lỗi mạng: báo lỗi thay vì giả là "chưa có chuyến đi"
      setTripsError(true);
    } finally {
      setIsLoadingTrips(false);
    }
  };

  // Xác nhận thêm địa điểm vào lịch trình
  const handleConfirmAddToPlan = async () => {
    if (!selectedTrip) {
      Alert.alert('Thông báo', 'Vui lòng chọn chuyến đi để thêm địa điểm.');
      return;
    }

    setIsAddingToPlan(true);
    try {
      await tripService.addPlaceToSchedule(selectedTrip._id, {
        day: selectedDay,
        placeType,
        placeId,
        note: planNote.trim() || undefined,
      });

      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.USER_TRIPS] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.TRIP_DETAIL(selectedTrip._id)] });

      setIsPlanModalVisible(false);
      setPlanNote('');
      Alert.alert(
        'Thành công 🎉',
        `Đã thêm "${place?.name}" vào Ngày ${selectedDay} của chuyến đi "${selectedTrip.title}".`,
        [
          {
            text: 'Đóng',
            style: 'cancel',
          },
          {
            text: 'Xem lịch trình',
            onPress: goToScheduleTab,
          },
        ]
      );
    } catch (error: any) {
      Alert.alert('Lỗi', error?.message || 'Không thể thêm địa điểm vào lịch trình.');
    } finally {
      setIsAddingToPlan(false);
    }
  };

  // Gửi đánh giá mới
  const handleSubmitReview = async () => {
    if (reviewRating < 1 || reviewRating > 5) {
      Alert.alert('Thông báo', 'Vui lòng chọn số sao (1–5).');
      return;
    }
    const trimmedComment = reviewComment.trim();
    if (!trimmedComment) {
      Alert.alert('Thông báo', 'Vui lòng nhập nội dung đánh giá của bạn.');
      return;
    }
    if (trimmedComment.length > MAX_REVIEW_LENGTH) {
      Alert.alert(
        'Thông báo',
        `Nội dung đánh giá không được vượt quá ${MAX_REVIEW_LENGTH} ký tự.`,
      );
      return;
    }

    setIsSubmittingReview(true);
    try {
      await reviewService.createReview({
        itemType: placeType,
        itemId: placeId,
        rating: reviewRating,
        comment: trimmedComment,
      });

      setIsReviewModalVisible(false);
      setReviewComment('');
      setReviewRating(0);
      Alert.alert('Thành công', 'Cảm ơn bạn đã gửi đánh giá!');
      await loadReviews();
      await loadPlaceDetail();
    } catch (error: any) {
      Alert.alert('Lỗi', error?.message || 'Không thể gửi đánh giá.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  // Xóa đánh giá của chính mình
  const handleDeleteReview = (reviewId: string) => {
    Alert.alert('Xác nhận', 'Bạn có chắc chắn muốn xóa đánh giá này không?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          const success = await reviewService.deleteReview(reviewId);
          if (success) {
            await loadReviews();
            await loadPlaceDetail();
          } else {
            Alert.alert('Lỗi', 'Không thể xóa đánh giá này.');
          }
        },
      },
    ]);
  };

  if (isLoading && !place) {
    return (
      <View style={[styles.loadingContainer, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={colors.primary.main} />
        <AppText variant="body" color="sub" style={styles.loadingText}>
          Đang tải thông tin địa điểm...
        </AppText>
      </View>
    );
  }

  // Tải xong mà vẫn không có dữ liệu địa điểm (lỗi mạng / địa điểm không tồn tại)
  if (!place) {
    return (
      <View style={[styles.loadingContainer, { paddingTop: insets.top }]}>
        <AppText variant="bodyMedium" color="main">
          Không tải được thông tin địa điểm
        </AppText>
        <AppText variant="caption" color="sub" style={styles.loadingText}>
          Vui lòng kiểm tra kết nối mạng và thử lại.
        </AppText>
        <AppButton
          title="Thử lại"
          variant="primary"
          size="sm"
          fullWidth={false}
          onPress={initData}
          style={styles.retryButton}
        />
        <AppButton
          title="Quay lại"
          variant="ghost"
          size="sm"
          fullWidth={false}
          onPress={() => navigation.goBack()}
          style={styles.retryButton}
        />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />

      {/* 1. Top Navigation Bar (Header) */}
      <View style={[styles.headerBar, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity
          style={styles.backButton}
          activeOpacity={0.7}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <AppIcon name="chevronLeft" size={18} color="#0F172A" />
        </TouchableOpacity>

        <AppText variant="h3" color="main" style={styles.headerTitle}>
          Chi tiết
        </AppText>

        <View style={styles.headerRightPlaceholder} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 90 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={[colors.primary.main]}
            tintColor={colors.primary.main}
          />
        }
      >
        {/* 2. Hero Cover Image with Rounded Corners */}
        <View style={styles.heroContainer}>
          {/* Địa điểm chưa có ảnh / ảnh lỗi: hiện ảnh tạm (không dùng ảnh mẫu) */}
          <PlaceImage
            uri={images[selectedPhotoIndex] || images[0]}
            style={styles.heroImage}
            iconSize={56}
          />

          {/* Nút yêu thích (trái tim) */}
          <TouchableOpacity
            style={styles.favoriteButton}
            activeOpacity={0.8}
            onPress={handleToggleFavorite}
            disabled={isTogglingFavorite}
          >
            {isTogglingFavorite ? (
              <ActivityIndicator size="small" color="#EF4444" />
            ) : (
              <FontAwesomeIcon
                icon={favoriteId ? faHeartSolid : faHeartRegular}
                size={18}
                color={favoriteId ? '#EF4444' : '#0F172A'}
              />
            )}
          </TouchableOpacity>
        </View>

        {/* 3. Thông tin nổi bật: chỉ hiện dữ liệu thật từ API */}
        <View style={styles.highlightsRow}>
          {/* Loại địa điểm */}
          <View style={styles.highlightItem}>
            <AppIcon name={PLACE_TYPE_ICONS[placeType]} size={16} color="#0F172A" />
            <AppText variant="captionBold" color="main" style={styles.highlightLabel}>
              {PLACE_TYPE_LABELS[placeType]}
            </AppText>
          </View>

          {/* Hạng sao khách sạn / loại ẩm thực (nếu có) */}
          {extraHighlight ? (
            <View style={styles.highlightItem}>
              <AppIcon
                name={placeType === 'Hotel' ? 'hotel' : 'utensils'}
                size={16}
                color="#0F172A"
              />
              <AppText
                variant="captionBold"
                color="main"
                style={styles.highlightLabel}
                numberOfLines={1}
              >
                {extraHighlight}
              </AppText>
            </View>
          ) : null}

          {/* Điểm đánh giá (nếu có) */}
          {calculatedRating ? (
            <View style={styles.highlightItem}>
              <AppIcon name="star" size={16} color="#FBBF24" />
              <AppText variant="captionBold" color="main" style={styles.highlightLabel}>
                {calculatedRating}
              </AppText>
            </View>
          ) : null}
        </View>

        {/* 4. Title & Price Row */}
        <View style={styles.titlePriceRow}>
          <AppText variant="h2" color="main" style={styles.placeName}>
            {place?.name || 'Chi tiết địa điểm'}
          </AppText>

          <AppText variant="h3" color="main" style={styles.priceText}>
            {formattedPrice}
          </AppText>
        </View>

        {/* 5. Location Row */}
        <View style={styles.locationRow}>
          <AppIcon name="location" size={15} color="#0284C7" />
          <AppText variant="body" color="sub" style={styles.locationText}>
            {place?.address}
            {cityName ? `, ${cityName}` : ''}
          </AppText>
        </View>

        {/* 6. Description Section with Read more toggle */}
        <View style={styles.sectionContainer}>
          <AppText variant="h3" color="main" style={styles.sectionTitle}>
            Mô tả
          </AppText>

          <AppText
            variant="body"
            color="sub"
            style={styles.descriptionText}
            numberOfLines={isDescriptionExpanded ? undefined : 3}
          >
            {place?.description || 'Chưa có thông tin mô tả chi tiết cho địa điểm này.'}
          </AppText>

          {Boolean(place?.description && place.description.length > 120) && (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setIsDescriptionExpanded((p) => !p)}
              style={styles.readMoreButton}
            >
              <AppText variant="bodyMedium" color="primary" style={styles.readMoreText}>
                {isDescriptionExpanded ? 'Thu gọn' : 'Xem thêm'}
              </AppText>
            </TouchableOpacity>
          )}
        </View>

        {/* 7. Vị trí: mở Google Maps (chỉ hiện khi có tọa độ hoặc địa chỉ) */}
        {hasCoordinates || mapAddress ? (
          <View style={styles.sectionContainer}>
            <AppText variant="h3" color="main" style={styles.sectionTitle}>
              Vị trí
            </AppText>
            {mapAddress ? (
              <AppText variant="body" color="sub" style={styles.mapAddressText}>
                {mapAddress}
              </AppText>
            ) : null}
            <TouchableOpacity
              style={styles.mapButton}
              activeOpacity={0.8}
              onPress={handleOpenMap}
            >
              <AppIcon name="location" size={14} color={colors.primary.main} />
              <AppText variant="bodyBold" color="primary">
                Mở bản đồ
              </AppText>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* 8. Photos Section (chỉ hiện khi địa điểm có ảnh) */}
        {images.length > 0 ? (
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeaderRow}>
              <AppText variant="h3" color="main" style={styles.sectionTitle}>
                Hình ảnh
              </AppText>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setIsPhotoViewerVisible(true)}
              >
                <AppText variant="bodyMedium" color="primary" style={styles.seeAllText}>
                  Xem tất cả ({images.length})
                </AppText>
              </TouchableOpacity>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.photosScroll}
            >
              {images.map((imgUri, index) => {
                const isSelected = index === selectedPhotoIndex;
                return (
                  <TouchableOpacity
                    key={`thumb-${index}`}
                    activeOpacity={0.8}
                    onPress={() => setSelectedPhotoIndex(index)}
                    style={[
                      styles.thumbnailContainer,
                      isSelected && styles.thumbnailSelected,
                    ]}
                  >
                    <PlaceImage uri={imgUri} style={styles.thumbnailImage} iconSize={20} />
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        ) : null}

        {/* 8. Reviews Section from Backend API */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.reviewsTitleGroup}>
              <AppText variant="h3" color="main" style={styles.sectionTitle}>
                Đánh giá
              </AppText>
              <AppText variant="body" color="sub" style={styles.reviewsSubtitle}>
                {calculatedRating
                  ? `⭐ ${calculatedRating} (${totalReviewsCount} đánh giá)`
                  : 'Chưa có đánh giá'}
              </AppText>
            </View>

            {/* Mỗi người chỉ được đánh giá 1 lần: đã đánh giá thì ẩn nút viết.
                Đang lỗi tải đánh giá thì cũng ẩn (chưa biết người dùng đã đánh giá hay chưa) */}
            {!myReview && !reviewsError && (
              <TouchableOpacity
                activeOpacity={0.7}
                style={styles.writeReviewButton}
                onPress={() => setIsReviewModalVisible(true)}
              >
                <AppText variant="bodyBold" color="primary">
                  + Viết đánh giá
                </AppText>
              </TouchableOpacity>
            )}
          </View>

          {myReview && (
            <AppText variant="caption" color="sub" style={styles.alreadyReviewedText}>
              Bạn đã đánh giá địa điểm này. Hãy xóa đánh giá cũ nếu muốn viết lại.
            </AppText>
          )}

          {reviewsError ? (
            <View style={styles.emptyReviewsCard}>
              <AppText variant="bodyMedium" color="main">
                Không tải được đánh giá
              </AppText>
              <AppText variant="caption" color="sub" style={styles.emptyReviewsText}>
                Vui lòng kiểm tra kết nối mạng và thử lại.
              </AppText>
              <AppButton
                title="Thử lại"
                variant="secondary"
                size="sm"
                fullWidth={false}
                onPress={loadReviews}
                style={styles.retryButton}
              />
            </View>
          ) : reviews.length === 0 ? (
            <TouchableOpacity
              activeOpacity={0.7}
              style={styles.emptyReviewsCard}
              onPress={() => setIsReviewModalVisible(true)}
            >
              <AppIcon name="starRegular" size={28} color="#94A3B8" />
              <AppText variant="body" color="muted" style={styles.emptyReviewsText}>
                Chưa có đánh giá nào. Hãy là người đầu tiên trải nghiệm và để lại nhận xét!
              </AppText>
            </TouchableOpacity>
          ) : (
            reviews.map((rev) => {
              const isMine =
                Boolean(myId) &&
                typeof rev.user === 'object' &&
                rev.user?._id === myId;

              // Lấy avatar: nếu là đánh giá của chính mình thì lấy avatar mới nhất từ API /auth/profile
              const avatarUri = isMine
                ? (userProfile?.avatar || rev.user?.avatar)
                : rev.user?.avatar;
              // Tên người viết (dùng cho dòng tên và chữ cái đầu của avatar)
              const reviewerName = isMine
                ? (userProfile?.name || rev.user?.name || 'Bạn')
                : (rev.user?.name || 'Du khách');

              return (
                <View key={rev._id} style={styles.reviewCard}>
                  <View style={styles.reviewHeader}>
                    <AvatarImage uri={avatarUri} name={reviewerName} style={styles.reviewAvatar} />
                    <View style={styles.reviewUserInfo}>
                      <AppText variant="bodyBold" color="main">
                        {reviewerName}
                      </AppText>
                      <AppText variant="caption" color="muted">
                        {new Date(rev.createdAt).toLocaleDateString('vi-VN')}
                      </AppText>
                    </View>

                    {/* Star Rating Badge */}
                    <View style={styles.reviewStarsRow}>
                      {[1, 2, 3, 4, 5].map((starIdx) => (
                        <AppIcon
                          key={starIdx}
                          name={starIdx <= rev.rating ? 'star' : 'starRegular'}
                          size={12}
                          color="#FBBF24"
                        />
                      ))}
                    </View>

                    {isMine && (
                      <TouchableOpacity
                        onPress={() => handleDeleteReview(rev._id)}
                        style={styles.deleteReviewBtn}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <AppIcon name="close" size={14} color="#EF4444" />
                      </TouchableOpacity>
                    )}
                  </View>

                  <AppText variant="body" color="main" style={styles.reviewComment}>
                    {rev.comment}
                  </AppText>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* 9. Bottom CTA Button ("Add to plan") */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <AppButton
          title="Thêm vào lịch trình"
          variant="primary"
          size="lg"
          fullWidth
          onPress={handleOpenPlanModal}
          style={styles.addToPlanButton}
        />
      </View>

      {/* ================= MODAL 1: ADD TO PLAN ================= */}
      <Modal
        visible={isPlanModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsPlanModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.modalHeader}>
              <AppText variant="h3" color="main">
                Thêm vào lịch trình chuyến đi
              </AppText>
              <TouchableOpacity
                onPress={() => setIsPlanModalVisible(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <AppIcon name="close" size={18} color="#64748B" />
              </TouchableOpacity>
            </View>

            {isLoadingTrips ? (
              <View style={styles.modalLoading}>
                <ActivityIndicator size="small" color={colors.primary.main} />
                <AppText variant="body" color="sub" style={{ marginTop: 8 }}>
                  Đang tải danh sách chuyến đi...
                </AppText>
              </View>
            ) : tripsError ? (
              <View style={styles.modalEmptyTrips}>
                <AppText variant="bodyMedium" color="main">
                  Không tải được danh sách chuyến đi
                </AppText>
                <AppText variant="caption" color="sub" style={styles.emptyTripsSub}>
                  Vui lòng kiểm tra kết nối mạng và thử lại.
                </AppText>
                <AppButton
                  title="Thử lại"
                  variant="secondary"
                  size="sm"
                  fullWidth={false}
                  onPress={handleOpenPlanModal}
                  style={styles.retryButton}
                />
              </View>
            ) : myTrips.length === 0 ? (
              <View style={styles.modalEmptyTrips}>
                <AppIcon name="schedule" size={36} color="#94A3B8" />
                <AppText variant="bodyMedium" color="main" style={{ marginTop: 12 }}>
                  Bạn chưa có chuyến đi nào
                </AppText>
                <AppText variant="caption" color="sub" style={styles.emptyTripsSub}>
                  Hãy tạo một chuyến đi mới để bắt đầu thêm địa điểm vào lịch trình!
                </AppText>
                <AppButton
                  title="Khám phá Lịch trình"
                  variant="secondary"
                  size="sm"
                  onPress={() => {
                    setIsPlanModalVisible(false);
                    goToScheduleTab();
                  }}
                  style={{ marginTop: 16 }}
                />
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                <AppText variant="captionBold" color="sub" style={styles.modalSectionLabel}>
                  1. CHỌN CHUYẾN ĐI
                </AppText>

                {myTrips.map((trip) => {
                  const isSelected = selectedTrip?._id === trip._id;
                  return (
                    <TouchableOpacity
                      key={trip._id}
                      style={[styles.tripItem, isSelected && styles.tripItemSelected]}
                      onPress={() => {
                        setSelectedTrip(trip);
                        setSelectedDay(1);
                      }}
                      activeOpacity={0.7}
                    >
                      <View style={styles.tripItemRadio}>
                        {isSelected && <View style={styles.tripItemRadioInner} />}
                      </View>
                      <View style={styles.tripItemInfo}>
                        <AppText variant="bodyBold" color="main">
                          {trip.title}
                        </AppText>
                        <AppText variant="caption" color="muted">
                          {new Date(trip.startDate).toLocaleDateString('vi-VN')} -{' '}
                          {new Date(trip.endDate).toLocaleDateString('vi-VN')}
                        </AppText>
                      </View>
                    </TouchableOpacity>
                  );
                })}

                {selectedTrip && (
                  <>
                    <AppText
                      variant="captionBold"
                      color="sub"
                      style={[styles.modalSectionLabel, { marginTop: 16 }]}
                    >
                      2. CHỌN NGÀY TRONG LỊCH TRÌNH
                    </AppText>

                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.daySelectorRow}
                    >
                      {(selectedTrip.schedule || [{ day: 1 }]).map((sch) => {
                        const isDaySelected = selectedDay === sch.day;
                        return (
                          <TouchableOpacity
                            key={`day-${sch.day}`}
                            style={[styles.dayChip, isDaySelected && styles.dayChipActive]}
                            onPress={() => setSelectedDay(sch.day)}
                          >
                            <AppText
                              variant="bodyBold"
                              color={isDaySelected ? 'white' : 'main'}
                            >
                              Ngày {sch.day}
                            </AppText>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>

                    <AppText
                      variant="captionBold"
                      color="sub"
                      style={[styles.modalSectionLabel, { marginTop: 16 }]}
                    >
                      3. GHI CHÚ (TÙY CHỌN)
                    </AppText>

                    <AppTextInput
                      placeholder="Ví dụ: Tham quan buổi sáng, ăn tối, check-in..."
                      value={planNote}
                      onChangeText={setPlanNote}
                      containerStyle={{ marginTop: 6 }}
                    />

                    <AppButton
                      title="Xác nhận thêm vào lịch trình"
                      variant="primary"
                      size="md"
                      isLoading={isAddingToPlan}
                      onPress={handleConfirmAddToPlan}
                      style={{ marginTop: 20 }}
                    />
                  </>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* ================= MODAL 2: WRITE REVIEW ================= */}
      <Modal
        visible={isReviewModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsReviewModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.modalHeader}>
              <AppText variant="h3" color="main">
                Viết đánh giá địa điểm
              </AppText>
              <TouchableOpacity
                onPress={() => setIsReviewModalVisible(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <AppIcon name="close" size={18} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Thông tin tài khoản người dùng từ /auth/profile */}
            <View style={styles.reviewerInfoCard}>
              <AvatarImage
                uri={userProfile?.avatar}
                name={userProfile?.name}
                style={styles.reviewerAvatar}
              />
              <View style={styles.reviewerTextGroup}>
                <AppText variant="bodyBold" color="main">
                  {userProfile?.name || 'Tài khoản của bạn'}
                </AppText>
                <AppText variant="caption" color="muted">
                  {userProfile?.email || 'Đánh giá được chia sẻ công khai'}
                </AppText>
              </View>
            </View>

            <AppText variant="captionBold" color="sub" style={styles.modalSectionLabel}>
              CHỌN MỨC ĐỘ HÀI LÒNG
            </AppText>

            <View style={styles.starPickerRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={`rate-star-${star}`}
                  onPress={() => setReviewRating(star)}
                  style={styles.starPickerButton}
                  activeOpacity={0.7}
                >
                  <AppIcon
                    name={star <= reviewRating ? 'star' : 'starRegular'}
                    size={32}
                    color="#FBBF24"
                  />
                </TouchableOpacity>
              ))}
            </View>
            {reviewRating === 0 && (
              <AppText variant="caption" color="muted" style={styles.starHintText}>
                Chạm vào ngôi sao để chấm điểm
              </AppText>
            )}

            <AppText
              variant="captionBold"
              color="sub"
              style={[styles.modalSectionLabel, { marginTop: 16 }]}
            >
              NỘI DUNG NHẬN XÉT
            </AppText>

            <AppTextInput
              placeholder="Chia sẻ trải nghiệm thực tế, dịch vụ, cảnh quan, món ăn..."
              value={reviewComment}
              onChangeText={setReviewComment}
              multiline
              numberOfLines={4}
              maxLength={MAX_REVIEW_LENGTH}
              helperText={`${reviewComment.length}/${MAX_REVIEW_LENGTH} ký tự`}
              containerStyle={{ marginTop: 6 }}
              style={{ minHeight: 90, textAlignVertical: 'top' }}
            />

            <AppButton
              title="Gửi đánh giá"
              variant="primary"
              size="md"
              isLoading={isSubmittingReview}
              onPress={handleSubmitReview}
              style={{ marginTop: 20 }}
            />
          </View>
        </View>
      </Modal>

      {/* ================= MODAL 3: PHOTO VIEWER ================= */}
      <Modal
        visible={isPhotoViewerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsPhotoViewerVisible(false)}
      >
        <View style={styles.photoViewerOverlay}>
          <View style={[styles.photoViewerHeader, { paddingTop: insets.top + 8 }]}>
            <AppText variant="h3" color="white">
              Ảnh địa điểm ({images.length})
            </AppText>
            <TouchableOpacity
              onPress={() => setIsPhotoViewerVisible(false)}
              style={styles.photoViewerClose}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <AppIcon name="close" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <FlatList
            data={images}
            keyExtractor={(_, i) => `gallery-${i}`}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            renderItem={({ item }) => (
              <View style={styles.photoViewerSlide}>
                <PlaceImage
                  uri={item}
                  style={styles.photoViewerImage}
                  resizeMode="contain"
                  iconSize={64}
                />
              </View>
            )}
          />
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
  },

  // 1. Header Bar
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 10,
    backgroundColor: '#FFFFFF',
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: fontFamilies.heading.bold,
    fontSize: 18,
  },
  headerRightPlaceholder: {
    width: 36,
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },

  // 2. Hero Image
  heroContainer: {
    width: '100%',
    height: 310,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: colors.background.subtle,
  },
  retryButton: {
    marginTop: 12,
    alignSelf: 'center',
  },
  mapAddressText: {
    marginTop: 4,
    lineHeight: 20,
  },
  mapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.primary.border,
    backgroundColor: colors.primary.soft,
  },
  alreadyReviewedText: {
    marginTop: 4,
    marginBottom: 12,
    fontStyle: 'italic',
  },
  starHintText: {
    textAlign: 'center',
    marginTop: 6,
  },
  favoriteButton: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },

  // 3. Highlights Bar
  highlightsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingHorizontal: 4,
  },
  highlightItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  highlightLabel: {
    marginLeft: 6,
    fontSize: 13,
  },

  // 4. Title & Price Row
  titlePriceRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  placeName: {
    flex: 1,
    fontFamily: fontFamilies.heading.bold,
    fontSize: 22,
    lineHeight: 28,
    marginRight: 12,
  },
  priceText: {
    fontFamily: fontFamilies.heading.bold,
    fontSize: 20,
    color: '#0F172A',
  },

  // 5. Location Row
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  locationText: {
    marginLeft: 6,
    fontSize: 14,
    flex: 1,
  },

  // 6. Section Container
  sectionContainer: {
    marginTop: 22,
  },
  sectionTitle: {
    fontFamily: fontFamilies.heading.bold,
    fontSize: 18,
    color: '#0F172A',
  },
  descriptionText: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 22,
    color: '#64748B',
  },
  readMoreButton: {
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  readMoreText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0284C7',
  },

  // 7. Photos Section
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  seeAllText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#0284C7',
  },
  photosScroll: {
    paddingVertical: 12,
    gap: 12,
  },
  thumbnailContainer: {
    width: 82,
    height: 82,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: colors.background.subtle,
  },
  thumbnailSelected: {
    borderWidth: 2.5,
    borderColor: '#0284C7',
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },

  // 8. Reviews Section
  reviewsTitleGroup: {
    flex: 1,
  },
  reviewsSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  writeReviewButton: {
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  emptyReviewsCard: {
    marginTop: 12,
    padding: 20,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyReviewsText: {
    textAlign: 'center',
    marginTop: 8,
    fontSize: 13,
    lineHeight: 18,
  },
  reviewCard: {
    marginTop: 12,
    padding: 14,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reviewAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.background.subtle,
  },
  reviewUserInfo: {
    marginLeft: 10,
    flex: 1,
  },
  reviewStarsRow: {
    flexDirection: 'row',
    gap: 2,
  },
  deleteReviewBtn: {
    marginLeft: 10,
    padding: 4,
  },
  reviewComment: {
    marginTop: 10,
    fontSize: 13.5,
    lineHeight: 19,
    color: '#334155',
  },

  // 9. Bottom CTA Bar
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  addToPlanButton: {
    borderRadius: 30, // Smooth pill shape
    backgroundColor: '#0284C7', // Ocean Sky Blue
    height: 52,
  },

  // Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    marginBottom: 16,
  },
  modalLoading: {
    padding: 30,
    alignItems: 'center',
  },
  modalEmptyTrips: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyTripsSub: {
    textAlign: 'center',
    marginTop: 6,
    paddingHorizontal: 20,
  },
  modalSectionLabel: {
    fontSize: 12,
    marginBottom: 8,
  },
  tripItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 8,
  },
  tripItemSelected: {
    borderColor: '#0284C7',
    backgroundColor: '#F0F9FF',
  },
  tripItemRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#0284C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  tripItemRadioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#0284C7',
  },
  tripItemInfo: {
    flex: 1,
  },
  daySelectorRow: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 6,
  },
  dayChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
  },
  dayChipActive: {
    backgroundColor: '#0284C7',
  },

  // Star Picker
  reviewerInfoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  reviewerAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.background.subtle,
  },
  reviewerTextGroup: {
    marginLeft: 12,
    flex: 1,
  },
  starPickerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  starPickerButton: {
    padding: 4,
  },

  // Photo Viewer
  photoViewerOverlay: {
    flex: 1,
    backgroundColor: '#000000',
  },
  photoViewerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  photoViewerClose: {
    padding: 6,
  },
  photoViewerSlide: {
    width: SCREEN_WIDTH,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoViewerImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH * 1.2,
  },
});
