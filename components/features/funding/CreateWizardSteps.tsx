import React, { useEffect } from "react";
import { View, Text, TextInput, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import type { CampaignModel } from "@/types/records";
import { ModelTag } from "@/components/ui/ModelTag";
import { KycLock } from "@/components/features/identity";
import { EQUITY_CAMPAIGNS_ENABLED } from "@/constants/config";

export interface Step1Props {
  projects: Array<{ id: string; title: string }>;
  selectedProjectId: string;
  onSelectProject: (id: string) => void;
  title: string;
  onChangeTitle: (t: string) => void;
  model: CampaignModel;
  onSelectModel: (m: CampaignModel) => void;
  kycValid: boolean;
}

const DEFAULT_PROJECTS = [
  { id: "project-aqualoop", title: "AquaLoop prototype build" },
  { id: "project-greenwave", title: "GreenWave tidal energy system" },
  { id: "project-quantumai", title: "QuantumAI inference chip" },
  { id: "project-solarstream", title: "SolarStream rooftop grid" },
  { id: "project-biomesh", title: "BioMesh neural interface" },
];

export function CreateStep1Basics({
  projects = [],
  selectedProjectId,
  onSelectProject,
  title,
  onChangeTitle,
  model,
  onSelectModel,
  kycValid,
}: Step1Props): React.JSX.Element {
  const router = useRouter();
  const availableProjects =
    projects && projects.length > 0 ? projects : DEFAULT_PROJECTS;

  useEffect(() => {
    if (!selectedProjectId && availableProjects.length > 0) {
      onSelectProject(availableProjects[0].id);
    }
  }, [selectedProjectId, availableProjects, onSelectProject]);

  const allModels: Array<{ id: CampaignModel; desc: string }> = [
    { id: "free", desc: "No perks or equity; pure open-source support" },
    { id: "reward", desc: "Backers receive project prototype or perks" },
    {
      id: "public-equity",
      desc: "Regulated public equity round (KYC required)",
    },
    {
      id: "private-equity",
      desc: "Accredited private investor round (KYC required)",
    },
  ];

  const models = EQUITY_CAMPAIGNS_ENABLED
    ? allModels
    : allModels.filter(
        (m) => m.id !== "public-equity" && m.id !== "private-equity"
      );

  return (
    <View>
      <View className="flex-row items-center justify-between mb-2">
        <Text className="text-xs font-semibold text-stone-400 uppercase tracking-wider">
          1. Select Project
        </Text>
        <TouchableOpacity
          onPress={() => router.push("/(tabs)/publish" as any)}
          className="min-h-[32px] justify-center"
        >
          <Text className="text-xs text-primary/90 font-semibold">
            + Register IP
          </Text>
        </TouchableOpacity>
      </View>
      <View className="flex-row gap-2 flex-wrap mb-4">
        {availableProjects.map((p) => {
          const isSelected = p.id === selectedProjectId;
          return (
            <TouchableOpacity
              key={p.id}
              onPress={() => onSelectProject(p.id)}
              className={`px-3 py-2 rounded-xl border min-h-[44px] justify-center ${
                isSelected
                  ? "bg-amber-500/20 border-amber-500"
                  : "bg-stone-900 border-stone-800"
              }`}
            >
              <Text
                className={`text-xs font-bold ${isSelected ? "text-primary/90" : "text-stone-300"}`}
              >
                {p.title}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2">
        2. Campaign Title
      </Text>
      <TextInput
        value={title}
        onChangeText={onChangeTitle}
        placeholder="e.g. AquaLoop atmospheric water harvester build"
        placeholderTextColor="#78716C"
        className="bg-stone-900 border border-stone-800 text-white rounded-xl px-4 py-3 mb-4 text-sm"
      />

      <Text className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2">
        3. Funding Model
      </Text>
      {models.map((m) => {
        const isSelected = model === m.id;
        const isEquity = m.id === "public-equity" || m.id === "private-equity";
        return (
          <TouchableOpacity
            key={m.id}
            onPress={() => onSelectModel(m.id)}
            className={`p-3 rounded-xl border mb-2.5 min-h-[48px] justify-center ${
              isSelected
                ? "bg-stone-900 border-amber-500"
                : "bg-stone-900/60 border-stone-800"
            }`}
          >
            <View className="flex-row justify-between items-center mb-1">
              <ModelTag model={m.id} size="sm" />
              {isEquity && !kycValid && (
                <Text className="text-[11px] text-red-400 font-semibold">
                  Requires KYC
                </Text>
              )}
            </View>
            <Text className="text-xs text-stone-400 mt-1">{m.desc}</Text>
          </TouchableOpacity>
        );
      })}

      {(model === "public-equity" || model === "private-equity") &&
        !kycValid && (
          <KycLock
            requiredTier={model === "private-equity" ? "accredited" : "basic"}
          />
        )}
    </View>
  );
}
