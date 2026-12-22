import { ChangePasswordScreen } from '@screens/Profile/ChangePasswordScreen';
import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from './types';
import { SCREEN_NAMES } from '@constants/screenNames';
import { AuthNavigator } from './AuthNavigator';
import { MainTabNavigator } from './MainTabNavigator';
import { EditProfileScreen } from '@screens/Profile/EditProfileScreen';
import { SettingsScreen } from '@screens/Profile/SettingsScreen';
import { FilterScreen } from '@screens/Home/FilterScreen';
import { PlaceDetailScreen } from '@screens/Place/PlaceDetailScreen';
import { TripDiaryScreen } from '@screens/Diary/TripDiaryScreen';
import { FavoritesScreen } from '@screens/Favorites/FavoritesScreen';
import { MyReviewsScreen } from '@screens/Reviews/MyReviewsScreen';
import { PlacesScreen } from '@screens/Places/PlacesScreen';
import { CitiesScreen } from '@screens/Cities/CitiesScreen';
import { CityDetailScreen } from '@screens/Cities/CityDetailScreen';
import { TravelArticleScreen } from '@screens/TravelTips/TravelArticleScreen';
import { TripDetailScreen } from '@screens/Schedule/TripDetail/TripDetailScreen';
import { useAuthStore } from '@store/useAuthStore';
import { colors } from '@theme';
import { AppButton, AppText } from '@components/common';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const RootNavigator: React.FC = () => {
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const isInitialLoading = useAuthStore(state => state.isInitialLoading);
  const initAuth = useAuthStore(state => state.initAuth);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  const sessionError = useAuthStore(state => state.sessionError);
  if (sessionError)
    return (
      <View style={styles.splashContainer}>
        <AppText>{sessionError}</AppText>
        <AppButton title="Thử lại" onPress={initAuth} />
      </View>
    );
  if (isInitialLoading) {
    return (
      <View style={styles.splashContainer}>
        <ActivityIndicator size="large" color={colors.primary.main} />
      </View>
    );
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      {isAuthenticated ? (
        <>
          <Stack.Screen
            name={SCREEN_NAMES.MAIN_TAB as 'MainTabNavigator'}
            component={MainTabNavigator}
          />
          <Stack.Screen
            name={SCREEN_NAMES.EDIT_PROFILE as 'EditProfileScreen'}
            component={EditProfileScreen}
          />
          <Stack.Screen
            name={SCREEN_NAMES.SETTINGS as 'SettingsScreen'}
            component={SettingsScreen}
          />
          <Stack.Screen
            name="ChangePasswordScreen"
            component={ChangePasswordScreen}
          />
          <Stack.Screen
            name={SCREEN_NAMES.FILTER as 'FilterScreen'}
            component={FilterScreen}
            options={{ animation: 'slide_from_bottom' }}
          />
          <Stack.Screen
            name={SCREEN_NAMES.PLACE_DETAIL as 'PlaceDetailScreen'}
            component={PlaceDetailScreen}
          />
          <Stack.Screen
            name={SCREEN_NAMES.TRIP_DIARY as 'TripDiaryScreen'}
            component={TripDiaryScreen}
          />
          <Stack.Screen
            name={SCREEN_NAMES.FAVORITES as 'FavoritesScreen'}
            component={FavoritesScreen}
          />
          <Stack.Screen
            name={SCREEN_NAMES.MY_REVIEWS as 'MyReviewsScreen'}
            component={MyReviewsScreen}
          />
          <Stack.Screen
            name={SCREEN_NAMES.PLACES as 'PlacesScreen'}
            component={PlacesScreen}
          />
          <Stack.Screen
            name={SCREEN_NAMES.CITIES as 'CitiesScreen'}
            component={CitiesScreen}
          />
          <Stack.Screen
            name={SCREEN_NAMES.CITY_DETAIL as 'CityDetailScreen'}
            component={CityDetailScreen}
          />
          <Stack.Screen
            name={SCREEN_NAMES.TRAVEL_ARTICLE as 'TravelArticleScreen'}
            component={TravelArticleScreen}
          />
          <Stack.Screen
            name={SCREEN_NAMES.TRIP_DETAIL as 'TripDetailScreen'}
            component={TripDetailScreen}
          />
        </>
      ) : (
        <Stack.Screen
          name={SCREEN_NAMES.ROOT_AUTH as 'RootAuth'}
          component={AuthNavigator}
        />
      )}
    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    backgroundColor: colors.background.app,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
