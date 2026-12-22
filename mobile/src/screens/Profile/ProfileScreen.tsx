import { AvatarImage } from '@components/AvatarImage';
import { IMAGES } from '../../assets';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import {
  faPen,
  faUserPen,
  faStar,
  faShieldHalved,
  faCompass,
  faWallet,
} from '@fortawesome/free-solid-svg-icons';
import { account, AccountRow, Logout } from './AccountUI';
import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View,
  Image,
  RefreshControl,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, AppIcon } from '@components/common';
import { colors } from '@theme';
import { useAuthStore } from '@store/useAuthStore';
import { useAppNavigation } from '@hooks/useAppNavigation';
import { SCREEN_NAMES } from '@constants/screenNames';

export const ProfileScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useAppNavigation();
  const user = useAuthStore(state => state.user);

  const refreshProfile = useAuthStore(state => state.refreshProfile);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const refresh = useCallback(async () => {
    setRefreshing(true);
    setLoadError('');
    try {
      await refreshProfile();
    } catch (error) {
      setLoadError((error as Error).message);
    } finally {
      setRefreshing(false);
    }
  }, [refreshProfile]);
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );
  const edit = () => navigation.navigate(SCREEN_NAMES.EDIT_PROFILE);
  const settings = () => navigation.navigate(SCREEN_NAMES.SETTINGS);
  const stats = [
    ['Chuyến đi', user?.stats?.trips],
    ['Yêu thích', user?.stats?.favorites],
    ['Đánh giá', user?.stats?.reviews],
  ] as const;
  return (
    <View style={account.page}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            progressViewOffset={insets.top}
          />
        }
      >
        <View style={[s.hero, { paddingTop: insets.top + 6 }]}>
          <View style={StyleSheet.absoluteFill}>
            <Image source={IMAGES.halongBay} style={s.cover} />
          </View>
          <View style={s.shade} />
          <AppText color="white" variant="h2" style={s.title}>
            Hồ sơ cá nhân
          </AppText>
          <TouchableOpacity
            accessibilityLabel="Cài đặt"
            accessibilityRole="button"
            onPress={settings}
            style={s.gear}
          >
            <AppIcon name="settings" size={18} color="#14284B" />
          </TouchableOpacity>
        </View>
        <View style={[account.content, s.content]}>
          <View style={[account.card, s.summary]}>
            <TouchableOpacity
              accessibilityLabel="Chỉnh sửa hồ sơ"
              accessibilityRole="button"
              onPress={edit}
              style={s.portrait}
            >
              <AvatarImage
                uri={user?.avatar}
                name={user?.name}
                style={s.avatar}
              />
              <View style={s.pencil}>
                <FontAwesomeIcon icon={faPen} color="white" size={12} />
              </View>
            </TouchableOpacity>
            <AppText variant="h2" align="center" style={s.name}>
              {user?.name || 'Thành viên TravelLako'}
            </AppText>
            <AppText variant="caption" color="sub" align="center">
              {user?.email}
            </AppText>
            {user?.isVerified !== undefined ? (
              <AppText variant="caption" color="primary">
                {user.isVerified ? 'Đã xác thực email' : 'Chưa xác thực email'}
              </AppText>
            ) : null}
            <View style={s.stats}>
              {stats.map(([label, value], i) => (
                <View key={label} style={[s.stat, i > 0 && s.separator]}>
                  <AppText variant="h3" color="primary">
                    {value ?? '—'}
                  </AppText>
                  <AppText variant="caption" color="sub" align="center">
                    {label}
                  </AppText>
                </View>
              ))}
            </View>
          </View>
          {loadError ? <AppText color="danger">{loadError}</AppText> : null}
          <AppText style={account.heading}>Tài khoản</AppText>
          <View style={account.card}>
            <AccountRow
              first
              icon={faUserPen}
              title="Chỉnh sửa hồ sơ"
              onPress={edit}
            />
            <AccountRow
              icon={faStar}
              tint="#CC7609"
              title="Đánh giá của tôi"
              onPress={() => navigation.navigate(SCREEN_NAMES.MY_REVIEWS)}
            />
            <AccountRow
              icon={faShieldHalved}
              tint="#098477"
              title="Cài đặt và bảo mật"
              onPress={settings}
            />
          </View>
          <AppText style={account.heading}>Sở thích & Ngân sách</AppText>
          <View style={account.card}>
            <AccountRow
              first
              icon={faCompass}
              title="Sở thích"
              detail={user?.travelPreferences?.join(', ') || 'Chưa thiết lập'}
              onPress={edit}
            />
            <AccountRow
              icon={faWallet}
              tint="#098477"
              title="Ngân sách"
              detail={user?.favoriteBudget || 'Chưa thiết lập'}
              onPress={edit}
            />
          </View>
          <Logout />
        </View>
      </ScrollView>
    </View>
  );
};
const s = StyleSheet.create({
  hero: {
    paddingHorizontal: 20,
    paddingBottom: 96,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#204574',
  },
  cover: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  shade: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(5,29,61,0.34)',
  },
  title: { fontWeight: '700', flex: 1 },
  gear: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: { marginTop: -40, paddingTop: 0, paddingBottom: 32 },
  summary: { alignItems: 'center', paddingBottom: 18 },
  portrait: {
    marginTop: -45,
    padding: 4,
    backgroundColor: 'white',
    borderRadius: 48,
  },
  avatar: { width: 82, height: 82, borderRadius: 41 },
  pencil: {
    position: 'absolute',
    bottom: 3,
    right: 1,
    alignItems: 'center',
    justifyContent: 'center',
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'white',
    backgroundColor: colors.primary.main,
  },
  name: { marginTop: 8, marginBottom: 2, fontWeight: '700' },
  stats: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    marginTop: 16,
    paddingTop: 15,
    borderTopWidth: 1,
    borderColor: '#E8EEF6',
  },
  stat: { flex: 1, alignItems: 'center', gap: 3 },
  separator: { borderLeftWidth: 1, borderColor: '#E8EEF6' },
});
