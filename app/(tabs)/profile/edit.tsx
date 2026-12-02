import { T } from '@/components/ui/T';
import React, { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/ui/Header';
import { Button } from '@/components/ui/Button';
import { RoleSelector } from '@/components/features/profile/RoleSelector';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/hooks';
import { chainService } from '@/services/chainService';
import { updateIdentityProfile } from '@/services/backend/identity';
import type { Role } from '@/types/user';

/**
 * Edit the self-asserted profile (`social.profile`). The record is immutable;
 * this anchors a newer one that the feed profile projection uses.
 */
export default function EditProfileScreen(): React.JSX.Element {
  const user = useAuthStore((s) => s.user);
  const activeDid = useAuthStore((s) => s.activeDid);
  const setRole = useAuthStore((s) => s.setRole);
  const toast = useToast();

  const [name, setName] = useState(user?.name ?? '');
  const [role, setSelectedRole] = useState<Role>(
    (user?.role as Role | undefined) ?? 'creator',
  );
  const [skills, setSkills] = useState('');
  const [experience, setExperience] = useState(user?.bio ?? '');
  const [interests, setInterests] = useState('');
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      await chainService.anchor(
        'profile',
        {
          displayName: name.trim(),
          role,
          skills: skills
            .split(',')
            .map((entry) => entry.trim())
            .filter(Boolean)
            .slice(0, 20),
          experience: experience.trim() || undefined,
          interests: interests
            .split(',')
            .map((entry) => entry.trim())
            .filter(Boolean)
            .slice(0, 20),
        },
        { from: activeDid, to: activeDid },
      );
      await updateIdentityProfile({
        name: name.trim(),
        role,
        bio: experience.trim() || undefined,
      });
      setRole(role);
      useAuthStore.setState((state) => ({
        user: state.user
          ? { ...state.user, name: name.trim(), role, bio: experience.trim() }
          : state.user,
      }));
      toast.show('Profile anchored to the ledger.', 'success');
    } catch (error) {
      toast.show(
        error instanceof Error && error.message === 'WALLET_LOCKED'
          ? 'Unlock your wallet to update your profile.'
          : error instanceof Error
            ? error.message
            : 'Could not update the profile.',
        'error',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen padded={false}>
      <Header title="Edit profile" showBack />
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 150, gap: 16 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View>
          <Text className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted"><T k="auto.c7874aaa0f">{"Display name"}</T></Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor="#78716C"
            testID="profile-name-input"
            className="rounded-xl border border-border/60 bg-surface p-3 text-sm text-text"
          />
        </View>

        <View>
          <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted"><T k="collaboration.role">{"Role"}</T></Text>
          <RoleSelector value={role} onChange={setSelectedRole} />
        </View>

        <View>
          <Text className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted"><T k="auto.eb5d72e180">{"Skills (comma separated)"}</T></Text>
          <TextInput
            value={skills}
            onChangeText={setSkills}
            placeholder="CAD, thermodynamics, IP law"
            placeholderTextColor="#78716C"
            testID="profile-skills-input"
            className="rounded-xl border border-border/60 bg-surface p-3 text-sm text-text"
          />
        </View>

        <View>
          <Text className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted"><T k="auto.5b5aafe6b9">{"Experience"}</T></Text>
          <TextInput
            value={experience}
            onChangeText={setExperience}
            multiline
            placeholder="A short public bio"
            placeholderTextColor="#78716C"
            className="min-h-[100px] rounded-xl border border-border/60 bg-surface p-3 text-sm text-text"
            textAlignVertical="top"
          />
        </View>

        <View>
          <Text className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted"><T k="auto.e3daa08966">{"Interests (comma separated)"}</T></Text>
          <TextInput
            value={interests}
            onChangeText={setInterests}
            placeholder="clean tech, hardware, open science"
            placeholderTextColor="#78716C"
            className="rounded-xl border border-border/60 bg-surface p-3 text-sm text-text"
          />
        </View>

        <Text className="text-xs text-muted"><T k="auto.b9a26a8ed5">{"Changes are signed by your device key and may take a moment to appear in the public profile projection."}</T></Text>

        <Button
          label={busy ? 'Saving…' : 'Save profile'}
          onPress={() => void save()}
          disabled={!name.trim() || busy}
          fullWidth
          testID="profile-save-btn"
        />
      </ScrollView>
    </Screen>
  );
}
