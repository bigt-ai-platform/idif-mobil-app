import React from "react";
import { View, Text } from "react-native";
import { Check, Clock } from "lucide-react-native";

interface TransferTimelineProps {
  status: "requested" | "recorded" | "confirmed";
}

export function TransferTimeline({ status }: TransferTimelineProps) {
  const steps = [
    { key: "requested", label: "Requested" },
    { key: "recorded", label: "Recorded" },
    { key: "confirmed", label: "Confirmed" },
  ];

  const currentIndex = steps.findIndex((s) => s.key === status);

  return (
    <View className="py-4 px-2">
      <View className="flex-row items-center justify-between">
        {steps.map((step, idx) => {
          const isDone = idx < currentIndex;
          const isCurrent = idx === currentIndex;
          const isPending = idx > currentIndex;

          return (
            <React.Fragment key={step.key}>
              <View className="items-center">
                <View
                  className={`w-7 h-7 rounded-full items-center justify-center ${
                    isDone
                      ? "bg-emerald-500/20 border border-emerald-500"
                      : isCurrent
                        ? "bg-amber/20 border border-amber"
                        : "bg-surface border border-border/60"
                  }`}
                >
                  {isDone ? (
                    <Check size={14} color="#10B981" />
                  ) : isCurrent ? (
                    <Clock size={14} color="#E0A01B" />
                  ) : (
                    <View className="w-1.5 h-1.5 rounded-full bg-muted" />
                  )}
                </View>
                <Text
                  className={`text-[11px] font-medium mt-1.5 ${
                    isCurrent
                      ? "text-primary font-semibold"
                      : isDone
                        ? "text-text"
                        : "text-muted"
                  }`}
                >
                  {step.label}
                </Text>
              </View>

              {idx < steps.length - 1 && (
                <View
                  className={`flex-1 h-0.5 mx-2 -mt-5 ${
                    idx < currentIndex ? "bg-emerald-500/60" : "bg-border/60"
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </View>
    </View>
  );
}
