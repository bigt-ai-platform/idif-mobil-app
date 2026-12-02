import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StatusBar,
  Alert,
  TouchableOpacity,
  Linking,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Header } from "../../../components/ui/Header";
import {
  HelpShortcuts,
  FaqAccordion,
  FeedbackSheet,
} from "../../../components/features/help";
import { LegalLinksGroup } from "@/components/features/legal/LegalLinksGroup";
import { useT } from "@/hooks/useT";
import { USER_GUIDE_PDF_PATH } from "@/constants/config";
import { regionalAssetUrl } from "@/services/regionService";

const TAB_BAR_HEIGHT = 80;

export default function HelpScreen() {
  const { t } = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [feedbackVisible, setFeedbackVisible] = useState(false);

  /** Open the guide on the nearest regional replica (Asia has its own copy). */
  async function openGuidePdf() {
    const url = await regionalAssetUrl(USER_GUIDE_PDF_PATH);
    await Linking.openURL(url).catch(() => undefined);
  }

  return (
    <SafeAreaView className="flex-1 bg-[#14110C]">
      <StatusBar barStyle="light-content" />
      <Header title={t("help.title", "Help & Support")} showBack />

      <ScrollView
        className="flex-1 px-4 py-2"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 24 }}
      >
        <HelpShortcuts
          onOpenFeedback={() => setFeedbackVisible(true)}
          onOpenDocs={() =>
            Alert.alert(
              t("help.docsTitle", "IDIF Documentation"),
              t(
                "help.docsMsg",
                "The open documentation portal is available at https://docs.idif.network",
              ),
            )
          }
        />

        <TouchableOpacity
          onPress={() => router.push("/(tabs)/profile/guide" as any)}
          className="flex-row items-center justify-between p-4 mb-3 rounded-2xl bg-[#25211B] border border-[#35302A]"
          accessibilityRole="button"
        >
          <Text className="text-white text-sm font-semibold">
            {t("guide.title", "IDIF user guide")}
          </Text>
          <Text className="text-amber-500 text-xs font-semibold">
            {t("guide.shortcut", "2 walkthroughs · 11 steps")} →
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => void openGuidePdf()}
          className="flex-row items-center justify-between p-4 mb-3 rounded-2xl bg-[#25211B] border border-[#35302A]"
          accessibilityRole="button"
          accessibilityLabel={t("guide.pdfAccessibility", "Download the user guide as PDF")}
        >
          <Text className="text-white text-sm font-semibold">
            {t("guide.pdf", "User guide (PDF)")}
          </Text>
          <Text className="text-amber-500 text-xs font-semibold">
            {t("guide.download", "Download")} ↓
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setFeedbackVisible(true)}
          className="flex-row items-center justify-between p-4 mb-6 rounded-2xl bg-[#25211B] border border-[#35302A]"
          accessibilityRole="button"
        >
          <Text className="text-white text-sm font-semibold">
            {t("help.reportProblem", "Report a problem")}
          </Text>
          <Text className="text-amber-500 text-xs font-semibold">
            {t("common.contact", "Contact support")} →
          </Text>
        </TouchableOpacity>

        <Text className="text-white text-base font-bold mb-3 px-1">
          {t("help.faqSectionTitle", "Frequently Asked Questions")}
        </Text>

        <FaqAccordion />

        <View className="mt-4 mb-8">
          <LegalLinksGroup />
        </View>
      </ScrollView>

      <FeedbackSheet
        visible={feedbackVisible}
        onClose={() => setFeedbackVisible(false)}
      />
    </SafeAreaView>
  );
}
