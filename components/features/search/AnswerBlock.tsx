import { T } from '@/components/ui/T';
import React from "react";
import { View, Text } from "react-native";
import { Bot, FileText } from "lucide-react-native";
import { SourceRows } from "./SourceRows";
import { ToolProposalCard } from "./ToolProposalCard";
import type { AiAnswerResponse } from "@/services/aiService";
import { useT } from "@/hooks/useT";

interface AnswerBlockProps {
  response: AiAnswerResponse;
  onReviewDraft?: () => void;
}

export function AnswerBlock({ response }: AnswerBlockProps) {
  const { t } = useT();

  return (
    <View className="mt-4 p-4 rounded-2xl bg-surface border border-border">
      <View className="flex-row items-center mb-2.5">
        <View className="w-6 h-6 rounded-md bg-amber-500/15 items-center justify-center mr-2">
          <Bot size={14} color="#E0A01B" />
        </View>
        <Text className="text-xs uppercase tracking-wider text-muted font-medium"><T k="auto.f0d8818e3f">{"IDIF answer"}</T></Text>
      </View>

      <Text className="text-sm text-text leading-6">{response.answer}</Text>

      {/* Inline list for list_my_ip read-only execution */}
      {response.inlineData?.type === "ip-list" && response.inlineData.items?.length > 0 && (
        <View className="mt-3 rounded-xl bg-background/90 border border-border/40 divide-y divide-border/20 overflow-hidden">
          {response.inlineData.items.map((item: any) => (
            <View key={item.id} className="p-2.5 flex-row items-center justify-between">
              <View className="flex-row items-center flex-1 mr-2">
                <FileText size={14} color="#FFBB39" />
                <View className="ml-2 flex-1">
                  <Text className="text-xs font-semibold text-text" numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text className="text-[10px] text-muted font-mono" numberOfLines={1}>
                    {item.id} · {item.kind}
                  </Text>
                </View>
              </View>
              <View className="px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30">
                <Text className="text-[10px] text-emerald-400 capitalize">
                  {item.status}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Tool Proposals (Approval-gated) */}
      {response.toolProposals?.map((proposal) => (
        <ToolProposalCard key={proposal.id ?? proposal.tool} proposal={proposal} />
      ))}

      {/* Sources grounded in ledger */}
      <SourceRows sources={response.sources} />
    </View>
  );
}
