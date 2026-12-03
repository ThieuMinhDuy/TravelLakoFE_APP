import React, { useState } from 'react';
import { View, StyleSheet, LayoutChangeEvent, Platform } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Rect,
  Circle,
  Ellipse,
} from 'react-native-svg';
import { AppText } from '@components/common';
import { fontFamilies } from '@theme';

const RADIUS = 28;

/** Màu chủ đạo của thẻ kính */
const GLASS_LIGHT = '#E2F0FF'; // góc trên bên trái
const GLASS_BLUE = '#A3CBFC'; // góc dưới bên phải

interface DiaryStatsGlassCardProps {
  /** Tiêu đề thẻ, vd: "Năm 2026 của bạn" hoặc "Hành trình của bạn" */
  title: string;
  trips: number;
  entries: number;
  photos: number;
  /** Tên chuyến đang diễn ra (chỉ hiện khi API có chuyến ongoing) */
  ongoingLabel?: string;
}

/** Một ô số liệu dạng viên kính trắng */
const GlassStat: React.FC<{ value: number; label: string }> = ({ value, label }) => (
  <View style={styles.statShadow}>
    <View style={styles.statPill}>
      <AppText style={styles.statValue}>{value}</AppText>
      <AppText style={styles.statLabel}>{label}</AppText>
    </View>
  </View>
);

/**
 * Thẻ thống kê "Năm … của bạn" theo phong cách Liquid Glass (iOS):
 * gradient xanh rất nhạt #E2F0FF → xanh nhạt #A3CBFC, quầng sáng ở góc dưới,
 * vệt sáng bóng mép trên, viền kính và bóng đổ cùng tông xanh.
 * Vẽ bằng react-native-svg.
 */
export const DiaryStatsGlassCard: React.FC<DiaryStatsGlassCardProps> = ({
  title,
  trips,
  entries,
  photos,
  ongoingLabel,
}) => {
  const [size, setSize] = useState({ width: 0, height: 0 });

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== size.width || height !== size.height) {
      setSize({ width, height });
    }
  };

  const { width: w, height: h } = size;

  return (
    <View style={styles.shadowWrapper}>
      <View style={styles.card} onLayout={onLayout}>
        {w > 0 && h > 0 && (
          <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
            <Defs>
              {/* 1. Thân kính: xanh nhạt góc trên trái → xanh dương góc dưới phải */}
              <LinearGradient id="diaryGlassBody" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={GLASS_LIGHT} />
                <Stop offset="0.5" stopColor="#C6DFFD" />
                <Stop offset="1" stopColor={GLASS_BLUE} />
              </LinearGradient>

              {/* 2. Quầng sáng ở góc dưới bên trái (ánh sáng xuyên qua kính) */}
              <RadialGradient id="diaryGlassGlowLight" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.75} />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
              </RadialGradient>

              {/* 3. Quầng xanh đậm ở góc dưới bên phải tạo chiều sâu */}
              <RadialGradient id="diaryGlassGlowBlue" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#7FB4F8" stopOpacity={0.3} />
                <Stop offset="1" stopColor="#7FB4F8" stopOpacity={0} />
              </RadialGradient>

              {/* 4. Vệt sáng bóng (specular) ở mép trên */}
              <LinearGradient id="diaryGlassSpecular" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.85} />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
              </LinearGradient>

              {/* 5. Viền kính: trắng sáng góc trên trái → xanh góc dưới phải */}
              <LinearGradient id="diaryGlassEdge" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={1} />
                <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.45} />
                <Stop offset="1" stopColor="#D6E8FF" stopOpacity={0.9} />
              </LinearGradient>
            </Defs>

            <Rect x={0} y={0} width={w} height={h} rx={RADIUS} fill="url(#diaryGlassBody)" />

            <Circle cx={w * 0.12} cy={h * 1.02} r={h * 0.75} fill="url(#diaryGlassGlowLight)" />
            <Circle cx={w * 0.95} cy={h * 0.95} r={h * 0.8} fill="url(#diaryGlassGlowBlue)" />

            <Ellipse
              cx={w * 0.35}
              cy={0}
              rx={w * 0.6}
              ry={h * 0.3}
              fill="url(#diaryGlassSpecular)"
            />

            <Rect
              x={1.5}
              y={1.5}
              width={w - 3}
              height={h - 3}
              rx={RADIUS - 1.5}
              fill="none"
              stroke="url(#diaryGlassEdge)"
              strokeWidth={2}
            />
          </Svg>
        )}

        {/* Nội dung */}
        <View style={styles.header}>
          <AppText style={styles.title}>{title}</AppText>
          {ongoingLabel ? (
            <View style={styles.ongoingPill}>
              <View style={styles.ongoingDot} />
              <AppText style={styles.ongoingText} numberOfLines={1}>
                Đang đi: {ongoingLabel}
              </AppText>
            </View>
          ) : null}
        </View>

        <View style={styles.statsRow}>
          <GlassStat value={trips} label="Chuyến đi" />
          <GlassStat value={entries} label="Bài viết" />
          <GlassStat value={photos} label="Ảnh" />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  // Bóng đổ xanh lan nhẹ (tách khỏi view có overflow: hidden để iOS không cắt bóng)
  shadowWrapper: {
    borderRadius: RADIUS,
    marginBottom: 26,
    backgroundColor: GLASS_LIGHT,
    ...Platform.select({
      ios: {
        shadowColor: GLASS_BLUE,
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 18,
      },
      android: {
        elevation: 7,
        shadowColor: GLASS_BLUE,
      },
    }),
  },
  card: {
    borderRadius: RADIUS,
    overflow: 'hidden',
    padding: 18,
    // Viền mảnh bên ngoài cùng tông xanh
    borderWidth: 1,
    borderColor: 'rgba(163, 203, 252, 0.6)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  title: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 18,
    color: '#0F2A4A',
  },
  ongoingPill: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  ongoingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#14B8A6',
  },
  ongoingText: {
    flexShrink: 1,
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 11,
    color: '#1E3A5F',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  // Bóng mềm cho từng viên kính số liệu
  statShadow: {
    flex: 1,
    borderRadius: 22,
    ...Platform.select({
      ios: {
        shadowColor: '#3B7DD8',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
        shadowColor: '#3B7DD8',
      },
    }),
  },
  // Viên kính trắng chứa từng số liệu
  statPill: {
    paddingTop: 22,
    paddingBottom: 14,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.95)',
  },
  statValue: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 32,
    lineHeight: 38,
    color: '#0F172A',
  },
  statLabel: {
    fontFamily: fontFamilies.sfProText.medium,
    fontSize: 13,
    color: '#475569',
    marginTop: 2,
  },
});
