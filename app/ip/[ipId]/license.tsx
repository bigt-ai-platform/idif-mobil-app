import React, { useState } from 'react';
import { View, ScrollView, StatusBar, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Header } from '@/components/ui/Header';
import { GrantLicenseForm, type GrantLicenseFormData } from '@/components/features/licensing/GrantLicenseForm';
import { LicenseReview } from '@/components/features/licensing/LicenseReview';
import { useIdifState } from '@/hooks/useIdifState';
import { useAuthStore } from '@/store/authStore';
import { chainService } from '@/services/chainService';
import { useToast } from '@/hooks/useToast';

export default function GrantLicenseScreen() {
  const { ipId } = useLocalSearchParams<{ ipId: string }>();
  const router = useRouter();
  const state = useIdifState();
  const activeDid = useAuthStore((s) => s.activeDid);
  const toast = useToast();

  const [formData, setFormData] = useState<GrantLicenseFormData | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);

  async function handleGrant() {
    if (!formData || !ipId) return;

    Alert.alert(
      'Grant License?',
      'This is recorded on the chain and can only be undone by revoking.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Grant License',
          style: 'default',
          onPress: async () => {
            setSubmitting(true);
            try {
              const licenseId = `lic-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
              await chainService.anchor(
                'ip-license',
                {
                  licenseId,
                  ipId,
                  licensee: formData.licenseeDid,
                  scope: formData.scope,
                  royalty: formData.royalty,
                  exclusive: formData.exclusive,
                  termsCid: formData.termsCid,
                  status: 'active',
                },
                { to: ipId }
              );
              setIsConfirmed(true);
            } catch (err: any) {
              toast.show(err?.message || 'Failed to grant license', 'error');
            } finally {
              setSubmitting(false);
            }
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
          if (formData && !isConfirmed) {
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
            isConfirmed={isConfirmed}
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
