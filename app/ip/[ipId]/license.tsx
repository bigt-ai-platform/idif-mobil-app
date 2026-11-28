import React, { useState } from 'react';
import { View, ScrollView, StatusBar, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Header } from '@/components/ui/Header';
import { GrantLicenseForm, type GrantLicenseFormData } from '@/components/features/licensing/GrantLicenseForm';
import { LicenseReview } from '@/components/features/licensing/LicenseReview';
import { useSubmissionStatus } from '@/hooks/useSubmissionStatus';
import { useAuthStore } from '@/store/authStore';
import { chainService } from '@/services/chainService';
import { isBackendLive } from '@/services/backend/config';
import { ensureIdentity } from '@/services/backend/identity';
import { uploadBlob } from '@/services/backend/records';
import { utf8 } from '@/services/backend/did';
import { useToast } from '@/hooks/useToast';

export default function GrantLicenseScreen() {
  const { ipId } = useLocalSearchParams<{ ipId: string }>();
  const router = useRouter();
  const activeDid = useAuthStore((s) => s.activeDid);
  const toast = useToast();

  const [formData, setFormData] = useState<GrantLicenseFormData | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { submission, setSubmission } = useSubmissionStatus();

  async function grantLicense() {
    if (!formData || !ipId) return;
    setSubmitting(true);
    try {
      let termsCid = formData.termsCid;
      if (
        isBackendLive &&
        !/^[0-9a-f]{64}$/.test(termsCid.trim())
      ) {
        const did = (await ensureIdentity()).did;
        termsCid = (
          await uploadBlob(
            did,
            utf8(termsCid.trim() || `License terms for ${ipId}`),
            'text/plain',
          )
        ).cid;
      }
      const licenseId = `lic-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const result = await chainService.anchor(
        'ip-license',
        {
          licenseId,
          ipId,
          licensee: formData.licenseeDid,
          scope: formData.scope,
          royalty: formData.royalty,
          exclusive: formData.exclusive,
          termsCid,
          status: 'active',
        },
        { to: ipId }
      );
      if (result.status === 'rejected') throw new Error('License rejected');
      setSubmission(result);
    } catch (err: any) {
      toast.show(err?.message || 'Failed to grant license', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  function handleGrant() {
    if (!formData || !ipId) return;

    // React Native Web's Alert has no multi-button callback; use the browser
    // confirm so the grant actually runs on the web build.
    if (Platform.OS === 'web') {
      if (
        typeof window !== 'undefined' &&
        typeof window.confirm === 'function' &&
        !window.confirm(
          'Grant License? This is recorded on the chain and can only be undone by revoking.',
        )
      ) {
        return;
      }
      void grantLicense();
      return;
    }

    Alert.alert(
      'Grant License?',
      'This is recorded on the chain and can only be undone by revoking.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Grant License',
          style: 'default',
          onPress: () => {
            void grantLicense();
          },
        },
      ]
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <StatusBar barStyle="light-content" backgroundColor="#14110C" />
      <Header
        title="Grant license"
        onBack={() => {
          if (formData && !submission) {
            setFormData(null);
          } else {
            router.back();
          }
        }}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
      >
        {formData ? (
          <LicenseReview
            data={formData}
            submitting={submitting}
            submission={submission}
            onGrant={handleGrant}
            onBack={() => setFormData(null)}
            onDone={() => router.back()}
          />
        ) : (
          <GrantLicenseForm
            currentDid={activeDid}
            onReview={setFormData}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
