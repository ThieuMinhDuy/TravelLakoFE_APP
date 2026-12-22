export type PlaceItemType = 'Attraction' | 'Hotel' | 'Restaurant' | 'Cafe';

export interface ReviewUser {
  _id: string;
  name: string;
  avatar?: string;
}

export interface Review {
  _id: string;
  user: ReviewUser;
  itemType: PlaceItemType;
  itemId: string;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ReviewsResponse {
  total: number;
  reviews: Review[];
}

export interface CreateReviewPayload {
  itemType: PlaceItemType;
  itemId: string;
  rating: number;
  comment: string;
}

/** Thông tin địa điểm được BE populate trong GET /api/reviews/me */
export interface MyReviewPlace {
  _id: string;
  name: string;
  images?: string[];
  address?: string;
  rating?: number;
  city?: { _id: string; name: string } | string | null;
}

/** Một đánh giá của chính người dùng hiện tại (GET /api/reviews/me) */
export interface MyReview {
  _id: string;
  rating: number;
  comment: string;
  itemType: PlaceItemType;
  itemId: MyReviewPlace;
  createdAt: string;
}

export interface MyReviewsResponse {
  total: number;
  reviews: MyReview[];
}

