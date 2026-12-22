import React, { useState, useEffect } from 'react';
import {
  View,
  Modal,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import { faXmark, faPen, faWallet } from '@fortawesome/free-solid-svg-icons';
import { AppText, AppButton, AppTextInput } from '@components/common';
import { colors, spacing, radius, shadows } from '@theme';
import { tripService } from '@services';
import type { Trip } from '@appTypes';

export interface EditTripModalProps {
  visible: boolean;
  trip: Trip;
  onClose: () => void;
  onSuccess: () => void;
}

export const EditTripModal: React.FC<EditTripModalProps> = ({
  visible,
  trip,
  onClose,
  onSuccess,
}) => {
  const [title, setTitle] = useState('');
  const [budget, setBudget] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Nạp lại dữ liệu chuyến đi mỗi lần mở modal
  useEffect(() => {
    if (visible) {
      setTitle(trip.title);
      setBudget(trip.budget ? String(trip.budget) : '');
    }
  }, [visible, trip]);

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Thông báo', 'Vui lòng nhập tên chuyến đi.');
      return;
    }

    const numBudget = Number(budget.replace(/\D/g, '')) || 0;

    try {
      setIsSubmitting(true);
      await tripService.updateTripMetadata(trip._id, {
        title: title.trim(),
        budget: numBudget,
      });

      Alert.alert('Thành công', 'Đã cập nhật thông tin chuyến đi!', [
        {
          text: 'OK',
          onPress: () => {
            onClose();
            onSuccess();
          },
        },
      ]);
    } catch (error: any) {
      Alert.alert('Lỗi', error?.message || 'Không thể cập nhật chuyến đi. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <View style={styles.sheetContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <View style={styles.headerIcon}>
                <FontAwesomeIcon icon={faPen} size={15} color={colors.primary.main} />
              </View>
              <AppText variant="h3" color="main">
                Chỉnh Sửa Chuyến Đi
              </AppText>
            </View>

            <TouchableOpacity
              onPress={handleClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.closeBtn}
            >
              <FontAwesomeIcon icon={faXmark} size={18} color={colors.text.muted} />
            </TouchableOpacity>
          </View>

          {/* Form */}
          <ScrollView
            contentContainerStyle={styles.formContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <AppTextInput
              label="Tên chuyến đi *"
              placeholder="VD: Du lịch Đà Nẵng 3 ngày 2 đêm"
              value={title}
              onChangeText={setTitle}
              leftIcon={<FontAwesomeIcon icon={faPen} size={14} color={colors.text.muted} />}
            />

            <AppTextInput
              label="Ngân sách dự kiến (VNĐ)"
              placeholder="VD: 5000000"
              value={budget}
              onChangeText={setBudget}
              keyboardType="numeric"
              leftIcon={<FontAwesomeIcon icon={faWallet} size={14} color={colors.text.muted} />}
            />

            <AppText variant="tiny" color="muted" style={styles.dateHint}>
              Ngày đi và về được thiết lập khi tạo chuyến đi và không thể thay đổi.
            </AppText>
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <AppButton
              title="Lưu Thay Đổi"
              onPress={handleSave}
              variant="primary"
              size="md"
              isLoading={isSubmitting}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: colors.background.app,
    borderTopLeftRadius: radius.round,
    borderTopRightRadius: radius.round,
    ...shadows.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.background.surface,
    borderTopLeftRadius: radius.round,
    borderTopRightRadius: radius.round,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.primary.soft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  closeBtn: {
    padding: spacing.xs,
  },
  formContent: {
    padding: spacing.md,
  },
  dateHint: {
    marginTop: spacing.xs,
  },
  footer: {
    padding: spacing.md,
    backgroundColor: colors.background.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
});
