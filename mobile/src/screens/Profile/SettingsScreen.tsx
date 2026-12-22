import React from 'react';
import { View } from 'react-native';
import {
  faLock,
  faUserPen,
  faEnvelope,
} from '@fortawesome/free-solid-svg-icons';
import { AppText } from '@components/common';
import { useAppNavigation } from '@hooks/useAppNavigation';
import { useAuthStore } from '@store/useAuthStore';
import {
  account,
  AccountPage,
  AccountRow,
  Identity,
  Logout,
} from './AccountUI';

export function SettingsScreen() {
  const navigation = useAppNavigation();
  const user = useAuthStore(state => state.user);
  return (
    <AccountPage title="Cài đặt">
      <View style={account.card}>
        <Identity />
        <AccountRow
          icon={faUserPen}
          title="Chỉnh sửa hồ sơ"
          onPress={() => navigation.navigate('EditProfileScreen')}
        />
      </View>
      <AppText style={account.heading}>Bảo mật tài khoản</AppText>
      <View style={account.card}>
        <AccountRow
          first
          icon={faEnvelope}
          title="Email đăng nhập"
          detail={user?.email}
          tint="#098477"
        />
        <AccountRow
          icon={faLock}
          title={user?.hasPassword === false ? 'Tạo mật khẩu' : 'Đổi mật khẩu'}
          onPress={() => navigation.navigate('ChangePasswordScreen')}
        />
      </View>
      <Logout />
    </AccountPage>
  );
}
