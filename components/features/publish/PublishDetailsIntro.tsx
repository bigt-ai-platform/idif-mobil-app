import { T } from '@/components/ui/T';
import React from "react";
import { Image, Text, View } from "react-native";
import { LockKeyhole, ShieldCheck } from "lucide-react-native";
import { computeFingerprint, formatFileSize } from "@/services/publishService";
import type { PublishDraft } from "@/types/publish";

export function PublishDetailsIntro({
  draft,
}: {
  draft: PublishDraft;
}): React.JSX.Element {
  const file =
    draft.files.find((item) => item.status === "done") ?? draft.files[0];
  const fingerprint = computeFingerprint(draft);
  const shortFingerprint =
    fingerprint.length > 22
      ? `${fingerprint.slice(0, 9)}...${fingerprint.slice(-6)}`
      : fingerprint;
  const isImage = Boolean(file?.mimeType.startsWith("image/"));

  return (
    <View>
      <View style={{ gap: 5, marginBottom: 18 }}>
        <Text
          style={{
            color: "#E9E1D8",
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 22,
            lineHeight: 29,
          }}
        ><T k="auto.74f07fa50c">{"Idea Details & Classification"}</T></Text>
        <Text
          style={{
            color: "#D5C4AE",
            fontFamily: "Inter_400Regular",
            fontSize: 12,
            lineHeight: 18,
          }}
        ><T k="auto.b033aebb58">{"Define the public and metadata attributes for your cryptographic invention record."}</T></Text>
      </View>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          padding: 12,
          borderRadius: 12,
          backgroundColor: "#1E1B16",
          marginBottom: 18,
        }}
      >
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: 9,
            overflow: "hidden",
            backgroundColor: "#2D2924",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {file && isImage ? (
            <Image
              source={{ uri: file.uri }}
              resizeMode="cover"
              style={{ width: 64, height: 64 }}
            />
          ) : (
            <Text
              style={{
                color: "#FFBB39",
                fontFamily: "Inter_600SemiBold",
                fontSize: 11,
              }}
            >
              {file?.name.split(".").pop()?.toUpperCase() ?? "FILE"}
            </Text>
          )}
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
          <Text
            style={{
              color: "#FFBB39",
              fontFamily: "Inter_600SemiBold",
              fontSize: 9,
              letterSpacing: 0.7,
              textTransform: "uppercase",
            }}
          ><T k="auto.86b9f884d7">{"Target Archive File"}</T></Text>
          <Text
            numberOfLines={1}
            style={{
              color: "#E9E1D8",
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 13,
            }}
          >
            {file?.name ?? "No archive file selected"}
          </Text>
          <Text
            numberOfLines={1}
            style={{ color: "#D5C4AE", fontFamily: "monospace", fontSize: 9 }}
          >
            {file
              ? `${formatFileSize(file.sizeBytes)} • SHA: ${shortFingerprint}`
              : "Return to Upload to add a file"}
          </Text>
        </View>
        <ShieldCheck
          size={16}
          color={file?.status === "done" ? "#61DE97" : "#9D8F7A"}
        />
      </View>
    </View>
  );
}
