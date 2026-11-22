import React from 'react';
import { View, Text } from 'react-native';
import { SignedRecord } from '../../../types/records';
import { PLANS, USD_PER_BIG } from '../../../constants/config';
import { formatDate } from '../../../utils/format';
import { useT } from '@/hooks/useT';
import { CopyRow } from '../../ui/CopyRow';

interface InvoiceRowProps {
  invoice: SignedRecord<'subscription'>;
}

export function InvoiceRow({ invoice }: InvoiceRowProps) {
  const { t } = useT();
  const plan = PLANS[invoice.payload.tier];
  const price = invoice.payload.billing === 'yearly'
    ? (plan?.priceYearly ?? 0)
    : (plan?.priceMonthly ?? 0);
  const bigEquivalent = Math.round(price / USD_PER_BIG);

  return (
    <View className="p-4 rounded-2xl mb-3 bg-[#25211B] border border-[#35302A]">
      <View className="flex-row items-center justify-between mb-2">
        <View className="flex-row items-center gap-2">
          <Text className="text-white text-base font-bold">{invoice.payload.tier}</Text>
          <View className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30">
            <Text className="text-emerald-400 text-[10px] font-semibold uppercase">
              {t('billing.paid', 'Paid')}
            </Text>
          </View>
        </View>
        <Text className="text-[#A39B8F] text-xs font-mono">
          {formatDate(invoice.ts)}
        </Text>
      </View>

      <View className="flex-row items-baseline justify-between mb-2">
        <Text className="text-[#A39B8F] text-xs capitalize">
          {invoice.payload.billing} {t('billing.plan', 'plan')}
        </Text>
        <View className="flex-row items-baseline gap-1">
          <Text className="text-white text-sm font-semibold">${price} USD</Text>
          {price > 0 && (
            <Text className="text-[#A39B8F] text-xs">({bigEquivalent} BIG)</Text>
          )}
        </View>
      </View>

      <CopyRow
        label={t('billing.txRef', 'Tx Ref')}
        value={invoice.payload.txRef || invoice.txid}
        truncateLength={6}
      />
    </View>
  );
}
