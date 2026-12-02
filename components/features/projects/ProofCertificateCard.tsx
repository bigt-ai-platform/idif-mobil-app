import { T } from '@/components/ui/T';
import React, { useEffect } from 'react';
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  Platform,
  Linking,
} from 'react-native';
import { useToast } from '@/hooks/useToast';
import * as Clipboard from 'expo-clipboard';
import {
  ShieldCheck,
  Clock,
  BadgeAlert,
  Layers,
  FileCheck,
  Fingerprint,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Download,
  Scan,
  Lock,
  Gavel,
  ShieldAlert,
  Share2,
} from 'lucide-react-native';
import QRCode from 'react-native-qrcode-svg';
import { useCertificate } from '@/hooks/useCertificate';
import { PUBLIC_APP_URL } from '@/constants/config';

const palette = {
  background: '#16130E',
  surface: '#16130E',
  surfaceContainerLow: '#1E1B16',
  surfaceContainerLowest: '#110E09',
  surfaceContainer: '#231F1A',
  surfaceContainerHigh: '#2D2924',
  surfaceContainerHighest: '#38342E',
  surfaceBright: '#3D3932',
  text: '#E9E1D8',
  onSurfaceVariant: '#D5C4AE',
  outline: '#9D8F7A',
  outlineVariant: '#504534',
  primary: '#FFBB39',
  primaryContainer: '#E0A01B',
  onPrimary: '#432C00',
  tertiary: '#61DE97',
  onTertiary: '#00391E',
  secondary: '#FFB59E',
  error: '#FFB4AB',
};

export interface ProofCertificateCardProps {
  projectId: string;
}

export function ProofCertificateCard({ projectId }: ProofCertificateCardProps): React.JSX.Element {
  const toast = useToast();
  const {
    certificate,
    loading,
    error,
    pdfBusy,
    fetch,
    downloadPDF,
    shareLink,
  } = useCertificate(projectId);

  useEffect(() => {
    fetch();
  }, [fetch]);

  async function handleCopy(text: string, label: string) {
    await Clipboard.setStringAsync(text);
    toast.show(`${label} copied!`, 'success');
  }

  if (loading && !certificate) {
    return (
      <View
        style={{
          marginBottom: 20,
          padding: 28,
          borderRadius: 16,
          backgroundColor: palette.surfaceContainer,
          alignItems: 'center',
          gap: 12,
        }}
      >
        <ActivityIndicator color={palette.primary} />
        <Text style={{ color: palette.onSurfaceVariant, fontSize: 13 }}><T k="auto.4a07ad6294">{"Loading certificate…"}</T></Text>
      </View>
    );
  }

  if (!certificate) {
    return (
      <View
        style={{
          marginBottom: 20,
          padding: 20,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: 'rgba(255,180,171,0.35)',
          backgroundColor: 'rgba(255,180,171,0.06)',
          gap: 8,
        }}
      >
        <Text style={{ color: palette.error, fontSize: 14, fontWeight: '700' }}><T k="auto.c94e99f5be">{"Certificate unavailable"}</T></Text>
        <Text style={{ color: palette.onSurfaceVariant, fontSize: 12, lineHeight: 18 }}>
          {error ?? 'This record has no verifiable IP registration yet.'}
        </Text>
        <Pressable
          onPress={() => void fetch()}
          accessibilityRole="button"
          style={{
            alignSelf: 'flex-start',
            marginTop: 4,
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: 8,
            backgroundColor: palette.surfaceContainerHigh,
          }}
        >
          <Text style={{ color: palette.text, fontSize: 12, fontWeight: '600' }}><T k="common.retry">{"Retry"}</T></Text>
        </Pressable>
      </View>
    );
  }

  const cert = certificate;

  const dateObj = new Date(cert.timestamp);
  const formattedDate = dateObj.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  const formattedTime =
    dateObj.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZone: 'UTC',
    }) + ' UTC';

  return (
    <View style={{ gap: 20 }}>
      {/* Certificate Header Card: Archival Seal & Provenance Title */}
      <View
        className="rounded-xl overflow-hidden p-6 items-center text-center relative"
        style={{
          backgroundColor: palette.surfaceContainerLow,
          borderWidth: 1,
          borderColor: 'rgba(56, 52, 46, 0.5)',
          shadowColor: '#000',
          shadowOpacity: 0.3,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 },
          elevation: 6,
        }}
      >
        {/* Watermark Insignia Seal */}
        <View className="w-24 h-24 mb-4 items-center justify-center relative">
          <View
            className="w-20 h-20 rounded-full items-center justify-center"
            style={{
              backgroundColor: 'rgba(255, 187, 57, 0.1)',
              borderWidth: 1.5,
              borderColor: 'rgba(255, 187, 57, 0.35)',
            }}
          >
            <View
              className="w-14 h-14 rounded-full items-center justify-center"
              style={{
                backgroundColor: palette.surfaceContainerHigh,
                shadowColor: palette.primary,
                shadowOpacity: 0.25,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 2 },
                elevation: 4,
              }}
            >
              <ShieldCheck size={28} color={palette.primary} strokeWidth={2.2} />
            </View>
          </View>
        </View>

        {/* Verified Status Pill */}
        <View
          className="flex-row items-center px-3 py-1 rounded-full mb-3"
          style={{ backgroundColor: 'rgba(97, 222, 151, 0.12)', gap: 6 }}
        >
          <View
            style={{
              width: 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: palette.tertiary,
            }}
          />
          <Text
            style={{
              color: palette.tertiary,
              fontSize: 10,
              fontFamily: 'Inter_600SemiBold',
              letterSpacing: 0.8,
              textTransform: 'uppercase',
            }}
          ><T k="auto.f055348ffc">{"Cryptographically Verified & Immutable"}</T></Text>
        </View>

        {/* Certificate Titles */}
        <Text
          style={{
            color: palette.text,
            fontFamily: 'PlusJakartaSans_600SemiBold',
            fontSize: 20,
            textAlign: 'center',
            lineHeight: 26,
            marginBottom: 8,
          }}
        ><T k="auto.53f5849423">{"Certificate of Invention & Prior Art Notarization"}</T></Text>

        <View
          className="px-3 py-1 rounded-full mb-2"
          style={{ backgroundColor: palette.surfaceContainer }}
        >
          <Text
            numberOfLines={2}
            style={{
              color: palette.primary,
              fontSize: 12,
              fontFamily: 'Inter_600SemiBold',
              textAlign: 'center',
            }}
          >
            {cert.projectTitle}
          </Text>
        </View>

        <Text
          style={{
            color: palette.onSurfaceVariant,
            fontSize: 11,
            fontFamily: 'Inter_400Regular',
            textAlign: 'center',
          }}
        ><T k="auto.d247759d85">{"Archival Vault Entry • Confirmed Record"}</T></Text>

        {/* Guilloche Decorative Divider */}
        <View className="w-full flex-row items-center justify-center mt-4 pt-2" style={{ gap: 8 }}>
          <View className="h-[1px] flex-1" style={{ backgroundColor: palette.surfaceContainerHighest }} />
          <Lock size={12} color={palette.outline} />
          <View className="h-[1px] flex-1" style={{ backgroundColor: palette.surfaceContainerHighest }} />
        </View>
      </View>

      {/* Verified Metadata Ledger Grid */}
      <View style={{ gap: 8 }}>
        <View className="flex-row items-center justify-between px-1">
          <View className="flex-row items-center" style={{ gap: 6 }}>
            <Gavel size={18} color={palette.primary} />
            <Text
              style={{
                color: palette.text,
                fontFamily: 'PlusJakartaSans_600SemiBold',
                fontSize: 15,
              }}
            ><T k="auto.ee1f3fb836">{"Cryptographic Ledger Proof"}</T></Text>
          </View>
          <Text
            style={{
              color: palette.onSurfaceVariant,
              fontSize: 10,
              fontFamily: 'Inter_600SemiBold',
              letterSpacing: 1,
              textTransform: 'uppercase',
            }}
          ><T k="auto.df92ddb3ba">{"Record Verified"}</T></Text>
        </View>

        <View
          className="rounded-xl p-4 shadow-md"
          style={{ backgroundColor: palette.surfaceContainerLow, gap: 14 }}
        >
          {/* Timestamp Record */}
          <View className="flex-row items-start justify-between">
            <View className="flex-row items-center" style={{ gap: 6 }}>
              <Clock size={16} color={palette.outline} />
              <Text
                style={{
                  color: palette.onSurfaceVariant,
                  fontSize: 13,
                  fontFamily: 'Inter_400Regular',
                }}
              ><T k="proof.timestamp">{"Timestamp"}</T></Text>
            </View>
            <View className="items-end">
              <Text
                style={{
                  color: palette.text,
                  fontSize: 14,
                  fontFamily: 'PlusJakartaSans_600SemiBold',
                }}
              >
                {formattedDate}
              </Text>
              <Text
                style={{
                  color: palette.primary,
                  fontSize: 11,
                  fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
                }}
              >
                {formattedTime}
              </Text>
            </View>
          </View>

          <View className="h-[1px] w-full" style={{ backgroundColor: palette.surfaceContainerHigh }} />

          {/* Registered Inventor */}
          <View className="flex-row items-start justify-between">
            <View className="flex-row items-center" style={{ gap: 6 }}>
              <BadgeAlert size={16} color={palette.outline} />
              <Text
                style={{
                  color: palette.onSurfaceVariant,
                  fontSize: 13,
                  fontFamily: 'Inter_400Regular',
                }}
              ><T k="auto.4604ebe680">{"Inventor Identity"}</T></Text>
            </View>
            <View className="items-end">
              <Text
                style={{
                  color: palette.text,
                  fontSize: 14,
                  fontFamily: 'PlusJakartaSans_600SemiBold',
                }}
              >
                {cert.inventorName}
              </Text>
              <Text
                style={{
                  color: palette.onSurfaceVariant,
                  fontSize: 11,
                  fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
                }}
              >
                {cert.ownerDid ?? cert.inventorName}
              </Text>
            </View>
          </View>

          <View className="h-[1px] w-full" style={{ backgroundColor: palette.surfaceContainerHigh }} />

          {/* Protection Standard */}
          <View className="flex-row items-start justify-between">
            <View className="flex-row items-center" style={{ gap: 6 }}>
              <FileCheck size={16} color={palette.outline} />
              <Text
                style={{
                  color: palette.onSurfaceVariant,
                  fontSize: 13,
                  fontFamily: 'Inter_400Regular',
                }}
              ><T k="auto.9e987ce34e">{"Protection Standard"}</T></Text>
            </View>
            <View className="items-end" style={{ maxWidth: 200 }}>
              <Text
                style={{
                  color: palette.text,
                  fontSize: 14,
                  fontFamily: 'PlusJakartaSans_600SemiBold',
                }}
              >
                {cert.protectionType}
              </Text>
            </View>
          </View>

          <View className="h-[1px] w-full" style={{ backgroundColor: palette.surfaceContainerHigh }} />

          {/* Blockchain Proof */}
          <View
            className="flex-row items-start justify-between"
            style={{ flexWrap: 'wrap', gap: 8 }}
          >
            <View className="flex-row items-center" style={{ gap: 6 }}>
              <Layers size={16} color={palette.outline} />
              <Text
                style={{
                  color: palette.onSurfaceVariant,
                  fontSize: 13,
                  fontFamily: 'Inter_400Regular',
                }}
              ><T k="auto.d82b892b87">{"Blockchain Proof"}</T></Text>
            </View>
            <View className="items-end" style={{ flexShrink: 1 }}>
              <Text
                numberOfLines={1}
                style={{
                  color: palette.text,
                  fontSize: 14,
                  fontFamily: 'PlusJakartaSans_600SemiBold',
                  flexShrink: 1,
                  textAlign: 'right',
                }}
              >
                {cert.network || 'Bigt-AI L1-SOCIAL'}
              </Text>
              <Text
                style={{
                  color: palette.tertiary,
                  fontSize: 11,
                  fontFamily: 'Inter_600SemiBold',
                }}
              >
                {cert.blockNumber || 'Not available'}
              </Text>
            </View>
          </View>

          {/* Root Merkle Hash */}
          <View
            className="rounded-lg p-2.5"
            style={{ backgroundColor: palette.surfaceContainerLowest, gap: 4 }}
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center" style={{ gap: 4 }}>
                <Fingerprint size={14} color={palette.primary} />
                <Text
                  style={{
                    color: palette.outline,
                    fontSize: 10,
                    fontFamily: 'Inter_600SemiBold',
                    letterSpacing: 0.8,
                    textTransform: 'uppercase',
                  }}
                ><T k="auto.ccbb090205">{"Root Merkle Hash"}</T></Text>
              </View>
              <Pressable
                onPress={() => handleCopy(cert.fingerprint, 'Merkle Hash')}
                className="flex-row items-center"
                style={{ gap: 4 }}
              >
                <Copy size={12} color={palette.primary} />
                <Text
                  style={{
                    color: palette.primary,
                    fontSize: 11,
                    fontFamily: 'Inter_600SemiBold',
                  }}
                ><T k="common.copy">{"Copy"}</T></Text>
              </Pressable>
            </View>
            <Text
              selectable
              style={{
                color: palette.text,
                fontSize: 11,
                fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
                lineHeight: 16,
              }}
            >
              {cert.fingerprint}
            </Text>
          </View>

          {/* TxID Strip */}
          <View
            className="rounded-lg p-2.5 flex-row items-center justify-between"
            style={{ backgroundColor: palette.surfaceContainerLowest }}
          >
            <View className="flex-1 pr-2">
              <Text
                style={{
                  color: palette.outline,
                  fontSize: 10,
                  fontFamily: 'Inter_600SemiBold',
                  letterSpacing: 0.8,
                  textTransform: 'uppercase',
                }}
              ><T k="auto.89666e5a1b">{"TxID Notarization"}</T></Text>
              <Text
                numberOfLines={1}
                style={{
                  color: palette.text,
                  fontSize: 12,
                  fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
                  marginTop: 2,
                }}
              >
                {cert.txId.slice(0, 18)}...{cert.txId.slice(-6)}
              </Text>
            </View>

            <View className="flex-row items-center" style={{ gap: 6 }}>
              <Pressable
                onPress={() => handleCopy(cert.txId, 'TxID')}
                className="w-8 h-8 rounded-lg items-center justify-center"
                style={{ backgroundColor: palette.surfaceContainerHigh }}
              >
                <Copy size={15} color={palette.onSurfaceVariant} />
              </Pressable>
              <Pressable
                onPress={() => {
                  if (cert.verificationUrl) void Linking.openURL(cert.verificationUrl);
                }}
                accessibilityRole="link"
                accessibilityLabel="Open public verification page"
                className="w-8 h-8 rounded-lg items-center justify-center"
                style={{ backgroundColor: palette.surfaceContainerHigh }}
              >
                <ExternalLink size={15} color={palette.primary} />
              </Pressable>
            </View>
          </View>
        </View>
      </View>

      {/* On-Chain Validation QR Code Container */}
      <View
        className="rounded-xl p-4 flex-row items-center shadow-md"
        style={{ backgroundColor: palette.surfaceContainerLow, gap: 14 }}
      >
        <View
          className="rounded-lg p-2 items-center justify-center"
          style={{
            backgroundColor: '#FFFFFF',
            width: 94,
            height: 94,
            shadowColor: '#000',
            shadowOpacity: 0.2,
            shadowRadius: 6,
            elevation: 4,
          }}
        >
          <QRCode
            value={cert.verificationUrl || `${PUBLIC_APP_URL}/verify/${cert.txId.slice(0, 16)}`}
            size={78}
            color="#16130E"
            backgroundColor="#FFFFFF"
          />
        </View>

        <View className="flex-1" style={{ gap: 4 }}>
          <View className="flex-row items-center" style={{ gap: 4 }}>
            <Scan size={14} color={palette.primary} />
            <Text
              style={{
                color: palette.primary,
                fontSize: 11,
                fontFamily: 'Inter_600SemiBold',
              }}
            ><T k="auto.e59a61c346">{"Instant Verification"}</T></Text>
          </View>
          <Text
            style={{
              color: palette.text,
              fontSize: 14,
              fontFamily: 'PlusJakartaSans_600SemiBold',
            }}
          ><T k="auto.9424c5d8c3">{"Scan for Live Proof"}</T></Text>
          <Text
            style={{
              color: palette.onSurfaceVariant,
              fontSize: 11,
              lineHeight: 16,
              fontFamily: 'Inter_400Regular',
            }}
          ><T k="auto.d7231480e1">{"Inspect the signed IDIF record and its certificate from any device."}</T></Text>
        </View>
      </View>

      {/* Document fingerprint */}
      <View
        className="rounded-xl p-4 shadow-md"
        style={{ backgroundColor: palette.surfaceContainerLow, gap: 10 }}
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center" style={{ gap: 6 }}>
            <ImageIcon size={16} color={palette.tertiary} />
            <Text
              style={{
                color: palette.text,
                fontSize: 12,
                fontFamily: 'Inter_600SemiBold',
              }}
            ><T k="auto.7bf2edc15c">{"Document Fingerprint"}</T></Text>
          </View>
          <Text
            style={{
              color: palette.outline,
              fontSize: 10,
              fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
            }}
          ><T k="auto.45792d6be6">{"SHA-256"}</T></Text>
        </View>

        <View
          className="w-full rounded-lg items-center justify-center p-4"
          style={{
            backgroundColor: palette.surfaceContainerLowest,
            borderWidth: 1,
            borderColor: 'rgba(56, 52, 46, 0.4)',
          }}
        >
          <Text
            selectable
            style={{
              color: palette.onSurfaceVariant,
              fontSize: 11,
              lineHeight: 18,
              fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
              textAlign: 'center',
            }}
          >
            {cert.fingerprint}
          </Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={{ gap: 10, paddingTop: 4 }}>
        <Pressable
          onPress={downloadPDF}
          disabled={pdfBusy}
          className="w-full h-12 rounded-xl flex-row items-center justify-center"
          style={{
            backgroundColor: palette.primary,
            gap: 8,
            shadowColor: palette.primary,
            shadowOpacity: 0.25,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 4 },
            elevation: 4,
          }}
        >
          {pdfBusy ? (
            <ActivityIndicator size="small" color={palette.onPrimary} />
          ) : (
            <Download size={18} color={palette.onPrimary} strokeWidth={2.4} />
          )}
          <Text
            style={{
              color: palette.onPrimary,
              fontSize: 15,
              fontFamily: 'PlusJakartaSans_600SemiBold',
            }}
          >
            {pdfBusy ? 'Generating Certificate...' : 'Download Certificate (PDF)'}
          </Text>
        </Pressable>

        <Pressable
          onPress={shareLink}
          className="w-full h-12 rounded-xl flex-row items-center justify-center"
          style={{
            backgroundColor: palette.surfaceContainer,
            gap: 8,
            shadowColor: '#000',
            shadowOpacity: 0.2,
            shadowRadius: 6,
            elevation: 2,
          }}
        >
          <Share2 size={18} color={palette.primary} />
          <Text
            style={{
              color: palette.text,
              fontSize: 15,
              fontFamily: 'PlusJakartaSans_600SemiBold',
            }}
          ><T k="auto.967801626b">{"Share Verification Link"}</T></Text>
        </Pressable>
      </View>

      {/* Jurisdictional Legal Admissibility Footnote */}
      <View
        className="rounded-xl p-4 flex-row items-start mb-6"
        style={{ backgroundColor: palette.surfaceContainerLowest, gap: 10 }}
      >
        <ShieldAlert size={18} color={palette.outline} style={{ marginTop: 2 }} />
        <Text
          style={{
            flex: 1,
            color: palette.onSurfaceVariant,
            fontSize: 11,
            lineHeight: 16,
            fontFamily: 'Inter_400Regular',
          }}
        ><T k="auto.dabcd45fe1">{"IDIF records the SHA-256 fingerprint and a device-signed timestamp. This certificate is evidence of the record IDIF holds; it is not a legal opinion or a registration granted by a patent office."}</T></Text>
      </View>
    </View>
  );
}
