/**
 * components/features/matching/MatchCard.tsx
 * Row card for a single match (person, project, or campaign).
 * Tapping opens the detail screen. Overflow → "Not interested".
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ActionSheetIOS,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MoreHorizontal } from 'lucide-react-native';
import { Avatar } from '@/components/ui/Avatar';
import { RoleBadge } from '@/components/ui/RoleBadge';
import { ModelTag } from '@/components/ui/ModelTag';
import { ScorePill } from './ScorePill';
import { MatchReasons } from './MatchReasons';
import { useMatchingStore } from '@/store/matchingStore';
import type { MatchResult } from '@/services/matchingService';
import { useT } from '@/hooks/useT';

interface MatchCardProps {
  item: MatchResult;
}

export function MatchCard({ item }: MatchCardProps) {
  const router = useRouter();
  const hide = useMatchingStore((s) => s.hide);
  const { t } = useT();
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  function handleOverflow() {
    const options = [t('matching.notInterested', 'Not interested'), t('common.cancel', 'Cancel')];
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options, cancelButtonIndex: 1, destructiveButtonIndex: 0 },
        (idx) => {
          if (idx === 0) {
            hide(item.kind === 'person' ? (item as any).did : (item as any).id);
            setDismissed(true);
          }
        }
      );
    } else {
      Alert.alert(t('matching.notInterested', 'Not interested'), '', [
        {
          text: t('matching.notInterested', 'Not interested'),
          style: 'destructive',
          onPress: () => {
            hide(item.kind === 'person' ? (item as any).did : (item as any).id);
            setDismissed(true);
          },
        },
        { text: t('common.cancel', 'Cancel'), style: 'cancel' },
      ]);
    }
  }

  function handlePress() {
    if (item.kind === 'person') {
      router.push(`/people/${encodeURIComponent((item as any).did)}` as any);
    } else if (item.kind === 'project') {
      router.push(`/(tabs)/projects/${(item as any).id}` as any);
    } else {
      router.push(`/funding/campaign/${(item as any).id}` as any);
    }
  }

  return (
    <Pressable
      onPress={handlePress}
      className="flex-row items-start py-3 border-b border-border/30 active:bg-surface/40"
      accessibilityRole="button"
      accessibilityLabel={
        item.kind === 'person'
          ? t('matching.cardLabelPerson', 'Match: {{name}}', { name: (item as any).name })
          : t('matching.cardLabelProject', 'Match: {{title}}', { title: (item as any).title })
      }
    >
      {/* Left: avatar or icon */}
      <View className="mr-3 mt-0.5">
        {item.kind === 'person' ? (
          <Avatar name={(item as any).name} size="sm" />
        ) : (
          <View className="w-9 h-9 rounded-full bg-surface border border-border items-center justify-center">
            <ModelTag
              model={item.kind === 'campaign' ? ((item as any).model ?? 'reward') : 'reward'}
              size="sm"
            />
          </View>
        )}
      </View>

      {/* Centre: name/title, role/badge, skills, reasons */}
      <View className="flex-1 mr-2">
        <View className="flex-row items-center gap-2 flex-wrap">
          <Text className="text-sm font-semibold text-text" numberOfLines={1}>
            {item.kind === 'person' ? (item as any).name : (item as any).title}
          </Text>
          {item.kind === 'person' && (
            <RoleBadge role={(item as any).role} size="sm" />
          )}
          {item.kind === 'campaign' && (
            <ModelTag model={(item as any).model} size="sm" />
          )}
        </View>

        {item.kind === 'person' && (
          <Text className="text-xs text-muted mt-0.5" numberOfLines={1}>
            {((item as any).skills as string[]).join(' · ')}
          </Text>
        )}

        {item.kind === 'project' &&
        ((item as any).rolesNeeded as string[]).length > 0 ? (
          <Text className="text-xs text-muted mt-0.5" numberOfLines={1}>
            {((item as any).rolesNeeded as string[]).slice(0, 2).join(' · ')}
          </Text>
        ) : null}

        <MatchReasons reasons={item.reasons} maxReasons={2} />

        {/* Action link */}
        <View className="mt-1.5 flex-row">
          <Text className="text-xs font-semibold text-primary">
            {item.kind === 'person'
              ? t('matching.invite', 'Invite')
              : item.kind === 'project'
                ? t('matching.viewProject', 'View project')
                : t('matching.viewCampaign', 'View campaign')}
          </Text>
        </View>
      </View>

      {/* Right: score + overflow */}
      <View className="items-end gap-y-1">
        <ScorePill score={item.score} />
        <Pressable
          onPress={handleOverflow}
          hitSlop={8}
          testID="overflow-menu-button"
          className="w-7 h-7 items-center justify-center"
          accessibilityRole="button"
          accessibilityLabel={t('matching.moreOptions', 'More options')}
        >
          <MoreHorizontal size={16} color="#9D8F7A" />
        </Pressable>
      </View>
    </Pressable>
  );
}
