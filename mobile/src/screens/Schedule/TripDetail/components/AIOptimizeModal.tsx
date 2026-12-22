import React, { useState } from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import {
  faXmark,
  faWandMagicSparkles,
  faRoute,
  faLightbulb,
  faCheck,
  faListOl,
  faCircle,
} from '@fortawesome/free-solid-svg-icons';
import { AppText, AppButton, AppBadge, AppTextInput } from '@components/common';
import { colors, spacing, radius, shadows } from '@theme';
import { aiService } from '@services';
import type { Trip, AIOptimizePreviewResponse, AISuggestDay } from '@appTypes';

export interface AIOptimizeModalProps {
  visible: boolean;
  tripId: string;
  trip?: Trip | null; // Trip chi tiết đang mở, để tra tên địa điểm cho bản preview
  onClose: () => void;
  onSuccess: () => void;
}

export const AIOptimizeModal: React.FC<AIOptimizeModalProps> = ({
  visible,
  tripId,
  trip,
  onClose,
  onSuccess,
}) => {
  const [notes, setNotes] = useState('');
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [previewData, setPreviewData] = useState<AIOptimizePreviewResponse | null>(null);

  // Bước 1: gọi AI lấy bản xem trước thứ tự mới (chưa lưu DB)
  const handlePreview = async () => {
    // BE chỉ gửi những ngày có từ 3 địa điểm trở lên cho Gemini (2 địa điểm trở xuống
    // không cần tối ưu); nếu không có ngày nào như vậy thì BE trả trip nguyên trạng
    // — chặn trước cho đỡ gọi API.
    const hasOptimizableDay = trip?.schedule?.some((d) => (d.places?.length ?? 0) > 2);
    if (!hasOptimizableDay) {
      Alert.alert(
        'Không thể tối ưu',
        'Lịch trình hiện tại không có ngày nào có từ 3 địa điểm để sắp xếp lại.',
      );
      return;
    }

    try {
      setIsOptimizing(true);
      const result = await aiService.previewOptimizeTrip(tripId, {
        notes: notes.trim() || undefined,
      });

      if (!result?.schedule?.length) {
        Alert.alert('Không thể tối ưu', 'Không nhận được bản xem trước từ AI.');
        return;
      }

      setPreviewData(result);
    } catch (err: any) {
      Alert.alert(
        'Lỗi tối ưu hóa',
        err?.message || 'Không thể tối ưu lộ trình lúc này. Vui lòng thử lại sau.',
      );
    } finally {
      setIsOptimizing(false);
    }
  };

  // Bước 2: xác nhận lưu thứ tự đã xem trước vào DB
  // Gửi kèm optimizedSchedule (kết quả preview) để backend không phải gọi AI lần nữa
  const handleConfirmSave = async () => {
    if (!previewData) return;

    try {
      setIsSaving(true);
      await aiService.optimizeTrip(tripId, {
        preview: false,
        optimizedSchedule: previewData.schedule as any,
      });

      Alert.alert(
        'Tối ưu thành công! 🎉',
        'Gemini AI đã sắp xếp lại thứ tự các địa điểm tối ưu nhất cho hành trình của bạn.',
        [
          {
            text: 'Tuyệt vời',
            onPress: () => {
              setNotes('');
              setPreviewData(null);
              onClose();
              onSuccess();
            },
          },
        ],
      );
    } catch (err: any) {
      Alert.alert(
        'Lỗi lưu lộ trình',
        err?.message || 'Không thể lưu lộ trình tối ưu. Vui lòng thử lại sau.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    setNotes('');
    setPreviewData(null);
    onClose();
  };

  // Quay lại bước nhập ghi chú từ màn preview
  const handleBackToForm = () => {
    setPreviewData(null);
  };

  // Tra tên địa điểm từ trip chi tiết (placeId trong preview chỉ là chuỗi ID)
  const getPlaceName = (day: AISuggestDay, place: { placeId: unknown; note?: string }, idx: number) => {
    const rawId = typeof place.placeId === 'object' && place.placeId !== null
      ? (place.placeId as any)?._id
      : place.placeId;

    const daySchedule = trip?.schedule?.find((d) => d.day === day.day);
    const original = daySchedule?.places?.find((p) => {
      const origId = typeof p.placeId === 'object' && p.placeId !== null
        ? (p.placeId as any)?._id
        : p.placeId;
      return origId === rawId;
    });

    const populated = original?.placeId;
    if (populated && typeof populated === 'object' && 'name' in populated) {
      return (populated as any).name as string;
    }
    return place.note || `Địa điểm ${idx + 1}`;
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <View style={styles.sheetContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <View style={styles.headerIcon}>
                <FontAwesomeIcon
                  icon={faWandMagicSparkles}
                  size={16}
                  color={colors.primary.main}
                />
              </View>
              <AppText variant="h3" color="main">
                {previewData ? 'Xem Trước Lộ Trình Tối Ưu' : 'Tối Ưu Lộ Trình Bằng AI'}
              </AppText>
            </View>

            <TouchableOpacity
              onPress={handleClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.closeBtn}
            >
              <FontAwesomeIcon icon={faXmark} size={18} color={colors.text.muted} />
            </TouchableOpacity>
          </View>

          {/* Bước 1: Form nhập yêu cầu tối ưu */}
          {!previewData ? (
            <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
              {/* Giới thiệu tính năng */}
              <View style={styles.introCard}>
                <FontAwesomeIcon
                  icon={faRoute}
                  size={24}
                  color={colors.primary.main}
                  style={styles.introIcon}
                />
                <View style={styles.introTextWrap}>
                  <AppText variant="bodyBold" color="main">
                    Tự động tối ưu thứ tự di chuyển
                  </AppText>
                  <AppText variant="caption" color="sub" style={styles.introDesc}>
                    AI sẽ dựa vào tọa độ GPS thực tế của các địa điểm để sắp xếp thứ tự ngắn nhất, tránh đi vòng và tiết kiệm thời gian.
                  </AppText>
                </View>
              </View>

              {/* Ô nhập ghi chú tùy chọn */}
              <View style={styles.tipRow}>
                <FontAwesomeIcon
                  icon={faLightbulb}
                  size={13}
                  color={colors.sand.main}
                  style={styles.tipIcon}
                />
                <AppText variant="caption" color="sub">
                  Bạn có thể thêm yêu cầu đặc biệt (tùy chọn):
                </AppText>
              </View>

              <AppTextInput
                placeholder="VD: Hãy ghé quán cafe vào buổi sáng, xếp nhà hàng ăn tối cuối cùng..."
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={3}
                containerStyle={styles.notesInput}
              />

              <AppButton
                title="Xem Trước Thứ Tự Tối Ưu"
                onPress={handlePreview}
                variant="primary"
                size="md"
                isLoading={isOptimizing}
                leftIcon={
                  <FontAwesomeIcon
                    icon={faWandMagicSparkles}
                    size={15}
                    color={colors.text.inverse}
                  />
                }
                style={styles.submitBtn}
              />
            </ScrollView>
          ) : (
            /* Bước 2: Xem trước thứ tự mới rồi quyết định lưu */
            <>
              <ScrollView
                style={styles.body}
                contentContainerStyle={styles.previewContent}
                showsVerticalScrollIndicator={false}
              >
                <View style={styles.previewBadgeRow}>
                  <AppBadge label="Bản xem trước" variant="primary" size="sm" />
                  <AppText variant="caption" color="sub">
                    {previewData.schedule.length} ngày • chưa lưu vào chuyến đi
                  </AppText>
                </View>

                {previewData.schedule.map((day) => (
                  <View key={day.day} style={styles.dayBlock}>
                    <View style={styles.dayHeader}>
                      <FontAwesomeIcon icon={faListOl} size={13} color={colors.primary.main} />
                      <AppText variant="captionMedium" color="main">
                        Ngày {day.day}
                      </AppText>
                    </View>

                    {day.places?.map((place, idx) => (
                      <View key={idx} style={styles.placeRow}>
                        <View style={styles.placeOrderBadge}>
                          <AppText variant="tiny" color="primary">
                            {idx + 1}
                          </AppText>
                        </View>
                        <AppText variant="caption" color="main" style={styles.placeName}>
                          {getPlaceName(day, place, idx)}
                        </AppText>
                      </View>
                    ))}
                  </View>
                ))}

                <View style={styles.hintRow}>
                  <FontAwesomeIcon icon={faCircle} size={6} color={colors.text.muted} />
                  <AppText variant="tiny" color="muted" style={styles.hintText}>
                    Chưa hài lòng? Quay lại và thêm yêu cầu để AI sắp xếp lại.
                  </AppText>
                </View>
              </ScrollView>

              {/* Nút xác nhận lưu / quay lại */}
              <View style={styles.previewFooter}>
                <AppButton
                  title="Quay Lại"
                  onPress={handleBackToForm}
                  variant="outline"
                  size="sm"
                  disabled={isSaving}
                  style={styles.backBtn}
                />
                <AppButton
                  title="Xác Nhận Lưu"
                  onPress={handleConfirmSave}
                  variant="primary"
                  size="sm"
                  isLoading={isSaving}
                  leftIcon={
                    <FontAwesomeIcon icon={faCheck} size={13} color={colors.text.inverse} />
                  }
                  style={styles.confirmBtn}
                />
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: colors.background.app,
    borderTopLeftRadius: radius.round,
    borderTopRightRadius: radius.round,
    maxHeight: '85%',
    ...shadows.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.background.surface,
    borderTopLeftRadius: radius.round,
    borderTopRightRadius: radius.round,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.primary.soft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.xs,
  },
  closeBtn: {
    padding: spacing.xs,
  },
  body: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  introCard: {
    flexDirection: 'row',
    backgroundColor: colors.primary.soft,
    padding: spacing.md,
    borderRadius: radius.lg,
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  introIcon: {
    marginRight: spacing.sm,
    marginTop: 2,
  },
  introTextWrap: {
    flex: 1,
  },
  introDesc: {
    marginTop: spacing.xxs,
    lineHeight: 18,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  tipIcon: {
    marginRight: spacing.xs,
  },
  notesInput: {
    marginBottom: spacing.lg,
  },
  submitBtn: {
    marginTop: spacing.xs,
  },

  // Preview
  previewContent: {
    paddingBottom: spacing.md,
  },
  previewBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    marginBottom: spacing.sm,
  },
  dayBlock: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    padding: spacing.sm + 2,
    marginBottom: spacing.sm,
  },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.xs + 2,
  },
  placeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
  },
  placeOrderBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary.soft,
    borderWidth: 1,
    borderColor: colors.primary.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.xs + 2,
  },
  placeName: {
    flex: 1,
  },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
    gap: spacing.xs,
  },
  hintText: {
    flex: 1,
  },
  previewFooter: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    paddingBottom: spacing.xl,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    backgroundColor: colors.background.surface,
  },
  backBtn: {
    flex: 1,
  },
  confirmBtn: {
    flex: 2,
  },
});
