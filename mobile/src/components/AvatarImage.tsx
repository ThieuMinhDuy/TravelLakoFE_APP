import React, { useEffect, useState } from 'react';
import { Image, StyleProp, ImageStyle } from 'react-native';
import { IMAGES } from '@assets';

interface AvatarImageProps {
  /** Link ảnh đại diện (có thể không có) */
  uri?: string | null;
  style?: StyleProp<ImageStyle>;
}

/**
 * Ảnh đại diện người dùng.
 * Không có link hoặc link bị hỏng -> hiện ảnh đại diện mặc định.
 */
export const AvatarImage: React.FC<AvatarImageProps> = ({ uri, style }) => {
  const [hasError, setHasError] = useState(false);

  // Đổi sang ảnh khác thì thử tải lại
  useEffect(() => {
    setHasError(false);
  }, [uri]);

  const showDefault = !uri || hasError;

  return (
    <Image
      source={showDefault ? IMAGES.avatarDefault : { uri }}
      style={style}
      resizeMode="cover"
      onError={() => setHasError(true)}
    />
  );
};
