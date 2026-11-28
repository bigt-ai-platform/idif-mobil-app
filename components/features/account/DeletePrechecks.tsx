/**
 * components/features/account/DeletePrechecks.tsx
 * Displays pre-deletion checks (campaigns, pending payouts, subscriptions, project ownership).
 */

import React from 'react';
import { View, Text } from 'react-native';
import { CheckCircle2, AlertCircle, AlertTriangle, Info } from 'lucide-react-native';
import { useT } from '@/hooks/useT';
import type { DeletePrecheck } from '@/services/accountService';

interface DeletePrechecksProps {
  checks: DeletePrecheck[];
}

export function DeletePrechecks({ checks }: DeletePrechecksProps) {
  const { t } = useT();

  const getCheckInfo = (check: DeletePrecheck) => {
    switch (check.key) {
      case 'activeCampaigns':
        return {
          title: t('account.activeCampaigns', 'Active campaigns'),
          detail: check.hasIssue
            ? t('account.activeCampaignsBlock', 'Close your campaigns first')
            : undefined,
        };
      case 'pendingPayouts':
        return {
          title: t('account.pendingPayouts', 'Pending payouts'),
          detail: check.hasIssue
            ? t('account.pendingPayoutsWarn', 'You have unsettled payouts')
            : undefined,
        };
      case 'activeSubscription':
        return {
          title: t('account.activeSubscription', 'Active subscription'),
          detail: t('account.activeSubscriptionInfo', "Plans don't renew automatically"),
        };
      case 'projectOwnership':
        return {
          title: t('account.projectOwnership', 'Project ownership'),
          detail: check.hasIssue
            ? t('account.projectOwnershipBlock', 'Transfer or archive your projects first')
            : undefined,
        };
      case 'verification':
        return {
          title: t('account.verification', 'Account data checks'),
          detail: check.unavailable
            ? t(
                'account.verificationUnavailable',
                "Couldn't verify your live data. Try again before deleting.",
              )
            : undefined,
        };
    }
  };

  return (
    <View className="my-3 p-4 rounded-2xl bg-stone-900 border border-stone-800">
      <Text className="text-white text-sm font-semibold mb-3">
        {t('account.prechecks', 'Account checks')}
      </Text>

      <View className="gap-2.5">
        {checks.map((c) => {
          const info = getCheckInfo(c);
          return (
            <View key={c.key} className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2.5 flex-1 mr-2">
                {c.unavailable ? (
                  <AlertCircle size={16} color="#EF4444" />
                ) : c.hasIssue && c.blocking ? (
                  <AlertCircle size={16} color="#EF4444" />
                ) : c.hasIssue ? (
                  <AlertTriangle size={16} color="#F59E0B" />
                ) : c.key === 'activeSubscription' ? (
                  <Info size={16} color="#A8A29E" />
                ) : (
                  <CheckCircle2 size={16} color="#10B981" />
                )}
                <Text className="text-stone-300 text-sm">{info.title}</Text>
              </View>

              {info.detail ? (
                <Text
                  className={`text-xs ${
                    c.hasIssue && c.blocking
                      ? 'text-red-400 font-medium'
                      : c.hasIssue
                      ? 'text-amber-400'
                      : 'text-stone-500'
                  }`}
                >
                  {info.detail}
                </Text>
              ) : (
                <Text className="text-emerald-400 text-xs font-medium">OK</Text>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}
