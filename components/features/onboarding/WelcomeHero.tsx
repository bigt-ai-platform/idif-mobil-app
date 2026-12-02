import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Path, Circle, Defs, LinearGradient, Stop, RadialGradient } from 'react-native-svg';
import { LinearGradient as ExpoLinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/constants/theme';

/**
 * Hero gradient section with curved bottom edge and ambient SVG motif.
 * Matches the welcome_access.html design: orange-to-amber gradient top,
 * curved into the dark background.
 */
export function WelcomeHero(): React.JSX.Element {
  return (
    <View className="w-full" style={{ height: 280 }}>
      <ExpoLinearGradient
        colors={['rgba(240,78,15,0.18)', 'rgba(232,160,16,0.08)', 'transparent']}
        style={{ position: 'absolute', top: -48, left: 0, right: 0, height: 320 }}
      />

      {/* Decorative SVG arcs */}
      <View className="absolute inset-0 items-center justify-center">
        <Svg width="100%" height="280" viewBox="0 0 390 280" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id="vaultCurve" x1="50" y1="40" x2="340" y2="260" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#F04E0F" stopOpacity={0.7} />
              <Stop offset="60%" stopColor="#E8A010" stopOpacity={0.5} />
              <Stop offset="100%" stopColor="#E8A010" stopOpacity={0} />
            </LinearGradient>
            <RadialGradient id="nodePulse" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#E0A01B" stopOpacity={0.5} />
              <Stop offset="100%" stopColor="#E0A01B" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Path d="M -20,100 Q 195,20 410,100" stroke="url(#vaultCurve)" strokeDasharray="4 6" strokeWidth={1.5} fill="none" opacity={0.5} />
          <Path d="M -40,140 Q 195,55 430,140" stroke="url(#vaultCurve)" strokeWidth={2} fill="none" opacity={0.4} />
          <Path d="M -10,180 Q 195,90 400,180" stroke="url(#vaultCurve)" strokeWidth={1} fill="none" opacity={0.25} />
          <Circle cx={195} cy={58} fill="url(#nodePulse)" r={24} />
          <Circle cx={195} cy={58} fill="#E8A010" r={3} />
          <Circle cx={110} cy={80} fill="#F04E0F" r={2} />
          <Circle cx={280} cy={80} fill="#E8A010" r={2} />
        </Svg>
      </View>

      {/* Lock-clock icon in the hero */}
      <View className="absolute inset-0 items-center justify-center">
        <View
          className="w-24 h-24 rounded-badge items-center justify-center"
          style={{ backgroundColor: 'rgba(45,41,36,0.6)' }}
        >
          {/* Pulsing inner ring */}
          <View
            className="absolute inset-1 rounded-badge"
            style={{ backgroundColor: 'rgba(240,78,15,0.15)' }}
          />
          {/* Shield SVG */}
          <Svg width={42} height={42} viewBox="0 0 24 24" fill="none">
            <Path
              d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
              stroke={Colors.primary}
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d="M12 8v4l2 2"
              stroke={Colors.primary}
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
          {/* SHA-256 badge */}
          <View
            className="absolute -top-3 px-2 py-0.5 rounded-badge"
            style={{ backgroundColor: '#38342e' }}
          >
            <Text className="text-success font-semibold" style={{ fontSize: 9 }}><T k="auto.45792d6be6">{"SHA-256"}</T></Text>
          </View>
        </View>
      </View>
    </View>
  );
}
