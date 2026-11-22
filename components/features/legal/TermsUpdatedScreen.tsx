/**
 * components/features/legal/TermsUpdatedScreen.tsx
 * Blocking screen shown after login when LEGAL_VERSION > stored consent version.
 * User must Accept (primary) or Log out.
 */

import React from "react";
import { View, Text } from "react-native";
import { Button } from "@/components/ui/Button";
import { useT } from "@/hooks/useT";
import { useAuthStore } from "@/store/authStore";
import { LEGAL_VERSION } from "@/constants/config";
import { FileText } from "lucide-react-native";
import { useRouter } from "expo-router";

interface TermsUpdatedScreenProps {
  onAccept: () => void;
  onLogOut: () => void;
}

export function TermsUpdatedScreen({
  onAccept,
  onLogOut,
}: TermsUpdatedScreenProps) {
  const { t } = useT();
  const setConsent = useAuthStore((s) => s.setConsent);
  const router = useRouter();

  const handleAccept = () => {
    setConsent(LEGAL_VERSION);
    onAccept();
  };

  return (
    <View className="flex-1 bg-stone-950 items-center justify-center px-6">
      <View className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/20 items-center justify-center mb-6">
        <FileText size={28} color="#FFBB39" />
      </View>

      <Text className="text-white text-xl font-bold text-center mb-3">
        {t("legal.updatedTermsTitle", "Updated Terms")}
      </Text>

      <Text className="text-stone-400 text-sm text-center leading-6 mb-8">
        {t(
          "legal.updatedTermsBody",
          "Our Terms of Service and Privacy Policy have been updated. Please review and accept to continue.",
        )}
      </Text>

      <Button
        label={t("legal.acceptAndContinue", "Accept and continue")}
        onPress={handleAccept}
        className="w-full mb-3"
      />

      <Button
        label={t("legal.logOut", "Log out")}
        onPress={() => {
          router.replace("/(auth)/sign-in");
          onLogOut();
        }}
        variant="ghost"
        className="w-full"
      />
    </View>
  );
}
