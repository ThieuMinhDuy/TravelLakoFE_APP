import type { Coordinates } from './api.types';
import type { Place } from './place.types';
import type { PlaceItemType } from './review.types';

/**
 * Nhật ký chuyến đi (Trip.diary) — PUT /api/trips/:id/diary
 */
export interface DiaryContent {
  notes: string;
  photos: string[];
}

/** Thành phố đã được backend populate trong GET /api/trips (name, image, coordinates) */
export interface DiaryCity {
  _id: string;
  name: string;
  image?: string;
  coordinates?: Coordinates;
}

/** Một chuyến đi trong danh sách Nhật ký (GET /api/trips, nhóm `past`) */
export interface DiaryTrip {
  _id: string;
  title: string;
  city: DiaryCity | string | null;
  startDate: string;
  endDate: string;
  budget?: number;
  diary?: Partial<DiaryContent> | null;
  schedule?: DiaryDaySchedule[];
  createdAt?: string;
  updatedAt?: string;
}

/** Địa điểm trong lịch trình — placeId đã populate ở GET /api/trips/:id */
export interface DiaryScheduledPlace {
  _id: string;
  placeType: PlaceItemType;
  placeId: Place | string | null;
  order?: number;
  note?: string;
  visited?: boolean;
  checkInTime?: string;
}

export interface DiaryDaySchedule {
  _id?: string;
  day: number;
  date?: string;
  places: DiaryScheduledPlace[];
}

/** Chi tiết chuyến đi dùng cho màn viết nhật ký (GET /api/trips/:id) */
export interface DiaryTripDetail extends DiaryTrip {
  schedule: DiaryDaySchedule[];
}
