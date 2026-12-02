import { T } from '@/components/ui/T';
import React, { useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/ui/Header';
import { Button } from '@/components/ui/Button';
import { useIdifState } from '@/hooks/useIdifState';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/hooks';
import { chainService } from '@/services/chainService';

/** Apply to join a project workspace (social.project-application). */
export default function ProjectApplicationScreen(): React.JSX.Element {
  const router = useRouter();
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const state = useIdifState();
  const activeDid = useAuthStore((s) => s.activeDid);
  const toast = useToast();
  const [pitch, setPitch] = useState('');
  const [rate, setRate] = useState('');
  const [busy, setBusy] = useState(false);

  const project = useMemo(
    () =>
      state.projects.find(
        (entry) => entry.id === projectId || entry.groupId === projectId,
      ),
    [projectId, state.projects],
  );
  const groupId = project?.groupId ?? projectId ?? '';
  const alreadyMember = state.members.some(
    (member) => member.groupId === groupId && member.did === activeDid,
  );
  const isOwner = project?.ownerDid === activeDid;

  async function submit() {
    if (!pitch.trim() || busy) return;
    const rateValue = Number(rate);
    setBusy(true);
    try {
      await chainService.anchor(
        'project-application',
        {
          applicationId: `${groupId}-${activeDid.slice(-10)}-${Date.now()}`,
          projectId: groupId,
          pitch: pitch.trim(),
          description: pitch.trim(),
          applicant: activeDid,
          applyRole: 'Contributor',
          rateExpectation:
            Number.isFinite(rateValue) && rateValue > 0 ? rateValue : undefined,
          status: 'submitted',
        },
        { from: activeDid, to: groupId },
      );
      toast.show('Application anchored to the project ledger.', 'success');
      router.back();
    } catch (error) {
      toast.show(
        error instanceof Error && error.message === 'WALLET_LOCKED'
          ? 'Unlock your wallet to submit an application.'
          : error instanceof Error
            ? error.message
            : 'Could not submit the application.',
        'error',
      );
    } finally {
      setBusy(false);
    }
  }

  if (!project) {
    return (
      <Screen padded={false}>
        <Header title="Apply to project" showBack />
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-sm text-muted text-center"><T k="auto.e4c8424c1c">{"This project is not in the current ledger cache. Refresh the project list and try again."}</T></Text>
        </View>
      </Screen>
    );
  }

  if (isOwner || alreadyMember) {
    return (
      <Screen padded={false}>
        <Header title="Apply to project" showBack />
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-sm text-muted text-center">
            {isOwner
              ? 'You own this project.'
              : 'You are already a member of this project.'}
          </Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen padded={false}>
      <Header title="Apply to project" showBack />
      <View className="px-5 pt-4" style={{ gap: 14 }}>
        <View>
          <Text className="text-lg font-semibold text-text">{project.title}</Text>
          <Text className="mt-1 text-xs text-muted"><T k="auto.8d536195e4">{"Your application is signed by your wallet key and visible to the project owner."}</T></Text>
        </View>

        <View>
          <Text className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted"><T k="auto.a6c2d09a48">{"Pitch"}</T></Text>
          <TextInput
            value={pitch}
            onChangeText={setPitch}
            multiline
            placeholder="What can you contribute to this project?"
            placeholderTextColor="#78716C"
            testID="apply-pitch-input"
            className="min-h-[110px] rounded-xl border border-border/60 bg-surface p-3 text-sm text-text"
            textAlignVertical="top"
          />
        </View>

        <View>
          <Text className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted"><T k="auto.27ae17bcb2">{"Expected rate (BIG / hour, optional)"}</T></Text>
          <TextInput
            value={rate}
            onChangeText={setRate}
            keyboardType="decimal-pad"
            placeholder="100"
            placeholderTextColor="#78716C"
            className="rounded-xl border border-border/60 bg-surface p-3 text-sm text-text"
          />
        </View>

        <Button
          label={busy ? 'Submitting…' : 'Submit application'}
          onPress={() => void submit()}
          disabled={!pitch.trim() || busy}
          fullWidth
          testID="apply-submit-btn"
        />
      </View>
    </Screen>
  );
}
