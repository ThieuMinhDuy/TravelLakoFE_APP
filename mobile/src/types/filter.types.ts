export interface FilterState {
  type: 'all' | 'attraction' | 'hotel' | 'restaurant' | 'cafe';
  city: string | null;
  search?: string;
  stars: number | null;
  minPrice: number;
  maxPrice: number;
  cuisineType: string | null;
}

export const DEFAULT_FILTER_STATE: FilterState = {
  type: 'all',
  city: null,
  search: '',
  stars: null,
  minPrice: 0,
  maxPrice: 10000000,
  cuisineType: null,
};

