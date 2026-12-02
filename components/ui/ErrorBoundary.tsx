import { T } from '@/components/ui/T';
/**
 * components/ui/ErrorBoundary.tsx
 * Production-ready React Error Boundary.
 * Catches unhandled runtime crashes, writes a local storage log and forwards the
 * crash to the configured collector, and provides a user-friendly dark warm
 * fallback screen with a "Restart" button.
 */

import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AlertTriangle, RefreshCw } from 'lucide-react-native';
import { captureCrash } from '@/services/crashReporter';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

const ERROR_LOG_KEY = 'idif_local_crash_logs';

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    void this.logLocalCrash(error, errorInfo);
    void captureCrash(error, 'error-boundary', {
      componentStack: errorInfo.componentStack ?? undefined,
    });
  }

  private async logLocalCrash(error: Error, errorInfo: ErrorInfo) {
    try {
      const entry = {
        message: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
        ts: new Date().toISOString(),
      };
      const existing = await AsyncStorage.getItem(ERROR_LOG_KEY);
      const parsed = existing ? JSON.parse(existing) : [];
      const updated = [entry, ...parsed].slice(0, 20); // Keep last 20 crashes
      await AsyncStorage.setItem(ERROR_LOG_KEY, JSON.stringify(updated));
    } catch {
      // Local logging failure should never crash the app
    }
  }

  private handleRestart = () => {
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <View className="flex-1 bg-stone-950 px-6 justify-center items-center">
          <View className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/30 items-center justify-center mb-6">
            <AlertTriangle size={32} color="#FFBB39" />
          </View>

          <Text className="text-xl font-bold text-stone-100 text-center mb-2"><T k="errors.generic">{"Something went wrong"}</T></Text>

          <Text className="text-sm text-stone-400 text-center mb-6 leading-5"><T k="auto.1664a2ffc9">{"An unexpected error occurred. The application state remains safely anchored to the ledger."}</T></Text>

          {__DEV__ && this.state.error?.message ? (
            <ScrollView className="max-h-32 w-full p-3 bg-stone-900 rounded-xl mb-6 border border-stone-800">
              <Text className="text-xs font-mono text-red-400">
                {this.state.error.message}
              </Text>
            </ScrollView>
          ) : null}

          <Pressable
            onPress={this.handleRestart}
            accessibilityRole="button"
            accessibilityLabel="Restart Application"
            className="flex-row items-center gap-2 px-6 py-3.5 rounded-xl bg-amber-500 active:bg-amber-600"
          >
            <RefreshCw size={16} color="#16130E" />
            <Text className="text-sm font-bold text-stone-950"><T k="auto.b134bd555a">{"Restart"}</T></Text>
          </Pressable>
        </View>
      );
    }

    return this.props.children;
  }
}
