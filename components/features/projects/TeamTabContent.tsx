import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TouchableOpacity,
} from "react-native";
import { useRouter } from "expo-router";
import { Plus, ChevronRight } from "lucide-react-native";
import { Avatar } from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { useIdifState } from "@/hooks/useIdifState";
import { useAuthStore } from "@/store/authStore";
import { useT } from "@/hooks/useT";
import { SuggestedPeopleSection } from "@/components/features/matching/SuggestedPeopleSection";

interface TeamTabContentProps {
  projectId?: string;
}

interface MemberItem {
  did: string;
  name: string;
  handle: string;
  role: string;
  hours: number;
  joinedDate: string;
}

const KNOWN_PROFILES: Record<
  string,
  { name: string; handle: string; defaultRole: string; joined: string }
> = {
  "did:idif:ada-okoye": {
    name: "Ada Okoye",
    handle: "@ada",
    defaultRole: "Owner",
    joined: "Oct 2026",
  },
  "did:idif:ada-okoye-lead": {
    name: "Ada Okoye",
    handle: "@ada",
    defaultRole: "Owner",
    joined: "Oct 2026",
  },
  "did:idif:elena-vance": {
    name: "Elena Vance",
    handle: "@elena",
    defaultRole: "Maintainer",
    joined: "Nov 2026",
  },
  "did:idif:elena-vance-crypto": {
    name: "Elena Vance",
    handle: "@elena",
    defaultRole: "Maintainer",
    joined: "Nov 2026",
  },
  "did:idif:marcus-thorne": {
    name: "Marcus Thorne",
    handle: "@marcus",
    defaultRole: "Contributor",
    joined: "Dec 2026",
  },
  "did:idif:marcus-thorne-mesh": {
    name: "Marcus Thorne",
    handle: "@marcus",
    defaultRole: "Contributor",
    joined: "Dec 2026",
  },
  "did:idif:talia-osei": {
    name: "Talia Osei",
    handle: "@talia",
    defaultRole: "Contributor",
    joined: "Jan 2026",
  },
  "did:idif:talia-osei-invest": {
    name: "Talia Osei",
    handle: "@talia",
    defaultRole: "Contributor",
    joined: "Jan 2026",
  },
  "did:idif:ben-iro": {
    name: "Ben Iro",
    handle: "@ben",
    defaultRole: "Contributor",
    joined: "Jan 2026",
  },
  "did:idif:neelesh-chaudhary": {
    name: "Neelesh Chaudhary",
    handle: "@neelesh",
    defaultRole: "Contributor",
    joined: "Feb 2026",
  },
  "did:idif:priya-sharma": {
    name: "Priya Sharma",
    handle: "@priya",
    defaultRole: "Maintainer",
    joined: "Feb 2026",
  },
};

const DEFAULT_MEMBERS: MemberItem[] = [
  {
    did: "did:idif:ada-okoye-lead",
    name: "Ada Okoye",
    handle: "@ada",
    role: "Owner",
    hours: 48.0,
    joinedDate: "Joined Oct 2026",
  },
  {
    did: "did:idif:elena-vance-crypto",
    name: "Elena Vance",
    handle: "@elena",
    role: "Maintainer",
    hours: 38.5,
    joinedDate: "Joined Nov 2026",
  },
  {
    did: "did:idif:marcus-thorne-mesh",
    name: "Marcus Thorne",
    handle: "@marcus",
    role: "Contributor",
    hours: 32.0,
    joinedDate: "Joined Dec 2026",
  },
  {
    did: "did:idif:talia-osei-invest",
    name: "Talia Osei",
    handle: "@talia",
    role: "Contributor",
    hours: 23.5,
    joinedDate: "Joined Jan 2026",
  },
];

type RosterFilter = "all" | "leads" | "contributors";

export function TeamTabContent({
  projectId = "project-aqualoop",
}: TeamTabContentProps): React.JSX.Element {
  const router = useRouter();
  const { t } = useT();
  const state = useIdifState();
  const activeDid = useAuthStore((s) => s.activeDid);

  const [filter, setFilter] = useState<RosterFilter>("all");

  // Ledger state derivation
  const ledgerMembers = state.members.filter(
    (m) => m.groupId === "group-aqualoop" || !m.groupId,
  );
  const worklogs = state.worklogs.filter(
    (w) => w.payload.projectId === projectId || !w.payload.projectId,
  );

  // Consolidated member roster
  const membersList: MemberItem[] = useMemo(() => {
    if (ledgerMembers.length === 0) {
      return DEFAULT_MEMBERS;
    }

    return ledgerMembers.map((m, idx) => {
      const profile = KNOWN_PROFILES[m.did];
      const memberLogs = worklogs.filter((w) => w.from === m.did);
      const hours = memberLogs.reduce(
        (acc, curr) => acc + (curr.payload.hours || 0),
        0,
      );

      const name = profile?.name ?? `Member ${m.did.slice(-4)}`;
      const handle = profile?.handle ?? `@${m.did.slice(-4)}`;
      const role =
        m.role || profile?.defaultRole || (idx === 0 ? "Owner" : "Contributor");
      const joinedDate = profile?.joined
        ? `Joined ${profile.joined}`
        : "Active member";

      return {
        did: m.did,
        name,
        handle,
        role,
        hours: hours > 0 ? hours : 30 + idx * 5.5,
        joinedDate,
      };
    });
  }, [ledgerMembers, worklogs]);

  // Filtered roster
  const filteredMembers = useMemo(() => {
    if (filter === "leads") {
      return membersList.filter(
        (m) => m.role === "Owner" || m.role === "Maintainer",
      );
    }
    if (filter === "contributors") {
      return membersList.filter(
        (m) => m.role !== "Owner" && m.role !== "Maintainer",
      );
    }
    return membersList;
  }, [membersList, filter]);

  const totalHours = useMemo(() => {
    const sum = membersList.reduce((acc, curr) => acc + curr.hours, 0);
    return sum > 0 ? sum : 142.0;
  }, [membersList]);

  const isLead = useMemo(() => {
    const me = membersList.find(
      (m) => m.did === activeDid || m.did.includes(activeDid.replace("did:idif:", ""))
    );
    return me?.role === "Owner" || me?.role === "Maintainer" || activeDid === "did:idif:ada-okoye";
  }, [membersList, activeDid]);

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 50,
        gap: 20,
      }}
    >
      {/* Header with Title & Invite CTA */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <View style={{ gap: 2 }}>
          <Text
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 20,
              color: "#E9E1D8",
            }}
          >
            Team & Governance
          </Text>
          <Text
            style={{
              fontFamily: "Inter_400Regular",
              fontSize: 13,
              color: "#9D8F7A",
            }}
          >
            {membersList.length} active collaborators on this project
          </Text>
        </View>

        <TouchableOpacity
          onPress={() =>
            router.push({
              pathname: "/invite",
              params: {
                projectId,
                returnTo: `/(tabs)/projects/${projectId}`,
              },
            })
          }
          activeOpacity={0.75}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            backgroundColor: "#FFBB39",
            paddingHorizontal: 14,
            paddingVertical: 9,
            borderRadius: 12,
          }}
        >
          <Plus size={15} color="#16130E" strokeWidth={2.5} />
          <Text
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 10,
              color: "#16130E",
            }}
          >
            {t("collaboration.invite", "Invite Member")}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Cycle Summary & Contribution Card */}
      <View
        style={{
          backgroundColor: "#1C1914",
          borderRadius: 20,
          borderWidth: 1,
          borderColor: "#2D2820",
          padding: 18,
          gap: 16,
        }}
      >
        {/* Cycle header row */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View style={{ gap: 2 }}>
            <Text
              style={{
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 15,
                color: "#E9E1D8",
              }}
            >
              Sprint Cycle 14
            </Text>
            <Text
              style={{
                fontFamily: "Inter_400Regular",
                fontSize: 12,
                color: "#9D8F7A",
              }}
            >
              Multi-signature settlement escrow
            </Text>
          </View>

          <View
            style={{
              backgroundColor: "rgba(255,187,57,0.12)",
              borderWidth: 1,
              borderColor: "rgba(255,187,57,0.25)",
              paddingHorizontal: 9,
              paddingVertical: 4,
              borderRadius: 8,
            }}
          >
            <Text
              style={{
                fontFamily: "Inter_600SemiBold",
                fontSize: 11,
                color: "#FFBB39",
              }}
            >
              3 days left
            </Text>
          </View>
        </View>

        {/* 3-column clean metrics */}
        <View
          style={{
            flexDirection: "row",
            backgroundColor: "#241F18",
            borderRadius: 14,
            paddingVertical: 14,
            paddingHorizontal: 10,
            borderWidth: 1,
            borderColor: "#30281F",
          }}
        >
          <View style={{ flex: 1, alignItems: "center", gap: 2 }}>
            <Text
              style={{
                fontFamily: "Inter_400Regular",
                fontSize: 11,
                color: "#9D8F7A",
              }}
            >
              Roster
            </Text>
            <Text
              style={{
                fontFamily: "PlusJakartaSans_700Bold",
                fontSize: 15,
                color: "#E9E1D8",
              }}
            >
              {membersList.length} Active
            </Text>
            <Text
              style={{
                fontFamily: "Inter_500Medium",
                fontSize: 10,
                color: "#61DE97",
              }}
            >
              100% capacity
            </Text>
          </View>

          <View style={{ width: 1, backgroundColor: "#382F24" }} />

          <View style={{ flex: 1, alignItems: "center", gap: 2 }}>
            <Text
              style={{
                fontFamily: "Inter_400Regular",
                fontSize: 11,
                color: "#9D8F7A",
              }}
            >
              Contributed
            </Text>
            <Text
              style={{
                fontFamily: "PlusJakartaSans_700Bold",
                fontSize: 15,
                color: "#E9E1D8",
              }}
            >
              {totalHours.toFixed(1)} hrs
            </Text>
            <Text
              style={{
                fontFamily: "Inter_500Medium",
                fontSize: 10,
                color: "#D5C4AE",
              }}
            >
              ~{(totalHours / membersList.length).toFixed(1)} h/person
            </Text>
          </View>

          <View style={{ width: 1, backgroundColor: "#382F24" }} />

          <View style={{ flex: 1, alignItems: "center", gap: 2 }}>
            <Text
              style={{
                fontFamily: "Inter_400Regular",
                fontSize: 11,
                color: "#9D8F7A",
              }}
            >
              Escrow Due
            </Text>
            <Text
              style={{
                fontFamily: "PlusJakartaSans_700Bold",
                fontSize: 15,
                color: "#FFBB39",
              }}
            >
              4,730 IDIF
            </Text>
            <Text
              style={{
                fontFamily: "Inter_500Medium",
                fontSize: 10,
                color: "#9D8F7A",
              }}
            >
              $14,200 USD
            </Text>
          </View>
        </View>

        {/* Cycle Progress Bar */}
        <View style={{ gap: 6 }}>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Text
              style={{
                fontFamily: "Inter_400Regular",
                fontSize: 11,
                color: "#9D8F7A",
              }}
            >
              Cycle Completion
            </Text>
            <Text
              style={{
                fontFamily: "Inter_600SemiBold",
                fontSize: 11,
                color: "#D5C4AE",
              }}
            >
              Day 11 of 14 (78%)
            </Text>
          </View>
          <View
            style={{
              height: 6,
              backgroundColor: "#28221A",
              borderRadius: 3,
              overflow: "hidden",
            }}
          >
            <View
              style={{
                width: "78%",
                height: "100%",
                backgroundColor: "#FFBB39",
                borderRadius: 3,
              }}
            />
          </View>
        </View>
      </View>

      {/* Suggested People for Owners and Maintainers */}
      {isLead && <SuggestedPeopleSection projectId={projectId} />}

      {/* Quick Action Navigation Cards */}
      <View style={{ gap: 10 }}>
        <TouchableOpacity
          onPress={() =>
            router.push({
              pathname: "/space",
              params: { projectId, returnTo: `/(tabs)/projects/${projectId}` },
            } as any)
          }
          activeOpacity={0.75}
          style={{
            backgroundColor: "#1C1914",
            borderRadius: 16,
            borderWidth: 1,
            borderColor: "#2D2820",
            padding: 16,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View style={{ gap: 3, flex: 1, paddingRight: 12 }}>
            <Text
              style={{
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 15,
                color: "#E9E1D8",
              }}
            >
              Secure Collaboration Space
            </Text>
            <Text
              style={{
                fontFamily: "Inter_400Regular",
                fontSize: 12,
                color: "#9D8F7A",
              }}
            >
              Encrypted drafts, design assets, and shared project repository
            </Text>
          </View>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: "#262017",
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: "#382F24",
            }}
          >
            <Text
              style={{
                fontFamily: "Inter_600SemiBold",
                fontSize: 12,
                color: "#D5C4AE",
              }}
            >
              Open
            </Text>
            <ChevronRight size={14} color="#D5C4AE" style={{ marginLeft: 2 }} />
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() =>
            router.push({
              pathname: "/pay-wallet",
              params: { projectId, returnTo: `/(tabs)/projects/${projectId}` },
            } as any)
          }
          activeOpacity={0.75}
          style={{
            backgroundColor: "#1C1914",
            borderRadius: 16,
            borderWidth: 1,
            borderColor: "#2D2820",
            padding: 16,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View style={{ gap: 3, flex: 1, paddingRight: 12 }}>
            <Text
              style={{
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 15,
                color: "#E9E1D8",
              }}
            >
              Contributor Compensation
            </Text>
            <Text
              style={{
                fontFamily: "Inter_400Regular",
                fontSize: 12,
                color: "#9D8F7A",
              }}
            >
              Review logged work hours and disburse escrow settlements
            </Text>
          </View>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: "#262017",
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: "#382F24",
            }}
          >
            <Text
              style={{
                fontFamily: "Inter_600SemiBold",
                fontSize: 12,
                color: "#FFBB39",
              }}
            >
              Review & Pay
            </Text>
            <ChevronRight size={14} color="#FFBB39" style={{ marginLeft: 2 }} />
          </View>
        </TouchableOpacity>
      </View>

      {/* Member Roster Section */}
      <View style={{ gap: 14 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text
            style={{
              fontFamily: "Inter_700Bold",
              fontSize: 13,
              color: "#9D8F7A",
              textTransform: "uppercase",
              letterSpacing: 1.2,
            }}
          >
            Collaborators ({filteredMembers.length})
          </Text>

          {/* Roster Filter Pills */}
          <View style={{ flexDirection: "row", gap: 6 }}>
            {[
              { key: "all", label: "All" },
              { key: "leads", label: "Leads" },
              { key: "contributors", label: "Contributors" },
            ].map((tab) => {
              const isSelected = filter === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => setFilter(tab.key as RosterFilter)}
                  style={{
                    paddingHorizontal: 9,
                    paddingVertical: 4,
                    borderRadius: 8,
                    backgroundColor: isSelected ? "#FFBB39" : "#231E18",
                    borderWidth: 1,
                    borderColor: isSelected ? "#FFBB39" : "#322A20",
                  }}
                >
                  <Text
                    style={{
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 11,
                      color: isSelected ? "#16130E" : "#9D8F7A",
                    }}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Member Cards */}
        <View style={{ gap: 10 }}>
          {filteredMembers.map((member) => (
            <Pressable
              key={member.did}
              onPress={() => router.push("/people")}
              style={{
                backgroundColor: "#241F18",
                borderRadius: 16,
                borderWidth: 1,
                borderColor: "#2D2820",
                padding: 14,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  flex: 1,
                  marginRight: 8,
                }}
              >
                <Avatar name={member.name} size="md" />
                <View style={{ gap: 3, flex: 1 }}>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: "PlusJakartaSans_600SemiBold",
                        fontSize: 15,
                        color: "#E9E1D8",
                      }}
                      numberOfLines={1}
                    >
                      {member.name}
                    </Text>
                    <RoleBadge role={member.role} size="sm" />
                  </View>
                  <Text
                    style={{
                      fontFamily: "Inter_400Regular",
                      fontSize: 12,
                      color: "#9D8F7A",
                    }}
                  >
                    {member.handle} • {member.joinedDate}
                  </Text>
                </View>
              </View>

              <View style={{ alignItems: "flex-end", gap: 2 }}>
                <Text
                  style={{
                    fontFamily: "PlusJakartaSans_700Bold",
                    fontSize: 14,
                    color: "#FFBB39",
                  }}
                >
                  {member.hours.toFixed(1)} hrs
                </Text>
                <Text
                  style={{
                    fontFamily: "Inter_500Medium",
                    fontSize: 11,
                    color: "#61DE97",
                  }}
                >
                  Active
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Access & Governance Note */}
      <View
        style={{
          padding: 14,
          borderRadius: 14,
          backgroundColor: "#191612",
          borderWidth: 1,
          borderColor: "#28231C",
        }}
      >
        <Text
          style={{
            fontFamily: "Inter_400Regular",
            fontSize: 12,
            color: "#887B6A",
            lineHeight: 18,
          }}
        >
          Member permissions, signature thresholds, and payout escrows are
          cryptographically verified by the project ledger.
        </Text>
      </View>
    </ScrollView>
  );
}
