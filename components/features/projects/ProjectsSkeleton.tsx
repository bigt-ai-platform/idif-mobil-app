import React from 'react';
import { View } from 'react-native';
import { Skeleton } from '@/components/ui/Skeleton';

export function ProjectsSkeleton(): React.JSX.Element {
  return (
    <View style={{ gap: 16, paddingHorizontal: 20, paddingVertical: 16 }}>
      {[1, 2, 3].map((i) => (
        <View key={i} style={{ backgroundColor: '#1E1B16', borderRadius: 16, padding: 16, gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Skeleton width={120} height={24} style={{ borderRadius: 12 }} />
            <Skeleton width={80} height={16} style={{ borderRadius: 4 }} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Skeleton width={20} height={20} style={{ borderRadius: 10 }} />
            <Skeleton width="70%" height={20} style={{ borderRadius: 4 }} />
          </View>
          <Skeleton width="100%" height={40} style={{ borderRadius: 8 }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
            <Skeleton width={100} height={16} style={{ borderRadius: 4 }} />
            <Skeleton width={80} height={16} style={{ borderRadius: 4 }} />
          </View>
        </View>
      ))}
    </View>
  );
}
