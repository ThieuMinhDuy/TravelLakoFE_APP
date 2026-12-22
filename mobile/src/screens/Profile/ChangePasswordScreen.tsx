import React, { useState } from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import { faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons';
import { AppTextInput } from '@components/common';
import { colors } from '@theme';
import { AccountPage } from './AccountUI';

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
  const [current, setCurrent] = useState('');
  return (
    <AccountPage title="Đổi mật khẩu">
      <PasswordField
        current
        busy={false}
        label="Mật khẩu hiện tại"
        value={current}
        onChange={setCurrent}
        placeholder="Nhập mật khẩu hiện tại"
      />
    </AccountPage>
  );
}

const s = StyleSheet.create({
  eye: {
    width: 40,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
