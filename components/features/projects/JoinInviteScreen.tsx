import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Users } from 'lucide-react-native';
import { Screen, Button } from '@/components/ui';
import { InlineInviteActions } from '@/components/features/notifications/InlineInviteActions';
import { useT } from '@/hooks/useT';
import { useAuthStore } from '@/store/authStore';
import { useProfileStore } from '@/store/profileStore';
import { isBackendLive } from '@/services/backend/config';
import { listInvites } from '@/services/backend/api';

interface JoinInviteScreenProps {
  code?: string;
}

/**
 * Public invite landing page for https://idif.app/join/<code>.
 *
 * This is the invitee's accept screen, not the owner's send-invite form. A
 * signed-out visitor is asked to sign in first; a signed-in invitee accepts or
 * declines through the same signed `group-invite` record as the notification
 * card.
 */
export default function JoinInviteScreen({ code }: JoinInviteScreenProps): React.JSX.Element {
  const router = useRouter();
  const { t } = useT();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [loading, setLoading] = useState(false);
  const [groupId, setGroupId] = useState<string | null>(null);
  const [role, setRole] = useState<string | undefined>();

  const rawCode = (code ?? '').trim();

  useEffect(() => {
    if (!isAuthenticated || !isBackendLive || !rawCode) return;
    let cancelled = false;
    // Defer the first setState out of the effect body (React Compiler check);
    // the request itself is asynchronous.
    void Promise.resolve().then(async () => {
      if (cancelled) return;
      setLoading(true);
      try {
        const invites = await listInvites();
        if (cancelled) return;
        const match = invites.find((invite) => {
          const record = invite.record as {
            groupId?: unknown;
            projectId?: unknown;
          };
          return record.groupId === rawCode || record.projectId === rawCode;
        });
        const record = match?.record as
          | { groupId?: unknown; role?: unknown }
          | undefined;
        setGroupId(
          typeof record?.groupId === 'string' ? record.groupId : null,
        );
        setRole(typeof record?.role === 'string' ? record.role : undefined);
      } catch {
        if (!cancelled) setGroupId(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, rawCode]);

  if (!isAuthenticated) {
    return (
      <Screen preset="fixed" className="justify-center">
        <View className="items-center px-4">
          <View className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/30 items-center justify-center mb-5">
            <Users size={28} color="#FFBB39" />
          </View>
          <Text className="text-xl font-bold text-white text-center mb-2">
            {t('join.signedOutTitle', 'Sign in to accept this invitation')}
          </Text>
          <Text className="text-sm text-stone-400 text-center leading-5 mb-8">
            {t(
              'join.signedOutBody',
              'This invitation is tied to your IDIF wallet key. Sign in, then open the link again to join the project.',
            )}
          </Text>
          <Button
            label={t('join.signIn', 'Sign in')}
            onPress={() => {
              if (rawCode) {
                useProfileStore.getState().setPendingInviteCode(rawCode);
              }
              router.replace('/(auth)/sign-in');
            }}
            className="w-full"
          />
        </View>
      </Screen>
    );
  }

  if (!rawCode) {
    return (
      <Screen preset="fixed" className="justify-center">
        <Text className="text-center text-stone-300">
          {t('join.missingCode', 'This invitation link is missing its code.')}
        </Text>
      </Screen>
    );
  }

  if (loading) {
    return (
      <Screen preset="fixed" className="justify-center items-center">
        <ActivityIndicator color="#FFBB39" />
        <Text className="text-xs text-stone-400 mt-3">
          {t('join.loading', 'Loading invitation…')}
        </Text>
      </Screen>
    );
  }

  if (!groupId) {
    return (
      <Screen preset="fixed" className="justify-center px-4">
        <Text className="text-xl font-bold text-white text-center mb-2">
          {t('join.notFoundTitle', 'Invitation not found')}
        </Text>
        <Text className="text-sm text-stone-400 text-center leading-5 mb-6">
          {t(
            'join.notFoundBody',
            'This invitation may have been used already, or it was sent to a different wallet key.',
          )}
        </Text>
        <Button
          label={t('join.openProjects', 'Open projects')}
          onPress={() => router.replace('/(tabs)/projects')}
          className="w-full"
        />
      </Screen>
    );
  }

  return (
    <Screen preset="fixed" className="justify-center">
      <View className="items-center px-4">
        <View className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 items-center justify-center mb-5">
          <Users size={28} color="#61DE97" />
        </View>
        <Text className="text-xl font-bold text-white text-center mb-2">
          {t('join.acceptTitle', 'You have been invited')}
        </Text>
        <Text className="text-sm text-stone-400 text-center leading-5 mb-8">
          {t(
            'join.acceptBody',
            'Accept this invitation to join the project workspace.',
          )}
        </Text>
        <InlineInviteActions
          notificationId={`invite-${groupId}`}
          groupId={groupId}
          role={role}
          onHandled={() => router.replace('/(tabs)/projects')}
        />
      </View>
    </Screen>
  );
}
