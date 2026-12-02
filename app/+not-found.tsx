import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Compass } from 'lucide-react-native';

/**
 * Custom not-found screen. Expo Router renders this for any unmatched path,
 * including a verified app link that points at a route we no longer ship.
 */
export default function NotFoundScreen(): React.JSX.Element {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-stone-950" edges={['top', 'bottom']}>
      <View className="flex-1 items-center justify-center px-8">
        <View className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/30 items-center justify-center mb-5">
          <Compass size={28} color="#FFBB39" />
        </View>
        <Text className="text-xl font-bold text-white text-center mb-2"><T k="auto.bc3023b360">{"Page not found"}</T></Text>
        <Text className="text-sm text-stone-400 text-center mb-8 leading-5"><T k="auto.8e9b5bb402">{"This link does not point at a screen in IDIF. It may have been mistyped, or the content may have moved."}</T></Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/(tabs)')}
          className="bg-amber-500 px-6 py-3 rounded-xl min-h-[44px] justify-center"
        >
          <Text className="text-stone-950 font-bold text-sm"><T k="auto.c554ea5ce2">{"Go to IDIF"}</T></Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
