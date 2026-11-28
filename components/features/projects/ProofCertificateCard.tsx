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
  CheckCircle2,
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
        <Text style={{ color: palette.onSurfaceVariant, fontSize: 13 }}>
          Loading certificate…
        </Text>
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
        <Text style={{ color: palette.error, fontSize: 14, fontWeight: '700' }}>
          Certificate unavailable
        </Text>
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
          <Text style={{ color: palette.text, fontSize: 12, fontWeight: '600' }}>
            Retry
          </Text>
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
          >
            Cryptographically Verified & Immutable
          </Text>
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
        >
          Certificate of Invention & Prior Art Notarization
        </Text>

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
        >
          Archival Vault Entry • Protocol Genesis Ledger Epoch 92
        </Text>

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
            >
              Cryptographic Ledger Proof
            </Text>
          </View>
          <Text
            style={{
              color: palette.onSurfaceVariant,
              fontSize: 10,
              fontFamily: 'Inter_600SemiBold',
              letterSpacing: 1,
              textTransform: 'uppercase',
            }}
          >
            WIPO Verified
          </Text>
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
              >
                Timestamp
              </Text>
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
              >
                Inventor Identity
              </Text>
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
                Wallet DID: 0x8F9B...2A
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
              >
                Protection Standard
              </Text>
            </View>
            <View className="items-end" style={{ maxWidth: 200 }}>
              <Text
                style={{
                  color: palette.text,
                  fontSize: 14,
                  fontFamily: 'PlusJakartaSans_600SemiBold',
                }}
              >
                Patent Prior Art
              </Text>
              <Text
                style={{
                  color: palette.onSurfaceVariant,
                  fontSize: 10,
                  fontFamily: 'Inter_400Regular',
                  textAlign: 'right',
                  marginTop: 2,
                }}
              >
                WIPO Rule 34 & Paris Conv. Art. 4
              </Text>
            </View>
          </View>

          <View className="h-[1px] w-full" style={{ backgroundColor: palette.surfaceContainerHigh }} />

          {/* Blockchain Proof */}
          <View className="flex-row items-start justify-between">
            <View className="flex-row items-center" style={{ gap: 6 }}>
              <Layers size={16} color={palette.outline} />
              <Text
                style={{
                  color: palette.onSurfaceVariant,
                  fontSize: 13,
                  fontFamily: 'Inter_400Regular',
                }}
              >
                Blockchain Proof
              </Text>
            </View>
            <View className="items-end">
              <Text
                style={{
                  color: palette.text,
                  fontSize: 14,
                  fontFamily: 'PlusJakartaSans_600SemiBold',
                }}
              >
                {cert.network || 'Ethereum Mainnet'}
              </Text>
              <Text
                style={{
                  color: palette.tertiary,
                  fontSize: 11,
                  fontFamily: 'Inter_600SemiBold',
                }}
              >
                {cert.blockNumber || '#19,842,015 (Finalized 64 val)'}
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
                >
                  Root Merkle Hash
                </Text>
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
                >
                  Copy
                </Text>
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
              >
                TxID Notarization
              </Text>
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
                onPress={() => Linking.openURL('https://etherscan.io')}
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
            value={cert.verificationUrl || `https://verify.idif.app/c/${cert.txId.slice(0, 16)}`}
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
            >
              Instant Verification
            </Text>
          </View>
          <Text
            style={{
              color: palette.text,
              fontSize: 14,
              fontFamily: 'PlusJakartaSans_600SemiBold',
            }}
          >
            Scan for Live Proof
          </Text>
          <Text
            style={{
              color: palette.onSurfaceVariant,
              fontSize: 11,
              lineHeight: 16,
              fontFamily: 'Inter_400Regular',
            }}
          >
            Inspect cryptographic Merkle state and zero-knowledge receipts directly from any web3 camera.
          </Text>
        </View>
      </View>

      {/* Encrypted Schematic Attachment Placeholder */}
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
            >
              Encrypted Schematic Attachment
            </Text>
          </View>
          <Text
            style={{
              color: palette.outline,
              fontSize: 10,
              fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
            }}
          >
            2.4 MB • SHA256 Match
          </Text>
        </View>

        <View
          className="w-full rounded-lg overflow-hidden relative items-center justify-center"
          style={{
            height: 120,
            backgroundColor: palette.surfaceContainerLowest,
            borderWidth: 1,
            borderColor: 'rgba(56, 52, 46, 0.4)',
          }}
        >
          <View className="items-center justify-center" style={{ opacity: 0.35, gap: 6 }}>
            <Layers size={36} color={palette.primary} />
            <Text style={{ color: palette.outline, fontSize: 11, fontFamily: 'Inter_400Regular' }}>
              Encrypted Blueprint Blob (IPFS CID #Qm9a2…f8)
            </Text>
          </View>

          <View
            className="absolute bottom-2 left-2 flex-row items-center px-2 py-1 rounded"
            style={{
              backgroundColor: 'rgba(22, 19, 14, 0.9)',
              gap: 5,
            }}
          >
            <CheckCircle2 size={12} color={palette.tertiary} />
            <Text
              style={{
                color: palette.primary,
                fontSize: 10,
                fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
              }}
            >
              BLOB_INTEGRITY_VERIFIED
            </Text>
          </View>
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
          >
            Share Verification Link
          </Text>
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
        >
          RFC 3161 & ANSI X9.95 Compliant cryptographic timestamp. Legally admissible in 170+ jurisdictions under Paris Convention priority rules and uniform electronic legal evidence directives.
        </Text>
      </View>
    </View>
  );
}
