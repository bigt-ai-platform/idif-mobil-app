import { T } from '@/components/ui/T';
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
        <Text style={{ color: '#E9E1D8', fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 16 }}><T k="auto.d020e44885">{"Estimated Network Fee"}</T></Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#231F1A', paddingHorizontal: 10, paddingVertical: 2, borderRadius: 999 }}>
          <Zap size={12} color="#61DE97" />
          <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_600SemiBold', fontSize: 10 }}><T k="auto.e39796fdac">{"Not charged in this build"}</T></Text>
        </View>
      </View>

      <View style={{ flexDirection: 'column', gap: 8, paddingTop: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_400Regular', fontSize: 14 }}><T k="auto.cc038e8bd4">{"Content Gateway & Relay"}</T></Text>
          <Text style={{ color: '#61DE97', fontFamily: 'Inter_600SemiBold', fontSize: 14 }}><T k="auto.ccc938a68f">{"$0.00 (Included)"}</T></Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_400Regular', fontSize: 14 }}><T k="auto.aaac0fcfb3">{"Local Signing"}</T></Text>
          <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_400Regular', fontSize: 14 }}><T k="auto.a7f9620cca">{"On this device"}</T></Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_400Regular', fontSize: 14 }}><T k="auto.c6ac9ab53d">{"Chain Anchor"}</T></Text>
          <Text style={{ color: '#E9E1D8', fontFamily: 'Inter_600SemiBold', fontSize: 14 }}><T k="auto.bd601b573f">{"Paid by operator relay"}</T></Text>
        </View>

        <View style={{ height: 1, width: '100%', backgroundColor: '#38342E', marginVertical: 4 }} />

        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', paddingTop: 4 }}>
          <View style={{ flexDirection: 'column' }}>
            <Text style={{ color: '#E9E1D8', fontFamily: 'PlusJakartaSans_700Bold', fontSize: 16 }}><T k="auto.b25928c699">{"Total"}</T></Text>
            <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_600SemiBold', fontSize: 10 }}><T k="auto.5933da6adc">{"The publish flow does not debit your wallet."}</T></Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ color: '#FFBB39', fontFamily: 'PlusJakartaSans_700Bold', fontSize: 20 }}><T k="auto.cb049862b6">{"No charge"}</T></Text>
            <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_600SemiBold', fontSize: 10 }}>Illustrative estimate: {tokens} tokens (~${usd.toFixed(2)})</Text>
          </View>
        </View>
      </View>
    </View>
  );
}
