import React from 'react';
import { View, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { ScreenWrapper, AppText, AppIcon, EmptyState } from '@components/common';
import { colors, fontFamilies } from '@theme';
import { SCREEN_NAMES } from '@constants/screenNames';
import type { RootStackParamList } from '@navigation/types';
import { TRAVEL_ARTICLES, getArticleById, getReadTime } from './travelArticles';

/** Màn đọc bài "Cẩm nang & Kinh nghiệm", trình bày kiểu một trang báo */
export const TravelArticleScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<RootStackParamList, 'TravelArticleScreen'>>();
  const article = getArticleById(route.params.articleId);

  // Các bài khác cho mục "Đọc thêm"
  const otherArticles = TRAVEL_ARTICLES.filter((item) => item.id !== route.params.articleId);

  // Mở bài khác: thay bài hiện tại (không chồng nhiều màn bài viết lên nhau)
  const openArticle = (articleId: string) => {
    navigation.replace(SCREEN_NAMES.TRAVEL_ARTICLE, { articleId });
  };

  // Phần đầu trang kiểu măng-sét tờ báo
  const header = (
    <View style={styles.masthead}>
      <View style={styles.mastheadRow}>
        <TouchableOpacity
          style={styles.headerSide}
          activeOpacity={0.7}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <AppIcon name="chevronLeft" size={18} color="#0F172A" />
        </TouchableOpacity>
        <AppText style={styles.mastheadTitle}>CẨM NANG DU LỊCH</AppText>
        <View style={styles.headerSide} />
      </View>
      <View style={styles.ruleThick} />
      <View style={styles.ruleThin} />
    </View>
  );

  if (!article) {
    return (
      <ScreenWrapper noPadding backgroundColor="#FFFFFF" safeAreaEdges={['top']} header={header}>
        <EmptyState
          title="Không tìm thấy bài viết"
          actionTitle="Quay lại"
          onAction={() => navigation.goBack()}
          style={styles.centerBox}
        />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper
      scrollable
      noPadding
      backgroundColor="#FFFFFF"
      safeAreaEdges={['top']}
      header={header}
      contentContainerStyle={styles.scrollContent}
    >
      {/* Chuyên mục */}
      <AppText style={styles.kicker}>{article.category.toUpperCase()}</AppText>

      {/* Tiêu đề bài */}
      <AppText style={styles.headline}>{article.title}</AppText>

      {/* Dòng tác giả + thời gian đọc */}
      <View style={styles.byline}>
        <AppText style={styles.bylineText}>Cẩm nang TravelLako</AppText>
        <AppText style={styles.bylineDot}>·</AppText>
        <AppText style={styles.bylineText}>{getReadTime(article)}</AppText>
      </View>

      {/* Ảnh + chú thích */}
      <Image source={{ uri: article.image }} style={styles.cover} resizeMode="cover" />
      <AppText style={styles.caption}>{article.imageCaption}</AppText>

      {/* Sapo (đoạn mở đầu) */}
      <AppText style={styles.summary}>{article.summary}</AppText>

      {/* Nội dung các mục */}
      {article.sections.map((section) => (
        <View key={section.heading} style={styles.section}>
          <AppText style={styles.sectionHeading}>{section.heading}</AppText>

          {section.paragraphs.map((paragraph, index) => (
            <AppText key={index} style={styles.paragraph}>
              {paragraph}
            </AppText>
          ))}

          {section.bullets?.map((bullet, index) => (
            <View key={index} style={styles.bulletRow}>
              <AppText style={styles.bulletDot}>•</AppText>
              <AppText style={styles.bulletText}>{bullet}</AppText>
            </View>
          ))}
        </View>
      ))}

      {/* Hộp lời khuyên */}
      <View style={styles.tipBox}>
        <AppText style={styles.tipLabel}>LỜI KHUYÊN</AppText>
        <AppText style={styles.tipText}>{article.tip}</AppText>
      </View>

      {/* Dấu kết bài */}
      <AppText style={styles.endMark}>■</AppText>

      {/* Đọc thêm */}
      {otherArticles.length > 0 && (
        <View style={styles.readMore}>
          <View style={styles.ruleThick} />
          <AppText style={styles.readMoreTitle}>ĐỌC THÊM</AppText>

          {otherArticles.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.readMoreItem}
              activeOpacity={0.8}
              onPress={() => openArticle(item.id)}
            >
              <Image source={{ uri: item.image }} style={styles.readMoreImage} />
              <View style={styles.readMoreInfo}>
                <AppText style={styles.readMoreKicker}>{item.category.toUpperCase()}</AppText>
                <AppText style={styles.readMoreHeadline} numberOfLines={3}>
                  {item.title}
                </AppText>
                <AppText style={styles.readMoreMeta}>{getReadTime(item)}</AppText>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  // Măng-sét
  masthead: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
  },
  mastheadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  headerSide: {
    minWidth: 40,
    height: 32,
    justifyContent: 'center',
  },
  mastheadTitle: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 15,
    letterSpacing: 3,
    color: '#0F172A',
  },
  ruleThick: {
    height: 3,
    backgroundColor: '#0F172A',
  },
  ruleThin: {
    height: 1,
    backgroundColor: '#0F172A',
    marginTop: 2,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 40,
  },
  // Đầu bài
  kicker: {
    fontFamily: fontFamilies.sfProText.bold,
    fontSize: 12,
    letterSpacing: 1.5,
    color: colors.primary.main,
  },
  headline: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 28,
    lineHeight: 35,
    color: '#0F172A',
    marginTop: 8,
  },
  byline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#E2E8F0',
  },
  bylineText: {
    fontFamily: fontFamilies.sfProText.medium,
    fontSize: 12,
    color: '#475569',
  },
  bylineDot: {
    fontSize: 12,
    color: '#94A3B8',
  },
  cover: {
    width: '100%',
    height: 220,
    marginTop: 18,
    backgroundColor: '#DCE7F7',
  },
  caption: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 12,
    fontStyle: 'italic',
    color: '#64748B',
    marginTop: 6,
  },
  summary: {
    fontFamily: fontFamilies.sfProText.semiBold,
    fontSize: 17,
    lineHeight: 27,
    color: '#0F172A',
    marginTop: 18,
  },
  // Nội dung
  section: {
    marginTop: 20,
  },
  sectionHeading: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 19,
    lineHeight: 25,
    color: '#0F172A',
    marginBottom: 8,
  },
  paragraph: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 16,
    lineHeight: 26,
    color: '#1E293B',
    marginBottom: 10,
  },
  bulletRow: {
    flexDirection: 'row',
    marginBottom: 6,
    paddingLeft: 4,
  },
  bulletDot: {
    width: 16,
    fontSize: 16,
    lineHeight: 26,
    color: colors.primary.main,
  },
  bulletText: {
    flex: 1,
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 16,
    lineHeight: 26,
    color: '#1E293B',
  },
  // Lời khuyên
  tipBox: {
    marginTop: 22,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary.main,
    backgroundColor: colors.primary.soft,
  },
  tipLabel: {
    fontFamily: fontFamilies.sfProText.bold,
    fontSize: 12,
    letterSpacing: 1.5,
    color: colors.primary.main,
    marginBottom: 6,
  },
  tipText: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 15,
    lineHeight: 24,
    fontStyle: 'italic',
    color: '#0F172A',
  },
  endMark: {
    alignSelf: 'flex-end',
    fontSize: 12,
    color: '#0F172A',
    marginTop: 12,
  },
  // Đọc thêm
  readMore: {
    marginTop: 28,
  },
  readMoreTitle: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 15,
    letterSpacing: 3,
    color: '#0F172A',
    marginTop: 10,
    marginBottom: 6,
  },
  readMoreItem: {
    flexDirection: 'row',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  readMoreImage: {
    width: 96,
    height: 72,
    backgroundColor: '#DCE7F7',
  },
  readMoreInfo: {
    flex: 1,
    marginLeft: 12,
  },
  readMoreKicker: {
    fontFamily: fontFamilies.sfProText.bold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: colors.primary.main,
  },
  readMoreHeadline: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 15,
    lineHeight: 20,
    color: '#0F172A',
    marginTop: 3,
  },
  readMoreMeta: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 11,
    color: '#64748B',
    marginTop: 4,
  },
});
