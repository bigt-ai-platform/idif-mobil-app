import { T } from '@/components/ui/T';
import React from "react";
import { Pressable, Text, View } from "react-native";
import { ArrowLeft, X, CheckCircle2, Lock, Circle } from "lucide-react-native";

export interface PublishStepHeaderProps {
  title: string;
  stepIndex: number;
  totalSteps?: number;
  onBack?: () => void;
}

export function PublishStepHeader({
  title,
  stepIndex,
  totalSteps = 4,
  onBack,
}: PublishStepHeaderProps): React.JSX.Element {
  const labels = ["Origin", "Payload", "Protection", "Review"];
  const getIcon = (index: number) => {
    if (index < stepIndex) return <CheckCircle2 size={14} color="#61DE97" />;
    if (index === stepIndex) return <Lock size={14} color="#FFBB39" />;
    return <Circle size={14} color="#9D8F7A" />;
  };

  return (
    <View>
      <View
        className="flex-row items-center justify-between"
        style={{
          height: 64,
          marginHorizontal: -20,
          paddingHorizontal: 20,
          borderBottomWidth: 1,
          borderBottomColor: "rgba(255,255,255,0.05)",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={onBack}
            hitSlop={8}
            className="items-center justify-center"
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              backgroundColor: "#231F1A",
            }}
          >
            <ArrowLeft size={24} color="#D5C4AE" />
          </Pressable>
        </View>
        <Text
          numberOfLines={1}
          style={{
            flex: 2,
            textAlign: "center",
            color: "#E9E1D8",
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 16,
          }}
        >
          {title}
        </Text>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "flex-end",
            flex: 1,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Save draft and close"
            onPress={onBack}
            hitSlop={8}
            className="items-center justify-center"
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              backgroundColor: "#231F1A",
            }}
          >
            <X size={24} color="#D5C4AE" />
          </Pressable>
        </View>
      </View>

      <View style={{ paddingTop: 16, paddingBottom: 24, gap: 16 }}>
        <View className="flex-row items-center justify-between">
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text
              style={{
                color: "#FFBB39",
                fontFamily: "Inter_700Bold",
                fontSize: 10,
                letterSpacing: 0.5,
                textTransform: "uppercase",
              }}
            >
              Step {stepIndex + 1} of {totalSteps}
            </Text>
          </View>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              paddingHorizontal: 8,
              paddingVertical: 2,
              borderRadius: 999,
              backgroundColor: "rgba(97, 222, 151, 0.1)",
            }}
          >
            <View
              style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: "#61DE97",
              }}
            />
            <Text
              style={{
                color: "#61DE97",
                fontFamily: "Inter_600SemiBold",
                fontSize: 10,
              }}
            ><T k="auto.4e004ba43f">{"Vault Protocol"}</T></Text>
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: 8, paddingTop: 4 }}>
          {labels.map((label, index) => (
            <View key={label} style={{ flex: 1, gap: 6 }}>
              <View
                style={{
                  height: 6,
                  width: "100%",
                  borderRadius: 999,
                  backgroundColor:
                    index <= stepIndex
                      ? index < stepIndex
                        ? "#61DE97"
                        : "#FFBB39"
                      : "#38342E",
                  shadowColor: index === stepIndex ? "#E0A01B" : "transparent",
                  shadowOpacity: index === stepIndex ? 0.45 : 0,
                  shadowRadius: index === stepIndex ? 12 : 0,
                  shadowOffset: { width: 0, height: 0 },
                  elevation: index === stepIndex ? 4 : 0,
                }}
              />
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
              >
                {getIcon(index)}
                <Text
                  numberOfLines={1}
                  style={{
                    color:
                      index === stepIndex
                        ? "#FFBB39"
                        : index < stepIndex
                          ? "#E9E1D8"
                          : "#D5C4AE",
                    fontFamily:
                      index === stepIndex
                        ? "Inter_700Bold"
                        : "Inter_400Regular",
                    fontSize: 10,
                  }}
                >
                  {label}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
