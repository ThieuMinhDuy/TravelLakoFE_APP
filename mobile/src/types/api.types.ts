/**
 * Generic API Types & DTO Wrappers
 */

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data: T;
  meta?: PaginationMeta;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiError {
  message: string;
  statusCode?: number;
  /** Mã lỗi cố định từ BE, vd: VALIDATION_ERROR, REVIEW_EXISTS, RATE_LIMITED */
  code?: string;
  /** Số giây cần đợi khi bị giới hạn tốc độ (429) */
  retryAfter?: number;
  errors?: Record<string, string[]>;
}

/**
 * Shared Geographic & Destination Primitives
 */
export interface Coordinates {
  lat: number;
  lng: number;
}

export type PlaceType = 'attraction' | 'hotel' | 'restaurant' | 'cafe';
