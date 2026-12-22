import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  TouchableOpacity,
  View,
  Keyboard,
} from 'react-native';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import {
  faEye,
  faEyeSlash,
  faShieldHalved,
} from '@fortawesome/free-solid-svg-icons';
import { AppText, AppTextInput } from '@components/common';
import { colors } from '@theme';
import { useAppNavigation } from '@hooks/useAppNavigation';
import { useAuthStore } from '@store/useAuthStore';
import { authService } from '@services/auth.service';
import { isStrongPassword } from '@utils/authValidation';
import { AccountPage, account } from './AccountUI';

function PasswordField({
  label,
  value,
  onChange,
  placeholder,
  error,
  busy,
  current = false,
}: {
  label: string;
  value: string;
  onChange: (text: string) => void;
  placeholder: string;
  error?: string;
  busy: boolean;
  current?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <AppTextInput
      appearance="account"
      label={label}
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      error={error}
      editable={!busy}
      secureTextEntry={!visible}
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete={current ? 'current-password' : 'new-password'}
      rightIcon={
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={(visible ? 'Ẩn ' : 'Hiện ') + label.toLowerCase()}
          onPress={() => setVisible(v => !v)}
          style={s.eye}
        >
          <FontAwesomeIcon
            icon={visible ? faEyeSlash : faEye}
            color={colors.text.sub}
            size={17}
          />
        </TouchableOpacity>
      }
    />
  );
}

export function ChangePasswordScreen() {
  const navigation = useAppNavigation();
  const hasPassword = useAuthStore(state => state.user?.hasPassword !== false);
  const refreshProfile = useAuthStore(state => state.refreshProfile);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{
    field: 'current' | 'next' | 'confirm' | 'server';
    message: string;
  }>();
  const title = hasPassword ? 'Đổi mật khẩu' : 'Tạo mật khẩu';
  const change = (setter: (text: string) => void) => (text: string) => {
    setter(text);
    setError(undefined);
  };
  async function save() {
    if (busy) return;
    Keyboard.dismiss();
    if (hasPassword && !current)
      return setError({ field: 'current', message: 'Nhập mật khẩu hiện tại.' });
    if (!isStrongPassword(next))
      return setError({
        field: 'next',
        message: 'Mật khẩu chưa đủ các yêu cầu bên trên.',
      });
    if (hasPassword && current === next)
      return setError({
        field: 'next',
        message: 'Mật khẩu mới phải khác mật khẩu hiện tại.',
      });
    if (!confirm || confirm !== next)
      return setError({
        field: 'confirm',
        message: 'Mật khẩu xác nhận không khớp.',
      });
    try {
      setBusy(true);
      await authService.changePassword({
        currentPassword: hasPassword ? current : undefined,
        newPassword: next,
      });
      setCurrent('');
      setNext('');
      setConfirm('');
      if (navigation.isFocused()) navigation.goBack();
      Alert.alert('Thành công', 'Mật khẩu đã được cập nhật.');
      await refreshProfile().catch(() => undefined);
    } catch (e) {
      const err = e as { code?: string; message?: string };
      setError({
        field: err.code === 'CURRENT_PASSWORD_INCORRECT' ? 'current' : 'server',
        message: err.message || 'Không thể đổi mật khẩu.',
      });
    } finally {
      setBusy(false);
    }
  }
  return (
    <AccountPage title={title}>
      <View style={s.tip}>
        <View style={s.icon}>
          <FontAwesomeIcon
            icon={faShieldHalved}
            color={colors.primary.main}
            size={21}
          />
        </View>
        <View style={s.copy}>
          <AppText variant="bodyMedium">Mật khẩu an toàn</AppText>
          <AppText color="sub" variant="caption">
            Dùng ít nhất 6 ký tự, gồm chữ hoa, chữ thường và số.
          </AppText>
        </View>
      </View>
      <View style={[account.card, s.form]}>
        {hasPassword && (
          <PasswordField
            current
            busy={busy}
            label="Mật khẩu hiện tại"
            value={current}
            onChange={change(setCurrent)}
            placeholder="Nhập mật khẩu hiện tại"
            error={error?.field === 'current' ? error.message : undefined}
          />
        )}
        <PasswordField
          busy={busy}
          label="Mật khẩu mới"
          value={next}
          onChange={change(setNext)}
          placeholder="Nhập mật khẩu mới"
          error={error?.field === 'next' ? error.message : undefined}
        />
        <PasswordField
          busy={busy}
          label="Xác nhận mật khẩu"
          value={confirm}
          onChange={change(setConfirm)}
          placeholder="Nhập lại mật khẩu mới"
          error={error?.field === 'confirm' ? error.message : undefined}
        />
        {error?.field === 'server' ? (
          <AppText color="danger" style={s.error}>
            {error.message}
          </AppText>
        ) : null}
      </View>
      <TouchableOpacity
        accessibilityRole="button"
        disabled={busy}
        style={s.button}
        onPress={save}
      >
        {busy ? (
          <ActivityIndicator color="white" />
        ) : (
          <AppText variant="button" color="white">
            {hasPassword ? 'Lưu mật khẩu mới' : title}
          </AppText>
        )}
      </TouchableOpacity>
    </AccountPage>
  );
}
const s = StyleSheet.create({
  tip: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#E7EFFF',
    borderRadius: 18,
  },
  icon: { backgroundColor: 'white', padding: 11, borderRadius: 22 },
  copy: { flex: 1, gap: 4 },
  form: { paddingTop: 20, paddingBottom: 4 },
  eye: {
    width: 40,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    minHeight: 52,
    borderRadius: 26,
    backgroundColor: colors.primary.main,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  error: { marginBottom: 16 },
});
