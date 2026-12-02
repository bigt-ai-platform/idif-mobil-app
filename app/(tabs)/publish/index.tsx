import { T } from '@/components/ui/T';
import React from "react";
import { ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { LockKeyhole } from "lucide-react-native";
import { Screen } from "@/components/ui";
import { FilePickerArea } from "@/components/features/publish/FilePickerArea";
import { FileList } from "@/components/features/publish/FileList";
import { PublishStepHeader } from "@/components/features/publish/PublishStepHeader";
import { PublishFooter } from "@/components/features/publish/PublishFooter";
import { useToast } from "@/hooks";
import { useFileUpload } from "@/hooks/useFileUpload";

export default function PublishUploadScreen() {
  const {
    draft,
    pickDocuments,
    pickImages,
    pickVideos,
    pickCode,
    retryFile,
    removeFile,
  } = useFileUpload();
  const toast = useToast();

  const readyCount = draft.files.filter(
    (file) => file.status === "done",
  ).length;
  const hasReadyFile = readyCount > 0;
  const totalSize = draft.files.reduce(
    (total, file) => total + file.sizeBytes,
    0,
  );
  const totalSizeMb = (totalSize / (1024 * 1024)).toFixed(1);

  return (
    <Screen padded={false} className="bg-background">
      <View
        style={{
          flex: 1,
          paddingHorizontal: 20,
          paddingTop: 8,
          paddingBottom: 150,
        }}
      >
        <PublishStepHeader
          title="Protect Idea Step 1 Metadata"
          stepIndex={0}
          onBack={() => router.back()}
        />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ gap: 18, paddingBottom: 24 }}
        >
          <View style={{ gap: 6 }}>
            <Text
              style={{
                color: "#E9E1D8",
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 22,
                lineHeight: 28,
              }}
            ><T k="auto.4335bbea9c">{"Upload Proof & Assets"}</T></Text>
            <Text
              style={{
                color: "#D5C4AE",
                fontFamily: "Inter_400Regular",
                fontSize: 13,
                lineHeight: 19,
              }}
            ><T k="auto.3420c4de7a">{"Add your project documents, code, designs, or recordings to be cryptographically timestamped and sealed on-chain."}</T></Text>
          </View>

          <FilePickerArea
            onPickDocument={pickDocuments}
            onPickImage={pickImages}
            onPickVideo={pickVideos}
            onPickCode={pickCode}
          />

          <View style={{ gap: 10 }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
              >
                <Text
                  style={{
                    color: "#E9E1D8",
                    fontFamily: "PlusJakartaSans_600SemiBold",
                    fontSize: 15,
                  }}
                ><T k="auto.5f49675254">{"Uploaded Files"}</T></Text>
                <View
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 999,
                    backgroundColor: "#38342E",
                  }}
                >
                  <Text
                    style={{
                      color: "#FFBB39",
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 10,
                    }}
                  >
                    {draft.files.length}
                  </Text>
                </View>
              </View>
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
              >
                <View
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 999,
                    backgroundColor: "#61DE97",
                  }}
                />
                <Text
                  style={{
                    color: "#61DE97",
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 9,
                  }}
                ><T k="auto.5021d36bc2">{"Local Hashing"}</T></Text>
              </View>
            </View>
            {draft.files.length ? (
              <FileList
                files={draft.files}
                onRemove={removeFile}
                onRetry={retryFile}
              />
            ) : (
              <Text
                style={{
                  color: "#9D8F7A",
                  fontFamily: "Inter_400Regular",
                  fontSize: 12,
                  paddingVertical: 8,
                }}
              ><T k="auto.cde7309c0c">{"Select files above to begin your attestation."}</T></Text>
            )}
          </View>

          <View
            style={{
              gap: 6,
              padding: 12,
              borderRadius: 12,
              backgroundColor: "#1E1B16",
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
            >
              <Text
                style={{
                  color: "#FFBB39",
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 11,
                }}
              >
                Total size: {totalSizeMb} MB • {readyCount} files ready for
                hashing
              </Text>
            </View>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                paddingLeft: 22,
              }}
            >
              <LockKeyhole size={12} color="#61DE97" />
              <Text
                style={{
                  color: "#D5C4AE",
                  fontFamily: "Inter_400Regular",
                  fontSize: 10,
                }}
              ><T k="auto.3b40abd410">{"SHA-256 fingerprint will be calculated locally."}</T></Text>
            </View>
          </View>
        </ScrollView>
      </View>

      <PublishFooter
        label="Continue"
        disabled={!hasReadyFile}
        helperText={
          !hasReadyFile
            ? "Add at least one complete file to continue."
            : undefined
        }
        secondaryLabel="Save Draft & Close Vault"
        onSecondaryPress={() => router.replace("/(tabs)/projects")}
        onPress={() => {
          if (!hasReadyFile) {
            toast.show("Add at least one file to continue.", "info");
            return;
          }
          router.push("/(tabs)/publish/details");
        }}
      />
    </Screen>
  );
}
