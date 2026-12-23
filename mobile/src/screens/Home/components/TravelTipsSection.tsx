import React from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AppText, AppIcon } from '@components/common';
import { colors, fontFamilies, shadows } from '@theme';
import { SCREEN_NAMES } from '@constants/screenNames';
import {
  TRAVEL_ARTICLES,
  getReadTime,
  type TravelArticle,
} from '@screens/TravelTips/travelArticles';

const CARD_WIDTH = 250;

export const TravelTipsSection: React.FC = () => {
  const navigation = useNavigation<any>();

  // Bấm thẻ -> mở trang bài viết
  const handleTipPress = (article: TravelArticle) => {
    navigation.navigate(SCREEN_NAMES.TRAVEL_ARTICLE, { articleId: article.id });
  };

  const renderTipItem = ({ item }: { item: TravelArticle }) => (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.88}
      onPress={() => handleTipPress(item)}
    >
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: item.image }}
          style={styles.cardImage}
          resizeMode="cover"
        />
        <View style={styles.tagBadge}>
          <AppText style={styles.tagText}>{item.category}</AppText>
        </View>
      </View>

      <View style={styles.infoContainer}>
        <AppText style={styles.tipTitle} numberOfLines={2}>
          {item.title}
        </AppText>

        <View style={styles.metaRow}>
          <AppIcon
            name="clock"
            size={11}
            color={colors.text.muted}
            style={styles.clockIcon}
          />
          <AppText style={styles.readTimeText}>{getReadTime(item)}</AppText>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <AppText style={styles.sectionTitle}>Cẩm nang & Kinh nghiệm</AppText>
          <AppText style={styles.sectionSubtitle}>
            Kinh nghiệm hữu ích cho hành trình trọn vẹn
          </AppText>
        </View>
      </View>

      {/* Horizontal List */}
      <FlatList
        data={TRAVEL_ARTICLES}
        keyExtractor={(item) => item.id}
        renderItem={renderTipItem}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  titleGroup: {
    flex: 1,
  },
  sectionTitle: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 20,
    color: '#0F172A',
    lineHeight: 24,
  },
  sectionSubtitle: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 12,
    gap: 16,
  },
  card: {
    width: CARD_WIDTH,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    overflow: 'hidden',
    ...shadows.sm,
  },
  imageContainer: {
    width: '100%',
    height: 120,
    position: 'relative',
    backgroundColor: '#F1F5F9',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  tagBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  tagText: {
    fontFamily: fontFamilies.sfProText.medium,
    fontSize: 10,
    color: '#FFFFFF',
  },
  infoContainer: {
    padding: 12,
    justifyContent: 'space-between',
    minHeight: 80,
  },
  tipTitle: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 13,
    color: '#0F172A',
    lineHeight: 18,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  clockIcon: {
    marginRight: 4,
  },
  readTimeText: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 11,
    color: '#64748B',
  },
});

