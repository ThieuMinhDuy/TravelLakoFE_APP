import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ScreenWrapper, AppText, AppIcon, EmptyState } from '@components/common';
import { colors, fontFamilies } from '@theme';
import { SCREEN_NAMES } from '@constants/screenNames';
import { cityService } from '@services';
import type { City } from '@appTypes';
import { normalizeText } from '@utils';
import { CityCard } from './CityCard';

/** Màn danh sách thành phố (GET /api/cities), tìm kiếm theo tên không dấu */
export const CitiesScreen: React.FC = () => {
  const navigation = useNavigation<any>();

  const [cities, setCities] = useState<City[]>([]);
  const [searchText, setSearchText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasError, setHasError] = useState(false);

  const loadCities = useCallback(async () => {
    try {
      const data = await cityService.getCities();
      setCities(data);
      setHasError(false);
    } catch {
      setHasError(true);
    }
    setIsLoading(false);
    setIsRefreshing(false);
  }, []);

  // Tải danh sách thành phố khi mở màn
  useEffect(() => {
    loadCities();
  }, [loadCities]);

  const onRefresh = () => {
    setIsRefreshing(true);
    loadCities();
  };

  // Lọc theo tên (tìm ngay trên máy, không gọi API)
  const keyword = normalizeText(searchText);
  const filteredCities = keyword
    ? cities.filter((city) => normalizeText(city.name).includes(keyword))
    : cities;

  const handleOpenCity = (city: City) => {
    navigation.navigate(SCREEN_NAMES.CITY_DETAIL, {
      cityId: city._id,
      initialCity: city,
    });
  };

  return (
    <ScreenWrapper
      noPadding
      backgroundColor="#FFFFFF"
      safeAreaEdges={['top']}
      dismissKeyboardOnTap={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerSide}
          activeOpacity={0.7}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <AppIcon name="chevronLeft" size={18} color="#0F172A" />
        </TouchableOpacity>
        <AppText style={styles.headerTitle}>Thành phố</AppText>
        <View style={styles.headerSide} />
      </View>

      <AppText style={styles.subtitle}>
        Mỗi thành phố, một câu chuyện · {cities.length} thành phố
      </AppText>

      {/* Ô tìm kiếm */}
      <View style={styles.searchPill}>
        <AppIcon name="search" size={16} color="#94A3B8" />
        <TextInput
          style={styles.searchInput}
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Tìm thành phố..."
          placeholderTextColor="#94A3B8"
          autoCapitalize="none"
          autoCorrect={false}
        />
        {searchText.length > 0 && (
          <TouchableOpacity
            onPress={() => setSearchText('')}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <AppIcon name="close" size={13} color="#94A3B8" />
          </TouchableOpacity>
        )}
      </View>

      {/* Danh sách thành phố */}
      {isLoading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.primary.main} />
          <AppText style={styles.loadingText}>Đang tải thành phố...</AppText>
        </View>
      ) : hasError && cities.length === 0 ? (
        <EmptyState
          title="Không kết nối được máy chủ"
          description="Vui lòng kiểm tra kết nối mạng và thử lại."
          actionTitle="Thử lại"
          onAction={() => {
            setIsLoading(true);
            loadCities();
          }}
          style={styles.centerBox}
        />
      ) : (
        <FlatList
          data={filteredCities}
          keyExtractor={(item) => item._id}
          numColumns={2}
          columnWrapperStyle={styles.columnWrapper}
          renderItem={({ item }) => (
            <CityCard city={item} onPress={() => handleOpenCity(item)} />
          )}
          ListEmptyComponent={
            cities.length === 0 ? (
              <EmptyState
                title="Chưa có thành phố nào"
                description="Các thành phố sẽ xuất hiện tại đây khi được cập nhật."
              />
            ) : (
              <EmptyState
                title="Không tìm thấy thành phố phù hợp"
                description="Thử một từ khóa khác."
                actionTitle="Xóa tìm kiếm"
                onAction={() => setSearchText('')}
              />
            )
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              colors={[colors.primary.main]}
              tintColor={colors.primary.main}
            />
          }
        />
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  headerSide: {
    minWidth: 60,
    height: 32,
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 18,
    color: '#0F172A',
  },
  subtitle: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 13,
    color: '#64748B',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  // Ô tìm kiếm (cùng kiểu HomeSearchBar)
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
    marginHorizontal: 20,
    marginBottom: 16,
    paddingHorizontal: 16,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: '#005BBF',
    backgroundColor: '#FFFFFF',
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 14,
    color: '#0F172A',
    paddingVertical: 0,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  columnWrapper: {
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 13,
    color: '#64748B',
    marginTop: 12,
  },
});
