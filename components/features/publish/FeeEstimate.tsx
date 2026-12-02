import React from 'react';
import { Text, View } from 'react-native';
import { Zap } from 'lucide-react-native';

export interface FeeEstimateProps {
  tokens: number;
  usd: number;
}

export function FeeEstimate({ tokens, usd }: FeeEstimateProps): React.JSX.Element {
  return (
    <View style={{ width: '100%', backgroundColor: '#1E1B16', borderRadius: 12, padding: 16, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, elevation: 2, marginBottom: 16, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 4 }}>
        <Text style={{ color: '#E9E1D8', fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 16 }}>Estimated Network Fee</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#231F1A', paddingHorizontal: 10, paddingVertical: 2, borderRadius: 999 }}>
          <Zap size={12} color="#61DE97" />
          <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_600SemiBold', fontSize: 10 }}>Not charged in this build</Text>
        </View>
      </View>

      <View style={{ flexDirection: 'column', gap: 8, paddingTop: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_400Regular', fontSize: 14 }}>Content Gateway & Relay</Text>
          <Text style={{ color: '#61DE97', fontFamily: 'Inter_600SemiBold', fontSize: 14 }}>$0.00 (Included)</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_400Regular', fontSize: 14 }}>Local Signing</Text>
          <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_400Regular', fontSize: 14 }}>On this device</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_400Regular', fontSize: 14 }}>Chain Anchor</Text>
          <Text style={{ color: '#E9E1D8', fontFamily: 'Inter_600SemiBold', fontSize: 14 }}>Paid by operator relay</Text>
        </View>

        <View style={{ height: 1, width: '100%', backgroundColor: '#38342E', marginVertical: 4 }} />

        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', paddingTop: 4 }}>
          <View style={{ flexDirection: 'column' }}>
            <Text style={{ color: '#E9E1D8', fontFamily: 'PlusJakartaSans_700Bold', fontSize: 16 }}>Total</Text>
            <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_600SemiBold', fontSize: 10 }}>The publish flow does not debit your wallet.</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ color: '#FFBB39', fontFamily: 'PlusJakartaSans_700Bold', fontSize: 20 }}>No charge</Text>
            <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_600SemiBold', fontSize: 10 }}>Illustrative estimate: {tokens} tokens (~${usd.toFixed(2)})</Text>
          </View>
        </View>
      </View>
    </View>
  );
}
