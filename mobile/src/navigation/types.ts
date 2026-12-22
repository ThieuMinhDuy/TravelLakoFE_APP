import type { NavigatorScreenParams } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { City, FilterState, Place, PlaceItemType } from '@appTypes';

/**
 * Authentication Stack Param List
 */
export type AuthStackParamList = {
  OnboardingScreen: undefined;
  LoginScreen: undefined;
  RegisterScreen: undefined;
  VerifyOtpScreen: { email: string; sentAt?: number };
  ForgotPasswordScreen: undefined;
  ResetPasswordScreen: { email: string; sentAt: number };
};

/**
 * Main Bottom Tab Param List
 * 5 tabs: Home, Diary, AI Chat, Schedule, Profile
 */
export type MainTabParamList = {
  HomeTab: undefined;
  DiaryTab: undefined;
  AIChatTab: undefined;
  ScheduleTab: undefined;
  ProfileTab: undefined;
};

/**
 * Root Stack Param List (Phân hệ Auth, Main Tabs, Hồ sơ & Cài đặt)
 */
export type RootStackParamList = {
  RootAuth: NavigatorScreenParams<AuthStackParamList>;
  MainTabNavigator: NavigatorScreenParams<MainTabParamList> | undefined;
  ProfileScreen: undefined;
  EditProfileScreen: undefined;
  SettingsScreen: undefined;
  ChangePasswordScreen: undefined;
  FilterScreen: {
    currentFilters?: FilterState;
    onApply?: (filters: FilterState) => void;
  } | undefined;
  PlaceDetailScreen: {
    placeId: string;
    placeType: PlaceItemType;
    initialPlace?: Place;
  };
  TripDiaryScreen: {
    tripId: string;
    /** Mở thẳng chế độ soạn nhật ký */
    startEditing?: boolean;
  };
  FavoritesScreen: undefined;
  MyReviewsScreen: undefined;
  PlacesScreen: {
    /** Lọc sẵn theo loại địa điểm */
    type?: FilterState['type'];
    /** Lọc sẵn theo thành phố */
    cityId?: string | null;
    /** Từ khóa tìm kiếm ban đầu (từ ô tìm kiếm ở Home) */
    keyword?: string;
  } | undefined;
  CitiesScreen: undefined;
  CityDetailScreen: {
    cityId: string;
    /** Dữ liệu thành phố có sẵn (hiện ngay trong lúc tải chi tiết) */
    initialCity?: City;
  };
  TravelArticleScreen: {
    articleId: string;
  };
  TripDetailScreen: { tripId: string };
};

export type MainTabScreenProps<T extends keyof MainTabParamList> =
  BottomTabScreenProps<MainTabParamList, T>;

export type RootStackScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;
