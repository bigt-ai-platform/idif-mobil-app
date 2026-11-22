import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { signInSchema, type SignInFormData } from '@/schemas/auth';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { useSettingsStore } from '@/store/settingsStore';
import { setSimulateFailure } from '@/services/mockDelay';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
} from 'lucide-react-native';
import { Colors } from '@/constants/theme';
import { useT } from '@/hooks/useT';

const colors = {
  surface: '#231F1A',
  text: '#E9E1D8',
  muted: '#D5C4AE',
  outline: '#9D8F7A',
  primary: '#FFBB39',
  primaryContainer: '#E0A01B',
  onPrimary: '#432C00',
  danger: Colors.danger,
};

export function SignInForm(): React.JSX.Element {
  const router = useRouter();
  const { t } = useT();
  const { setAuth } = useAuthStore();
  const simulateFailure = useSettingsStore((s) => s.simulateFailure);
  const [loading, setLoading] = React.useState(false);
  const [apiError, setApiError] = React.useState<string | null>(null);
  const [passwordVisible, setPasswordVisible] = React.useState(false);
  const passwordInputRef = React.useRef<TextInput>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SignInFormData>({
    resolver: zodResolver(signInSchema),
    defaultValues: { pschentrixId: '', password: '' },
  });

  async function onSubmit(data: SignInFormData) {
    setLoading(true);
    setApiError(null);
    setSimulateFailure(simulateFailure);
    try {
      const { user, session } = await authService.signIn(data.pschentrixId, data.password);
      setAuth(user, session);
      router.replace('/(tabs)');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong.';
      setApiError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={{ gap: 16 }}>
      {/* Error banner */}
      {apiError && (
        <View
          className="flex-row items-center"
          style={{
            gap: 8,
            padding: 12,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: `${colors.danger}66`,
            backgroundColor: `${colors.danger}1A`,
          }}
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
        >
          <AlertCircle size={18} color={colors.danger} />
          <Text style={{ color: colors.danger, fontSize: 13, flex: 1 }}>{apiError}</Text>
        </View>
      )}

      <Controller
        control={control}
        name="pschentrixId"
        render={({ field: { value, onChange, onBlur, ref } }) => (
          <View style={{ gap: 6 }}>
            <View className="flex-row items-center justify-between" style={{ paddingHorizontal: 4 }}>
              <Text style={{ color: colors.text, fontSize: 12, fontFamily: 'Inter_600SemiBold' }}>
                {t('auth.pschentrixId', 'Pschentrix ID')}
              </Text>
              <Text style={{ color: colors.muted, fontSize: 10, fontFamily: 'Inter_600SemiBold' }}>
                {t('auth.decentralizedHandle', 'Decentralized Handle')}
              </Text>
            </View>
            <View
              className="flex-row items-center"
              style={{
                height: 48,
                gap: 10,
                paddingHorizontal: 14,
                borderRadius: 12,
                backgroundColor: colors.surface,
                borderWidth: errors.pschentrixId ? 1 : 0,
                borderColor: colors.danger,
              }}
            >
              <KeyRound size={20} color={colors.outline} />
              <TextInput
                ref={ref}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                onSubmitEditing={() => passwordInputRef.current?.focus()}
                placeholder={t('auth.pschentrixPlaceholder', 'pschentrix.id or 0x8F9...34A')}
                placeholderTextColor={colors.outline}
                selectionColor={colors.primary}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="username"
                returnKeyType="next"
                underlineColorAndroid="transparent"
                accessibilityLabel={t('auth.pschentrixId', 'Pschentrix ID')}
                style={{
                  flex: 1,
                  paddingVertical: 0,
                  color: colors.text,
                  fontFamily: 'Inter_400Regular',
                  fontSize: 14,
                }}
              />
            </View>
            {errors.pschentrixId?.message ? (
              <Text style={{ color: colors.danger, fontSize: 12 }}>{errors.pschentrixId.message}</Text>
            ) : null}
          </View>
        )}
      />

      <Controller
        control={control}
        name="password"
        render={({ field: { value, onChange, onBlur, ref } }) => (
          <View style={{ gap: 6 }}>
            <View className="flex-row items-center justify-between" style={{ paddingHorizontal: 4 }}>
              <Text style={{ color: colors.text, fontSize: 12, fontFamily: 'Inter_600SemiBold' }}>
                {t('auth.masterPassphrase', 'Master Passphrase')}
              </Text>
              <Pressable
                onPress={() => router.push('/(auth)/forgot-password')}
                accessibilityRole="button"
                accessibilityLabel={t('auth.forgotPassword', 'Forgot password?')}
                hitSlop={8}
              >
                <Text style={{ color: colors.primary, fontSize: 12, fontFamily: 'Inter_600SemiBold' }}>
                  {t('auth.forgotPassword', 'Forgot password?')}
                </Text>
              </Pressable>
            </View>
            <View
              className="flex-row items-center"
              style={{
                height: 48,
                gap: 10,
                paddingLeft: 14,
                paddingRight: 8,
                borderRadius: 12,
                backgroundColor: colors.surface,
                borderWidth: errors.password ? 1 : 0,
                borderColor: colors.danger,
              }}
            >
              <LockKeyhole size={20} color={colors.outline} />
              <TextInput
                ref={(instance) => {
                  passwordInputRef.current = instance;
                  ref(instance);
                }}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                onSubmitEditing={handleSubmit(onSubmit)}
                placeholder="••••••••••••••••"
                placeholderTextColor={colors.outline}
                selectionColor={colors.primary}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="current-password"
                secureTextEntry={!passwordVisible}
                returnKeyType="done"
                underlineColorAndroid="transparent"
                accessibilityLabel={t('auth.masterPassphrase', 'Master Passphrase')}
                style={{
                  flex: 1,
                  paddingVertical: 0,
                  color: colors.text,
                  fontFamily: 'Inter_400Regular',
                  fontSize: 14,
                  letterSpacing: 2,
                }}
              />
              <Pressable
                onPress={() => setPasswordVisible((visible) => !visible)}
                accessibilityRole="button"
                accessibilityLabel={passwordVisible ? 'Hide password' : 'Show password'}
                hitSlop={8}
                className="items-center justify-center"
                style={{ width: 32, height: 32 }}
              >
                {passwordVisible ? (
                  <EyeOff size={20} color={colors.outline} />
                ) : (
                  <Eye size={20} color={colors.outline} />
                )}
              </Pressable>
            </View>
            {errors.password?.message ? (
              <Text style={{ color: colors.danger, fontSize: 12 }}>{errors.password.message}</Text>
            ) : null}
          </View>
        )}
      />

      <Pressable
        onPress={handleSubmit(onSubmit)}
        disabled={loading}
        accessibilityRole="button"
        accessibilityLabel={t('auth.signIn', 'Sign in')}
        accessibilityState={{ disabled: loading, busy: loading }}
        className="flex-row items-center justify-center"
        style={{
          height: 48,
          gap: 8,
          borderRadius: 12,
          backgroundColor: colors.primaryContainer,
          marginTop: 4,
          opacity: loading ? 0.75 : 1,
        }}
      >
        {loading ? (
          <>
            <ActivityIndicator size="small" color={colors.onPrimary} />
            <Text style={{ color: colors.onPrimary, fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 14 }}>
              {t('auth.decryptingVault', 'Decrypting Vault...')}
            </Text>
          </>
        ) : (
          <>
            <Text style={{ color: colors.onPrimary, fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 14 }}>
              {t('auth.signIn', 'Sign in')}
            </Text>
            <ArrowRight size={20} color={colors.onPrimary} />
          </>
        )}
      </Pressable>
    </View>
  );
}
