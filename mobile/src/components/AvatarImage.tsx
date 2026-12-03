import React, { useEffect, useState } from 'react';
import {
  View,
  Image,
  StyleSheet,
  StyleProp,
  ImageStyle,
  ViewStyle,
} from 'react-native';
import { AppText } from '@components/common';

/** Màu nền chữ cái đầu: cùng màu thương hiệu với bản web (#FA8B02) */
const INITIAL_BG = '#FA8B02';

interface AvatarImageProps {
  /** Link ảnh đại diện (có thể không có) */
  uri?: string | null;
  /** Tên người dùng, dùng để lấy chữ cái đầu khi không có ảnh */
  name?: string;
  /** Style của ảnh (nên có width, height, borderRadius) */
  style?: StyleProp<ImageStyle>;
}

/**
 * Ảnh đại diện người dùng (giống component Avatar của bản web).
 * Không có ảnh hoặc ảnh tải lỗi -> hiện chữ cái đầu của tên trên nền cam.
 */
export const AvatarImage: React.FC<AvatarImageProps> = ({ uri, name = '', style }) => {
  const [hasError, setHasError] = useState(false);

  // Đổi sang ảnh khác thì thử tải lại
  useEffect(() => {
    setHasError(false);
  }, [uri]);

  if (!uri || hasError) {
    const initial = name.trim().charAt(0).toUpperCase() || 'U';
    // Cỡ chữ theo kích thước avatar (khoảng 42% chiều rộng)
    const width = Number(StyleSheet.flatten(style)?.width) || 40;

    return (
      <View style={[style as StyleProp<ViewStyle>, styles.initialBox]}>
        <AppText style={[styles.initialText, { fontSize: width * 0.42 }]}>{initial}</AppText>
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={style}
      resizeMode="cover"
      onError={() => setHasError(true)}
    />
  );
};

const styles = StyleSheet.create({
  initialBox: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: INITIAL_BG,
  },
  initialText: {
    fontWeight: '700',
    color: '#FFFFFF',
    includeFontPadding: false,
  },
});
