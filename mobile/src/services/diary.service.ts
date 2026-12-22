import { apiClient } from './api/apiClient';
import { API_URLS } from '@constants/apiUrls';
import type { DiaryContent, DiaryTrip, DiaryTripDetail } from '@appTypes';

/** Backend có thể trả { trip } hoặc trả thẳng object trip */
const unwrapTrip = <T>(data: any): T => (data?.trip ?? data?.data ?? data) as T;

const toTime = (value?: string) => {
  const time = value ? new Date(value).getTime() : NaN;
  return Number.isNaN(time) ? 0 : time;
};

/** Sắp xếp chuyến đi mới nhất lên trước (theo ngày kết thúc, sau đó ngày bắt đầu) */
const sortNewestFirst = (trips: DiaryTrip[]): DiaryTrip[] =>
  [...trips].sort(
    (a, b) =>
      toTime(b.endDate) - toTime(a.endDate) ||
      toTime(b.startDate) - toTime(a.startDate),
  );

/**
 * Service cho màn Nhật ký chuyến đi.
 * Khác các service khác: KHÔNG nuốt lỗi, để màn hình phân biệt "lỗi mạng" với "chưa có dữ liệu".
 */
export const diaryService = {
  /**
   * Dữ liệu cho tab Nhật ký từ GET /api/trips:
   * - past: các chuyến đã đi (để viết nhật ký), mới nhất lên trước
   * - ongoing: các chuyến đang diễn ra (hiển thị "Đang đi")
   */
  async getDiaryTrips(): Promise<{ past: DiaryTrip[]; ongoing: DiaryTrip[] }> {
    const res = await apiClient.get<any>(API_URLS.TRIPS.BASE);
    const past = res.data?.past;
    const ongoing = res.data?.ongoing;
    return {
      past: Array.isArray(past) ? sortNewestFirst(past) : [],
      ongoing: Array.isArray(ongoing) ? ongoing : [],
    };
  },

  /**
   * Chi tiết chuyến đi kèm lịch trình đã populate (GET /api/trips/:id)
   */
  async getDiaryTripDetail(tripId: string): Promise<DiaryTripDetail> {
    const res = await apiClient.get<any>(API_URLS.TRIPS.DETAIL(tripId));
    const trip = unwrapTrip<DiaryTripDetail>(res.data);
    if (!trip?._id) {
      throw new Error('Không tìm thấy chuyến đi.');
    }
    return { ...trip, schedule: Array.isArray(trip.schedule) ? trip.schedule : [] };
  },

  /**
   * Lưu (hoặc xóa trắng) nhật ký chuyến đi (PUT /api/trips/:id/diary)
   * Trả về nhật ký đã lưu trên server
   */
  async updateDiary(tripId: string, data: DiaryContent): Promise<DiaryContent> {
    const res = await apiClient.put<any>(API_URLS.TRIPS.DIARY(tripId), data);
    const trip = unwrapTrip<DiaryTrip>(res.data);
    return {
      notes: trip?.diary?.notes ?? data.notes,
      photos: Array.isArray(trip?.diary?.photos) ? trip.diary.photos : data.photos,
    };
  },
};
