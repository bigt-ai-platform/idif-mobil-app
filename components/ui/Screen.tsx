import React from 'react';
import {
  View,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export interface ScreenProps {
  children: React.ReactNode;
  /** Enable vertical scrolling */
  scroll?: boolean;
  /** Screen preset type */
  preset?: 'scroll' | 'fixed';
  /** Optional header component */
  header?: React.ReactNode;
  /** Enable pull-to-refresh; pass the async handler */
  onRefresh?: () => Promise<void>;
  /** Horizontal padding (defaults to screen=16px) */
  padded?: boolean;
  className?: string;
}

export function Screen({
  children,
  scroll = false,
  preset,
  header,
  onRefresh,
  padded = true,
  className = '',
}: ScreenProps): React.JSX.Element {
  const [refreshing, setRefreshing] = React.useState(false);
  const isScroll = scroll || preset === 'scroll';

  async function handleRefresh() {
    if (!onRefresh) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }

  const inner = isScroll ? (
    <ScrollView
      contentContainerClassName={['grow', padded ? 'px-4' : '', className].join(' ')}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#FFBB39"
            colors={['#E0A01B']}
          />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  ) : (
    <View className={['flex-1', padded ? 'px-4' : '', className].join(' ')}>
      {children}
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" backgroundColor="#16130E" />
      {header}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        {inner}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
