import React from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChevronLeft,
  Share2,
  MoreVertical,
} from 'lucide-react-native';
import { useToast } from '@/hooks/useToast';
import { ProofCertificateCard } from '@/components/features/projects/ProofCertificateCard';

const palette = {
  background: '#16130E',
  text: '#E9E1D8',
  onSurfaceVariant: '#D5C4AE',
};

export default function ProofScreen(): React.JSX.Element {
  const { projectId } = useLocalSearchParams<{ projectId?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast();

  const activeId = (Array.isArray(projectId) ? projectId[0] : projectId) || 'proj_001';

  return (
    <SafeAreaView
      className="flex-1"
      edges={['top', 'left', 'right']}
      style={{ backgroundColor: palette.background }}
    >
      {/* Top Fixed Header */}
      <View
        className="flex-row items-center justify-between px-4"
        style={{
          height: 64,
          backgroundColor: 'rgba(22, 19, 14, 0.92)',
          borderBottomWidth: 1,
          borderBottomColor: 'rgba(56, 52, 46, 0.4)',
        }}
      >
        <View className="flex-row items-center" style={{ gap: 8 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            hitSlop={12}
            className="w-10 h-10 rounded-full items-center justify-center -ml-2"
          >
            <ChevronLeft size={24} color={palette.text} />
          </Pressable>
          <Text
            numberOfLines={1}
            style={{
              color: palette.text,
              fontFamily: 'PlusJakartaSans_600SemiBold',
              fontSize: 16,
              maxWidth: 220,
            }}
          >
            Proof & Certificate
          </Text>
        </View>

        <View className="flex-row items-center" style={{ gap: 6 }}>
          <Pressable
            onPress={() => toast.show('Share Link', 'info')}
            hitSlop={8}
            className="w-10 h-10 rounded-full items-center justify-center"
            accessibilityRole="button"
            accessibilityLabel="Share Protocol"
          >
            <Share2 size={20} color={palette.onSurfaceVariant} />
          </Pressable>
          <Pressable
            onPress={() => toast.show('Options', 'info')}
            hitSlop={8}
            className="w-10 h-10 rounded-full items-center justify-center"
            accessibilityRole="button"
            accessibilityLabel="More Options"
          >
            <MoreVertical size={20} color={palette.onSurfaceVariant} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: Math.max(insets.bottom + 24, 40),
        }}
      >
        <ProofCertificateCard projectId={activeId} />
      </ScrollView>
    </SafeAreaView>
  );
}
