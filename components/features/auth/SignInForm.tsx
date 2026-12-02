import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AlertCircle, ArrowRight, Fingerprint, KeyRound } from 'lucide-react-native';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { useProfileStore } from '@/store/profileStore';
import { Colors } from '@/constants/theme';
import { useT } from '@/hooks/useT';

const colors = {
  surface: '#231F1A',
  surfaceHigh: '#2D2924',
  text: '#E9E1D8',
  muted: '#D5C4AE',
  outline: '#9D8F7A',
  primary: '#FFBB39',
  onPrimary: '#432C00',
  success: '#61DE97',
  danger: Colors.danger,
};

/**
 * Sign-in is a wallet-key unlock: the Ed25519 key stored in this device's
 * secure hardware is the account, gated by the OS credential (fingerprint,
 * face or device PIN). There is no server password and no recovery phrase.
 */
export function SignInForm(): React.JSX.Element {
  const router = useRouter();
  const { t } = useT();
  const { setAuth } = useAuthStore();
  const [loading, setLoading] = React.useState(false);
  const [apiError, setApiError] = React.useState<string | null>(null);

  async function unlock() {
    if (loading) return;
    setLoading(true);
    setApiError(null);
    try {
      if (!(await authService.hasWalletKey())) {
        setApiError(
          t(
            'auth.noWalletKey',
            'No wallet key on this device. Create one to continue.',
          ),
        );
        return;
      }

      // `biometricSignIn` asks for the device credential before minting a
      // session, so direct callers cannot bypass the OS prompt.
      const { user, session } = await authService.biometricSignIn();
      setAuth(user, session);
      const profile = useProfileStore.getState();
      const pendingInvite = profile.pendingInviteCode;
      const pendingCampaign = profile.pendingCampaignId;
      if (pendingInvite) {
        profile.setPendingInviteCode(null);
        router.replace(`/join/${encodeURIComponent(pendingInvite)}` as never);
      } else if (pendingCampaign) {
        profile.setPendingCampaignId(null);
        router.replace(`/c/${encodeURIComponent(pendingCampaign)}` as never);
      } else {
        router.replace('/(tabs)');
      }
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : t('auth.unlockFailed', 'Could not unlock the wallet key.'),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={{ gap: 16 }}>
      {apiError ? (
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
      ) : null}

      <View
        className="rounded-2xl p-4"
        style={{ backgroundColor: colors.surface, gap: 10 }}
      >
        <View className="flex-row items-center" style={{ gap: 10 }}>
          <View
            className="items-center justify-center rounded-xl"
            style={{ width: 40, height: 40, backgroundColor: colors.surfaceHigh }}
          >
            <KeyRound size={20} color={colors.primary} />
          </View>
          <View className="flex-1">
            <Text style={{ color: colors.text, fontSize: 14, fontFamily: 'Inter_600SemiBold' }}>
              {t('auth.walletKeyTitle', 'Your wallet key')}
            </Text>
            <Text style={{ color: colors.muted, fontSize: 11, fontFamily: 'Inter_400Regular' }}>
              {t('auth.walletKeyStoredHere', 'Stored in this device, never uploaded')}
            </Text>
          </View>
        </View>
        <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 18 }}>
          {t(
            'auth.walletKeySignInBody',
            'Signing in unlocks the key on this device. There is no password to remember and no phrase to write down.',
          )}
        </Text>
      </View>

      <Pressable
        onPress={unlock}
        disabled={loading}
        testID="sign-in-unlock"
        accessibilityRole="button"
        accessibilityLabel={t('auth.unlockWithDevice', 'Unlock with device')}
        className="flex-row items-center justify-center"
        style={{
          height: 52,
          borderRadius: 14,
          backgroundColor: colors.primary,
          gap: 10,
          opacity: loading ? 0.75 : 1,
        }}
      >
        {loading ? (
          <ActivityIndicator color={colors.onPrimary} />
        ) : (
          <Fingerprint size={20} color={colors.onPrimary} />
        )}
        <Text style={{ color: colors.onPrimary, fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 15 }}>
          {t('auth.unlockWithDevice', 'Unlock with device')}
        </Text>
      </Pressable>

      <Pressable
        onPress={() => router.push('/(auth)/register')}
        accessibilityRole="button"
        accessibilityLabel={t('auth.createWalletKey', 'Create a wallet key')}
        className="flex-row items-center justify-center"
        style={{ gap: 6 }}
      >
        <Text style={{ color: colors.primary, fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>
          {t('auth.createWalletKey', 'Create a wallet key on this device')}
        </Text>
        <ArrowRight size={14} color={colors.primary} />
      </Pressable>

      <Text
        className="text-center"
        style={{ color: colors.outline, fontSize: 11, lineHeight: 16, paddingHorizontal: 12 }}
      >
        {t(
          'auth.walletKeyHint',
          'The key never leaves this phone. Keep the device backup to keep access.',
        )}
      </Text>
    </View>
  );
}
