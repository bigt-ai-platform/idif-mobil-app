import { T } from '@/components/ui/T';
import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import { ChevronRight, LockKeyhole, ShieldCheck } from 'lucide-react-native';
import { SignInForm } from '@/components/features/auth';
import { LanguageSwitch } from '@/components/ui/LanguageSwitch';
import { useT } from '@/hooks/useT';

const colors = {
  background: '#16130E',
  surfaceLow: '#1E1B16',
  surface: '#231F1A',
  surfaceHigh: '#2D2924',
  surfaceHighest: '#38342E',
  text: '#E9E1D8',
  muted: '#D5C4AE',
  outline: '#9D8F7A',
  primary: '#FFBB39',
  success: '#61DE97',
  onPrimary: '#432C00',
};

export default function SignInScreen(): React.JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useT();

  return (
    <SafeAreaView
      className="flex-1"
      edges={['top', 'left', 'right']}
      style={{ backgroundColor: colors.background }}
    >
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />

      <View className="flex-row items-center justify-between" style={{ height: 64, paddingHorizontal: 20 }}>
        <View className="flex-row items-center" style={{ gap: 8 }}>
          <View
            className="items-center justify-center"
            style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: colors.surfaceHigh }}
          >
            <ShieldCheck size={20} color={colors.primary} strokeWidth={2} />
          </View>
          <Text style={{ color: colors.text, fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 16 }}><T k="auto.d6d74f05d9">{"IDIF"}</T></Text>
        </View>

        <LanguageSwitch />
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 16,
            paddingBottom: Math.max(insets.bottom + 24, 32),
          }}
        >
          <View className="items-center" style={{ marginBottom: 24 }}>
            <View
              className="items-center justify-center"
              style={{
                width: 64,
                height: 64,
                borderRadius: 12,
                backgroundColor: colors.surface,
                marginBottom: 16,
                shadowColor: '#000000',
                shadowOpacity: 0.35,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 5 },
                elevation: 6,
              }}
            >
              <View
                className="items-center justify-center"
                style={{ width: 48, height: 48, borderRadius: 10, backgroundColor: colors.surfaceHigh }}
              >
                <LockKeyhole size={28} color={colors.primary} strokeWidth={2} />
              </View>
           
            </View>

            <Text
              className="text-center"
              style={{ color: colors.text, fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 28, lineHeight: 34 }}
            >
              {t('auth.signInTitle', 'Unlock IDIF')}
            </Text>
            <Text
              className="text-center"
              style={{
                color: colors.muted,
                fontFamily: 'Inter_400Regular',
                fontSize: 14,
                lineHeight: 20,
                maxWidth: 280,
                marginTop: 4,
              }}
            >
              {t('auth.signInSubtitle', 'The wallet key on this device is your account.')}
            </Text>
          </View>

          <SignInForm />

          <View className="items-center" style={{ gap: 8 }}>
            <View className="flex-row flex-wrap items-center justify-center">
              <Text style={{ color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20 }}>
                {t('auth.noAccount', "Don't have an account?")}
              </Text>
              <Pressable
                onPress={() => router.push('/(auth)/register')}
                accessibilityRole="button"
                accessibilityLabel={t('auth.createAccount', 'Create Account')}
                className="flex-row items-center"
                style={{ marginLeft: 6 }}
                hitSlop={6}
              >
                <Text style={{ color: colors.primary, fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 14 }}>
                  {t('auth.createAccount', 'Create Account')}
                </Text>
                <ChevronRight size={16} color={colors.primary} />
              </Pressable>
            </View>
            <Text
              className="text-center"
              style={{ color: colors.outline, fontFamily: 'Inter_600SemiBold', fontSize: 10, lineHeight: 14 }}
            >
              {t('auth.securedEndToEnd', 'Secured with end-to-end encryption.')}
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
