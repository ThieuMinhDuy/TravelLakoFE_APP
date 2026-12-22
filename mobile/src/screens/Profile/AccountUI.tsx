import React from 'react';
import {
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { faArrowRightFromBracket } from '@fortawesome/free-solid-svg-icons';
import { AppText, AppIcon } from '@components/common';
import { AvatarImage } from '@components/AvatarImage';
import { colors } from '@theme';
import { useAppNavigation } from '@hooks/useAppNavigation';
import { useAuthStore } from '@store/useAuthStore';

export function AccountPage({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { top, bottom } = useSafeAreaInsets();
  const navigation = useAppNavigation();
  return (
    <View style={[account.page, { paddingTop: top }]}>
      <StatusBar barStyle="dark-content" />
      <View style={s.bar}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Quay lại"
          onPress={() => navigation.goBack()}
          style={s.back}
        >
          <AppIcon name="arrowLeft" size={18} />
        </TouchableOpacity>
        <AppText variant="h3" align="center" style={s.barTitle}>
          {title}
        </AppText>
        <View style={s.balance} />
      </View>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          account.content,
          { paddingBottom: bottom + 28 },
        ]}
      >
        {children}
      </ScrollView>
    </View>
  );
}

export function Identity() {
  const user = useAuthStore(state => state.user);
  return (
    <View style={s.identity}>
      <AvatarImage name={user?.name} uri={user?.avatar} style={s.avatar} />
      <View style={s.copy}>
        <AppText variant="h3">{user?.name}</AppText>
        <AppText color="sub" variant="caption">
          Thành viên TravelLako
        </AppText>
      </View>
    </View>
  );
}

export function AccountRow({
  icon,
  title,
  detail,
  onPress,
  tint = colors.primary.main,
  first = false,
}: {
  icon: IconDefinition;
  title: string;
  detail?: string;
  onPress?: () => void;
  tint?: string;
  first?: boolean;
}) {
  const body = (
    <>
      <View style={[s.tile, { backgroundColor: tint + '14' }]}>
        <FontAwesomeIcon icon={icon} color={tint} size={17} />
      </View>
      <View style={[s.rowBody, !first && s.line]}>
        <View style={s.copy}>
          <AppText variant="bodyMedium">{title}</AppText>
          {detail ? (
            <AppText variant="caption" color="sub">
              {detail}
            </AppText>
          ) : null}
        </View>
        {onPress ? (
          <AppIcon name="chevronRight" color={colors.text.muted} size={13} />
        ) : null}
      </View>
    </>
  );
  return onPress ? (
    <TouchableOpacity
      accessibilityRole="button"
      style={s.row}
      onPress={onPress}
    >
      {body}
    </TouchableOpacity>
  ) : (
    <View style={s.row}>{body}</View>
  );
}

export function Logout() {
  const logout = useAuthStore(state => state.logout);
  async function signOut() {
    try {
      await logout();
    } catch {
      Alert.alert(
        'Đăng xuất',
        'Không thể xóa phiên trên thiết bị. Vui lòng thử lại.',
      );
    }
  }
  return (
    <TouchableOpacity
      accessibilityRole="button"
      onPress={signOut}
      style={s.logout}
    >
      <FontAwesomeIcon
        icon={faArrowRightFromBracket}
        color={colors.status.error}
        size={16}
      />
      <AppText color="danger" variant="bodyMedium">
        Đăng xuất
      </AppText>
    </TouchableOpacity>
  );
}

export const account = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F5F7FB' },
  content: { padding: 18, gap: 14 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E7ECF4',
    paddingHorizontal: 16,
  },
  heading: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '700',
    marginTop: 6,
    marginLeft: 2,
  },
});
const s = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  back: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
    borderRadius: 22,
  },
  balance: { width: 44 },
  barTitle: { flex: 1, fontSize: 18, fontWeight: '700' },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 18,
  },
  avatar: { width: 56, height: 56, borderRadius: 28 },
  copy: { flex: 1, gap: 3 },
  tile: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowBody: {
    flex: 1,
    minHeight: 62,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  line: { borderTopWidth: 1, borderColor: '#EEF1F6' },
  logout: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    minHeight: 50,
    borderRadius: 16,
    backgroundColor: '#FFF1F1',
  },
});
