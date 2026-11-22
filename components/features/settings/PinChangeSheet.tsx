import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, Alert } from 'react-native';
import { useSettingsStore } from '../../../store/settingsStore';
import { useT } from '@/hooks/useT';
import { Icon } from '../../ui/Icon';
import { X, Lock } from 'lucide-react-native';

interface PinChangeSheetProps {
  visible: boolean;
  onClose: () => void;
}

export function PinChangeSheet({ visible, onClose }: PinChangeSheetProps) {
  const { t } = useT();
  const { userPin, setUserPin } = useSettingsStore();

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  const handleSave = () => {
    if (currentPin !== userPin) {
      Alert.alert(t('common.error', 'Error'), t('settings.wrongCurrentPin', 'Current PIN does not match.'));
      return;
    }
    if (newPin.length < 4) {
      Alert.alert(t('common.error', 'Error'), t('settings.pinTooShort', 'PIN must be at least 4 digits.'));
      return;
    }
    if (newPin !== confirmPin) {
      Alert.alert(t('common.error', 'Error'), t('settings.pinsDoNotMatch', 'New PIN and confirmation do not match.'));
      return;
    }

    setUserPin(newPin);
    Alert.alert(t('settings.pinUpdatedTitle', 'PIN Updated'), t('settings.pinUpdatedMsg', 'Your security PIN has been changed.'));
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View className="flex-1 bg-black/75 justify-end">
        <View className="bg-[#25211B] rounded-t-3xl border-t border-[#35302A] p-6 pb-8">
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center gap-2">
              <Icon icon={Lock} size={18} color="#E0A01B" />
              <Text className="text-white text-base font-bold">
                {t('settings.changePinTitle', 'Change Security PIN')}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Icon icon={X} size={20} color="#A39B8F" />
            </TouchableOpacity>
          </View>

          <View className="gap-3 mb-5">
            <View>
              <Text className="text-[#A39B8F] text-xs font-semibold uppercase mb-1">
                {t('settings.currentPin', 'Current PIN')}
              </Text>
              <TextInput
                value={currentPin}
                onChangeText={setCurrentPin}
                secureTextEntry
                keyboardType="numeric"
                maxLength={6}
                placeholder="••••"
                placeholderTextColor="#7A7265"
                className="w-full bg-[#1D1A16] border border-[#35302A] rounded-xl px-3 py-2.5 text-white text-center text-lg font-mono"
              />
            </View>

            <View>
              <Text className="text-[#A39B8F] text-xs font-semibold uppercase mb-1">
                {t('settings.newPin', 'New PIN')}
              </Text>
              <TextInput
                value={newPin}
                onChangeText={setNewPin}
                secureTextEntry
                keyboardType="numeric"
                maxLength={6}
                placeholder="••••"
                placeholderTextColor="#7A7265"
                className="w-full bg-[#1D1A16] border border-[#35302A] rounded-xl px-3 py-2.5 text-white text-center text-lg font-mono"
              />
            </View>

            <View>
              <Text className="text-[#A39B8F] text-xs font-semibold uppercase mb-1">
                {t('settings.confirmNewPin', 'Confirm New PIN')}
              </Text>
              <TextInput
                value={confirmPin}
                onChangeText={setConfirmPin}
                secureTextEntry
                keyboardType="numeric"
                maxLength={6}
                placeholder="••••"
                placeholderTextColor="#7A7265"
                className="w-full bg-[#1D1A16] border border-[#35302A] rounded-xl px-3 py-2.5 text-white text-center text-lg font-mono"
              />
            </View>
          </View>

          <TouchableOpacity
            onPress={handleSave}
            className="w-full py-3.5 rounded-xl bg-amber-500 active:bg-amber-600 items-center justify-center"
          >
            <Text className="text-[#14110C] font-bold text-sm">
              {t('settings.savePin', 'Update PIN')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
