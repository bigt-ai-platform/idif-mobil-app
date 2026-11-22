import React, { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { getDaysLeft, isPastDeadline, subscribeClock } from '@/utils/clock';
import { useT } from '@/hooks/useT';

export interface CountdownTextProps {
  deadline: string;
  status?: 'open' | 'closed';
  closedReason?: 'reached' | 'missed';
  className?: string;
}

export function CountdownText({
  deadline,
  status,
  closedReason,
  className = 'text-xs text-stone-400',
}: CountdownTextProps): React.JSX.Element {
  const { t } = useT();
  const [, setTick] = useState(0);

  useEffect(() => {
    return subscribeClock(() => setTick((v) => v + 1));
  }, []);

  const expired = isPastDeadline(deadline);
  const isClosed = status === 'closed' || expired;

  if (isClosed) {
    if (closedReason === 'reached') {
      return (
        <Text className={`text-emerald-400 font-medium ${className}`}>
          {t('funding.campaign.closedReached', 'Ended: reached')}
        </Text>
      );
    }
    if (closedReason === 'missed') {
      return (
        <Text className={`text-stone-400 font-medium ${className}`}>
          {t('funding.campaign.closedMissed', 'Ended: goal not reached')}
        </Text>
      );
    }
    return (
      <Text className={`text-stone-400 font-medium ${className}`}>
        {t('funding.campaign.ended', 'Ended')}
      </Text>
    );
  }

  const days = getDaysLeft(deadline);
  return (
    <Text className={className}>
      {days === 1
        ? t('funding.campaign.oneDayLeft', '1 day left')
        : t('funding.campaign.daysLeft', `${days} days left`, { count: days })}
    </Text>
  );
}
