import React, { useState, useEffect } from 'react';
import {
  View,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  TextInput,
} from 'react-native';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import {
  faXmark,
  faCompass,
  faHotel,
  faUtensils,
  faMugSaucer,
  faCalendarDays,
  faCoins,
  faLocationDot,
  faCheck,
} from '@fortawesome/free-solid-svg-icons';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { AppText, AppButton, AppBadge, AppCard } from '@components/common';
import { colors, radius, spacing, shadows } from '@theme';
import { formatCurrency } from '@utils';
import type { AISuggestResponse, AISuggestPlace } from '@appTypes';
import { tripService } from '@services/trip.service';

interface PlanPreviewModalProps {
  visible: boolean;
  onClose: () => void;
  isLoading: boolean;
  planData: AISuggestResponse | null;
  sourceText?: string;
  onTripCreated?: () => void;
}

// Đổi Date sang chuỗi 'YYYY-MM-DD' theo giờ máy.
// Không dùng toISOString() vì nó đổi sang giờ UTC, ở Việt Nam (UTC+7)
// tạo chuyến trước 7h sáng sẽ bị lệch về ngày hôm trước.
const toLocalDateString = (date: Date): string => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const formatDisplayDate = (date: Date): string => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
};

const buildValidDate = (day: number, month: number, year: number): Date | null => {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const d = new Date(year, month - 1, day);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) {
    return null;
  }
  return d;
};

// Tự động bắt ngày bắt đầu từ nội dung chat (VD: 26/12, 26/12/2026, ngày 26 tháng 12, 2026-12-26)
const extractStartDate = (text?: string): Date | null => {
  if (!text) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  // Dạng YYYY-MM-DD
  const isoMatch = text.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (isoMatch) {
    const d = buildValidDate(Number(isoMatch[3]), Number(isoMatch[2]), Number(isoMatch[1]));
    if (d) return d;
  }

  // Dạng DD/MM/YYYY hoặc DD-MM-YYYY
  const dmyFullMatch = text.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/);
  if (dmyFullMatch) {
    const d = buildValidDate(
      Number(dmyFullMatch[1]),
      Number(dmyFullMatch[2]),
      Number(dmyFullMatch[3]),
    );
    if (d) return d;
  }

  // Dạng "ngày 26 tháng 12 (năm 2026)"
  const vnMatch = text.match(/ngày\s+(\d{1,2})\s+tháng\s+(\d{1,2})(?:\s+năm\s+(\d{4}))?/i);
  if (vnMatch) {
    const day = Number(vnMatch[1]);
    const month = Number(vnMatch[2]);
    const year = vnMatch[3] ? Number(vnMatch[3]) : now.getFullYear();
    const d = buildValidDate(day, month, year);
    if (d) {
      if (!vnMatch[3] && d < today) {
        return buildValidDate(day, month, year + 1);
      }
      return d;
    }
  }

  // Dạng ngắn DD/MM hoặc DD-MM (không có năm)
  const dmyShortMatch = text.match(/\b(\d{1,2})[/-](\d{1,2})\b/);
  if (dmyShortMatch) {
    const day = Number(dmyShortMatch[1]);
    const month = Number(dmyShortMatch[2]);
    const year = now.getFullYear();
    const d = buildValidDate(day, month, year);
    if (d) {
      if (d < today) {
        return buildValidDate(day, month, year + 1);
      }
      return d;
    }
  }

  return null;
};

// Parse chuỗi người dùng nhập DD/MM/YYYY
const parseDisplayDate = (input: string): Date | null => {
  const trimmed = input.trim();
  const match = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (!match) return null;
  return buildValidDate(Number(match[1]), Number(match[2]), Number(match[3]));
};

// Chọn icon theo loại địa điểm (khách sạn, nhà hàng, cafe, điểm tham quan)
const getPlaceTypeIcon = (type: string): IconDefinition => {
  switch (type?.toLowerCase()) {
    case 'hotel':
      return faHotel;
    case 'restaurant':
      return faUtensils;
    case 'cafe':
      return faMugSaucer;
    case 'attraction':
    default:
      return faCompass;
  }
};

// Chọn màu badge theo loại địa điểm
const getPlaceTypeBadgeVariant = (
  type: string,
): 'primary' | 'teal' | 'sand' | 'slate' => {
  switch (type?.toLowerCase()) {
    case 'hotel':
      return 'primary';
    case 'restaurant':
      return 'sand';
    case 'cafe':
      return 'slate';
    case 'attraction':
    default:
      return 'teal';
  }
};

export const PlanPreviewModal: React.FC<PlanPreviewModalProps> = ({
  visible,
  onClose,
  isLoading,
  planData,
  sourceText,
  onTripCreated,
}) => {
  // Đang gọi API tạo chuyến đi (hiện loading trên nút xác nhận)
  const [isCreatingTrip, setIsCreatingTrip] = useState(false);
  // Ngày bắt đầu (DD/MM/YYYY) - tự bắt từ đoạn chat hoặc để trống để hỏi lại người dùng
  const [startDateInput, setStartDateInput] = useState('');
  // Tra cứu tên địa điểm thực tế theo cityId (do POST /ai/suggest chỉ trả placeId)
  const [placeInfoMap, setPlaceInfoMap] = useState<
    Record<string, { name: string; address?: string }>
  >({});

  // Tự động điền ngày bắt đầu nếu tìm thấy trong nội dung chat
  useEffect(() => {
    if (!visible) return;
    const detected = extractStartDate(sourceText);
    setStartDateInput(detected ? formatDisplayDate(detected) : '');
  }, [visible, sourceText]);

  useEffect(() => {
    const cityId = planData?.city?._id;
    const schedule = planData?.schedule;
    if (!visible || !cityId || !schedule?.length) {
      setPlaceInfoMap({});
      return;
    }

    const types = Array.from(
      new Set(
        schedule
          .flatMap((d) => d.places || [])
          .map((p) => p.placeType)
          .filter(Boolean),
      ),
    );
    if (types.length === 0) return;

    let cancelled = false;
    Promise.all(
      types.map((type) =>
        tripService.getPlacesByType(type, cityId).catch(() => []),
      ),
    ).then((results) => {
      if (cancelled) return;
      const map: Record<string, { name: string; address?: string }> = {};
      results.forEach((list) => {
        list.forEach((p: any) => {
          if (p?._id && p?.name) {
            map[String(p._id)] = { name: p.name, address: p.address };
          }
        });
      });
      setPlaceInfoMap(map);
    });

    return () => {
      cancelled = true;
    };
  }, [visible, planData]);

  // Tạo chuyến đi thật từ lịch trình AI đã xem trước
  const handleCreateTrip = async () => {
    if (!planData) return;
    // Chặn khi AI không nhận diện được thành phố, tránh backend trả lỗi 404
    if (!planData.city?._id) {
      Alert.alert('Không thể tạo chuyến đi', 'Không xác định được thành phố của lịch trình này.');
      return;
    }

    // Không mặc định là hôm nay: bắt buộc phải có ngày bắt đầu hợp lệ
    const startDate = parseDisplayDate(startDateInput);
    if (!startDate) {
      Alert.alert(
        'Chưa có ngày bắt đầu',
        'Vui lòng nhập ngày bắt đầu chuyến đi theo định dạng DD/MM/YYYY (ví dụ: 26/12/2026).',
      );
      return;
    }

    try {
      setIsCreatingTrip(true);

      // Ngày kết thúc tính theo số ngày của lịch trình
      const totalDays = Math.max(planData.schedule?.length || 1, 1);
      const endDate = new Date(startDate);
      endDate.setDate(startDate.getDate() + totalDays - 1);

      // Gửi kèm schedule để backend tạo chuyến đi có sẵn các địa điểm theo từng ngày
      await tripService.createTrip({
        title: planData.suggestedTitle || 'Chuyến đi gợi ý từ AI',
        city: planData.city._id,
        startDate: toLocalDateString(startDate),
        endDate: toLocalDateString(endDate),
        budget: planData.estimatedTotalCost || 0, // Lấy chi phí ước tính của AI làm ngân sách
        schedule: planData.schedule as any,
      });

      // Báo thành công, bấm "Tuyệt vời" thì đóng modal và báo cho màn chat
      Alert.alert(
        'Tạo chuyến đi thành công!',
        'Lịch trình đã được lưu vào danh sách chuyến đi của bạn.',
        [
          {
            text: 'Tuyệt vời',
            onPress: () => {
              onClose();
              onTripCreated?.();
            },
          },
        ],
      );
    } catch (err: any) {
      Alert.alert('Không thể tạo chuyến đi', err?.message || 'Vui lòng thử lại sau.');
    } finally {
      setIsCreatingTrip(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheetContainer}>
          {/* Header */}
          <View style={styles.sheetHeader}>
            <View style={styles.headerTitleRow}>
              <View style={styles.headerIcon}>
                <FontAwesomeIcon
                  icon={faCompass}
                  size={18}
                  color={colors.primary.main}
                />
              </View>
              <AppText variant="h3" color="main" style={styles.headerTitle}>
                Xem trước lịch trình AI
              </AppText>
            </View>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <FontAwesomeIcon icon={faXmark} size={18} color={colors.text.sub} />
            </TouchableOpacity>
          </View>

          {/* Nội dung: đang tải -> có dữ liệu -> lỗi/không có dữ liệu */}
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.primary.main} />
              <AppText variant="body" color="main" style={styles.loadingTitle}>
                Đang bóc tách lịch trình...
              </AppText>
              <AppText variant="caption" color="sub" style={styles.loadingSubtitle}>
                AI đang nhận diện địa điểm và dự tính chi phí từ đoạn chat.
              </AppText>
            </View>
          ) : planData ? (
            <ScrollView
              style={styles.scrollArea}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              {/* Thẻ tổng quan: tên chuyến, thành phố, số ngày, chi phí ước tính */}
              <AppCard style={styles.summaryCard}>
                <AppText variant="h2" color="main" style={styles.tripTitle}>
                  {planData.suggestedTitle}
                </AppText>

                <View style={styles.metaRow}>
                  {planData.city?.name && (
                    <View style={styles.metaItem}>
                      <FontAwesomeIcon
                        icon={faLocationDot}
                        size={14}
                        color={colors.primary.main}
                      />
                      <AppText variant="bodyBold" color="primary" style={styles.metaText}>
                        {planData.city.name}
                      </AppText>
                    </View>
                  )}

                  <View style={styles.metaItem}>
                    <FontAwesomeIcon
                      icon={faCalendarDays}
                      size={14}
                      color={colors.text.sub}
                    />
                    <AppText variant="captionMedium" color="sub" style={styles.metaText}>
                      {planData.schedule?.length || 1} Ngày
                    </AppText>
                  </View>

                  <View style={styles.metaItem}>
                    <FontAwesomeIcon
                      icon={faCoins}
                      size={14}
                      color={colors.sand.main}
                    />
                    <AppText variant="captionMedium" color="sand" style={styles.metaText}>
                      {formatCurrency(planData.estimatedTotalCost || 0)}
                    </AppText>
                  </View>
                </View>

                {/* Ô ngày bắt đầu: tự điền nếu bắt được từ chat, nếu trống sẽ nhắc nhập */}
                <View style={styles.startDateBox}>
                  <AppText variant="captionMedium" color="main" style={styles.startDateLabel}>
                    Ngày bắt đầu (DD/MM/YYYY) *
                  </AppText>
                  <TextInput
                    value={startDateInput}
                    onChangeText={setStartDateInput}
                    placeholder="VD: 26/12/2026"
                    placeholderTextColor={colors.text.muted}
                    keyboardType="numbers-and-punctuation"
                    style={styles.startDateInput}
                  />
                  {!startDateInput.trim() && (
                    <AppText variant="tiny" style={styles.startDateHint}>
                      Chưa nhận diện được ngày đi từ đoạn chat. Bạn vui lòng nhập ngày bắt đầu trước khi lưu nhé.
                    </AppText>
                  )}
                </View>
              </AppCard>

              {/* Danh sách lịch trình theo từng ngày */}
              <AppText variant="h3" color="main" style={styles.scheduleHeading}>
                Chi tiết các ngày
              </AppText>

              {planData.schedule?.map((dayItem) => (
                <View key={dayItem.day} style={styles.dayBlock}>
                  <View style={styles.dayHeader}>
                    <AppBadge
                      label={`Ngày ${dayItem.day}`}
                      variant="primary"
                      size="sm"
                    />
                    <AppText variant="caption" color="sub" style={styles.dayPlaceCount}>
                      {dayItem.places?.length || 0} địa điểm
                    </AppText>
                  </View>

                  {dayItem.places?.map((place: AISuggestPlace, pIndex: number) => {
                    const icon = getPlaceTypeIcon(place.placeType);
                    const badgeVariant = getPlaceTypeBadgeVariant(place.placeType);

                    return (
                      <View key={pIndex} style={styles.placeItem}>
                        <View style={styles.placeIconCol}>
                          <View style={styles.placeIconCircle}>
                            <FontAwesomeIcon
                              icon={icon}
                              size={14}
                              color={colors.primary.main}
                            />
                          </View>
                          {/* Đường nối timeline, không vẽ ở địa điểm cuối cùng */}
                          {pIndex < (dayItem.places?.length || 0) - 1 && (
                            <View style={styles.placeTimelineLine} />
                          )}
                        </View>

                        <View style={styles.placeContentCol}>
                          <View style={styles.placeTypeRow}>
                            <AppBadge
                              label={place.placeType || 'Điểm đến'}
                              variant={badgeVariant}
                              size="sm"
                            />
                            {place.timeSlot && (
                              <AppText variant="tiny" color="muted" style={styles.timeSlot}>
                                {place.timeSlot}
                              </AppText>
                            )}
                          </View>

                          {/* Ưu tiên tên trả về, sau đó tra theo placeId từ danh sách địa điểm của thành phố */}
                          <AppText variant="bodyBold" color="main" style={styles.placeName}>
                            {place.name ||
                              placeInfoMap[String(place.placeId)]?.name ||
                              `Địa điểm #${(place.order ?? pIndex) + 1}`}
                          </AppText>

                          {(place.address || placeInfoMap[String(place.placeId)]?.address) && (
                            <AppText variant="tiny" color="muted" numberOfLines={1}>
                              {place.address || placeInfoMap[String(place.placeId)]?.address}
                            </AppText>
                          )}

                          {place.note && (
                            <AppText variant="caption" color="sub" style={styles.placeNote}>
                              {place.note}
                            </AppText>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.emptyContainer}>
              <AppText variant="body" color="sub">
                Không thể tải thông tin lịch trình.
              </AppText>
            </View>
          )}

          {/* Nút xác nhận tạo chuyến đi, chỉ hiện khi đã có dữ liệu */}
          {planData && !isLoading && (
            <View style={styles.sheetFooter}>
              <AppButton
                title="Xác nhận tạo chuyến đi"
                variant="primary"
                size="lg"
                onPress={handleCreateTrip}
                isLoading={isCreatingTrip}
              />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay.backdrop,
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: colors.background.app,
    borderTopLeftRadius: radius.round,
    borderTopRightRadius: radius.round,
    height: '75%',
    ...shadows.lg,
  },
  sheetHeader: {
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
    marginRight: spacing.xs + 2,
  },
  headerTitle: {
    fontWeight: '700',
  },
  closeBtn: {
    padding: spacing.xs,
  },
  loadingContainer: {
    padding: spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingTitle: {
    fontWeight: '700',
    marginTop: spacing.md,
  },
  loadingSubtitle: {
    marginTop: 4,
    textAlign: 'center',
  },
  emptyContainer: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
  },
  summaryCard: {
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  tripTitle: {
    marginBottom: spacing.sm,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    marginLeft: 6,
  },
  scheduleHeading: {
    marginBottom: spacing.sm,
  },
  dayBlock: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm + 2,
  },
  dayPlaceCount: {
    marginLeft: spacing.xs,
  },
  placeItem: {
    flexDirection: 'row',
    marginBottom: spacing.xs,
  },
  placeIconCol: {
    alignItems: 'center',
    width: 32,
    marginRight: spacing.xs + 2,
  },
  placeIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary.soft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.primary.border,
  },
  placeTimelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: colors.border.subtle,
    marginVertical: 2,
  },
  placeContentCol: {
    flex: 1,
    paddingBottom: spacing.sm,
  },
  placeTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  timeSlot: {
    marginLeft: spacing.xs,
  },
  placeName: {
    fontSize: 14,
  },
  placeNote: {
    marginTop: 2,
    lineHeight: 18,
  },
  sheetFooter: {
    padding: spacing.md,
    backgroundColor: colors.background.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  startDateBox: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  startDateLabel: {
    marginBottom: 4,
    fontWeight: '600',
  },
  startDateInput: {
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    fontSize: 14,
    color: colors.text.main,
    backgroundColor: colors.background.app,
  },
  startDateHint: {
    marginTop: 4,
    color: '#D97706',
  },
});

