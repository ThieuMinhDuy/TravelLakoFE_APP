import React from 'react';
import { View, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { AppText, AppIcon } from '@components/common';
import { fontFamilies, shadows } from '@theme';
import type { City } from '@appTypes';

interface CityCardProps {
  city: City;
  onPress: () => void;
}

/** Thẻ thành phố trong lưới 2 cột: ảnh phủ kín, tên ở dải tối phía dưới */
export const CityCard: React.FC<CityCardProps> = ({ city, onPress }) => {
  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.88} onPress={onPress}>
      {city.image ? (
        <Image source={{ uri: city.image }} style={styles.image} resizeMode="cover" />
      ) : (
        <View style={[styles.image, styles.placeholder]}>
          <AppIcon name="location" size={28} color="#5B7DB1" />
        </View>
      )}

      {/* Dải tên thành phố */}
      <View style={styles.nameBar}>
        <AppText style={styles.name} numberOfLines={1}>
          {city.name}
        </AppText>
        {city.country ? (
          <AppText style={styles.country} numberOfLines={1}>
            {city.country}
          </AppText>
        ) : null}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: '48%',
    height: 170,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#DCE7F7',
    ...shadows.sm,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 40,
  },
  nameBar: {
    position: 'absolute',
    left: 8,
    right: 8,
    bottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: 'rgba(30, 41, 59, 0.7)',
  },
  name: {
    fontFamily: fontFamilies.sfProDisplay.bold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  country: {
    fontFamily: fontFamilies.sfProText.regular,
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 1,
  },
});
