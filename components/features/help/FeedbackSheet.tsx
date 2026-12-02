import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  Alert,
  Linking,
} from "react-native";
import { SUPPORT_EMAIL } from "@/constants/config";
import { useT } from "@/hooks/useT";
import { Icon } from "../../ui/Icon";
import { X, Send } from "lucide-react-native";

interface FeedbackSheetProps {
  visible: boolean;
  onClose: () => void;
}

export function FeedbackSheet({ visible, onClose }: FeedbackSheetProps) {
  const { t } = useT();
  const [category, setCategory] = useState<"suggestion" | "bug" | "question">(
    "suggestion",
  );
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!message.trim()) return;
    setSubmitting(true);
    try {
      const subject = encodeURIComponent(`[IDIF ${category}] Feedback`);
      const body = encodeURIComponent(message.trim());
      await Linking.openURL(
        `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`,
      );
      setMessage("");
      onClose();
    } catch {
      Alert.alert(
        t("common.error", "Error"),
        t(
          "help.feedbackFailed",
          `Could not open your email app. Please write to ${SUPPORT_EMAIL}.`,
          { email: SUPPORT_EMAIL },
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const categories = [
    { key: "suggestion", label: t("help.suggestion", "Suggestion") },
    { key: "bug", label: t("help.bug", "Bug Report") },
    { key: "question", label: t("help.question", "Question") },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View className="flex-1 bg-black/75 justify-end">
        <View className="bg-[#25211B] rounded-t-3xl border-t border-[#35302A] p-6 pb-8">
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-white text-base font-bold">
              {t("help.feedbackTitle", "Send Feedback")}
            </Text>
            <TouchableOpacity onPress={onClose} disabled={submitting}>
              <Icon icon={X} size={20} color="#A39B8F" />
            </TouchableOpacity>
          </View>

          <View className="flex-row gap-2 mb-4">
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat.key}
                onPress={() => setCategory(cat.key as any)}
                className={`flex-1 py-2 rounded-xl border items-center ${
                  category === cat.key
                    ? "bg-amber-500/20 border-amber-500"
                    : "bg-[#1D1A16] border-[#35302A]"
                }`}
              >
                <Text
                  className={`text-xs font-semibold ${
                    category === cat.key ? "text-primary/90" : "text-[#A39B8F]"
                  }`}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder={t(
              "help.feedbackPlaceholder",
              "Share your thoughts, suggestions, or issues...",
            )}
            placeholderTextColor="#7A7265"
            multiline
            numberOfLines={4}
            className="w-full bg-[#1D1A16] border border-[#35302A] rounded-xl p-3 text-white text-xs mb-4 min-h-[100px] text-top"
          />

          <TouchableOpacity
            onPress={handleSubmit}
            disabled={submitting || !message.trim()}
            className={`w-full py-3.5 rounded-xl items-center justify-center flex-row gap-2 ${
              submitting || !message.trim()
                ? "bg-amber-500/40"
                : "bg-amber-500 active:bg-amber-600"
            }`}
          >
            {submitting ? (
              <ActivityIndicator color="#14110C" size="small" />
            ) : (
              <>
                <Icon icon={Send} size={16} color="#14110C" />
                <Text className="text-[#14110C] font-bold text-sm">
                  {t("help.submitFeedback", "Send Message")}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
