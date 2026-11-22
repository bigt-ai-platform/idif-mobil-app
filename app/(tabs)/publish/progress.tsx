import React from 'react';
import { ScrollView, Text, View, Pressable } from 'react-native';
import { Screen } from '@/components/ui';
import { Shield, Check, RefreshCw, Clock, Layers } from 'lucide-react-native';
import Svg, { Circle } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

export default function PublishProgressScreen() {
  return (
    <Screen padded={false} className="bg-background">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 16, paddingBottom: 32 }}>
        
        {/* Status Chip */}
        <View style={{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#2D2924', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFBB39' }} />
          <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_600SemiBold', fontSize: 10, letterSpacing: 0.5, textTransform: 'uppercase' }}>ATTESTATION IN PROGRESS • DO NOT CLOSE APP</Text>
        </View>

        {/* Radial Cryptographic Vault Gauge */}
        <View style={{ alignItems: 'center', justifyContent: 'center', marginVertical: 32 }}>
          <View style={{ position: 'relative', width: 176, height: 176, alignItems: 'center', justifyContent: 'center' }}>
            {/* Ambient Glow */}
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 88, backgroundColor: 'rgba(255, 187, 57, 0.1)' }} />
            <Svg width={160} height={160} viewBox="0 0 160 160" style={{ transform: [{ rotate: '-90deg' }] }}>
              <Circle cx={80} cy={80} r={68} fill="none" stroke="#2D2924" strokeWidth={7} />
              <Circle cx={80} cy={80} r={68} fill="none" stroke="#FFBB39" strokeWidth={7} strokeLinecap="round" strokeDasharray={427.25} strokeDashoffset={119.6} />
            </Svg>
            <View style={{ position: 'absolute', top: 16, left: 16, right: 16, bottom: 16, backgroundColor: '#231F1A', borderRadius: 72, alignItems: 'center', justifyContent: 'center', elevation: 2, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4 }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#38342E', alignItems: 'center', justifyContent: 'center', marginBottom: 4 }}>
                <Shield size={20} color="#FFBB39" />
              </View>
              <Text style={{ color: '#E9E1D8', fontFamily: 'PlusJakartaSans_700Bold', fontSize: 24, letterSpacing: -0.5 }}>72%</Text>
              <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_600SemiBold', fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', marginTop: 2 }}>Anchoring</Text>
            </View>
          </View>
        </View>

        {/* Titles */}
        <View style={{ alignItems: 'center', paddingHorizontal: 8, marginBottom: 24 }}>
          <Text style={{ color: '#E9E1D8', fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 20, marginBottom: 4, letterSpacing: -0.5, textAlign: 'center' }}>Anchoring Your Idea to Ledger</Text>
          <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_400Regular', fontSize: 14, textAlign: 'center', lineHeight: 20 }}>Generating zero-knowledge Merkle proofs and notarizing on decentralized consensus nodes.</Text>
        </View>

        {/* Global Linear Progress Indicator */}
        <View style={{ width: '100%', height: 8, backgroundColor: '#2D2924', borderRadius: 4, overflow: 'hidden', marginBottom: 24 }}>
          <LinearGradient colors={['#FE581B', '#FFBB39']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{ width: '72%', height: '100%', borderRadius: 4 }} />
        </View>

        {/* Stepper Progression Card Container */}
        <View style={{ backgroundColor: '#231F1A', borderRadius: 12, padding: 16, marginBottom: 24, elevation: 2, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4 }}>
          <View style={{ flexDirection: 'column' }}>
            
            {/* Step 1 */}
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 16, paddingBottom: 24, position: 'relative' }}>
              <View style={{ position: 'absolute', left: 15.5, top: 16, bottom: 0, width: 2, backgroundColor: '#38342E' }} />
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#42C27E', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}>
                <Check size={16} color="#004A29" strokeWidth={3} />
              </View>
              <View style={{ flex: 1, paddingTop: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ color: '#E9E1D8', fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 14 }}>Encrypting Files</Text>
                  <View style={{ backgroundColor: '#38342E', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999 }}>
                    <Text style={{ color: '#61DE97', fontFamily: 'Inter_600SemiBold', fontSize: 10 }}>Done</Text>
                  </View>
                </View>
                <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_600SemiBold', fontSize: 12, marginTop: 2 }}>Client-side AES-256 completed in 0.8s</Text>
              </View>
            </View>

            {/* Step 2 */}
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 16, paddingBottom: 24, position: 'relative' }}>
              <View style={{ position: 'absolute', left: 15.5, top: 16, bottom: 0, width: 2, backgroundColor: '#38342E' }} />
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#42C27E', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}>
                <Check size={16} color="#004A29" strokeWidth={3} />
              </View>
              <View style={{ flex: 1, paddingTop: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ color: '#E9E1D8', fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 14 }}>Generating Hash Digest</Text>
                  <View style={{ backgroundColor: '#38342E', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999 }}>
                    <Text style={{ color: '#61DE97', fontFamily: 'Inter_600SemiBold', fontSize: 10 }}>Done</Text>
                  </View>
                </View>
                <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_600SemiBold', fontSize: 12, marginTop: 2 }}>SHA-256 Merkle root: 0x8f92...b8e2</Text>
              </View>
            </View>

            {/* Step 3 */}
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 16, paddingBottom: 24, position: 'relative' }}>
              <View style={{ position: 'absolute', left: 15.5, top: 16, bottom: 0, width: 2, backgroundColor: '#38342E' }} />
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#FFBB39', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}>
                <RefreshCw size={16} color="#432C00" />
              </View>
              <View style={{ flex: 1, paddingTop: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ color: '#FFBB39', fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 14 }}>Writing to Blockchain</Text>
                  <View style={{ backgroundColor: '#38342E', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999 }}>
                    <Text style={{ color: '#FFBB39', fontFamily: 'Inter_600SemiBold', fontSize: 10 }}>Active</Text>
                  </View>
                </View>
                <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_600SemiBold', fontSize: 12, marginTop: 2 }}>Broadcasting transaction to consensus nodes • Block #19,842,015</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#1E1B16', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, marginTop: 6, alignSelf: 'flex-start' }}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFBB39' }} />
                  <Text style={{ color: '#FFBB39', fontFamily: 'Inter_600SemiBold', fontSize: 10 }}>Mempool priority: High (24 gwei)</Text>
                </View>
              </View>
            </View>

            {/* Step 4 */}
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 16, position: 'relative' }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#38342E', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}>
                <Clock size={14} color="#D5C4AE" />
              </View>
              <View style={{ flex: 1, paddingTop: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ color: '#D5C4AE', fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 14 }}>Confirming Notarization</Text>
                  <View style={{ backgroundColor: '#38342E', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999 }}>
                    <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_600SemiBold', fontSize: 10 }}>Queued</Text>
                  </View>
                </View>
                <Text style={{ color: '#9D8F7A', fontFamily: 'Inter_600SemiBold', fontSize: 12, marginTop: 2 }}>Awaiting 3 consensus validations</Text>
              </View>
            </View>

          </View>
        </View>

        {/* Security Footnote Card */}
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, backgroundColor: '#1E1B16', padding: 16, borderRadius: 12, marginBottom: 24, elevation: 1 }}>
          <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: '#38342E', alignItems: 'center', justifyContent: 'center', marginTop: 2 }}>
            <Shield size={16} color="#FFBB39" />
          </View>
          <View style={{ flex: 1, flexDirection: 'column' }}>
            <Text style={{ color: '#E9E1D8', fontFamily: 'Inter_600SemiBold', fontSize: 12 }}>Air-Gapped Enclave Guarantee</Text>
            <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 18, marginTop: 2 }}>Your original unencrypted files remain strictly on your local device. Only cryptographic root hashes are distributed across the network.</Text>
          </View>
        </View>

        {/* Subtle Cancel / Run in Background Action */}
        <View style={{ flexDirection: 'column', alignItems: 'center', gap: 8, marginTop: 8 }}>
          <Pressable style={{ width: '100%', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12, backgroundColor: '#231F1A', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Layers size={18} color="#D5C4AE" />
            <Text style={{ color: '#E9E1D8', fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 14 }}>Run in background</Text>
          </Pressable>
          <Text style={{ color: '#9D8F7A', fontFamily: 'Inter_600SemiBold', fontSize: 10, textAlign: 'center' }}>You will receive a notification when the proof is permanently anchored.</Text>
        </View>

      </ScrollView>
    </Screen>
  );
}
