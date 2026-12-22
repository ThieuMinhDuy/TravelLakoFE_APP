import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import { faPlus } from '@fortawesome/free-solid-svg-icons';
import { ScreenWrapper, AppText, EmptyState } from '@components/common';
import { colors, fontFamilies, shadows } from '@theme';
import { SCREEN_NAMES } from '@constants/screenNames';
import { useAppNavigation } from '@hooks/useAppNavigation';
import { diaryService } from '@services/diary.service';
import type { DiaryTrip } from '@appTypes';
import { HomeSearchBar } from '@screens/Home/components/HomeSearchBar';
import { DiaryCompactCard, DiaryFeaturedCard } from './components/DiaryTripCard';
import { DiaryFilterSheet, type DiaryYearFilter } from './components/DiaryFilterSheet';
import { DiaryPickTripSheet } from './components/DiaryPickTripSheet';
import { DiaryStatsGlassCard } from './components/DiaryStatsGlassCard';
import {
  type DiaryFilter,
  computeDiaryStats,
  filterDiaryTrips,
  getCityName,
  getTripYear,
  getTripYears,
  groupTripsByEndDay,
  hasDiaryContent,
} from './diaryHelpers';

/** Số bài hiển thị trước khi bấm "Xem tất cả" */
const INITIAL_VISIBLE = 6;

type DiaryRow =
  | { type: 'header'; key: string; label: string }
  | { type: 'trip'; key: string; trip: DiaryTrip; featured: boolean };

/**
 * Tab Nhật ký: danh sách nhật ký các chuyến đã đi (GET /api/trips, nhóm `past`),
 * nhóm theo ngày kết thúc chuyến, bài mới nhất hiển thị dạng thẻ lớn.
 */
export const DiaryScreen: React.FC = () => {
  const navigation = useAppNavigation();

  const [trips, setTrips] = useState<DiaryTrip[]>([]);
  const [ongoingTrips, setOngoingTrips] = useState<DiaryTrip[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [filter, setFilter] = useState<DiaryFilter>('all');
  // Năm người dùng chọn trong bộ lọc (null = dùng năm mặc định)
  const [selectedYear, setSelectedYear] = useState<DiaryYearFilter | null>(null);
  const [search, setSearch] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const [isPickSheetOpen, setIsPickSheetOpen] = useState(false);

  const hasLoadedRef = useRef(false);

  const loadTrips = useCallback(async () => {
    try {
      const data = await diaryService.getDiaryTrips();
      setTrips(data.past);
      setOngoingTrips(data.ongoing);
      setErrorMessage(null);
      hasLoadedRef.current = true;
    } catch (error: any) {
      // Đã có dữ liệu thì giữ danh sách cũ, chỉ báo lỗi khi chưa tải được lần nào
      if (!hasLoadedRef.current) {
        setErrorMessage(error?.message || 'Chưa tải được danh sách nhật ký.');
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Tải lại mỗi khi quay về tab để thấy ngay nhật ký vừa lưu
  useFocusEffect(
    useCallback(() => {
      loadTrips();
    }, [loadTrips]),
  );

  const onRefresh = () => {
    setIsRefreshing(true);
    loadTrips();
  };

  const handleRetry = () => {
    setIsLoading(true);
    setErrorMessage(null);
    loadTrips();
  };

  // ---------------------------------------------------------------------------
  // Dữ liệu hiển thị
  // ---------------------------------------------------------------------------
  // Các năm có chuyến đã đi (mới nhất trước). Mặc định chọn năm gần nhất có chuyến,
  // để đầu năm mới thẻ thống kê không bị toàn số 0.
  const tripYears = useMemo(() => getTripYears(trips), [trips]);
  const defaultYear: DiaryYearFilter = tripYears.length > 0 ? tripYears[0] : 'all';
  const activeYear: DiaryYearFilter = selectedYear ?? defaultYear;

  // Các chuyến thuộc năm đang chọn ("Tất cả" = mọi chuyến)
  const yearTrips = useMemo(
    () => (activeYear === 'all' ? trips : trips.filter((t) => getTripYear(t) === activeYear)),
    [trips, activeYear],
  );
  const yearStats = useMemo(() => computeDiaryStats(yearTrips), [yearTrips]);
  const statsTitle = activeYear === 'all' ? 'Hành trình của bạn' : `Năm ${activeYear} của bạn`;

  const unwrittenTrips = useMemo(() => trips.filter((t) => !hasDiaryContent(t)), [trips]);
  const filteredTrips = useMemo(
    () => filterDiaryTrips(yearTrips, filter, search),
    [yearTrips, filter, search],
  );

  const filterCounts: Record<DiaryFilter, number> = {
    all: yearStats.totalPastTrips,
    unwritten: yearStats.unwrittenCount,
    written: yearStats.writtenCount,
  };

  // Chấm xanh trên nút lọc: đang lọc trạng thái hoặc chọn năm khác năm mặc định
  const hasActiveFilter = filter !== 'all' || activeYear !== defaultYear;

  const visibleTrips = showAll ? filteredTrips : filteredTrips.slice(0, INITIAL_VISIBLE);
  const canToggleShowAll = filteredTrips.length > INITIAL_VISIBLE;

  // Làm phẳng các nhóm ngày thành danh sách hàng: [header, thẻ, thẻ, header, ...]
  const rows = useMemo<DiaryRow[]>(() => {
    const result: DiaryRow[] = [];
    let isFirstTrip = true;
    for (const group of groupTripsByEndDay(visibleTrips)) {
      result.push({ type: 'header', key: `h-${group.key}`, label: group.label });
      for (const trip of group.trips) {
        result.push({ type: 'trip', key: trip._id, trip, featured: isFirstTrip });
        isFirstTrip = false;
      }
    }
    return result;
  }, [visibleTrips]);

  const ongoingTrip = ongoingTrips[0];
  const ongoingLabel = ongoingTrip ? getCityName(ongoingTrip) || ongoingTrip.title : '';
  const isFiltering = filter !== 'all' || search.trim().length > 0;

  // ---------------------------------------------------------------------------
  // Điều hướng
  // ---------------------------------------------------------------------------
  const openTripDiary = (trip: DiaryTrip, startEditing = false) => {
    navigation.navigate(SCREEN_NAMES.TRIP_DIARY as 'TripDiaryScreen', {
      tripId: trip._id,
      startEditing,
    });
  };

  const handleCardPress = (trip: DiaryTrip) => {
    // Chuyến chưa viết thì mở thẳng chế độ soạn
    openTripDiary(trip, !hasDiaryContent(trip));
  };

  const handlePickTrip = (trip: DiaryTrip) => {
    setIsPickSheetOpen(false);
    openTripDiary(trip, true);
  };

  const goToSchedule = () => {
    navigation.navigate(SCREEN_NAMES.MAIN_TAB as 'MainTabNavigator', {
      screen: SCREEN_NAMES.SCHEDULE_TAB as 'ScheduleTab',
    });
  };

  const clearFilters = () => {
    setFilter('all');
    setSelectedYear(null);
    setSearch('');
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  const listHeader = (
    <View>
      {/* Thẻ thống kê năm (Liquid Glass) */}
      <DiaryStatsGlassCard
        title={statsTitle}
        trips={yearStats.totalPastTrips}
        entries={yearStats.writtenCount}
        photos={yearStats.totalPhotos}
        ongoingLabel={ongoingTrip ? ongoingLabel : undefined}
      />

      {/* Tiêu đề danh sách */}
      {trips.length > 0 && (
        <View style={styles.sectionHeader}>
          <AppText style={styles.sectionTitle}>
            {isFiltering
              ? `Kết quả (${filteredTrips.length})`
              : activeYear === 'all'
                ? 'Nhật ký gần đây'
                : `Nhật ký năm ${activeYear}`}
          </AppText>
          {canToggleShowAll && (
            <TouchableOpacity activeOpacity={0.7} onPress={() => setShowAll((v) => !v)}>
              <AppText style={styles.seeAllText}>{showAll ? 'Thu gọn' : 'Xem tất cả'}</AppText>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );

  const renderRow = ({ item }: { item: DiaryRow }) => {
    if (item.type === 'header') {
      return <AppText style={styles.dayHeader}>{item.label}</AppText>;
    }
    return (
      <View style={styles.cardWrapper}>
        {item.featured ? (
          <DiaryFeaturedCard trip={item.trip} onPress={handleCardPress} />
        ) : (
          <DiaryCompactCard trip={item.trip} onPress={handleCardPress} />
        )}
      </View>
    );
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.primary.main} />
          <AppText style={styles.loadingText}>Đang tải nhật ký...</AppText>
        </View>
      );
    }

    if (errorMessage) {
      return (
        <EmptyState
          title="Chưa tải được nhật ký"
          description={errorMessage}
          actionTitle="Thử lại"
          onAction={handleRetry}
          style={styles.centerBox}
        />
      );
    }

    return (
      <FlatList
        data={rows}
        keyExtractor={(item) => item.key}
        renderItem={renderRow}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          trips.length === 0 ? (
            <EmptyState
              title="Chưa có chuyến đi nào đã hoàn thành"
              description="Khi một chuyến đi kết thúc, chuyến đi sẽ xuất hiện tại đây để bạn viết nhật ký và lưu ảnh kỷ niệm."
              actionTitle="Xem lịch trình của tôi"
              onAction={goToSchedule}
            />
          ) : (
            <EmptyState
              title="Không tìm thấy nhật ký phù hợp"
              description="Thử đổi từ khóa tìm kiếm hoặc bộ lọc."
              actionTitle="Xóa bộ lọc"
              onAction={clearFilters}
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
    );
  };

  return (
    <ScreenWrapper
      noPadding
      backgroundColor="#FFFFFF"
      safeAreaEdges={['top']}
      dismissKeyboardOnTap={false}
    >
      <View style={styles.searchWrapper}>
        <HomeSearchBar
          value={search}
          onChangeText={setSearch}
          onFilterPress={() => setIsFilterSheetOpen(true)}
          placeholder="Tìm trong nhật ký..."
        />
        {hasActiveFilter && <View style={styles.filterDot} pointerEvents="none" />}
      </View>

      {renderContent()}

      {/* Nút + viết nhật ký mới */}
      {!isLoading && !errorMessage && trips.length > 0 && (
        <TouchableOpacity
          style={styles.fab}
          activeOpacity={0.85}
          onPress={() => setIsPickSheetOpen(true)}
          accessibilityLabel="Viết nhật ký mới"
        >
          <FontAwesomeIcon icon={faPlus} size={20} color="#FFFFFF" />
        </TouchableOpacity>
      )}

      <DiaryFilterSheet
        visible={isFilterSheetOpen}
        value={filter}
        counts={filterCounts}
        onSelect={(value) => {
          setFilter(value);
          setShowAll(false);
        }}
        years={tripYears}
        selectedYear={activeYear}
        onSelectYear={(year) => {
          setSelectedYear(year);
          setShowAll(false);
        }}
        onClose={() => setIsFilterSheetOpen(false)}
      />

      <DiaryPickTripSheet
        visible={isPickSheetOpen}
        trips={unwrittenTrips}
        onPick={handlePickTrip}
        onClose={() => setIsPickSheetOpen(false)}
      />
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  searchWrapper: {
    paddingTop: 12,
  },
  // Chấm báo đang lọc trên nút filter
  filterDot: {
    position: 'absolute',
    top: 14,
    right: 22,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary.main,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  // Danh sách
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  sectionTitle: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 20,
    color: '#0F172A',
  },
  seeAllText: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 13,
    color: colors.primary.main,
  },
  dayHeader: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 12,
    letterSpacing: 0.4,
    color: '#64748B',
    marginTop: 16,
    marginBottom: 10,
  },
  cardWrapper: {
    marginBottom: 12,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 60,
  },
  loadingText: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 13,
    color: '#64748B',
    marginTop: 12,
  },
  // Nút +
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary.main,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
});
