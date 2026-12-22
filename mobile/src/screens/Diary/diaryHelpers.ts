import type { DiaryContent, DiaryTrip, DiaryTripDetail } from '@appTypes';
import { formatDate, normalizeText } from '@utils';

/** Số ảnh tối đa trong nhật ký mỗi chuyến đi (giống bản web) */
export const DIARY_MAX_PHOTOS = 10;

export type DiaryFilter = 'all' | 'unwritten' | 'written';

export const DIARY_FILTERS: { id: DiaryFilter; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'unwritten', label: 'Chưa viết' },
  { id: 'written', label: 'Đã viết' },
];

export interface DiaryStats {
  totalPastTrips: number;
  writtenCount: number;
  unwrittenCount: number;
  totalPhotos: number;
}

/** Chuẩn hóa nhật ký để form luôn có đủ dữ liệu, tránh undefined */
export const normalizeDiary = (diary?: Partial<DiaryContent> | null): DiaryContent => ({
  notes: diary?.notes ?? '',
  photos: Array.isArray(diary?.photos) ? [...diary!.photos!] : [],
});

/** Chuyến đi đã có nội dung nhật ký (ghi chú không rỗng hoặc có ít nhất 1 ảnh) */
export const hasDiaryContent = (trip: Pick<DiaryTrip, 'diary'>): boolean =>
  Boolean(trip.diary?.notes?.trim()) || (trip.diary?.photos?.length ?? 0) > 0;

export const getDiaryPhotoCount = (trip: Pick<DiaryTrip, 'diary'>): number =>
  trip.diary?.photos?.length ?? 0;

/** Tên thành phố (rỗng nếu backend chưa populate) */
export const getCityName = (trip: Pick<DiaryTrip, 'city'>): string =>
  trip.city && typeof trip.city === 'object' ? trip.city.name || '' : '';

/** Ảnh bìa nhật ký: CHỈ lấy ảnh người dùng đã upload (ảnh đầu tiên), không dùng ảnh khác */
export const getDiaryCover = (trip: Pick<DiaryTrip, 'diary'>): string | undefined =>
  trip.diary?.photos?.[0] || undefined;

/** Ngày theo lịch UTC (backend phân nhóm chuyến đi theo UTC) */
const toUtcDay = (value: string): number | null => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
};

/** Số ngày của chuyến đi, tính cả ngày đi và ngày về */
export const getTripDays = (trip: Pick<DiaryTrip, 'startDate' | 'endDate'>): number => {
  const start = toUtcDay(trip.startDate);
  const end = toUtcDay(trip.endDate);
  if (start === null || end === null) return 1;
  return Math.max(1, Math.round((end - start) / 86400000) + 1);
};

/** Chuyến đi đã kết thúc: hôm nay > ngày kết thúc (đồng bộ cách backend nhóm vào `past`) */
export const isTripEnded = (trip: Pick<DiaryTrip, 'endDate'>, now: Date = new Date()): boolean => {
  const end = toUtcDay(trip.endDate);
  if (end === null) return false;
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return today > end;
};

/** "12/05/2026 – 15/05/2026 · 4 ngày" */
export const formatTripRange = (trip: Pick<DiaryTrip, 'startDate' | 'endDate'>): string =>
  `${formatDate(trip.startDate)} – ${formatDate(trip.endDate)} · ${getTripDays(trip)} ngày`;

/** "12/05/2026 – 15/05/2026" */
export const formatDateRange = (trip: Pick<DiaryTrip, 'startDate' | 'endDate'>): string =>
  `${formatDate(trip.startDate)} – ${formatDate(trip.endDate)}`;

const WEEKDAYS_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const pad2 = (n: number) => String(n).padStart(2, '0');

/**
 * Nhãn nhóm ngày trong danh sách nhật ký (theo ngày kết thúc chuyến):
 * "HÔM NAY · 27/11", "T4 · 26/11", khác năm: "T7 · 18/10/2025"
 */
export const formatDayHeader = (value: string, now: Date = new Date()): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  // Ngày của chuyến đi lưu theo UTC (đồng bộ backend)
  const day = date.getUTCDate();
  const month = date.getUTCMonth() + 1;
  const year = date.getUTCFullYear();

  const isToday =
    day === now.getDate() && month === now.getMonth() + 1 && year === now.getFullYear();
  const prefix = isToday ? 'HÔM NAY' : WEEKDAYS_VI[date.getUTCDay()];
  const datePart =
    year === now.getFullYear() ? `${pad2(day)}/${pad2(month)}` : `${pad2(day)}/${pad2(month)}/${year}`;
  return `${prefix} · ${datePart}`;
};

export interface DiaryDayGroup {
  key: string;
  label: string;
  trips: DiaryTrip[];
}

/** Nhóm các chuyến (đã sắp xếp mới nhất trước) theo ngày kết thúc */
export const groupTripsByEndDay = (trips: DiaryTrip[]): DiaryDayGroup[] => {
  const groups: DiaryDayGroup[] = [];
  for (const trip of trips) {
    const end = toUtcDay(trip.endDate);
    const key = end === null ? 'unknown' : String(end);
    const last = groups[groups.length - 1];
    if (last && last.key === key) {
      last.trips.push(trip);
    } else {
      groups.push({ key, label: formatDayHeader(trip.endDate), trips: [trip] });
    }
  }
  return groups;
};

/** Năm của chuyến đi, tính theo ngày kết thúc (null nếu ngày không hợp lệ) */
export const getTripYear = (trip: Pick<DiaryTrip, 'endDate'>): number | null => {
  const end = new Date(trip.endDate);
  return Number.isNaN(end.getTime()) ? null : end.getUTCFullYear();
};

/** Các năm có chuyến đã đi, năm mới nhất lên trước (dùng cho bộ lọc "Năm") */
export const getTripYears = (trips: DiaryTrip[]): number[] => {
  const years: number[] = [];
  trips.forEach((trip) => {
    const year = getTripYear(trip);
    if (year !== null && !years.includes(year)) {
      years.push(year);
    }
  });
  return years.sort((a, b) => b - a);
};

/** Bỏ dấu tiếng Việt + chữ thường để tìm kiếm không dấu (dùng hàm chung trong utils) */
export { normalizeText };

/** Lọc chuyến đã đi theo trạng thái viết nhật ký và từ khóa (tên chuyến, thành phố, ghi chú) */
export const filterDiaryTrips = (
  trips: DiaryTrip[],
  filter: DiaryFilter,
  search: string,
): DiaryTrip[] => {
  const keyword = normalizeText(search);
  return trips.filter((trip) => {
    const written = hasDiaryContent(trip);
    if (filter === 'written' && !written) return false;
    if (filter === 'unwritten' && written) return false;
    if (!keyword) return true;
    return (
      normalizeText(trip.title || '').includes(keyword) ||
      normalizeText(getCityName(trip)).includes(keyword) ||
      normalizeText(trip.diary?.notes || '').includes(keyword)
    );
  });
};

export const computeDiaryStats = (trips: DiaryTrip[]): DiaryStats => {
  let writtenCount = 0;
  let totalPhotos = 0;
  for (const trip of trips) {
    if (hasDiaryContent(trip)) writtenCount += 1;
    totalPhotos += getDiaryPhotoCount(trip);
  }
  return {
    totalPastTrips: trips.length,
    writtenCount,
    unwrittenCount: trips.length - writtenCount,
    totalPhotos,
  };
};

/** Bản nháp có khác dữ liệu đã lưu không (so cả thứ tự ảnh) */
export const isDiaryDirty = (draft: DiaryContent, saved: DiaryContent): boolean =>
  draft.notes !== saved.notes ||
  draft.photos.length !== saved.photos.length ||
  draft.photos.some((url, index) => url !== saved.photos[index]);

/** Tổng số địa điểm trong lịch trình */
export const getTripPlaceCount = (trip: Pick<DiaryTripDetail, 'schedule'>): number =>
  (trip.schedule || []).reduce((sum, day) => sum + (day.places?.length || 0), 0);
