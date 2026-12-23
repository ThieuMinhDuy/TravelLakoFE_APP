import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  BackHandler,
  RefreshControl,
  ScrollView,
  Image,
} from 'react-native';
import {
  useNavigation,
  useRoute,
  usePreventRemove,
  type RouteProp,
} from '@react-navigation/native';
import { launchImageLibrary } from 'react-native-image-picker';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import { faPen } from '@fortawesome/free-solid-svg-icons';
import { faCalendar, faClock } from '@fortawesome/free-regular-svg-icons';
import {
  ScreenWrapper,
  AppText,
  AppIcon,
  AppTextInput,
  AppButton,
  EmptyState,
} from '@components/common';
import { colors, fontFamilies, shadows } from '@theme';
import { SCREEN_NAMES } from '@constants/screenNames';
import type { RootStackParamList } from '@navigation/types';
import { diaryService } from '@services/diary.service';
import { uploadService, validateImage } from '@services/upload.service';
import type { DiaryContent, DiaryTripDetail, Place, PlaceItemType } from '@appTypes';
import { DiaryPhotoGrid } from './components/DiaryPhotoGrid';
import { DiaryItinerary } from './components/DiaryItinerary';
import { DiaryPhotoViewer } from './components/DiaryPhotoViewer';
import { DiaryCoverImage } from './components/DiaryCoverImage';
import {
  DIARY_MAX_PHOTOS,
  formatDateRange,
  getCityName,
  getTripDays,
  isDiaryDirty,
  isTripEnded,
  normalizeDiary,
} from './diaryHelpers';

const EMPTY_DIARY: DiaryContent = { notes: '', photos: [] };

/** Ghi chú dài hơn ngưỡng này thì thu gọn và hiện "Xem thêm" */
const STORY_COLLAPSE_CHARS = 280;
const STORY_COLLAPSE_LINES = 6;

/**
 * Màn nhật ký của một chuyến đi, gồm 2 chế độ:
 * - Xem: ảnh bìa, câu chuyện, ảnh kỷ niệm, lịch trình gợi nhớ
 * - Sửa: ghi chú + tối đa 10 ảnh (ảnh đầu là ảnh bìa), lưu / khôi phục / xóa
 */
export const TripDiaryScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<RootStackParamList, 'TripDiaryScreen'>>();
  const { tripId, startEditing } = route.params;

  const [trip, setTrip] = useState<DiaryTripDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState(Boolean(startEditing));
  const [isStoryExpanded, setIsStoryExpanded] = useState(false);

  // Nhật ký đã lưu trên server và bản nháp đang chỉnh sửa
  const [saved, setSaved] = useState<DiaryContent>(EMPTY_DIARY);
  const [draft, setDraft] = useState<DiaryContent>(EMPTY_DIARY);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const isDirty = isDiaryDirty(draft, saved);
  const isUploading = uploadingCount > 0;
  const hasSavedContent = Boolean(saved.notes.trim()) || saved.photos.length > 0;
  const hasAnyContent = hasSavedContent || Boolean(draft.notes.trim()) || draft.photos.length > 0;

  // ---------------------------------------------------------------------------
  // Tải dữ liệu
  // ---------------------------------------------------------------------------
  const loadTrip = useCallback(async () => {
    try {
      const detail = await diaryService.getDiaryTripDetail(tripId);
      const diary = normalizeDiary(detail.diary);
      setTrip(detail);
      setSaved(diary);
      setDraft(diary);
      setErrorMessage(null);
    } catch (error: any) {
      setErrorMessage(
        error?.message || 'Chuyến đi không tồn tại hoặc bạn không có quyền truy cập.',
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [tripId]);

  useEffect(() => {
    loadTrip();
  }, [loadTrip]);

  const onRefresh = () => {
    // Không tải lại khi đang có thay đổi chưa lưu để tránh mất nội dung
    if (isDirty || isUploading) {
      Alert.alert('Chưa lưu thay đổi', 'Hãy lưu hoặc khôi phục nhật ký trước khi tải lại.');
      return;
    }
    setIsRefreshing(true);
    loadTrip();
  };

  // ---------------------------------------------------------------------------
  // Chặn rời màn khi chưa lưu (nút back header + nút back cứng Android)
  // ---------------------------------------------------------------------------
  usePreventRemove(isDirty || isUploading, ({ data }) => {
    Alert.alert(
      'Rời trang khi chưa lưu?',
      isUploading
        ? 'Ảnh vẫn đang được tải lên. Nếu rời trang lúc này, các thay đổi mới sẽ bị mất.'
        : 'Bạn đang có nội dung nhật ký chưa lưu. Nếu rời trang lúc này, các thay đổi mới sẽ bị mất.',
      [
        { text: 'Ở lại viết tiếp', style: 'cancel' },
        {
          text: 'Rời trang',
          style: 'destructive',
          onPress: () => navigation.dispatch(data.action),
        },
      ],
    );
  });

  // ---------------------------------------------------------------------------
  // Chuyển chế độ Xem / Sửa
  // ---------------------------------------------------------------------------
  const startEdit = () => {
    setDraft(saved);
    setIsEditing(true);
  };

  const cancelEdit = () => {
    if (isUploading) {
      Alert.alert('Đang tải ảnh lên', 'Vui lòng đợi ảnh tải xong trước khi hủy chỉnh sửa.');
      return;
    }
    if (!isDirty) {
      setIsEditing(false);
      return;
    }
    Alert.alert('Bỏ thay đổi?', 'Các thay đổi chưa lưu trong nhật ký sẽ bị mất.', [
      { text: 'Tiếp tục sửa', style: 'cancel' },
      {
        text: 'Bỏ thay đổi',
        style: 'destructive',
        onPress: () => {
          setDraft(saved);
          setIsEditing(false);
        },
      },
    ]);
  };

  /**
   * Nút quay lại:
   * - Đang sửa nhật ký đã có nội dung → quay về chế độ Xem (hỏi nếu có thay đổi)
   * - Còn lại → rời màn (usePreventRemove sẽ hỏi nếu chưa lưu)
   */
  const backReturnsToView = isEditing && hasSavedContent;
  const handleBack = () => {
    if (backReturnsToView) {
      cancelEdit();
    } else {
      navigation.goBack();
    }
  };

  // Nút back cứng Android cũng quay về chế độ Xem khi đang sửa
  const cancelEditRef = useRef(cancelEdit);
  cancelEditRef.current = cancelEdit;
  useEffect(() => {
    if (!backReturnsToView) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      cancelEditRef.current();
      return true;
    });
    return () => subscription.remove();
  }, [backReturnsToView]);

  // ---------------------------------------------------------------------------
  // Ảnh kỷ niệm
  // ---------------------------------------------------------------------------
  const handleAddPhotos = async () => {
    const remaining = DIARY_MAX_PHOTOS - draft.photos.length - uploadingCount;
    if (remaining <= 0) {
      Alert.alert('Đã đủ ảnh', `Mỗi nhật ký chỉ lưu tối đa ${DIARY_MAX_PHOTOS} ảnh.`);
      return;
    }

    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: remaining,
      maxWidth: 1600,
      maxHeight: 1600,
      quality: 0.8,
    });

    if (result.didCancel) return;
    if (result.errorCode) {
      Alert.alert('Không mở được thư viện ảnh', result.errorMessage || 'Vui lòng thử lại.');
      return;
    }

    const assets = (result.assets || []).slice(0, remaining);
    const invalidMessages: string[] = [];
    const validAssets = assets.filter((asset) => {
      const error = validateImage(asset);
      if (error) invalidMessages.push(error);
      return !error;
    });

    let failedCount = 0;
    const uploadErrors: string[] = [];
    if (validAssets.length > 0) {
      setUploadingCount((c) => c + validAssets.length);
      // Upload lần lượt để giữ đúng thứ tự ảnh đã chọn
      for (const asset of validAssets) {
        try {
          const url = await uploadService.uploadImage(asset);
          setDraft((prev) => ({
            ...prev,
            photos: [...prev.photos, url].slice(0, DIARY_MAX_PHOTOS),
          }));
        } catch (error: any) {
          failedCount += 1;
          if (error?.message) {
            uploadErrors.push(error.message);
          }
        } finally {
          setUploadingCount((c) => Math.max(0, c - 1));
        }
      }
    }

    if (invalidMessages.length > 0 || failedCount > 0) {
      const uniqueUploadErrors = Array.from(new Set(uploadErrors));
      const lines = [
        ...Array.from(new Set(invalidMessages)),
        ...(uniqueUploadErrors.length > 0
          ? uniqueUploadErrors
          : failedCount > 0
            ? [`${failedCount} ảnh tải lên thất bại, vui lòng thử lại.`]
            : []),
      ];
      Alert.alert('Một số ảnh chưa được thêm', lines.join('\n'));
    }
  };

  const handleRemovePhoto = (index: number) => {
    setDraft((prev) => ({ ...prev, photos: prev.photos.filter((_, i) => i !== index) }));
  };

  const handleSetCover = (index: number) => {
    setDraft((prev) => {
      const photos = [...prev.photos];
      const [picked] = photos.splice(index, 1);
      return { ...prev, photos: [picked, ...photos] };
    });
  };

  // ---------------------------------------------------------------------------
  // Lưu / khôi phục / xóa
  // ---------------------------------------------------------------------------
  const saveDiary = async (data: DiaryContent, successMessage: string) => {
    setIsSaving(true);
    try {
      const updated = await diaryService.updateDiary(tripId, data);
      const normalized = normalizeDiary(updated);
      setSaved(normalized);
      setDraft(normalized);
      setTrip((prev) => (prev ? { ...prev, diary: normalized } : prev));
      setIsEditing(false);
      setIsStoryExpanded(false);
      Alert.alert('Thành công', successMessage);
    } catch (error: any) {
      Alert.alert('Không thể lưu nhật ký', error?.message || 'Vui lòng thử lại sau.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = () => {
    if (!isDirty || isUploading || isSaving) return;
    saveDiary(draft, 'Đã lưu nhật ký chuyến đi.');
  };

  const handleClear = () => {
    Alert.alert(
      'Xóa nội dung nhật ký',
      'Toàn bộ cảm nhận và ảnh kỷ niệm trong nhật ký của chuyến đi này sẽ bị xóa trắng. Bạn có chắc muốn tiếp tục?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa nhật ký',
          style: 'destructive',
          onPress: () => {
            if (hasSavedContent) {
              saveDiary(EMPTY_DIARY, 'Đã xóa nội dung nhật ký.');
            } else {
              setDraft(EMPTY_DIARY);
            }
          },
        },
      ],
    );
  };

  const handlePlacePress = (place: Place, placeType: PlaceItemType) => {
    navigation.navigate(SCREEN_NAMES.PLACE_DETAIL, {
      placeId: place._id,
      placeType,
      initialPlace: { ...place, itemType: placeType },
    });
  };

  const statusLabel = useMemo(() => {
    if (isUploading) {
      return { text: 'Đang tải ảnh lên...', bg: styles.statusInfoBg, fg: styles.statusInfoText };
    }
    if (isDirty) {
      return { text: 'Chưa lưu thay đổi', bg: styles.statusDirtyBg, fg: styles.statusDirtyText };
    }
    if (hasSavedContent) {
      return { text: 'Đã lưu', bg: styles.statusSavedBg, fg: styles.statusSavedText };
    }
    return { text: 'Chưa có nội dung', bg: styles.statusEmptyBg, fg: styles.statusEmptyText };
  }, [isUploading, isDirty, hasSavedContent]);

  // ---------------------------------------------------------------------------
  // Header
  // ---------------------------------------------------------------------------
  const header = (
    <View style={styles.header}>
      <TouchableOpacity
        style={styles.headerSide}
        activeOpacity={0.7}
        onPress={handleBack}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <AppIcon name="chevronLeft" size={18} color="#0F172A" />
      </TouchableOpacity>

      <AppText style={styles.headerTitle}>{isEditing ? 'Chỉnh sửa nhật ký' : 'Nhật ký'}</AppText>

      <View style={[styles.headerSide, styles.headerRight]}>
        {trip && !isEditing && (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={startEdit}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityLabel="Chỉnh sửa nhật ký"
          >
            <FontAwesomeIcon icon={faPen} size={16} color="#0F172A" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  // ---------------------------------------------------------------------------
  // Loading / lỗi
  // ---------------------------------------------------------------------------
  if (isLoading || !trip) {
    return (
      <ScreenWrapper
        noPadding
        backgroundColor="#FFFFFF"
        safeAreaEdges={['top', 'bottom']}
        header={header}
      >
        {isLoading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={colors.primary.main} />
            <AppText style={styles.loadingText}>Đang tải nhật ký...</AppText>
          </View>
        ) : (
          <EmptyState
            title="Không tải được nhật ký chuyến đi"
            description={errorMessage || 'Chuyến đi không tồn tại hoặc bạn không có quyền truy cập.'}
            actionTitle="Thử lại"
            onAction={() => {
              setIsLoading(true);
              loadTrip();
            }}
            style={styles.centerBox}
          />
        )}
      </ScreenWrapper>
    );
  }

  const ended = isTripEnded(trip);
  const cityName = getCityName(trip);
  const days = getTripDays(trip);
  const viewerPhotos = isEditing ? draft.photos : saved.photos;

  const storyIsLong =
    saved.notes.length > STORY_COLLAPSE_CHARS ||
    saved.notes.split('\n').length > STORY_COLLAPSE_LINES;

  // ---------------------------------------------------------------------------
  // Chế độ XEM
  // ---------------------------------------------------------------------------
  const renderViewMode = () => (
    <>
      {/* Ảnh bìa */}
      <TouchableOpacity
        activeOpacity={saved.photos.length > 0 ? 0.9 : 1}
        disabled={saved.photos.length === 0}
        onPress={() => setViewerIndex(0)}
      >
        <DiaryCoverImage
          uri={saved.photos[0]}
          style={styles.cover}
          iconSize={34}
          emptyLabel="Chưa có ảnh bìa"
        />
        <View style={styles.coverPill}>
          <AppText style={styles.coverPillText}>{days} ngày</AppText>
        </View>
      </TouchableOpacity>

      {/* Hàng meta */}
      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <FontAwesomeIcon icon={faCalendar} size={13} color="#475569" />
          <AppText style={styles.metaText}>{formatDateRange(trip)}</AppText>
        </View>
        <View style={styles.metaItem}>
          <FontAwesomeIcon icon={faClock} size={13} color="#475569" />
          <AppText style={styles.metaText}>{ended ? 'Đã đi' : 'Chưa kết thúc'}</AppText>
        </View>
      </View>

      {/* Tiêu đề + địa điểm */}
      <AppText style={styles.tripTitle}>{trip.title}</AppText>
      {cityName ? (
        <View style={styles.locationRow}>
          <AppIcon name="location" size={13} color={colors.primary.light} />
          <AppText style={styles.locationText}>{cityName}</AppText>
        </View>
      ) : null}

      {!hasSavedContent ? (
        /* Chưa có nhật ký: mời viết */
        <View style={styles.inviteCard}>
          <AppText style={styles.inviteEmoji}>📝</AppText>
          <AppText style={styles.inviteTitle}>Chuyến đi này chưa có nhật ký</AppText>
          <AppText style={styles.inviteText}>
            {ended
              ? 'Hãy ghi lại cảm xúc và lưu tối đa 10 bức ảnh đáng nhớ nhất của chuyến đi.'
              : 'Chuyến đi chưa kết thúc — bạn vẫn có thể ghi chú trước các trải nghiệm.'}
          </AppText>
          <AppButton
            title="Bắt đầu viết"
            variant="primary"
            fullWidth={false}
            onPress={startEdit}
            style={styles.inviteButton}
          />
        </View>
      ) : (
        <>
          {/* Câu chuyện */}
          <AppText style={styles.sectionTitleBlue}>Câu chuyện của tôi</AppText>
          {saved.notes.trim() ? (
            <>
              <AppText
                style={styles.storyText}
                numberOfLines={storyIsLong && !isStoryExpanded ? STORY_COLLAPSE_LINES : undefined}
              >
                {saved.notes}
              </AppText>
              {storyIsLong && (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setIsStoryExpanded((v) => !v)}
                >
                  <AppText style={styles.readMore}>
                    {isStoryExpanded ? 'Thu gọn' : 'Xem thêm'}
                  </AppText>
                </TouchableOpacity>
              )}
            </>
          ) : (
            <TouchableOpacity activeOpacity={0.7} onPress={startEdit}>
              <AppText style={styles.mutedText}>
                Chưa có ghi chép. <AppText style={styles.readMore}>Viết ngay</AppText>
              </AppText>
            </TouchableOpacity>
          )}

          {/* Ảnh kỷ niệm */}
          <View style={styles.sectionHeaderRow}>
            <AppText style={styles.sectionTitle}>Ảnh kỷ niệm</AppText>
            {saved.photos.length > 0 && (
              <TouchableOpacity activeOpacity={0.7} onPress={() => setViewerIndex(0)}>
                <AppText style={styles.seeAllText}>Xem tất cả ({saved.photos.length})</AppText>
              </TouchableOpacity>
            )}
          </View>
          {saved.photos.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.photoStrip}
            >
              {saved.photos.map((url, index) => (
                <TouchableOpacity
                  key={`${url}-${index}`}
                  activeOpacity={0.85}
                  onPress={() => setViewerIndex(index)}
                >
                  <Image source={{ uri: url }} style={styles.photoThumb} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : (
            <TouchableOpacity activeOpacity={0.7} onPress={startEdit}>
              <AppText style={styles.mutedText}>
                Chưa có ảnh kỷ niệm. <AppText style={styles.readMore}>Thêm ảnh</AppText>
              </AppText>
            </TouchableOpacity>
          )}
        </>
      )}
    </>
  );

  // ---------------------------------------------------------------------------
  // Chế độ SỬA
  // ---------------------------------------------------------------------------
  const renderEditMode = () => (
    <>
      <View style={styles.editTripInfo}>
        <AppText style={styles.editTripTitle} numberOfLines={2}>
          {trip.title}
        </AppText>
        <AppText style={styles.editTripMeta}>
          {cityName ? `${cityName} · ` : ''}
          {formatDateRange(trip)} · {days} ngày
        </AppText>
      </View>

      <View style={styles.editorCard}>
        <View style={styles.editorHeader}>
          <AppText style={styles.editorTitle}>Ghi chép & Hình ảnh</AppText>
          <View style={[styles.statusBadge, statusLabel.bg]}>
            <AppText style={[styles.statusText, statusLabel.fg]}>{statusLabel.text}</AppText>
          </View>
        </View>

        <AppTextInput
          label="Câu chuyện của tôi"
          placeholder="Chia sẻ những khoảnh khắc đáng nhớ, quán ăn tâm đắc, người dân địa phương hoặc kinh nghiệm cho lần sau..."
          value={draft.notes}
          onChangeText={(text) => setDraft((prev) => ({ ...prev, notes: text }))}
          multiline
          editable={!isSaving}
          helperText={`${draft.notes.trim().length} ký tự`}
          inputContainerStyle={styles.notesInputContainer}
          style={styles.notesInput}
        />

        <DiaryPhotoGrid
          photos={draft.photos}
          max={DIARY_MAX_PHOTOS}
          uploadingCount={uploadingCount}
          disabled={isSaving}
          onAddPress={handleAddPhotos}
          onOpenPhoto={setViewerIndex}
          onRemovePhoto={handleRemovePhoto}
          onSetCover={handleSetCover}
        />

        {hasAnyContent && (
          <TouchableOpacity
            style={styles.clearButton}
            activeOpacity={0.7}
            disabled={isSaving || isUploading}
            onPress={handleClear}
          >
            <AppIcon name="close" size={12} color={colors.status.error} />
            <AppText style={styles.clearText}>Xóa nhật ký</AppText>
          </TouchableOpacity>
        )}
      </View>
    </>
  );

  const footer = isEditing ? (
    <View style={styles.footerRow}>
      {isDirty && (
        <AppButton
          title="Khôi phục"
          variant="ghost"
          fullWidth={false}
          disabled={isSaving || isUploading}
          onPress={() => setDraft(saved)}
          style={styles.resetButton}
        />
      )}
      <AppButton
        title="Lưu nhật ký"
        variant="primary"
        size="lg"
        fullWidth={false}
        isLoading={isSaving}
        disabled={!isDirty || isUploading}
        onPress={handleSave}
        style={styles.saveButton}
      />
    </View>
  ) : undefined;

  return (
    <ScreenWrapper
      scrollable
      noPadding
      backgroundColor="#FFFFFF"
      safeAreaEdges={['top', 'bottom']}
      header={header}
      footer={footer}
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
      {isEditing ? renderEditMode() : renderViewMode()}

      {/* Lịch trình gợi nhớ */}
      <View style={styles.itinerarySpacing}>
        <DiaryItinerary trip={trip} onPlacePress={handlePlacePress} />
      </View>

      <DiaryPhotoViewer
        photos={viewerPhotos}
        initialIndex={viewerIndex}
        title={trip.title}
        onClose={() => setViewerIndex(null)}
      />
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  // Header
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
  headerRight: {
    alignItems: 'flex-end',
  },
  headerTitle: {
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
  // ---------------- Chế độ xem ----------------
  cover: {
    width: '100%',
    height: 240,
    borderRadius: 26,
  },
  coverPill: {
    position: 'absolute',
    top: 14,
    left: 14,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
  },
  coverPillText: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 12,
    color: colors.primary.main,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 16,
    marginTop: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontFamily: fontFamilies.sfProText.medium,
    fontSize: 13,
    color: '#475569',
  },
  tripTitle: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 26,
    lineHeight: 32,
    color: '#0F172A',
    marginTop: 12,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  locationText: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 14,
    color: '#475569',
  },
  sectionTitleBlue: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 18,
    color: colors.primary.main,
    marginTop: 22,
    marginBottom: 8,
  },
  storyText: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 15,
    lineHeight: 23,
    color: '#1E293B',
  },
  readMore: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 14,
    color: colors.primary.main,
    marginTop: 4,
  },
  mutedText: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 14,
    color: colors.text.muted,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 18,
    color: '#0F172A',
  },
  seeAllText: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 13,
    color: colors.primary.main,
  },
  photoStrip: {
    gap: 10,
  },
  photoThumb: {
    width: 96,
    height: 96,
    borderRadius: 16,
    backgroundColor: '#DCE7F7',
  },
  inviteCard: {
    alignItems: 'center',
    marginTop: 22,
    padding: 20,
    borderRadius: 22,
    backgroundColor: colors.primary.soft,
    borderWidth: 1,
    borderColor: colors.primary.border,
  },
  inviteEmoji: {
    fontSize: 30,
    marginBottom: 6,
  },
  inviteTitle: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 16,
    color: '#0F172A',
    textAlign: 'center',
  },
  inviteText: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 13,
    lineHeight: 19,
    color: '#475569',
    textAlign: 'center',
    marginTop: 4,
  },
  inviteButton: {
    marginTop: 14,
    alignSelf: 'center',
    paddingHorizontal: 28,
    borderRadius: 22,
  },
  itinerarySpacing: {
    marginTop: 26,
  },
  // ---------------- Chế độ sửa ----------------
  editTripInfo: {
    marginBottom: 14,
  },
  editTripTitle: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 20,
    lineHeight: 26,
    color: '#0F172A',
  },
  editTripMeta: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
  },
  editorCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EEF2F7',
    ...shadows.sm,
  },
  editorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  editorTitle: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 16,
    color: '#0F172A',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 11,
  },
  statusInfoBg: {
    backgroundColor: colors.status.infoBg,
  },
  statusInfoText: {
    color: colors.status.info,
  },
  statusDirtyBg: {
    backgroundColor: colors.sand.light,
  },
  statusDirtyText: {
    color: colors.sand.dark,
  },
  statusSavedBg: {
    backgroundColor: colors.nature.light,
  },
  statusSavedText: {
    color: colors.nature.dark,
  },
  statusEmptyBg: {
    backgroundColor: '#F1F5F9',
  },
  statusEmptyText: {
    color: '#64748B',
  },
  notesInputContainer: {
    borderWidth: 0,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 14,
  },
  notesInput: {
    minHeight: 160,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.status.errorBg,
    backgroundColor: '#FFF5F5',
  },
  clearText: {
    fontFamily: fontFamilies.sfProText.medium,
    fontSize: 13,
    color: colors.status.error,
  },
  // Footer
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  resetButton: {
    paddingHorizontal: 14,
  },
  saveButton: {
    flex: 1,
    alignSelf: 'auto',
    borderRadius: 24,
  },
});
