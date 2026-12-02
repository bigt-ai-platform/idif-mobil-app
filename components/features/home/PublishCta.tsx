import { T } from '@/components/ui/T';
import React from "react";
import { Pressable, Text, View } from "react-native";
import { Plus } from "lucide-react-native";
import { useRouter } from "expo-router";
import { Colors } from "@/constants/theme";

export function PublishCta() {
  const router = useRouter();
  return (
    <View style={{ paddingTop: 4 }}>
      <Pressable
        onPress={() => router.push("/(tabs)/publish")}
        accessibilityRole="button"
        accessibilityLabel="Publish a new idea"
        className="flex-row items-center justify-center"
        style={{
          height: 48,
          gap: 8,
          borderRadius: 12,
          backgroundColor: Colors.primary,
        }}
      >
        <Plus size={18} color={Colors.onPrimary} strokeWidth={2.5} />
        <Text
          style={{
            color: Colors.onPrimary,
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 15,
          }}
        ><T k="auto.bd0499f85b">{"Publish a new idea"}</T></Text>
      </Pressable>
    </View>
  );
}
