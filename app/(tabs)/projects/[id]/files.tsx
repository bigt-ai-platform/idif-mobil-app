import React from "react";
import { View, Text, Pressable, ScrollView } from "react-native";
import { Folder } from "lucide-react-native";
import { useRouter } from "expo-router";
import { colors, spacing, radius, typography } from "@/constants/token";

export default function ProjectFilesScreen() {
  const router = useRouter();

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: spacing.margin,
        paddingTop: spacing.xl,
        paddingBottom: 40,
        gap: spacing.md,
        alignItems: "center",
      }}
    >
      <Folder size={48} color={colors.outline} />
      <Text
        style={[
          typography.headlineMd,
          { color: colors.onSurface, textAlign: "center" },
        ]}
      >
        Project Files
      </Text>
      <Text
        style={[
          typography.bodyMd,
          { color: colors.onSurfaceVariant, textAlign: "center" },
        ]}
      >
        Project file management is connected to your main IDIF Vault storage.
      </Text>
      <Pressable
        onPress={() => router.push("/files")}
        style={{
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.sm + 4,
          borderRadius: radius.xl,
          backgroundColor: colors.surfaceContainer,
          marginTop: spacing.sm,
        }}
      >
        <Text
          style={[
            typography.bodyMd,
            {
              color: colors.onSurface,
              fontFamily: "PlusJakartaSans_600SemiBold",
            },
          ]}
        >
          Open Storage Vault
        </Text>
      </Pressable>
    </ScrollView>
  );
}
