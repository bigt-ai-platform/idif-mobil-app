import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import JoinInviteScreen from '@/components/features/projects/JoinInviteScreen';

/**
 * Public invite link target: https://idif.app/join/<code>.
 *
 * Renders the invitee's accept screen so the link works before sign-in and
 * never falls back to the signed-in owner's own project.
 */
export default function JoinInviteRoute(): React.JSX.Element {
  const { code } = useLocalSearchParams<{ code?: string }>();
  return <JoinInviteScreen code={Array.isArray(code) ? code[0] : code} />;
}
