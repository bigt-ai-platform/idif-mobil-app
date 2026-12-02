import { T } from '@/components/ui/T';
import React from "react";
import { Pressable, Image, View, Text, TextInput } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { ImagePlus } from "lucide-react-native";
import { useToast } from "@/hooks";

const colors = {
  surface: "#2D2924",
  outline: "#9D8F7A",
  muted: "#D5C4AE",
  alert: "#FE581B",
};

export function CreateStep2Goals({
  goal,
  onChangeGoal,
  days,
  onSelectDays,
  address,
  onChangeAddress,
}: {
  goal: number;
  onChangeGoal: (g: number) => void;
  days: number;
  onSelectDays: (d: number) => void;
  address: string;
  onChangeAddress: (a: string) => void;
}): React.JSX.Element {
  const durations = [14, 30, 60, 90];
  return (
    <View>
      <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-stone-400"><T k="auto.256ad94000">{"Target goal (BIG)"}</T></Text>
      <TextInput
        value={goal > 0 ? String(goal) : ""}
        onChangeText={(v) =>
          onChangeGoal(parseFloat(v.replace(/[^0-9]/g, "")) || 0)
        }
        placeholder="e.g. 50000"
        placeholderTextColor="#78716C"
        keyboardType="numeric"
        className="mb-2 rounded-xl border border-stone-800 bg-stone-900 px-4 py-3 text-xl font-bold text-white"
      />
      <Text className="mb-4 text-xs text-stone-400">
        ≈ ${(goal * 0.5).toLocaleString()} USD (at 1 BIG = $0.50)
      </Text>

      <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-stone-400"><T k="auto.54789af2f3">{"Campaign duration"}</T></Text>
      <View className="mb-4 flex-row" style={{ gap: 8 }}>
        {durations.map((d) => {
          const active = days === d;
          return (
            <Pressable
              key={d}
              onPress={() => onSelectDays(d)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              className={`min-h-[44px] flex-1 items-center justify-center rounded-xl border ${
                active
                  ? "border-amber-500 bg-amber-500/10"
                  : "border-stone-800 bg-stone-900"
              }`}
            >
              <Text
                className={`text-xs font-bold ${active ? "text-primary/90" : "text-stone-300"}`}
              >
                {d} days
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-stone-400"><T k="auto.e0e2368fab">{"Receiving address"}</T></Text>
      <TextInput
        value={address}
        onChangeText={onChangeAddress}
        placeholder="did:idif:… or wallet address"
        placeholderTextColor="#78716C"
        autoCapitalize="none"
        autoCorrect={false}
        className="rounded-xl border border-stone-800 bg-stone-900 px-4 py-3 font-mono text-xs text-white"
      />
    </View>
  );
}

export function CreateStep3Story({
  story,
  onChangeStory,
  coverUrl,
  onChangeCoverUrl,
}: {
  story: string;
  onChangeStory: (s: string) => void;
  coverUrl: string;
  onChangeCoverUrl: (c: string) => void;
}): React.JSX.Element {
  const toast = useToast();

  async function pickImage() {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        toast.show("Photo access is needed to choose a cover.", "error");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.85,
      });
      if (!result.canceled && result.assets?.[0]?.uri) {
        onChangeCoverUrl(result.assets[0].uri);
      }
    } catch {
      toast.show("Could not open your photo library.", "error");
    }
  }

  return (
    <View>
      <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-stone-400">
        Cover image{" "}
        <Text className="font-normal normal-case text-stone-500"><T k="auto.b16c7ac6fa">{"(optional)"}</T></Text>
      </Text>

      {coverUrl ? (
        <View
          className="mb-4 overflow-hidden rounded-xl border border-stone-800"
          style={{ backgroundColor: colors.surface }}
        >
          <Image
            source={{ uri: coverUrl }}
            style={{ width: "100%", aspectRatio: 16 / 9 }}
            resizeMode="cover"
          />
          <View className="flex-row items-center justify-between px-3 py-2">
            <Pressable onPress={pickImage} hitSlop={6} className="py-2">
              <Text className="text-xs text-stone-300"><T k="auto.a7cf7b25a7">{"Replace"}</T></Text>
            </Pressable>
            <Pressable
              onPress={() => onChangeCoverUrl("")}
              hitSlop={6}
              className="py-2"
            >
              <Text className="text-xs" style={{ color: colors.alert }}><T k="moderation.remove">{"Remove"}</T></Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable
          onPress={pickImage}
          className="mb-4 items-center justify-center rounded-xl border border-dashed border-stone-700 active:bg-stone-900"
          style={{ aspectRatio: 16 / 9 }}
        >
          <ImagePlus size={22} color={colors.outline} strokeWidth={1.8} />
          <Text className="mt-2 text-sm text-stone-300"><T k="auto.61c29be4b5">{"Choose a cover"}</T></Text>
          <Text className="mt-1 text-xs text-stone-500"><T k="auto.e76ae2f056">{"16:9 recommended"}</T></Text>
        </Pressable>
      )}

      <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-stone-400"><T k="auto.da25d564a4">{"Detailed pitch story"}</T></Text>
      <TextInput
        value={story}
        onChangeText={onChangeStory}
        placeholder="What makes this project unique, what you've built, and why you need capital…"
        placeholderTextColor="#78716C"
        multiline
        textAlignVertical="top"
        className="mb-2 min-h-[140px] rounded-xl border border-stone-800 bg-stone-900 px-4 py-3 text-sm text-white"
      />
      <Text
        className={`text-xs ${story.trim().length >= 50 ? "text-emerald-400" : "text-stone-500"}`}
      >
        {story.trim().length >= 50
          ? `${story.length} characters — looks good`
          : `${story.length} / 50 — add ${50 - story.trim().length} more`}
      </Text>
    </View>
  );
}

export function CreateStep4Milestones({
  milestones,
  onAddMilestone,
  goal,
}: {
  milestones: Array<{ title: string; amount: number }>;
  onAddMilestone: (title: string, amount: number) => void;
  goal: number;
}): React.JSX.Element {
  const toast = useToast();
  const [title, setTitle] = React.useState("");
  const [amount, setAmount] = React.useState("");

  const total = milestones.reduce((sum, m) => sum + m.amount, 0);
  const over = total > goal;

  function add() {
    const num = parseFloat(amount);
    if (!title.trim()) {
      toast.show("Add a title for this milestone.", "error");
      return;
    }
    if (!num || num <= 0) {
      toast.show("Enter a milestone amount above zero.", "error");
      return;
    }
    if (total + num > goal) {
      toast.show(
        `That would exceed your goal by ${(total + num - goal).toLocaleString()} BIG.`,
        "error",
      );
      return;
    }
    onAddMilestone(title.trim(), num);
    setTitle("");
    setAmount("");
  }

  return (
    <View>
      <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-stone-400"><T k="auto.b76257c3ce">{"Milestone roadmap"}</T></Text>
      <Text
        className={`mb-3 text-xs ${over ? "text-primary/90" : "text-stone-400"}`}
      >
        Allocated {total.toLocaleString()} of {goal.toLocaleString()} BIG
        {over ? " — over your goal" : ""}
      </Text>

      {milestones.map((m, idx) => (
        <View
          key={idx}
          className="mb-2 flex-row items-center justify-between rounded-xl border border-stone-800 bg-stone-900 p-3"
        >
          <Text className="mr-2 flex-1 text-xs font-semibold text-white">
            {idx + 1}. {m.title}
          </Text>
          <Text className="text-xs font-bold text-primary/90">
            {m.amount.toLocaleString()} BIG
          </Text>
        </View>
      ))}

      <View className="mt-3 rounded-xl border border-stone-800 bg-stone-950 p-3">
        <Text className="mb-2 text-xs font-semibold text-stone-300"><T k="auto.90beb3d9be">{"Add a milestone"}</T></Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Milestone title (e.g. Prototype)"
          placeholderTextColor="#78716C"
          className="mb-2 rounded-lg border border-stone-800 bg-stone-900 px-3 py-2 text-xs text-white"
        />
        <TextInput
          value={amount}
          onChangeText={setAmount}
          placeholder="Amount in BIG"
          placeholderTextColor="#78716C"
          keyboardType="numeric"
          className="mb-3 rounded-lg border border-stone-800 bg-stone-900 px-3 py-2 text-xs text-white"
        />
        <Pressable
          onPress={add}
          accessibilityRole="button"
          className="min-h-[40px] items-center justify-center rounded-lg bg-stone-800 active:bg-stone-700"
        >
          <Text className="text-xs font-semibold text-primary/90"><T k="auto.25f2add71b">{"Add milestone"}</T></Text>
        </Pressable>
      </View>
    </View>
  );
}
