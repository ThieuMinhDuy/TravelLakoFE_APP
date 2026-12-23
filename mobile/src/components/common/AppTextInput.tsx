import React, { useState } from 'react';
import {
  View,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { colors, typography, spacing, radius } from '@theme';
import { AppText } from './AppText';

export interface AppTextInputProps extends TextInputProps {
  appearance?: 'default' | 'account';
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  isPassword?: boolean;
  containerStyle?: ViewStyle;
  inputContainerStyle?: ViewStyle;
}

export const AppTextInput: React.FC<AppTextInputProps> = ({
  appearance = 'default',
  label,
  error,
  helperText,
  leftIcon,
  rightIcon,
  isPassword = false,
  secureTextEntry,
  containerStyle,
  inputContainerStyle,
  style,
  onFocus,
  onBlur,
  editable = true,
  ...rest
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleFocus = (e: any) => {
    setIsFocused(true);
    onFocus?.(e);
  };

  const handleBlur = (e: any) => {
    setIsFocused(false);
    onBlur?.(e);
  };

  // Determine border color based on state
  const getBorderColor = () => {
    if (error) return colors.border.error;
    if (isFocused) return colors.border.focused;
    return appearance === 'account' ? '#DCE3EE' : '#2F5ABD';
  };

  const effectiveSecureTextEntry = isPassword ? !showPassword : secureTextEntry;

  return (
    <View style={[styles.container, containerStyle]}>
      {label && (
        <AppText variant="captionMedium" color="main" style={styles.label}>
          {label}
        </AppText>
      )}

      <View
        style={[
          styles.inputContainer,
          appearance === 'account' && styles.accountInput,
          rest.multiline && styles.multilineInput,
          {
            borderColor: getBorderColor(),
            backgroundColor: editable
              ? colors.background.surface
              : colors.background.subtle,
          },
          inputContainerStyle,
        ]}
      >
        {leftIcon && <View style={styles.leftIconContainer}>{leftIcon}</View>}

        <TextInput
          style={[styles.input, style]}
          placeholderTextColor={colors.text.muted}
          editable={editable}
          secureTextEntry={effectiveSecureTextEntry}
          onFocus={handleFocus}
          onBlur={handleBlur}
          {...rest}
        />

        {isPassword ? (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setShowPassword(prev => !prev)}
            style={styles.eyeToggle}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <AppText
              variant="caption"
              color={showPassword ? 'primary' : 'muted'}
            >
              {showPassword ? 'Ẩn' : 'Hiện'}
            </AppText>
          </TouchableOpacity>
        ) : (
          rightIcon && (
            <View style={styles.rightIconContainer}>{rightIcon}</View>
          )
        )}
      </View>

      {error ? (
        <AppText variant="caption" color="danger" style={styles.message}>
          {error}
        </AppText>
      ) : helperText ? (
        <AppText variant="caption" color="muted" style={styles.message}>
          {helperText}
        </AppText>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  label: {
    marginBottom: spacing.xs,
  },
  accountInput: {
    minHeight: 50,
    borderRadius: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
  },
  multilineInput: {
    borderRadius: radius.lg,
    alignItems: 'flex-start',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.2,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    minHeight: 36,
  },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.text.main,
    paddingVertical: spacing.sm,
  },
  leftIconContainer: {
    marginRight: spacing.sm,
  },
  rightIconContainer: {
    marginLeft: spacing.sm,
  },
  eyeToggle: {
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xxs,
  },
  message: {
    marginTop: spacing.xxs + 2,
    marginLeft: spacing.xs,
  },
});
