import { T } from '@/components/ui/T';
import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ShieldCheck, ChevronLeft } from "lucide-react-native";
import { Screen, Button, Card } from "@/components/ui";
import { useToast } from "@/hooks";
// adjust to your actual import

const colors = {
  background: "#16130E",
  surface: "#2D2924",
  text: "#E9E1D8",
  outline: "#9D8F7A",
  muted: "#D5C4AE",
  primary: "#FFBB39",
  success: "#61DE97",
  alert: "#FE581B",
};

type Period = "Monthly" | "Yearly";

type Plan = {
  id: string;
  name: string;
  tagline: string;
  monthly: number;
  yearly: number;
  features: string[];
  featured?: boolean;
};

const PLANS: Plan[] = [
  {
    id: "student",
    name: "Student",
    tagline: "For coursework and personal projects.",
    monthly: 0,
    yearly: 0,
    features: ["1 workspace", "Basic record signing", "Community support"],
  },
  {
    id: "freelancer",
    name: "Freelancer",
    tagline: "For independent client work.",
    monthly: 9,
    yearly: 90,
    features: ["3 workspaces", "Client sharing links", "Email support"],
  },
  {
    id: "creator",
    name: "Creator",
    tagline: "For published work and premium matching.",
    monthly: 19,
    yearly: 190,
    features: ["Unlimited workspaces", "Premium matching", "Priority support"],
    featured: true,
  },
  {
    id: "institution",
    name: "Institution",
    tagline: "For teams, departments, and schools.",
    monthly: 49,
    yearly: 490,
    features: ["Team roles", "Audit ledger", "Onboarding assistance"],
  },
  {
    id: "business",
    name: "Business",
    tagline: "For organisations at scale.",
    monthly: 99,
    yearly: 990,
    features: ["SSO", "Custom retention", "Dedicated contact"],
  },
];

function AppBar({ onBack }: { onBack: () => void }) {
  return (
    <View
      className="flex-row items-center"
      style={{
        height: 64,
        paddingHorizontal: 20,
        backgroundColor: colors.background,
        borderBottomWidth: 1,
        borderBottomColor: "rgba(80,69,52,0.2)",
      }}
    >
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        hitSlop={10}
        className="items-center justify-center"
        style={{ width: 32, height: 32, marginRight: 12 }}
      >
        <ChevronLeft size={22} color={colors.muted} strokeWidth={2} />
      </Pressable>

      <View className="flex-row items-center" style={{ gap: 8 }}>
        <View
          className="items-center justify-center"
          style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            backgroundColor: colors.surface,
          }}
        >
          <ShieldCheck size={20} color={colors.primary} strokeWidth={1.8} />
        </View>
        <View>
          <Text
            style={{
              color: colors.text,
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 14,
              lineHeight: 18,
              letterSpacing: 0.4,
            }}
          ><T k="auto.d6d74f05d9">{"IDIF"}</T></Text>
          <Text
            style={{
              color: colors.outline,
              fontFamily: "Inter_600SemiBold",
              fontSize: 9,
              lineHeight: 12,
              letterSpacing: 1,
              textTransform: "uppercase",
            }}
          ><T k="billing.plansTab">{"Plans"}</T></Text>
        </View>
      </View>
    </View>
  );
}

function PeriodToggle({
  period,
  onChange,
}: {
  period: Period;
  onChange: (p: Period) => void;
}) {
  return (
    <View
      className="flex-row rounded-full"
      style={{
        backgroundColor: colors.surface,
        padding: 4,
      }}
    >
      {(["Monthly", "Yearly"] as Period[]).map((p) => {
        const active = p === period;
        return (
          <Pressable
            key={p}
            onPress={() => onChange(p)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            className="flex-1 items-center justify-center"
            style={{
              paddingVertical: 10,
              borderRadius: 999,
              backgroundColor: active ? colors.primary : "transparent",
            }}
          >
            <Text
              style={{
                color: active ? colors.background : colors.muted,
                fontFamily: "Inter_600SemiBold",
                fontSize: 13,
              }}
            >
              {p}
              {p === "Yearly" ? "  ·  save 2 months" : ""}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function formatPrice(plan: Plan, period: Period) {
  const amount = period === "Monthly" ? plan.monthly : plan.yearly;
  if (amount === 0) return "Free";
  return `€${amount}`;
}

function priceSuffix(period: Period) {
  return period === "Monthly" ? "/month" : "/year";
}

export function PlanScreenBlock() {
  const router = useRouter();
  const toast = useToast();
  const [period, setPeriod] = useState<Period>("Monthly");

  const plans = useMemo(() => PLANS, []);

  function goBack() {
    router.replace("/(tabs)/profile");
  }

  function choosePlan(plan: Plan) {
    if (plan.id === "student") {
      toast.show("Student plan is free — no checkout needed", "info");
      return;
    }
    toast.show(
      `${plan.name} · ${period} — checkout isn't connected yet`,
      "info",
    );
  }

  return (
    <Screen padded={false} scroll={false}>
      <AppBar onBack={goBack} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 24,
          paddingBottom: 40,
        }}
      >
        {/* Intro */}
        <View style={{ marginBottom: 20 }}>
          <Text className="font-display text-3xl font-semibold text-text"><T k="profile.plansAndBilling">{"Plans and billing"}</T></Text>
          <Text className="mt-1.5 text-sm leading-5 text-muted"><T k="auto.4782efb4c0">{"Pick the workspace that matches your work. Switch or cancel any time."}</T></Text>
        </View>

        {/* Period toggle */}
        <PeriodToggle period={period} onChange={setPeriod} />

        {/* Plans */}
        <View style={{ marginTop: 20, gap: 12 }}>
          {plans.map((plan) => {
            const featured = plan.featured;
            return (
              <Card key={plan.id}>
                <View className="p-6">
                  {/* Header row */}
                  <View
                    className="flex-row items-start justify-between"
                    style={{ gap: 12 }}
                  >
                    <View style={{ flex: 1 }}>
                      <View
                        className="flex-row items-center"
                        style={{ gap: 8 }}
                      >
                        <Text
                          className="font-semibold text-text"
                          style={{ fontSize: 17 }}
                        >
                          {plan.name}
                        </Text>
                        {featured ? (
                          <View
                            style={{
                              paddingHorizontal: 8,
                              paddingVertical: 2,
                              borderRadius: 999,
                              backgroundColor: "rgba(255,187,57,0.12)",
                              borderWidth: 1,
                              borderColor: "rgba(255,187,57,0.35)",
                            }}
                          >
                            <Text
                              style={{
                                color: colors.primary,
                                fontSize: 10,
                                fontFamily: "Inter_600SemiBold",
                                letterSpacing: 0.5,
                              }}
                            ><T k="auto.18b9eed74b">{"POPULAR"}</T></Text>
                          </View>
                        ) : null}
                      </View>
                      <Text className="mt-1 text-sm text-muted">
                        {plan.tagline}
                      </Text>
                    </View>

                    <View style={{ alignItems: "flex-end" }}>
                      <Text
                        className="text-text"
                        style={{
                          fontFamily: "PlusJakartaSans_600SemiBold",
                          fontSize: 20,
                          fontVariant: ["tabular-nums"],
                        }}
                      >
                        {formatPrice(plan, period)}
                      </Text>
                      {plan.monthly > 0 ? (
                        <Text className="text-xs text-muted">
                          {priceSuffix(period)}
                        </Text>
                      ) : null}
                    </View>
                  </View>

                  {/* Features */}
                  <View style={{ marginTop: 14, gap: 6 }}>
                    {plan.features.map((f) => (
                      <View
                        key={f}
                        className="flex-row items-center"
                        style={{ gap: 8 }}
                      >
                        <View
                          style={{
                            width: 4,
                            height: 4,
                            borderRadius: 2,
                            backgroundColor: colors.outline,
                            marginTop: 1,
                          }}
                        />
                        <Text className="text-sm text-muted">{f}</Text>
                      </View>
                    ))}
                  </View>

                  {/* Action */}
                  <View style={{ marginTop: 16 }}>
                    <Button
                      label={
                        plan.monthly === 0
                          ? "Start free"
                          : `Choose ${plan.name}`
                      }
                      variant={featured ? "primary" : "secondary"}
                      onPress={() => choosePlan(plan)}
                    />
                  </View>
                </View>
              </Card>
            );
          })}
        </View>

        <Text
          className="mt-6 text-center text-xs text-muted"
          style={{ letterSpacing: 0.3 }}
        ><T k="auto.dd48071c8d">{"Prices exclude VAT. Cancel anytime from Profile → Plans."}</T></Text>
      </ScrollView>
    </Screen>
  );
}
