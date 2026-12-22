import React, { useEffect, useState } from 'react';
import {
  View,
  Image,
  StyleSheet,
  StyleProp,
  ImageStyle,
  ViewStyle,
  ImageResizeMode,
} from 'react-native';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import { faImage } from '@fortawesome/free-regular-svg-icons';

/**
 * Một số máy chủ ảnh (vd: Wikimedia) chặn User-Agent mặc định của Android (okhttp) -> lỗi 403.
 * Gửi kèm User-Agent riêng của app để ảnh tải được bình thường.
 */
const IMAGE_HEADERS = { 'User-Agent': 'TravelLakoApp/1.0 (React Native mobile app)' };

interface PlaceImageProps {
  /** Link ảnh của địa điểm / thành phố (từ API) */
  uri?: string | null;
  style?: StyleProp<ImageStyle>;
  resizeMode?: ImageResizeMode;
  /** Cỡ icon của ảnh tạm khi không có ảnh */
  iconSize?: number;
}

/**
 * Ảnh địa điểm / thành phố.
 * Không có ảnh hoặc ảnh tải lỗi -> hiện ảnh tạm (nền xám nhạt + icon khung ảnh).
 */
export const PlaceImage: React.FC<PlaceImageProps> = ({
  uri,
  style,
  resizeMode = 'cover',
  iconSize = 32,
}) => {
  const [hasError, setHasError] = useState(false);

  // Đổi sang ảnh khác thì thử tải lại
  useEffect(() => {
    setHasError(false);
  }, [uri]);

  if (!uri || hasError) {
    return (
      <View style={[style as StyleProp<ViewStyle>, styles.placeholder]}>
        <FontAwesomeIcon icon={faImage} size={iconSize} color={PLACEHOLDER_ICON} />
      </View>
    );
  }

  return (
    <Image
      source={{ uri, headers: IMAGE_HEADERS }}
      style={style}
      resizeMode={resizeMode}
      onError={() => setHasError(true)}
    />
  );
};

const PLACEHOLDER_BG = '#EFEFF1';
const PLACEHOLDER_ICON = '#9A9DA3';

const styles = StyleSheet.create({
  placeholder: {
    backgroundColor: PLACEHOLDER_BG,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
