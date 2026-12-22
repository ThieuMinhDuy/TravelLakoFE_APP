import { apiClient } from './api/apiClient';
import { API_URLS } from '@constants/apiUrls';
import type {
  Trip,
  TripsGroupedResponse,
  CreateTripPayload,
  UpdateTripMetadataPayload,
  AddPlacePayload,
  AddPlaceToSchedulePayload,
  ReorderSchedulePayload,
  CheckInPlacePayload,
  UpdateDiaryPayload,
  UploadImageResponse,
} from '@appTypes';

const unwrap = <T>(res: { data?: any }): T => res.data?.data ?? res.data;

export const tripService = {
  /**
   * GET /trips
   * Lấy danh sách chuyến đi phân theo 3 nhóm: upcoming, ongoing, past
   * Lỗi mạng/máy chủ sẽ được ném ra để màn hình hiển thị thông báo lỗi
   */
  async getMyTrips(): Promise<TripsGroupedResponse> {
    const res = await apiClient.get<any>(API_URLS.TRIPS.BASE);
    const data = unwrap<Partial<TripsGroupedResponse>>(res);
    return {
      upcoming: Array.isArray(data?.upcoming) ? data.upcoming : [],
      ongoing: Array.isArray(data?.ongoing) ? data.ongoing : [],
      past: Array.isArray(data?.past) ? data.past : [],
    };
  },

  /**
   * GET /trips/:id
   * Lấy chi tiết chuyến đi (city và places đã được populate đầy đủ)
   */
  async getTripDetail(tripId: string): Promise<Trip> {
    const res = await apiClient.get<any>(API_URLS.TRIPS.DETAIL(tripId));
    return unwrap<Trip>(res);
  },

  /**
   * Alias tương thích cho code cũ dùng getTripById (trả null khi lỗi)
   * @deprecated Dùng getTripDetail thay thế
   */
  async getTripById(tripId: string): Promise<Trip | null> {
    try {
      return await this.getTripDetail(tripId);
    } catch (error) {
      console.warn(`Lỗi khi gọi API getTripById(${tripId}):`, error);
      return null;
    }
  },

  /**
   * GET /cities
   * Lấy danh sách thành phố công khai
   */
  async getCities(): Promise<any[]> {
    const res = await apiClient.get<any>(API_URLS.CITIES.BASE);
    const data = unwrap<any>(res);
    if (Array.isArray(data?.cities)) return data.cities;
    if (Array.isArray(data)) return data;
    return [];
  },

  /**
   * GET /places/:type?city=...&search=...
   * Lấy danh sách địa điểm theo loại và thành phố để thêm vào lịch trình
   */
  async getPlacesByType(type: string, cityId?: string, search?: string): Promise<any[]> {
    const params: Record<string, string> = {};
    if (cityId) params.city = cityId;
    if (search) params.search = search;

    const res = await apiClient.get<any>(API_URLS.PLACES.BY_TYPE(type.toLowerCase()), { params });
    const data = unwrap<any>(res);
    if (Array.isArray(data?.places)) return data.places;
    if (Array.isArray(data)) return data;
    return [];
  },

  /**
   * POST /trips
   * Tạo chuyến đi mới
   */
  async createTrip(payload: CreateTripPayload): Promise<Trip> {
    const res = await apiClient.post<any>(API_URLS.TRIPS.BASE, payload);
    return unwrap<Trip>(res);
  },

  /**
   * DELETE /trips/:id
   * Xóa chuyến đi
   */
  async deleteTrip(tripId: string): Promise<void> {
    await apiClient.delete<any>(API_URLS.TRIPS.DELETE(tripId));
  },

  /**
   * PUT /trips/:id
   * Cập nhật thông tin chuyến đi (tên, ngân sách)
   */
  async updateTripMetadata(tripId: string, payload: UpdateTripMetadataPayload): Promise<Trip> {
    const res = await apiClient.put<any>(API_URLS.TRIPS.DETAIL(tripId), payload);
    return unwrap<Trip>(res);
  },

  /**
   * POST /trips/:id/schedule/places
   * Thêm một địa điểm vào ngày cụ thể trong lịch trình
   */
  async addPlace(tripId: string, payload: AddPlacePayload): Promise<Trip> {
    const res = await apiClient.post<any>(API_URLS.TRIPS.ADD_PLACE(tripId), payload);
    return unwrap<Trip>(res);
  },

  /**
   * Alias tương thích cho code cũ dùng addPlaceToSchedule (trả boolean, chuẩn hóa message lỗi)
   * @deprecated Dùng addPlace thay thế
   */
  async addPlaceToSchedule(tripId: string, payload: AddPlaceToSchedulePayload): Promise<boolean> {
    try {
      await this.addPlace(tripId, payload as unknown as AddPlacePayload);
      return true;
    } catch (error: any) {
      const message =
        error?.message ||
        error?.response?.data?.message ||
        'Không thể thêm địa điểm vào chuyến đi';
      throw new Error(message);
    }
  },

  /**
   * DELETE /trips/:id/schedule/places/:subId
   * Xóa địa điểm khỏi ngày (subId là _id của phần tử trong mảng places)
   */
  async deletePlace(tripId: string, subId: string): Promise<Trip> {
    const res = await apiClient.delete<any>(API_URLS.TRIPS.DELETE_PLACE(tripId, subId));
    return unwrap<Trip>(res);
  },

  /**
   * PUT /trips/:id/schedule/reorder
   * Sắp xếp lại thứ tự điểm đi trong ngày (placesOrder là mảng các subId)
   */
  async reorderSchedule(tripId: string, payload: ReorderSchedulePayload): Promise<Trip> {
    const res = await apiClient.put<any>(API_URLS.TRIPS.REORDER_SCHEDULE(tripId), payload);
    return unwrap<Trip>(res);
  },

  /**
   * PATCH /trips/:id/schedule/places/:subId/check-in
   * Đánh dấu đã tham quan / Check-in địa điểm GPS (< 200m)
   */
  async checkInPlace(tripId: string, subId: string, visited = true): Promise<Trip> {
    const payload: CheckInPlacePayload = { visited };
    const res = await apiClient.patch<any>(API_URLS.TRIPS.CHECK_IN_PLACE(tripId, subId), payload);
    return unwrap<Trip>(res);
  },

  /**
   * PUT /trips/:id/diary
   * Cập nhật nhật ký hành trình và danh sách link ảnh
   */
  async updateDiary(tripId: string, payload: UpdateDiaryPayload): Promise<Trip> {
    const res = await apiClient.put<any>(API_URLS.TRIPS.DIARY(tripId), payload);
    return unwrap<Trip>(res);
  },

  /**
   * POST /upload
   * Tải ảnh lên server (Cloudinary/fallback)
   */
  async uploadImage(file: { uri: string; name: string; type: string }): Promise<UploadImageResponse> {
    const formData = new FormData();
    formData.append('image', file as any);

    const res = await apiClient.post<UploadImageResponse>(API_URLS.UPLOAD, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  },
};

