import React from 'react';
import { View, Image, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import { faImage } from '@fortawesome/free-regular-svg-icons';
import { AppText } from '@components/common';
import { fontFamilies } from '@theme';

/** Màu nền ô ảnh trống (xanh nhạt giống mockup) */
export const DIARY_PLACEHOLDER_BG = '#DCE7F7';
const PLACEHOLDER_FG = '#5B7DB1';

interface DiaryCoverImageProps {
  /** Ảnh nhật ký đã upload; không có thì hiện ô trống */
  uri?: string;
  style?: StyleProp<ViewStyle>;
  iconSize?: number;
  /** Chữ dưới icon khi chưa có ảnh (bỏ trống để chỉ hiện icon) */
  emptyLabel?: string;
}

/**
 * Ảnh bìa nhật ký — chỉ dùng ảnh người dùng đã upload.
 * Chưa có ảnh: ô xanh nhạt + icon ảnh (không dùng ảnh mẫu / ảnh thành phố).
 */
export const DiaryCoverImage: React.FC<DiaryCoverImageProps> = ({
  uri,
  style,
  iconSize = 28,
  emptyLabel,
}) => {
  if (uri) {
    return (
      <View style={[styles.container, style]}>
        <Image source={{ uri }} style={styles.image} resizeMode="cover" />
      </View>
    );
  }

  return (
    <View style={[styles.container, styles.placeholder, style]}>
      <FontAwesomeIcon icon={faImage} size={iconSize} color={PLACEHOLDER_FG} />
      {emptyLabel ? <AppText style={styles.label}>{emptyLabel}</AppText> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: DIARY_PLACEHOLDER_BG,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: fontFamilies.sfProText.medium,
    fontSize: 12,
    color: PLACEHOLDER_FG,
    marginTop: 6,
  },
});
