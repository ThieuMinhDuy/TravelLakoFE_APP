import React from 'react';
import { View, StyleSheet, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { AppText, AppIcon } from '@components/common';
import { colors, fontFamilies } from '@theme';

interface DiaryPhotoGridProps {
  photos: string[];
  max: number;
  /** Số ảnh đang được tải lên (hiển thị ô chờ) */
  uploadingCount: number;
  disabled?: boolean;
  onAddPress: () => void;
  onOpenPhoto: (index: number) => void;
  onRemovePhoto: (index: number) => void;
  onSetCover: (index: number) => void;
}

/**
 * Lưới ảnh kỷ niệm 3 cột: chạm để xem lớn, xóa ảnh, đặt làm ảnh bìa (ảnh đầu tiên).
 */
export const DiaryPhotoGrid: React.FC<DiaryPhotoGridProps> = ({
  photos,
  max,
  uploadingCount,
  disabled = false,
  onAddPress,
  onOpenPhoto,
  onRemovePhoto,
  onSetCover,
}) => {
  const canAdd = photos.length + uploadingCount < max;

  return (
    <View>
      <View style={styles.labelRow}>
        <AppText style={styles.label}>Ảnh kỷ niệm chuyến đi</AppText>
        <AppText style={styles.counter}>
          {photos.length}/{max}
        </AppText>
      </View>

      <View style={styles.grid}>
        {photos.map((url, index) => (
          <View key={`${url}-${index}`} style={styles.cell}>
            <TouchableOpacity
              style={styles.tile}
              activeOpacity={0.85}
              onPress={() => onOpenPhoto(index)}
            >
              <Image source={{ uri: url }} style={styles.image} />

              {index === 0 ? (
                <View style={styles.coverBadge}>
                  <AppText style={styles.coverBadgeText}>Ảnh bìa</AppText>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.setCoverButton}
                  activeOpacity={0.8}
                  disabled={disabled}
                  onPress={() => onSetCover(index)}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                >
                  <AppIcon name="star" size={9} color="#FFFFFF" />
                  <AppText style={styles.setCoverText}>Đặt bìa</AppText>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.removeButton}
                activeOpacity={0.8}
                disabled={disabled}
                onPress={() => onRemovePhoto(index)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <AppIcon name="close" size={11} color="#FFFFFF" />
              </TouchableOpacity>
            </TouchableOpacity>
          </View>
        ))}

        {Array.from({ length: uploadingCount }, (_, i) => (
          <View key={`uploading-${i}`} style={styles.cell}>
            <View style={[styles.tile, styles.uploadingTile]}>
              <ActivityIndicator size="small" color={colors.primary.main} />
              <AppText style={styles.uploadingText}>Đang tải...</AppText>
            </View>
          </View>
        ))}

        {canAdd && (
          <View style={styles.cell}>
            <TouchableOpacity
              style={[styles.tile, styles.addTile, disabled && styles.addTileDisabled]}
              activeOpacity={0.8}
              disabled={disabled}
              onPress={onAddPress}
            >
              <AppText style={styles.addPlus}>+</AppText>
              <AppText style={styles.addText}>Thêm ảnh</AppText>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <AppText style={styles.hint}>
        Tối đa {max} ảnh PNG, JPG hoặc WEBP, mỗi ảnh không quá 5MB. Chạm vào ảnh để xem lớn.
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    fontFamily: fontFamilies.sfProText.medium,
    fontSize: 13,
    color: '#0F172A',
  },
  counter: {
    fontFamily: fontFamilies.sfProText.medium,
    fontSize: 12,
    color: '#64748B',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  cell: {
    width: '33.333%',
    padding: 4,
  },
  tile: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#F1F5F9',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  coverBadge: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: colors.primary.main,
  },
  coverBadgeText: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 10,
    color: '#FFFFFF',
  },
  setCoverButton: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
  },
  setCoverText: {
    fontFamily: fontFamilies.sfProText.medium,
    fontSize: 10,
    color: '#FFFFFF',
  },
  removeButton: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadingTile: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadingText: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 11,
    color: '#64748B',
    marginTop: 6,
  },
  addTile: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary.border,
    backgroundColor: colors.primary.soft,
  },
  addTileDisabled: {
    opacity: 0.5,
  },
  addPlus: {
    fontFamily: fontFamilies.sfProDisplay.medium,
    fontSize: 26,
    lineHeight: 30,
    color: colors.primary.main,
  },
  addText: {
    fontFamily: fontFamilies.sfProText.medium,
    fontSize: 12,
    color: colors.primary.main,
  },
  hint: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 11,
    color: colors.text.muted,
    marginTop: 6,
  },
});
