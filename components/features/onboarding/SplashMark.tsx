/* eslint-disable react-hooks/immutability -- Reanimated shared values are intentionally mutable. */
import { T } from '@/components/ui/T';
import React from "react";
import { Text, View, useWindowDimensions } from "react-native";
import Svg, {
  Circle,
  Defs,
  Line,
  Path,
  RadialGradient,
  Stop,
} from "react-native-svg";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { ShieldCheck } from "lucide-react-native";

export function SplashMark(): React.JSX.Element {
  const { width } = useWindowDimensions();
  const reticleSize = Math.min(width - 24, 360);
  const reticleOpacity = useSharedValue(0.12);
  const progressOpacity = useSharedValue(0.72);

  const reticleStyle = useAnimatedStyle(() => ({
    opacity: reticleOpacity.value,
  }));
  const progressStyle = useAnimatedStyle(() => ({
    opacity: progressOpacity.value,
  }));

  React.useEffect(() => {
    reticleOpacity.value = withRepeat(
      withSequence(
        withTiming(0.2, { duration: 1800 }),
        withTiming(0.12, { duration: 1800 }),
      ),
      -1,
      false,
    );
    progressOpacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 900 }),
        withTiming(0.72, { duration: 900 }),
      ),
      -1,
      false,
    );
  }, []);

  return (
    <View
      className="items-center justify-center"
      style={{ width: reticleSize, maxWidth: "100%" }}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          reticleStyle,
          { position: "absolute", width: reticleSize, aspectRatio: 1 },
        ]}
      >
        <Svg width="100%" height="100%" viewBox="0 0 360 360" fill="none">
          <Defs>
            <RadialGradient id="splashGlow" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor="#FFBB39" stopOpacity="0.2" />
              <Stop offset="65%" stopColor="#FFBB39" stopOpacity="0.06" />
              <Stop offset="100%" stopColor="#FFBB39" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx={180} cy={180} r={180} fill="url(#splashGlow)" />
          <Circle
            cx={180}
            cy={180}
            r={160}
            stroke="#FFBB39"
            strokeOpacity={0.62}
            strokeWidth={0.75}
            strokeDasharray="3 6"
          />
          <Circle
            cx={180}
            cy={180}
            r={120}
            stroke="#FFBB39"
            strokeOpacity={0.35}
            strokeWidth={0.5}
          />
          <Circle
            cx={180}
            cy={180}
            r={75}
            stroke="#FFBB39"
            strokeOpacity={0.45}
            strokeWidth={0.75}
            strokeDasharray="1 4"
          />
          <Line
            x1={180}
            y1={10}
            x2={180}
            y2={40}
            stroke="#FFBB39"
            strokeOpacity={0.5}
            strokeWidth={1}
          />
          <Line
            x1={180}
            y1={320}
            x2={180}
            y2={350}
            stroke="#FFBB39"
            strokeOpacity={0.5}
            strokeWidth={1}
          />
          <Line
            x1={10}
            y1={180}
            x2={40}
            y2={180}
            stroke="#FFBB39"
            strokeOpacity={0.5}
            strokeWidth={1}
          />
          <Line
            x1={320}
            y1={180}
            x2={350}
            y2={180}
            stroke="#FFBB39"
            strokeOpacity={0.5}
            strokeWidth={1}
          />
        </Svg>
      </Animated.View>

      <View
        className="items-center justify-center overflow-hidden"
        style={{
          width: 96,
          height: 96,
          borderRadius: 24,
          borderWidth: 1,
          borderColor: "rgba(255,187,57,0.32)",
          backgroundColor: "#2D2924",
          shadowColor: "#FFBB39",
          shadowOpacity: 0.13,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: 0 },
          elevation: 8,
        }}
      >
        <LinearGradient
          colors={["rgba(255,187,57,0.18)", "rgba(17,14,9,0.75)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ position: "absolute", width: "100%", height: "100%" }}
        />
        <ShieldCheck size={48} color="#FFBB39" strokeWidth={1.75} />
      </View>

      <View
        className="items-center"
        style={{ maxWidth: 320, paddingHorizontal: 8, marginTop: 24 }}
      >
        <Text
          style={{
            color: "#E9E1D8",
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 38,
            lineHeight: 46,
            letterSpacing: 7,
            paddingLeft: 7,
            textShadowColor: "rgba(255,255,255,0.12)",
            textShadowRadius: 8,
          }}
        ><T k="auto.d6d74f05d9">{"IDIF"}</T></Text>
        <Text
          className="text-center"
          style={{
            color: "#E9E1D8",
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 15,
            lineHeight: 22,
            letterSpacing: 0.3,
            marginTop: 4,
          }}
        ><T k="auto.6f1119bf74">{"I Did It First & Idea Protection"}</T></Text>
        <Text
          className="text-center"
          style={{
            color: "#D5C4AE",
            fontFamily: "Inter_400Regular",
            fontSize: 12,
            lineHeight: 18,
            maxWidth: 280,
            marginTop: 6,
          }}
        ><T k="auto.0147024fc5">{"Your ideas, verified and protected forever in sovereign vaults."}</T></Text>

        <View
          className="items-center"
          style={{ width: 192, gap: 10, marginTop: 32 }}
        >
          <View
            className="overflow-hidden"
            style={{
              width: "100%",
              height: 4,
              borderRadius: 999,
              backgroundColor: "#38342E",
            }}
          >
            <Animated.View
              style={[
                progressStyle,
                { width: "66%", height: "100%", borderRadius: 999 },
              ]}
            >
              <LinearGradient
                colors={["#FFBB39", "#E0A01B"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{ width: "100%", height: "100%" }}
              />
            </Animated.View>
          </View>
          <View className="flex-row items-center" style={{ gap: 7 }}>
            <View
              className="rounded-full"
              style={{ width: 6, height: 6, backgroundColor: "#FFBB39" }}
            />
            <Text
              style={{
                color: "#D5C4AE",
                fontFamily: "Inter_500Medium",
                fontSize: 12,
              }}
            ><T k="auto.655c591201">{"Opening vault..."}</T></Text>
          </View>
        </View>
      </View>
    </View>
  );
}
