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

export const POPULAR_CUISINE_TYPES = [
  'Hải sản tươi sống',
  'Ẩm thực Việt ba miền',
  'Đặc sản địa phương',
  'Đặc sản miền Trung',
  'Bún chả Hà Nội',
  'Bánh mì đặc sản',
  'Lẩu gà đặc sản',
  'Nem nướng đặc sản',
  'Món ăn gia đình',
];
