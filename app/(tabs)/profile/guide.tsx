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
const STEPS: GuideStep[] = [  {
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

/** Full-wallet demo: create the PQ + EC wallet file, inspect the fee, then pay
 *  with BIG and with the Ethereum (EC) key. Mirrors the companion wallet. */
const WALLET_STEPS: GuideStep[] = [
  {
    id: "wallet-file",
    route: "/wallet-keys",
    titleKey: "guide.wallet1.title",
    title: "Create the full wallet file",
    bodyKey: "guide.wallet1.body",
    body: "Profile → Wallet → Manage Keys → Create wallet. New wallets are dual-key: a post-quantum Bigtangle key and an Ethereum (EC) key. Export the JSON file — it is the only backup. Set a wallet password (required on web); on mobile the OS PIN, fingerprint or face can unlock a wallet without one.",
  },
  {
    id: "fee",
    route: "/publish",
    titleKey: "guide.wallet2.title",
    title: "Review the fee",
    bodyKey: "guide.wallet2.body",
    body: "The review step shows the fee before signing. Payments default to the Bigt-Ai L1 order-match chain (ordermatch), which is fee-free. An L0 spend, if you explicitly pick settlement, pays 0.001 BIG (always in BIG; another token needs a separate BIG fee). EVM sends pay gas × maxFee in ETH, estimated with eth_estimateGas × 1.2 and eth_feeHistory.",
  },
  {
    id: "pay-big",
    route: "/funding",
    titleKey: "guide.wallet3.title",
    title: "Pay with the wallet (BIG)",
    bodyKey: "guide.wallet3.body",
    body: "Back a campaign or pay a request. Payments default to the fee-free L1 order-match chain (ordermatch), the same rail as the wallet app. The wallet selects UTXOs, signs SIGHASH_ALL on device, broadcasts, and tracks pending → confirmed; L0 settlement is only used when explicitly selected and adds the 0.001 BIG fee.",
  },
  {
    id: "pay-eth",
    route: "/wallet-keys",
    titleKey: "guide.wallet4.title",
    title: "Pay with Ethereum (EC key)",
    bodyKey: "guide.wallet4.body",
    body: "The Ethereum address is derived from the same EC secret and shown under Manage Keys. The companion wallet sends ETH or USDT/USDC on Ethereum or Sepolia with an EIP-1559 fee; the confirm sheet shows the full EIP-55 address before on-device signing.",
  },
];

export default function IdifDemoGuideScreen() {
  const router = useRouter();
  const { t } = useT();
  const insets = useSafeAreaInsets();

  function renderStep(step: GuideStep, index: number): React.JSX.Element {
    return (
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
    );
  }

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
          {t("guide.heading", "Two live demos — full wallet file and AQUA-1")}
        </Text>
        <Text className="text-[#B9AC98] text-xs leading-5 mb-4">
          {t(
            "guide.intro",
            "Start with the full wallet file (post-quantum + Ethereum keys) to review fees and pay with BIG or Ethereum, then follow AQUA-1 from idea to funded licence. Every step anchors a signed social.* record and reads the rebuildable projection. Use a live backend and a funded test key; a single install holds one sign-in identity and one wallet file.",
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

        <Text className="text-[#B9AC98] text-[11px] font-semibold uppercase tracking-wider mb-2 mt-1">
          {t("guide.walletSection", "Full-wallet demo — wallet file, fees & payments")}
        </Text>
        {WALLET_STEPS.map(renderStep)}

        <Text className="text-[#B9AC98] text-[11px] font-semibold uppercase tracking-wider mb-2 mt-4">
          {t("guide.aquaSection", "AQUA-1 — idea to funded licence")}
        </Text>
        {STEPS.map(renderStep)}

        <View className="mt-2 p-4 rounded-2xl border border-[#35302A] bg-[#1D1A16]">
          <Text className="text-white text-xs font-bold mb-2">
            {t("guide.feeTitle", "Fee model (from the wallet app)")}
          </Text>
          <Text className="text-[#B9AC98] text-xs leading-5">
            {t(
              "guide.feeBody",
              "Bigt-Ai L1 order-match (ordermatch) is IDIF's default payment rail and is fee-free. Explicit L0 settlement: 0.001 BIG per spend, always paid in BIG — sending another token needs a separate BIG fee transaction. EVM: gas × maxFee, paid in ETH; an ERC-20 transfer still needs ETH for gas. Native ETH total debit = amount + max fee.",
            )}
          </Text>
        </View>

        <View className="mt-3 p-4 rounded-2xl border border-[#35302A] bg-[#1D1A16]">
          <Text className="text-white text-xs font-bold mb-2">
            {t("guide.statusTitle", "Live status")}
          </Text>
          <Text className="text-[#B9AC98] text-xs leading-5">
            {t(
              "guide.statusBody",
              "Validated live: sign-in, publish/protect, IP register, project, certificate, licence, subscription and KYC. Wallet-file creation, export/import and device-credential unlock are live. Pledges verify the wallet's transaction id before anchoring; subscription payments still use the companion wallet handoff without verification. Space ACL/encrypted items, verified payouts and campaign creation are still being wired for a fully live run.",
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
