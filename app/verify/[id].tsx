import React from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';

/**
 * Public proof link target: https://idif.app/verify/<ipId>.
 *
 * The proof screen resolves both project ids and IP ids, so a certificate QR
 * code keeps working after the internal route layout changes.
 */
export default function VerifyShortLinkScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const recordId = Array.isArray(id) ? id[0] : id;
  if (!recordId) return <Redirect href={'/verify' as never} />;
  return <Redirect href={`/proof/${encodeURIComponent(recordId)}` as never} />;
}
