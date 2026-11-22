import React, { useState, useRef } from 'react';
import { View, FlatList, useWindowDimensions, NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui';
import { OnboardingSlide, SlideDots, SlideKey } from '@/components/features/onboarding';
import { useAuthStore } from '@/store/authStore';

const SLIDES: { key: SlideKey; title: string; subtitle: string; pillar: string }[] = [
  {
    key: 'publish',
    pillar: 'Publish',
    title: 'Register your ideas',
    subtitle: 'Timestamp and secure patents, designs, and blueprints on a shared ledger so ownership stays clear.',
  },
  {
    key: 'protect',
    pillar: 'Protect',
    title: 'Keep control of your IP',
    subtitle: 'Encryption keeps your work private. You hold the keys — not the platform.',
  },
  {
    key: 'collaborate',
    pillar: 'Grow',
    title: 'Collaborate and get funded',
    subtitle: 'Invite collaborators, set milestones, and raise support with clear agreements built in.',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const setHasSeenOnboarding = useAuthStore((state) => state.setHasSeenOnboarding);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const flatListRef = useRef<FlatList>(null);
  
  const [activeIndex, setActiveIndex] = useState(0);

  function handleScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const scrollPos = e.nativeEvent.contentOffset.x;
    const index = Math.round(scrollPos / width);
    if (index !== activeIndex && index >= 0 && index < SLIDES.length) {
      setActiveIndex(index);
    }
  }

  function handleNext() {
    if (activeIndex === SLIDES.length - 1) {
      completeOnboarding();
    } else {
      flatListRef.current?.scrollToIndex({
        index: activeIndex + 1,
        animated: true,
      });
    }
  }

  function handleSkip() {
    completeOnboarding();
  }

  function completeOnboarding() {
    setHasSeenOnboarding(true);
    router.replace('/(auth)/sign-in');
  }

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
      {/* Top Header */}
      <View className="flex-row items-center justify-between px-6 pt-4 pb-2">
        <View className="flex-row items-center gap-x-2">
          <View className="w-6 h-6 rounded-sm bg-primary items-center justify-center">
            <View className="w-2.5 h-2.5 rounded-full bg-background" />
          </View>
          <View className="w-1.5 h-1.5 rounded-full bg-border" />
          <View className="w-1.5 h-1.5 rounded-full bg-border" />
        </View>
        <Button
          label="Skip"
          onPress={handleSkip}
          variant="ghost"
          size="sm"
        />
      </View>

      {/* Carousel */}
      <FlatList
        ref={flatListRef}
        data={SLIDES}
        keyExtractor={(item) => item.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        className="flex-1"
        renderItem={({ item }) => (
          <View style={{ width, paddingHorizontal: 24, justifyContent: 'center' }}>
            <OnboardingSlide
              key={item.key}
              slideKey={item.key}
              pillar={item.pillar}
              title={item.title}
              subtitle={item.subtitle}
            />
          </View>
        )}
      />

      {/* Footer Controls */}
      <View className="px-6 py-6 pb-8 gap-y-8">
        <View className="items-center">
          <SlideDots count={SLIDES.length} activeIndex={activeIndex} />
        </View>
        <Button
          label={activeIndex === SLIDES.length - 1 ? "Initialize Setup" : "Continue"}
          onPress={handleNext}
          fullWidth
          size="lg"
        />
      </View>
    </View>
  );
}
