import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useT } from '@/hooks/useT';
import { Icon } from '../../ui/Icon';
import { CheckCircle2, AlertCircle } from 'lucide-react-native';

interface SubscribeResultProps {
  success: boolean;
  pending?: boolean;
  planName: string;
  errorMessage?: string;
  txRef?: string;
  onFinish: () => void;
  onRetry?: () => void;
}

export function SubscribeResult({
  success,
  pending,
  planName,
  errorMessage,
  txRef,
  onFinish,
  onRetry,
}: SubscribeResultProps) {
  const { t } = useT();

  if (pending) return (
    <View className="p-6 gap-4">
      <Text className="text-white text-xl font-bold"><T k="auto.640a6ee6b3">{"Subscription submitted"}</T></Text>
      <Text className="text-stone-300"><T k="auto.1af23c9354">{"Awaiting ledger confirmation. Your plan has not been activated yet."}</T></Text>
      <TouchableOpacity onPress={onFinish}><Text className="text-primary">{t('common.close', 'Close')}</Text></TouchableOpacity>
    </View>
  );

  return (
    <View className="p-6 items-center justify-center">
      <View
        className={`w-20 h-20 rounded-full items-center justify-center mb-6 ${
          success ? 'bg-emerald-500/20 border border-emerald-500/40' : 'bg-rose-500/20 border border-rose-500/40'
        }`}
      >
        <Icon
          icon={success ? CheckCircle2 : AlertCircle}
          size={44}
          color={success ? '#10B981' : '#F43F5E'}
        />
      </View>

      <Text className="text-white text-2xl font-bold text-center mb-2">
        {success
          ? t('billing.subscribeSuccess', 'Subscription Activated!')
          : t('billing.subscribeFailed', 'Payment Incomplete')}
      </Text>

      <Text className="text-[#A39B8F] text-sm text-center mb-6 px-4">
        {success
          ? t(
              'billing.subscribeSuccessMsg',
              'You are now on the {{tier}} plan. All features and quotas have been unlocked.',
              { tier: planName }
            )
          : errorMessage || t('billing.subscribeFailedMsg', 'The settlement could not be verified on-chain. Please check your transaction ref.')}
      </Text>

      {txRef && (
        <View className="w-full p-3 rounded-xl bg-[#1D1A16] border border-[#35302A] mb-6">
          <Text className="text-[#7A7265] text-[10px] uppercase font-mono mb-1">
            {t('billing.txRef', 'Tx Ref')}
          </Text>
          <Text className="text-white text-xs font-mono select-all">
            {txRef}
          </Text>
        </View>
      )}

      <View className="w-full gap-3">
        {success ? (
          <TouchableOpacity
            onPress={onFinish}
            className="w-full py-3.5 rounded-xl bg-amber-500 active:bg-amber-600 items-center justify-center"
          >
            <Text className="text-[#14110C] font-bold text-sm">
              {t('common.done', 'Done')}
            </Text>
          </TouchableOpacity>
        ) : (
          <>
            {onRetry && (
              <TouchableOpacity
                onPress={onRetry}
                className="w-full py-3.5 rounded-xl bg-amber-500 active:bg-amber-600 items-center justify-center"
              >
                <Text className="text-[#14110C] font-bold text-sm">
                  {t('common.retry', 'Try Again')}
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={onFinish}
              className="w-full py-3 rounded-xl bg-transparent items-center justify-center"
            >
              <Text className="text-[#A39B8F] text-sm">
                {t('common.close', 'Close')}
              </Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}
