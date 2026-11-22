/**
 * components/features/search/ToolProposalCard.tsx
 * Card under AI answer presenting an actionable tool proposal.
 * "Review and use" triggers ApprovalSheet. "Discard" dismisses and logs.
 */

import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { ToolFieldList } from './ToolFieldList';
import { ApprovalSheet } from './ApprovalSheet';
import { useAiActivityStore } from '@/store/aiActivityStore';
import type { ToolProposal } from '@/services/aiService';
import { useT } from '@/hooks/useT';

interface ToolProposalCardProps {
  proposal: ToolProposal;
  onDiscard?: () => void;
}

export function ToolProposalCard({
  proposal,
  onDiscard,
}: ToolProposalCardProps): React.JSX.Element | null {
  const { t } = useT();
  const [discarded, setDiscarded] = useState(false);
  const [showApproval, setShowApproval] = useState(false);
  const updateOutcome = useAiActivityStore((s) => s.updateOutcome);

  if (discarded) return null;

  function handleDiscard() {
    if (proposal.id) {
      updateOutcome(proposal.id, 'discarded');
    }
    setDiscarded(true);
    onDiscard?.();
  }

  function handleReviewAndUse() {
    setShowApproval(true);
  }

  return (
    <View className="rounded-2xl bg-surface border border-primary/30 p-4 mt-3">
      {/* Header: Sparkles icon + tool name */}
      <View className="flex-row items-center gap-2 mb-1.5">
        <Sparkles size={16} color="#FFBB39" />
        <Text className="text-sm font-semibold text-text">
          {proposal.toolLabel}
        </Text>
      </View>

      {/* Reason */}
      <Text className="text-xs text-muted mb-2">
        {proposal.reason}
      </Text>

      {/* Fields preview */}
      <ToolFieldList fields={proposal.args} />

      {/* Privacy / Safety Notice */}
      <Text className="text-[11px] text-muted text-center my-2">
        {t(
          'aiTools.unsubmittedNotice',
          'Nothing is submitted. You review everything first.'
        )}
      </Text>

      {/* Action buttons */}
      <View className="flex-row items-center justify-end gap-3 mt-1">
        <Pressable
          onPress={handleDiscard}
          accessibilityRole="button"
          accessibilityLabel={t('aiTools.discard', 'Discard')}
          className="px-3.5 py-2 active:opacity-60"
        >
          <Text className="text-xs font-semibold text-muted">
            {t('aiTools.discard', 'Discard')}
          </Text>
        </Pressable>

        <Pressable
          onPress={handleReviewAndUse}
          accessibilityRole="button"
          accessibilityLabel={t('aiTools.reviewAndUse', 'Review and use')}
          className="px-4 py-2 rounded-xl bg-amber-500 active:bg-amber-600"
        >
          <Text className="text-xs font-bold text-stone-950">
            {t('aiTools.reviewAndUse', 'Review and use')}
          </Text>
        </Pressable>
      </View>

      {/* Approval modal */}
      <ApprovalSheet
        visible={showApproval}
        proposal={proposal}
        onClose={() => setShowApproval(false)}
      />
    </View>
  );
}
