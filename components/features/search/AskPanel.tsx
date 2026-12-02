import { T } from '@/components/ui/T';
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { aiService, type AiAnswerResponse } from "@/services/aiService";
import { AnswerBlock } from "./AnswerBlock";
import { ApprovalSheet } from "./ApprovalSheet";
import { Sparkles, AlertCircle, RefreshCw } from "lucide-react-native";

const QUICK_PROMPTS = [
  "Register this idea",
  "Plan a campaign for my project",
  "List my protected ideas",
  "Summarize my projects",
  "What should I do next?",
];

export function AskPanel() {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<AiAnswerResponse | null>(null);
  const [approvalVisible, setApprovalVisible] = useState(false);

  async function handleAsk(text?: string) {
    const q = (text ?? prompt).trim();
    if (!q || loading) return;
    if (text) setPrompt(text);

    setLoading(true);
    setError(null);
    try {
      const res = await aiService.ask(q);
      setResponse(res);
    } catch (err: any) {
      setError(err?.message || "Failed to get an answer. Please retry.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <View className="py-4 px-4">
      {/* Question Box */}
      <View className="bg-surface border border-border rounded-2xl p-4">
        <TextInput
          multiline
          placeholder="Ask about ideas, projects, funding or how IDIF works"
          placeholderTextColor="#A39B8F"
          value={prompt}
          onChangeText={setPrompt}
          style={{ minHeight: 72, textAlignVertical: "top" }}
          className="text-base text-text leading-6 p-0"
        />

        <View className="mt-3 pt-3 border-t border-border/40 flex-row items-center justify-between">
          <View className="flex-row items-center">
            <Sparkles size={16} color="#E0A01B" />
            <Text className="text-xs text-muted ml-1.5"><T k="auto.a1a3aa0df2">{"Grounded in local ledger"}</T></Text>
          </View>

          <Pressable
            onPress={() => handleAsk()}
            disabled={!prompt.trim() || loading}
            className={`px-4 py-2 rounded-xl ${
              prompt.trim() && !loading
                ? "bg-amber-400active:bg-amber-600"
                : "bg-surface border border-border/60 opacity-40"
            }`}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#14110C" />
            ) : (
              <Text
                className={`text-xs font-semibold ${
                  prompt.trim() ? "text-background" : "text-muted"
                }`}
              ><T k="auto.3562777bc6">{"Ask"}</T></Text>
            )}
          </Pressable>
        </View>
      </View>

      {/* Quick prompts */}
      <View className="mt-4">
        <Text className="text-xs uppercase tracking-wider text-muted font-medium mb-2"><T k="auto.7e27c9d2c7">{"Quick questions"}</T></Text>
        <View className="flex-row flex-wrap gap-2">
          {QUICK_PROMPTS.map((qp) => (
            <Pressable
              key={qp}
              onPress={() => handleAsk(qp)}
              className="px-3 py-1.5 rounded-lg bg-surface/70 border border-border/40 active:bg-surface"
            >
              <Text className="text-xs text-primary font-medium">{qp}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Error state */}
      {error && (
        <View className="mt-4 p-4 rounded-xl bg-red-950/40 border border-red-500/30 flex-row items-start justify-between">
          <View className="flex-row items-start flex-1 mr-2">
            <AlertCircle size={18} color="#EF4444" style={{ marginTop: 2 }} />
            <Text className="text-sm text-red-200 ml-2.5 flex-1">{error}</Text>
          </View>
          <Pressable
            onPress={() => handleAsk()}
            className="flex-row items-center bg-red-500/20 px-2.5 py-1 rounded-lg"
          >
            <RefreshCw size={12} color="#F87171" />
            <Text className="text-xs text-red-300 font-semibold ml-1"><T k="common.retry">{"Retry"}</T></Text>
          </Pressable>
        </View>
      )}

      {/* Response Block */}
      {response && !loading && (
        <AnswerBlock
          response={response}
          onReviewDraft={() => setApprovalVisible(true)}
        />
      )}

      {/* Draft Approval Sheet */}
      <ApprovalSheet
        visible={approvalVisible}
        draft={response?.draft}
        onClose={() => setApprovalVisible(false)}
      />
    </View>
  );
}
