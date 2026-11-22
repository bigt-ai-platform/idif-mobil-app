import React from "react";
import { View, Text, Pressable, ScrollView } from "react-native";
import { Folder, Users, FileLock } from "lucide-react-native";
import { useRouter } from "expo-router";

export function TeamSummary(): React.JSX.Element {
  const router = useRouter();
  return (
    <View
      style={{
        paddingHorizontal: 20,
        paddingTop: 32,
        gap: 16,
        alignItems: "center",
      }}
    >
      <Users size={48} color="#9D8F7A" />
      <Text
        style={{
          fontFamily: "PlusJakartaSans_600SemiBold",
          fontSize: 20,
          color: "#E9E1D8",
          textAlign: "center",
        }}
      >
        Team & Collaborators
      </Text>
      <Text
        style={{
          fontFamily: "Inter_400Regular",
          fontSize: 14,
          color: "#D5C4AE",
          textAlign: "center",
        }}
      >
        Assign a clear access level to each collaborator. Roles available: Owner, Maintainer, Contributor, and Viewer.
      </Text>
      <View style={{ width: "100%", gap: 8, marginTop: 8 }}>
        {["Owner", "Maintainer", "Contributor", "Viewer"].map((role) => (
          <View key={role} style={{ padding: 14, borderRadius: 10, backgroundColor: "#231F1A", flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: "#E9E1D8", fontFamily: "PlusJakartaSans_600SemiBold" }}>{role}</Text>
            <Text style={{ color: "#9D8F7A", fontFamily: "Inter_400Regular" }}>{role === "Owner" ? "Full control" : role === "Maintainer" ? "Manage space" : role === "Contributor" ? "Contribute" : "Read only"}</Text>
          </View>
        ))}
      </View>
      <Pressable
        onPress={() => {}}
        style={{
          paddingHorizontal: 24,
          paddingVertical: 12,
          borderRadius: 12,
          backgroundColor: "#231F1A",
          marginTop: 8,
        }}
      >
        <Text
          style={{
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 14,
            color: "#E9E1D8",
          }}
        >
          Invite Collaborators
        </Text>
      </Pressable>
    </View>
  );
}

export function FundingSummary(): React.JSX.Element {
  const router = useRouter();
  return (
    <View
      style={{
        paddingHorizontal: 20,
        paddingTop: 32,
        gap: 16,
        alignItems: "center",
      }}
    >
      <FileLock size={48} color="#9D8F7A" />
      <Text
        style={{
          fontFamily: "PlusJakartaSans_600SemiBold",
          fontSize: 20,
          color: "#E9E1D8",
          textAlign: "center",
        }}
      >
        Campaigns & Funding
      </Text>
      <Text
        style={{
          fontFamily: "Inter_400Regular",
          fontSize: 14,
          color: "#D5C4AE",
          textAlign: "center",
        }}
      >
        Start crowdfunding campaigns and manage intellectual property
        tokenization in Phase 6.
      </Text>
      <Pressable
        onPress={() => {}}
        style={{
          paddingHorizontal: 24,
          paddingVertical: 12,
          borderRadius: 12,
          backgroundColor: "#FFBB39",
          marginTop: 8,
        }}
      >
        <Text
          style={{
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 14,
            color: "#432C00",
          }}
        >
          Start a campaign
        </Text>
      </Pressable>
    </View>
  );
}

export function ProjectFilesTab(): React.JSX.Element {
  const router = useRouter();
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingTop: 32,
        paddingBottom: 40,
        gap: 16,
        alignItems: "center",
      }}
    >
      <Folder size={48} color="#9D8F7A" />
      <Text
        style={{
          fontFamily: "PlusJakartaSans_600SemiBold",
          fontSize: 20,
          lineHeight: 26,
          color: "#E9E1D8",
          textAlign: "center",
        }}
      >
        Project Files
      </Text>
      <Text
        style={{
          fontFamily: "Inter_400Regular",
          fontSize: 14,
          lineHeight: 20,
          color: "#D5C4AE",
          textAlign: "center",
        }}
      >
        Project file management is connected to your main IDIF Vault storage.
      </Text>
      <Pressable
        onPress={() => router.push("/files")}
        style={{
          paddingHorizontal: 24,
          paddingVertical: 12,
          borderRadius: 12,
          backgroundColor: "#231F1A",
          marginTop: 8,
        }}
      >
        <Text
          style={{
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 14,
            lineHeight: 20,
            color: "#E9E1D8",
          }}
        >
          Open Storage Vault
        </Text>
      </Pressable>
    </ScrollView>
  );
}
