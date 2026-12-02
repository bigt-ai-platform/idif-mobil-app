import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';

interface ProjectTokenItem {
  tokenId: string;
  tokenName: string;
  units: number;
  pendingUnits?: number;
  status: 'owned' | 'pending' | 'unknown';
  campaignId: string;
  campaignTitle: string;
}

interface TokenListProps {
  tokens: ProjectTokenItem[];
}

export function TokenList({ tokens }: TokenListProps) {
  const router = useRouter();

  return (
    <View className="mb-6">
      {/* Section Header */}
      <View className="flex-row items-center justify-between mb-2.5">
        <Text className="text-xs font-semibold text-muted uppercase tracking-wider"><T k="wallet.projectTokens">{"Project Tokens"}</T></Text>
        {tokens.length > 0 && (
          <View className="px-2 py-0.5 rounded-full bg-surface-variant border border-border/50">
            <Text className="text-[11px] text-muted font-medium">
              {tokens.length} {tokens.length === 1 ? 'asset' : 'assets'}
            </Text>
          </View>
        )}
      </View>

      {tokens.length === 0 ? (
        <View className="p-5 rounded-2xl bg-surface/40 border border-border/40 items-center">
          <Text className="text-sm font-medium text-text mb-1"><T k="auto.1a2731b4e1">{"No project tokens held"}</T></Text>
          <Text className="text-xs text-muted text-center"><T k="auto.7d2d367b1f">{"Pledge to equity campaigns to acquire project tokens."}</T></Text>
        </View>
      ) : (
        <View className="bg-surface/60 border border-border/60 rounded-2xl divide-y divide-border/20 overflow-hidden">
          {tokens.map((tok) => {
            const monogram = tok.tokenId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase() || 'TOK';

            return (
              <Pressable
                key={tok.tokenId}
                onPress={() => router.push(`/funding/campaign/${tok.campaignId}` as any)}
                className="p-3.5 flex-row items-center justify-between active:bg-surface-variant/40"
              >
                <View className="flex-row items-center flex-1 mr-3">
                  {/* Monogram Chip instead of generic icon */}
                  <View className="w-9 h-9 rounded-xl bg-surface-variant border border-border/70 items-center justify-center mr-3">
                    <Text className="text-xs font-bold text-primary tracking-wide">
                      {monogram}
                    </Text>
                  </View>

                  <View className="flex-1">
                    <Text className="text-sm font-semibold text-text" numberOfLines={1}>
                      {tok.tokenName}
                    </Text>
                    <Text className="text-xs text-muted mt-0.5" numberOfLines={1}>
                      {tok.campaignTitle}
                    </Text>
                  </View>
                </View>

                <View className="items-end">
                  <Text className="text-sm font-semibold text-text">
                    {tok.status === 'unknown'
                      ? '—'
                      : (tok.status === 'pending'
                          ? tok.pendingUnits ?? tok.units
                          : tok.units
                        ).toLocaleString()}
                  </Text>
                  <Text
                    className={`text-[11px] font-medium mt-0.5 ${
                      tok.status === 'pending' ||
                      tok.status === 'unknown' ||
                      (tok.pendingUnits ?? 0) > 0
                        ? 'text-amber-400'
                        : 'text-primary'
                    }`}
                  >
                    {tok.status === 'unknown'
                      ? 'Ownership unavailable'
                      : tok.status === 'pending'
                        ? 'Pending distribution'
                        : (tok.pendingUnits ?? 0) > 0
                          ? `${tok.pendingUnits?.toLocaleString()} pending`
                          : 'View'}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}
