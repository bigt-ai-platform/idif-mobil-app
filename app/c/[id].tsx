import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Megaphone } from 'lucide-react-native';
import { Button, Screen } from '@/components/ui';
import { useT } from '@/hooks/useT';
import { useAuthStore } from '@/store/authStore';
import { useProfileStore } from '@/store/profileStore';
import { getCampaign, type CampaignDto } from '@/services/backend/api';

/**
 * Public campaign link target: https://idif.app/c/<id>.
 *
 * A signed-in user continues to the full campaign screen. A signed-out visitor
 * gets a read-only preview from the public campaign endpoint instead of being
 * bounced to sign-in, so a shared link is never lost.
 */
export default function CampaignShortLinkScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { t } = useT();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const campaignId = Array.isArray(id) ? id[0] : id;

  const [campaign, setCampaign] = useState<CampaignDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!campaignId || isAuthenticated) return;
    let cancelled = false;
    // Defer the first setState out of the effect body (React Compiler check).
    void Promise.resolve().then(async () => {
      if (cancelled) return;
      setLoading(true);
      try {
        const detail = await getCampaign(campaignId);
        if (!cancelled) {
          setCampaign(detail.campaign);
          setFailed(false);
        }
      } catch {
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [campaignId, isAuthenticated]);

  if (!campaignId) {
    return (
      <Screen preset="fixed" className="justify-center">
        <Text className="text-center text-stone-300">
          {t('funding.noCampaigns', 'No campaigns found')}
        </Text>
      </Screen>
    );
  }

  function goToSignIn() {
    if (campaignId) {
      useProfileStore.getState().setPendingCampaignId(campaignId);
    }
    router.replace('/(auth)/sign-in');
  }

  if (isAuthenticated) {
    return (
      <Redirect
        href={`/funding/campaign/${encodeURIComponent(campaignId)}` as never}
      />
    );
  }

  if (loading) {
    return (
      <Screen preset="fixed" className="justify-center items-center">
        <ActivityIndicator color="#FFBB39" />
      </Screen>
    );
  }

  if (failed || !campaign) {
    return (
      <Screen preset="fixed" className="justify-center px-4">
        <Text className="text-xl font-bold text-white text-center mb-2">
          {t('funding.noCampaigns', 'No campaigns found')}
        </Text>
        <Button
          label={t('auth.signIn', 'Sign in')}
          onPress={goToSignIn}
          className="w-full"
        />
      </Screen>
    );
  }

  return (
    <Screen preset="fixed" className="justify-center">
      <View className="items-center px-4">
        <View className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/30 items-center justify-center mb-5">
          <Megaphone size={28} color="#FFBB39" />
        </View>
        <Text className="text-xl font-bold text-white text-center mb-2">
          {campaign.title}
        </Text>
        <Text className="text-sm text-stone-400 text-center leading-5 mb-4">
          {Number(campaign.raised ?? 0).toLocaleString()} /{' '}
          {Number(campaign.goal ?? 0).toLocaleString()} {campaign.currency}
        </Text>
        <Text className="text-xs text-stone-500 text-center mb-8">
          {t('funding.campaign.byCreator', 'by')} {campaign.owner}
        </Text>
        <Button
          label={t('auth.signIn', 'Sign in')}
          onPress={goToSignIn}
          className="w-full"
        />
      </View>
    </Screen>
  );
}
