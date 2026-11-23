import React from "react";
import {
  View,
  Text,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  Linking,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Header } from "../../../components/ui/Header";
import { useT } from "@/hooks/useT";
import { DEMO_GUIDE_PDF_PATH, USE_MOCK_API } from "@/constants/config";
import { regionalAssetUrl } from "@/services/regionService";

const TAB_BAR_HEIGHT = 80;

interface GuideStep {
  id: string;
  route: string;
  titleKey: string;
  title: string;
  bodyKey: string;
  body: string;
}

/** Seven-step AQUA-1 “AquaLoop” demo. Each row deep-links to the live screen
 *  (docs/idif-demo.md is the long-form version). */
const STEPS: GuideStep[] = [
  {
    id: "ip",
    route: "/publish",
    titleKey: "guide.step1.title",
    title: "Register the idea",
    bodyKey: "guide.step1.body",
    body: "Publish → patent, licence, jurisdictions. Anchors social.ip-register and appears under Profile → My Intellectual Property.",
  },
  {
    id: "certificate",
    route: "/certificate",
    titleKey: "guide.step2.title",
    title: "Prove priority",
    bodyKey: "guide.step2.body",
    body: "Open the claim certificate: document hash, signer and on-chain anchor (block, chain length, confirmation).",
  },
  {
    id: "space",
    route: "/space",
    titleKey: "guide.step3.title",
    title: "Private workspace",
    bodyKey: "guide.step3.body",
    body: "Space stays private, then an ACL admits the engineer. Only the encrypted envelope is anchored.",
  },
  {
    id: "projects",
    route: "/projects",
    titleKey: "guide.step4.title",
    title: "Build together",
    bodyKey: "guide.step4.body",
    body: "Create the prototype project; collaborators log hours (social.worklog) and the owner records a verified payout (social.payout).",
  },
  {
    id: "funding",
    route: "/funding",
    titleKey: "guide.step5.title",
    title: "Crowdfund the pilot",
    bodyKey: "guide.step5.body",
    body: "Create the campaign with a goal and milestones; a backer pledges and the transfer is verified before it counts.",
  },
  {
    id: "license",
    route: "/ip/licenses",
    titleKey: "guide.step6.title",
    title: "License and sell rights",
    bodyKey: "guide.step6.body",
    body: "Profile → My Intellectual Property → Grant licence (social.ip-license); transfer (social.ip-transfer) moves ownership.",
  },
  {
    id: "compliance",
    route: "/profile/billing",
    titleKey: "guide.step7.title",
    title: "Subscription and KYC",
    bodyKey: "guide.step7.body",
    body: "Activate a plan under Subscription & Billing, then complete Identity verification; only a PII-free attestation reaches the chain.",
  },
];

export default function IdifDemoGuideScreen() {
  const router = useRouter();
  const { t } = useT();
  const insets = useSafeAreaInsets();

  return (
    <SafeAreaView className="flex-1 bg-[#14110C]">
      <StatusBar barStyle="light-content" />
      <Header title={t("guide.title", "IDIF demo guide")} showBack />

      <ScrollView
        className="flex-1 px-4 py-2"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 24 }}
      >
        <Text className="text-white text-base font-bold mb-1">
          {t("guide.heading", "AQUA-1 “AquaLoop” — seven live steps")}
        </Text>
        <Text className="text-[#B9AC98] text-xs leading-5 mb-4">
          {t(
            "guide.intro",
            "Every step anchors a signed social.* record and reads the rebuildable projection. Use a live backend and a funded test key; a single install holds one device key, so use a second device for the backer/engineer roles.",
          )}
        </Text>

        {USE_MOCK_API ? (
          <View className="p-3 mb-4 rounded-xl border border-amber-500/40 bg-amber-500/10">
            <Text className="text-amber-500 text-xs font-semibold">
              {t(
                "guide.liveOnly",
                "Live backend is off. Build/run with EXPO_PUBLIC_BACKEND_MODE=live and the dai service URLs — this guide does not run against mock data.",
              )}
            </Text>
          </View>
        ) : null}

        {STEPS.map((step, index) => (
          <TouchableOpacity
            key={step.id}
            activeOpacity={0.8}
            onPress={() => router.push(step.route as any)}
            className="mb-3 p-4 rounded-2xl bg-[#25211B] border border-[#35302A]"
            accessibilityRole="button"
            accessibilityLabel={`${index + 1}. ${t(step.titleKey, step.title)}`}
          >
            <View className="flex-row items-center justify-between mb-1">
              <Text className="text-amber-500 text-xs font-bold">
                {String(index + 1).padStart(2, "0")}
              </Text>
              <Text className="text-amber-500 text-xs font-semibold">
                {t("guide.open", "Open")} →
              </Text>
            </View>
            <Text className="text-white text-sm font-bold mb-1">
              {t(step.titleKey, step.title)}
            </Text>
            <Text className="text-[#B9AC98] text-xs leading-5">
              {t(step.bodyKey, step.body)}
            </Text>
          </TouchableOpacity>
        ))}

        <View className="mt-3 p-4 rounded-2xl border border-[#35302A] bg-[#1D1A16]">
          <Text className="text-white text-xs font-bold mb-2">
            {t("guide.statusTitle", "Live status")}
          </Text>
          <Text className="text-[#B9AC98] text-xs leading-5">
            {t(
              "guide.statusBody",
              "Validated live: sign-in, publish/protect, IP register, project, certificate, licence, subscription and KYC. Space ACL/encrypted items, worklog→verified payout and campaign creation are still being wired for a fully live run.",
            )}
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() =>
            void regionalAssetUrl(DEMO_GUIDE_PDF_PATH).then((url) =>
              Linking.openURL(url).catch(() => undefined),
            )
          }
          className="mt-3 p-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 flex-row items-center justify-between"
          accessibilityRole="button"
          accessibilityLabel={t("guide.pdfAccessibility", "Download the demo guide as PDF")}
        >
          <Text className="text-amber-500 text-xs font-semibold">
            {t("guide.pdf", "Demo guide (PDF)")}
          </Text>
          <Text className="text-amber-500 text-xs font-semibold">
            {t("guide.download", "Download")} ↓
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
