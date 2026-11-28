import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { CertificateDetailsScreen } from '@/components/features/addendum/DesignScreen';

/**
 * Certificate detail. The publish flow passes the exact `ipId`/`txid` it just
 * anchored; the in-app guide opens it without params and gets the latest claim.
 */
export default function CertificateRoute() {
  const { ipId, txid } = useLocalSearchParams<{ ipId?: string; txid?: string }>();
  return <CertificateDetailsScreen ipId={ipId} txid={txid} />;
}
