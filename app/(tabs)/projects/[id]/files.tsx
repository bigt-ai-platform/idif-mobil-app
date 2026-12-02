import { T } from '@/components/ui/T';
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
      ><T k="auto.aa400dfd42">{"Project Files"}</T></Text>
      <Text
        style={[
          typography.bodyMd,
          { color: colors.onSurfaceVariant, textAlign: "center" },
        ]}
      ><T k="auto.2fd20d5ab7">{"Project file management is connected to your main IDIF Vault storage."}</T></Text>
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
        ><T k="auto.a907f16723">{"Open Storage Vault"}</T></Text>
      </Pressable>
    </ScrollView>
  );
}
