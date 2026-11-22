import React, { useState, useEffect } from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, CircleHelp } from 'lucide-react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { SmartIdPrompt } from '@/components/features/auth';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/hooks';
import { PinPad } from '@/components/ui/PinPad';
import { LanguageSwitch } from '@/components/ui/LanguageSwitch';
import { useT } from '@/hooks/useT';
import { currentUser } from '@/data/user';

const colors = {
  background: '#16130E',
  surface: '#231F1A',
  surfaceHigh: '#2D2924',
  surfaceHighest: '#38342E',
  outline: '#9D8F7A',
  text: '#E9E1D8',
  muted: '#D5C4AE',
  primary: '#FFBB39',
  success: '#61DE97',
};

export default function SmartIdScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const { setAuth } = useAuthStore();
  const toast = useToast();
  
  const [loading, setLoading] = useState(false);
  const [biometricsAvailable, setBiometricsAvailable] = useState(false);
  const [status, setStatus] = useState('Checking Hardware...');
  
  const [showPin, setShowPin] = useState(false);
  const [pinValue, setPinValue] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  useEffect(() => {
    checkBiometrics();
  }, []);

  async function checkBiometrics() {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      if (hasHardware && isEnrolled) {
        setBiometricsAvailable(true);
        setStatus('Ready for biometric touch or Face ID');
      } else {
        setStatus('Biometrics Unavailable');
      }
    } catch (e) {
      setStatus('Hardware Error');
    }
  }

  async function handleBiometricPress() {
    setStatus('Verifying secure enclave token...');
    setLoading(true);
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authenticate to decrypt vault',
        fallbackLabel: 'Use PIN',
      });
      if (result.success) {
        setStatus('Cryptographic signature verified');
        const { user, session } = await authService.biometricSignIn();
        setAuth(user, session);
        router.replace('/(tabs)');
      } else {
        setStatus('Listening for biometric touch...');
      }
    } catch (e) {
      setStatus('Authentication failed');
      toast.show('Authentication failed', 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handlePinSubmit(pin: string) {
    if (pin.length !== 6) return;
    setLoading(true);
    setPinError(null);
    try {
      const { user, session } = await authService.pinSignIn(pin);
      setAuth(user, session);
      router.replace('/(tabs)');
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'Invalid PIN');
      setPinValue(''); // Reset so they can try again
    } finally {
      setLoading(false);
    }
  }

  // Auto-submit when PIN reaches 6 digits
  useEffect(() => {
    if (pinValue.length === 6) {
      handlePinSubmit(pinValue);
    }
  }, [pinValue]);

  function handlePinChange(val: string) {
    setPinValue(val);
    if (pinError) setPinError(null);
  }

  return (
    <SafeAreaView
      className="flex-1"
      edges={['top', 'left', 'right']}
      style={{ backgroundColor: colors.background }}
    >
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />

      <View
        className="flex-row items-center justify-between"
        style={{ height: 64, paddingHorizontal: 20 }}
      >
        <Pressable
          onPress={() => {
            if (showPin) {
              setShowPin(false);
              setPinValue('');
              setPinError(null);
            } else {
              router.back();
            }
          }}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={8}
          className="items-center justify-center"
          style={{ width: 44, height: 44, borderRadius: 22 }}
        >
          <ArrowLeft size={24} color={colors.text} />
        </Pressable>
        <Text
          style={{
            color: colors.text,
            fontFamily: 'PlusJakartaSans_600SemiBold',
            fontSize: 16,
          }}
        >
          {t('auth.smartIdTitle', 'Smart ID')}
        </Text>
        <View className="flex-row items-center" style={{ gap: 8 }}>
          <LanguageSwitch />
          <Pressable
            onPress={() => toast.show('Authenticate with biometrics or choose another access method.', 'info')}
            accessibilityRole="button"
            accessibilityLabel="Smart ID help"
            hitSlop={8}
            className="items-center justify-center"
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: colors.surfaceHigh,
              borderWidth: 1,
              borderColor: 'rgba(80,69,52,0.35)',
            }}
          >
            <CircleHelp size={16} color={colors.primary} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 20,
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom + 20, 28),
        }}
      >
        {showPin ? (
          <View className="flex-1 items-center" style={{ paddingTop: 36 }}>
            <View className="items-center" style={{ marginBottom: 32 }}>
              <Text
                style={{
                  color: colors.text,
                  fontFamily: 'PlusJakartaSans_600SemiBold',
                  fontSize: 24,
                  lineHeight: 30,
                  textAlign: 'center',
                }}
              >
                {t('auth.enterPinTitle', 'Enter Security PIN')}
              </Text>
              <Text
                style={{
                  color: colors.muted,
                  fontFamily: 'Inter_400Regular',
                  fontSize: 14,
                  lineHeight: 20,
                  textAlign: 'center',
                  maxWidth: 290,
                  marginTop: 8,
                }}
              >
                {t('auth.enterPinSubtitle', 'Enter your 6-digit identity PIN to unlock')}
              </Text>
            </View>
            <PinPad
              value={pinValue}
              onChange={handlePinChange}
              loading={loading}
              error={pinError}
            />
            <Pressable
              onPress={() => router.push('/(auth)/sign-in')}
              accessibilityRole="button"
              accessibilityLabel={t('auth.usePassphraseInstead', 'Use password instead')}
              hitSlop={8}
              style={{ marginTop: 28 }}
            >
              <Text style={{ color: colors.muted, fontFamily: 'Inter_500Medium', fontSize: 14 }}>
                {t('auth.usePassphraseInstead', 'Use password instead')}
              </Text>
            </Pressable>
          </View>
        ) : (
          <SmartIdPrompt
            identity={currentUser.username}
            onBiometricPress={handleBiometricPress}
            onPinFallback={() => setShowPin(true)}
            onPasswordFallback={() => router.push('/(auth)/sign-in')}
            onHardwareKeyPress={handleBiometricPress}
            biometricsAvailable={biometricsAvailable}
            loading={loading}
            status={status}
          />
        )}

        <View className="flex-row items-center justify-center" style={{ gap: 7, paddingTop: 24 }}>
          <Text style={{ color: colors.success, fontFamily: 'Inter_500Medium', fontSize: 10 }}>
            Protected by device biometrics &amp; hardware enclave
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
