import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  FlatList,
  Image,
  TouchableOpacity,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, AppIcon } from '@components/common';
import { fontFamilies } from '@theme';

interface DiaryPhotoViewerProps {
  photos: string[];
  /** Vị trí ảnh đang mở; `null` = đóng */
  initialIndex: number | null;
  title?: string;
  onClose: () => void;
}

/** Xem ảnh kỷ niệm toàn màn hình, vuốt ngang để chuyển ảnh */
export const DiaryPhotoViewer: React.FC<DiaryPhotoViewerProps> = ({
  photos,
  initialIndex,
  title,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const listRef = useRef<FlatList<string>>(null);
  const [currentIndex, setCurrentIndex] = useState(initialIndex ?? 0);
  const visible = initialIndex !== null && photos.length > 0;

  useEffect(() => {
    if (initialIndex !== null) {
      setCurrentIndex(initialIndex);
    }
  }, [initialIndex]);

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / width);
    setCurrentIndex(Math.max(0, Math.min(index, photos.length - 1)));
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
          <View style={styles.headerText}>
            <AppText style={styles.title} numberOfLines={1}>
              {title || 'Ảnh kỷ niệm'}
            </AppText>
            <AppText style={styles.counter}>
              {Math.min(currentIndex + 1, photos.length)} / {photos.length}
            </AppText>
          </View>
          <TouchableOpacity
            onPress={onClose}
            style={styles.closeButton}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <AppIcon name="close" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {visible && (
          <FlatList
            ref={listRef}
            data={photos}
            keyExtractor={(item, index) => `${item}-${index}`}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={Math.min(initialIndex ?? 0, photos.length - 1)}
            getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
            onMomentumScrollEnd={handleScrollEnd}
            renderItem={({ item }) => (
              <View style={[styles.slide, { width }]}>
                <Image
                  source={{ uri: item }}
                  style={{ width, height: height * 0.7 }}
                  resizeMode="contain"
                />
              </View>
            )}
          />
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  headerText: {
    flex: 1,
    marginRight: 12,
  },
  title: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 17,
    color: '#FFFFFF',
  },
  counter: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 2,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
