import React from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../../store/authStore';
import { useT } from '@/hooks/useT';
import { Icon } from '../../ui/Icon';
import { LogOut } from 'lucide-react-native';

export function LogoutRow() {
  const { t } = useT();
  const router = useRouter();
  const clearAuth = useAuthStore((s) => s.clearAuth);

  const handleLogout = () => {
    Alert.alert(
      t('settings.logoutConfirmTitle', 'Sign Out?'),
      t('settings.logoutConfirmMsg', 'You will need your PIN or credentials to sign back in.'),
      [
        { text: t('common.cancel', 'Cancel'), style: 'cancel' },
        {
          text: t('settings.logout', 'Sign Out'),
          style: 'destructive',
          onPress: () => {
            clearAuth();
            router.replace('/(auth)/login' as any);
          },
        },
      ]
    );
  };

  return (
    <View className="mb-6">
      <TouchableOpacity
        onPress={handleLogout}
        className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-4 flex-row items-center justify-center gap-2 active:bg-rose-500/20"
      >
        <Icon icon={LogOut} size={18} color="#F43F5E" />
        <Text className="text-rose-400 font-bold text-sm">
          {t('settings.logout', 'Sign Out')}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
