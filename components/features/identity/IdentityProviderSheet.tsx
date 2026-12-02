import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, ActivityIndicator, Alert, Linking } from 'react-native';
import { SYSTEM_ISSUER_DID } from '../../../constants/config';
import { chainService } from '../../../services/chainService';
import { isBackendLive, backendUrls } from '../../../services/backend/config';
import { anchorKycAttestation, createKycSession, getKycStatus } from '../../../services/backend/api';
import { useAuthStore } from '../../../store/authStore';
import { canAutoCompleteStubKyc } from '@/utils/releaseSafety';
import { useT } from '@/hooks/useT';
import { Icon } from '../../ui/Icon';
import { X, ShieldCheck, ShieldAlert, XCircle } from 'lucide-react-native';

interface IdentityProviderSheetProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function IdentityProviderSheet({ visible, onClose, onSuccess }: IdentityProviderSheetProps) {
  const { t } = useT();
  const activeDid = useAuthStore((s) => s.activeDid) || 'did:idif:local-user';
  const [loading, setLoading] = useState(false);

  const handleAttest = async (tier: 'basic' | 'accredited') => {
    setLoading(true);
    try {
      if (isBackendLive) {
        // Live: start a provider session, complete it (the dev stub approves
        // synchronously; a real provider redirects to its hosted page), wait
        // for the status, then sign + anchor the PII-free attestation.
        const session = await createKycSession(tier);
        if (session.provider === 'stub') {
          if (!canAutoCompleteStubKyc(isBackendLive, __DEV__)) {
            throw new Error(
              t(
                'identity.providerUnavailable',
                'Identity verification is temporarily unavailable. Please try again later.',
              ),
            );
          }
          const url =
            `${backendUrls.kyc}/kyc/complete` +
            `?reference=${encodeURIComponent(session.reference)}` +
            `&did=${encodeURIComponent(activeDid)}` +
            `&tier=${encodeURIComponent(tier)}` +
            `&decision=active`;
          const res = await fetch(url, {
            headers: { accept: 'application/json' },
          });
          if (!res.ok) {
            throw new Error(`Verification provider returned ${res.status}.`);
          }
        } else {
          await Linking.openURL(session.url);
        }

        const deadline = Date.now() + 120_000;
        let status = await getKycStatus(activeDid);
        while (status.status === 'pending' && Date.now() < deadline) {
          await new Promise((resolve) => setTimeout(resolve, 2_000));
          status = await getKycStatus(activeDid);
        }
        if (status.status !== 'active') {
          Alert.alert(
            t('identity.notVerifiedTitle', 'Verification not complete'),
            status.status === 'rejected'
              ? t(
                  'identity.rejectedMsg',
                  'The identity provider rejected this verification.',
                )
              : t(
                  'identity.pendingMsg',
                  'The identity provider has not approved this verification yet.',
                ),
          );
          return;
        }

        await anchorKycAttestation();
        Alert.alert(
          t('identity.verifiedTitle', 'Identity Verified!'),
          t(
            'identity.verifiedMsg',
            `Your DID is now verified at the ${tier} level.`,
          ),
        );
        onSuccess?.();
        onClose();
        return;
      }

      const expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
      const attestationHash = `0x${Array.from({ length: 64 }, () =>
        Math.floor(Math.random() * 16).toString(16)
      ).join('')}`;

      const res = await chainService.anchor(
        'kyc-attestation',
        {
          tier,
          issuer: SYSTEM_ISSUER_DID,
          expiresAt,
          attestationHash,
        },
        {
          from: SYSTEM_ISSUER_DID,
          to: activeDid,
        }
      );

      if (res.status === 'rejected') {
        const record = chainService.getStatus(res.txid);
        Alert.alert(t('common.error', 'Error'), record?.rejectReason || 'Attestation rejected');
      } else {
        Alert.alert(
          t('identity.verifiedTitle', 'Identity Verified!'),
          t('identity.verifiedMsg', `Your DID is now verified at the ${tier} level.`)
        );
        onSuccess?.();
        onClose();
      }
    } catch (err: any) {
      Alert.alert(t('common.error', 'Error'), err?.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSimulateReject = () => {
    Alert.alert(
      t('identity.rejectedTitle', 'Verification Rejected'),
      t('identity.rejectedMsg', 'The identity provider rejected this verification.'),
      [{ text: t('common.close', 'Close'), onPress: onClose }]
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View className="flex-1 bg-black/75 justify-end">
        <View className="bg-[#25211B] rounded-t-3xl border-t border-[#35302A] p-6 pb-8">
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-white text-base font-bold">
              {t('identity.providerTitle', 'Verify your identity')}
            </Text>
            <TouchableOpacity onPress={onClose} disabled={loading}>
              <Icon icon={X} size={20} color="#A39B8F" />
            </TouchableOpacity>
          </View>

          <Text className="text-[#A39B8F] text-xs mb-5">
            {t(
              'identity.providerSubtitle',
              'Continue with our identity verification provider to confirm your identity and issue an attestation.'
            )}
          </Text>

          {loading ? (
            <View className="py-8 items-center justify-center">
              <ActivityIndicator size="large" color="#E0A01B" />
              <Text className="text-white text-xs mt-3">
                {t('identity.anchoringAttestation', 'Anchoring attestation...')}
              </Text>
            </View>
          ) : (
            <View className="gap-3">
              <TouchableOpacity
                onPress={() => handleAttest('basic')}
                className="p-3.5 rounded-xl bg-[#1D1A16] border border-emerald-500/40 flex-row items-center gap-3 active:bg-emerald-500/10"
              >
                <Icon icon={ShieldCheck} size={20} color="#10B981" />
                <View className="flex-1">
                  <Text className="text-white text-sm font-semibold">
                    {t(
                      'identity.approveBasic',
                      'Continue with basic verification',
                    )}
                  </Text>
                  <Text className="text-[#A39B8F] text-[11px]">
                    {t(
                      'identity.basicScope',
                      'Government ID and liveness check',
                    )}
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleAttest('accredited')}
                className="p-3.5 rounded-xl bg-[#1D1A16] border border-amber-500/40 flex-row items-center gap-3 active:bg-amber-500/10"
              >
                <Icon icon={ShieldCheck} size={20} color="#E0A01B" />
                <View className="flex-1">
                  <Text className="text-white text-sm font-semibold">
                    {t(
                      'identity.approveAccredited',
                      'Continue with accredited verification',
                    )}
                  </Text>
                  <Text className="text-[#A39B8F] text-[11px]">
                    {t(
                      'identity.accreditedScope',
                      'Income or wealth accreditation',
                    )}
                  </Text>
                </View>
              </TouchableOpacity>

              {!isBackendLive ? (
                <TouchableOpacity
                  onPress={handleSimulateReject}
                  className="p-3.5 rounded-xl bg-[#1D1A16] border border-rose-500/30 flex-row items-center gap-3 active:bg-rose-500/10"
                >
                  <Icon icon={XCircle} size={20} color="#F43F5E" />
                  <View className="flex-1">
                    <Text className="text-rose-400 text-sm font-semibold">
                      {t('identity.simulateReject', 'Test rejection')}
                    </Text>
                    <Text className="text-[#A39B8F] text-[11px]">
                      {t('identity.rejectScope', 'Document unreadable or invalid')}
                    </Text>
                  </View>
                </TouchableOpacity>
              ) : null}
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}
