import React, { useEffect } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
  RefreshControl,
  Alert,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  Plus,
  Search,
  SlidersHorizontal,
  X,
  History,
  Fingerprint,
  Copy,
  Lock,
  CheckCircle2,
  Clock,
  ArrowRight,
  PenLine,
  ShieldCheck,
  ExternalLink,
  User,
} from "lucide-react-native";
import * as Clipboard from "expo-clipboard";
import { useProjects } from "@/hooks/useProjects";
import type { Project } from "@/types";
import { Screen } from "@/components/ui";
import { HomeAppBar } from "@/components/features/home";
import { ProjectHeaderBl } from "@/components/features/projects/ProjectHeaderBl";

// ─── Helpers ────────────────────────────────────────────────────────────────

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

function shortHash(hash: string | null | undefined): string {
  if (!hash || typeof hash !== "string") return "";
  return `0x${hash.slice(0, 8)}...${hash.slice(-4)}`;
}

// ─── Status config ──────────────────────────────────────────────────────────

type StatusCfg = {
  bg: string;
  dot: string;
  dotGlow: string;
  text: string;
  label: string;
};

function statusConfig(status: string): StatusCfg {
  switch (status) {
    case "published":
      return {
        bg: "rgba(66,194,126,0.2)",
        dot: "#61DE97",
        dotGlow: "rgba(97,222,151,0.8)",
        text: "#61DE97",
        label: "Published & Sealed",
      };
    case "protected":
    case "pending":
      return {
        bg: "#231F1A",
        dot: "#7EFBB0",
        dotGlow: "rgba(126,251,176,0.8)",
        text: "#7EFBB0",
        label: "Protected (Timestamp)",
      };
    default:
      return {
        bg: "#2D2924",
        dot: "#9D8F7A",
        dotGlow: "transparent",
        text: "#9D8F7A",
        label: "Draft",
      };
  }
}

// ─── Category dot colour ─────────────────────────────────────────────────────

const CATEGORY_COLORS: Record<string, string> = {
  "AI & Robotics": "#FFBB39",
  CleanTech: "#E0A01B",
  Software: "#FE581B",
  Hardware: "#61DE97",
};
function categoryColor(cat: string) {
  return CATEGORY_COLORS[cat] ?? "#FFBB39";
}

// ─── Project Card ────────────────────────────────────────────────────────────

function ProjectCard({
  project,
  onPress,
  onLongPress,
}: {
  project: Project;
  onPress: () => void;
  onLongPress: () => void;
}) {
  if (!project) return null;
  const isPublished = project.status === "published";
  const isProtected =
    project.status === "pending" || project.status === ("protected" as any);
  const cfg = statusConfig(project.status ?? "");
  const catColor = categoryColor(project.category ?? "");
  const collaborators = Array.isArray(project.collaborators)
    ? project.collaborators
    : [];

  async function copyHash() {
    if (project.hash) {
      await Clipboard.setStringAsync(project.hash);
    }
  }

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={{
        backgroundColor: "#231F1A", // : "#1E1B16",
        borderRadius: 16,
        padding: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 6,
        elevation: 4,
      }}
      accessibilityRole="button"
      accessibilityLabel={`Project: ${project.title}`}
    >
      {/* Row 1: Status pill + Category chip + Date */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-start",
          justifyContent: "space-between",
          marginBottom: 12,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 8,
            flex: 1,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: cfg.bg,
            }}
          >
            <View
              style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: cfg.dot,
                shadowColor: cfg.dotGlow,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: cfg.dotGlow === "transparent" ? 0 : 0.8,
                shadowRadius: 6,
                elevation: cfg.dotGlow === "transparent" ? 0 : 3,
              }}
            />
            <Text
              style={{
                fontFamily: "Inter_600SemiBold",
                fontSize: 12,
                lineHeight: 16,
                color: cfg.text,
              }}
            >
              {cfg.label}
            </Text>
          </View>

          <View
            style={{
              backgroundColor: "#2D2924",
              paddingHorizontal: 8,
              paddingVertical: 2,
              borderRadius: 6,
            }}
          >
            <Text
              style={{
                fontFamily: "Inter_600SemiBold",
                fontSize: 10,
                lineHeight: 12,
                color: "#D5C4AE",
              }}
            >
              {project.category}
            </Text>
          </View>
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            marginLeft: 8,
            flexShrink: 0,
          }}
        >
          <History size={14} color="#9D8F7A" />
          <Text
            style={{
              fontFamily: "Inter_600SemiBold",
              fontSize: 10,
              lineHeight: 12,
              color: "#9D8F7A",
            }}
          >
            {formatDate(project.publishedAt ?? project.createdAt)}
          </Text>
        </View>
      </View>

      {/* Row 2: Category dot + Title */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          marginBottom: 12,
        }}
      >
        <View
          style={{
            width: 10,
            height: 10,
            borderRadius: 5,
            backgroundColor: catColor,
            shadowColor: catColor,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.7,
            shadowRadius: 8,
            elevation: 4,
            flexShrink: 0,
          }}
        />
        <Text
          numberOfLines={1}
          style={{
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 16,
            lineHeight: 22,
            color: "#E9E1D8",
            letterSpacing: -0.2,
            flex: 1,
          }}
        >
          {project.title}
        </Text>
      </View>

      {/* Row 3: Data strip */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: "#110E09",
          borderRadius: 8,
          padding: 10,
          marginBottom: 14,
        }}
      >
        {isPublished && project.hash ? (
          <>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                flex: 1,
                minWidth: 0,
              }}
            >
              <Fingerprint
                size={16}
                color="#FFBB39"
                style={{ flexShrink: 0 }}
              />
              <Text
                style={{
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 10,
                  lineHeight: 12,
                  color: "#D5C4AE",
                  flexShrink: 0,
                }}
              >
                Merkle Root
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  fontFamily: "monospace",
                  fontSize: 12,
                  color: "#E9E1D8",
                  flex: 1,
                }}
              >
                {shortHash(project.hash)}
              </Text>
            </View>
            <Pressable
              onPress={copyHash}
              hitSlop={8}
              accessibilityLabel="Copy hash"
              style={{ marginLeft: 8 }}
            >
              <Copy size={16} color="#9D8F7A" />
            </Pressable>
          </>
        ) : isProtected ? (
          <>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                flex: 1,
                minWidth: 0,
              }}
            >
              <Lock size={16} color="#7EFBB0" style={{ flexShrink: 0 }} />
              <Text
                style={{
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 10,
                  lineHeight: 12,
                  color: "#D5C4AE",
                  flexShrink: 0,
                }}
              >
                Zero-Knowledge
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 12,
                  color: "#9D8F7A",
                  flex: 1,
                }}
              >
                ZKSNARK Verified
              </Text>
            </View>
            <CheckCircle2 size={16} color="#61DE97" />
          </>
        ) : (
          <>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                flex: 1,
                minWidth: 0,
              }}
            >
              <Clock size={16} color="#FE581B" style={{ flexShrink: 0 }} />
              <Text
                numberOfLines={1}
                style={{
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 10,
                  lineHeight: 12,
                  color: "#D5C4AE",
                  flex: 1,
                }}
              >
                Awaiting signature attestation (1/2)
              </Text>
            </View>
            <Text
              style={{
                fontFamily: "Inter_600SemiBold",
                fontSize: 10,
                lineHeight: 12,
                color: "#FFBB39",
              }}
            >
              Complete
            </Text>
          </>
        )}
      </View>

      {/* Row 4: Collaborators + CTA */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingTop: 4,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {collaborators.length > 0 ? (
            <>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                {collaborators.slice(0, 2).map((name, idx) => (
                  <View
                    key={idx}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      backgroundColor: "#231F1A",
                      marginLeft: idx === 0 ? 0 : -8,
                      alignItems: "center",
                      justifyContent: "center",
                      shadowColor: "#000",
                      shadowOffset: { width: 0, height: 1 },
                      shadowOpacity: 0.2,
                      shadowRadius: 2,
                      elevation: 1,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: "Inter_600SemiBold",
                        fontSize: 11,
                        color: "#9D8F7A",
                      }}
                    >
                      {(typeof name === "string" ? name : "?")
                        .charAt(0)
                        .toUpperCase()}
                    </Text>
                  </View>
                ))}
                {collaborators.length > 2 && (
                  <View
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      backgroundColor: "#2D2924",
                      marginLeft: -8,
                      alignItems: "center",
                      justifyContent: "center",
                      shadowColor: "#000",
                      shadowOffset: { width: 0, height: 1 },
                      shadowOpacity: 0.2,
                      shadowRadius: 2,
                      elevation: 1,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: "Inter_600SemiBold",
                        fontSize: 10,
                        lineHeight: 12,
                        color: "#FFBB39",
                      }}
                    >
                      +{collaborators.length - 2}
                    </Text>
                  </View>
                )}
              </View>
              <Text
                style={{
                  fontFamily: "Inter_500Medium",
                  fontSize: 10,
                  lineHeight: 12,
                  color: "#D5C4AE",
                }}
              >
                {collaborators.length + 1} members
              </Text>
            </>
          ) : (
            <>
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  backgroundColor: "#2D2924",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <User size={16} color="#9D8F7A" />
              </View>
              <Text
                style={{
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 10,
                  lineHeight: 12,
                  color: "#9D8F7A",
                }}
              >
                Only you
              </Text>
            </>
          )}
        </View>

        {isPublished || isProtected ? (
          <Pressable
            onPress={onPress}
            style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
          >
            <Text
              style={{
                fontFamily: "Inter_600SemiBold",
                fontSize: 12,
                lineHeight: 16,
                color: isPublished ? "#FFBB39" : "#D5C4AE",
              }}
            >
              {isPublished ? "Vault Ledger" : "Open Escrow"}
            </Text>
            <ArrowRight size={16} color={isPublished ? "#FFBB39" : "#D5C4AE"} />
          </Pressable>
        ) : (
          <Pressable
            onPress={onPress}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              backgroundColor: "#231F1A",
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 8,
            }}
          >
            <Text
              style={{
                fontFamily: "Inter_600SemiBold",
                fontSize: 12,
                lineHeight: 16,
                color: "#FFBB39",
              }}
            >
              Resume Seal
            </Text>
            <PenLine size={16} color="#FFBB39" />
          </Pressable>
        )}
      </View>
    </Pressable>
  );
}

// ─── Stats Banner ────────────────────────────────────────────────────────────

function StatsBanner({ publishedCount }: { publishedCount: number }) {
  return (
    <View
      style={{
        borderRadius: 16,
        backgroundColor: "#1E1B16",
        padding: 16,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: "rgba(255,187,57,0.1)",
            alignItems: "center",
            justifyContent: "center",
            shadowColor: "#E0A01B",
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.2,
            shadowRadius: 14,
            elevation: 2,
          }}
        >
          <ShieldCheck size={22} color="#FFBB39" />
        </View>
        <View>
          <Text
            style={{
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 16,
              lineHeight: 22,
              color: "#E9E1D8",
              letterSpacing: -0.2,
            }}
          >
            4.8 GB secured
          </Text>
          <Text
            style={{
              fontFamily: "Inter_400Regular",
              fontSize: 10,
              lineHeight: 12,
              color: "#9D8F7A",
            }}
          >
            Across {publishedCount} immutable ledger anchors
          </Text>
        </View>
      </View>

      <Pressable
        style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          backgroundColor: "#231F1A",
          alignItems: "center",
          justifyContent: "center",
        }}
        accessibilityRole="button"
        accessibilityLabel="View stats"
      >
        <ExternalLink size={18} color="#D5C4AE" />
      </Pressable>
    </View>
  );
}

// ─── Filter pill ─────────────────────────────────────────────────────────────

type FilterKey = "all" | "published" | "draft" | "pending";

const FILTER_TABS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "published", label: "Published" },
  { key: "draft", label: "Drafts" },
  { key: "pending", label: "Protected" },
];

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function ProjectsScreen() {
  const router = useRouter();
  const {
    projects,
    counts,
    loading,
    error,
    refreshing,
    filterTab,
    searchQuery,
    setFilterTab,
    setSearchQuery,
    fetchProjects,
    refresh,
  } = useProjects();

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  function handlePress(id: string) {
    router.push(`/projects/${id}`);
  }

  function handleLongPress(project: Project) {
    if (project.status === "draft") {
      Alert.alert(
        "Delete Draft",
        "Are you sure you want to delete this draft?",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Delete", style: "destructive", onPress: () => {} },
        ],
      );
    }
  }

  const countForTab = (key: FilterKey) => {
    if (key === "all") return counts.all;
    if (key === "published") return counts.published;
    if (key === "draft") return counts.draft;
    return counts.pending;
  };

  const showBanner =
    !loading &&
    projects.length > 0 &&
    filterTab === "all" &&
    !searchQuery.trim();

  return (
    <Screen
      scroll
      onRefresh={refresh}
      padded={false}
      header={<ProjectHeaderBl />}
    >
      <SafeAreaView
        style={{ flex: 1, backgroundColor: "#16130E" }}
        edges={["top", "left", "right"]}
      >
        <StatusBar barStyle="light-content" backgroundColor="#16130E" />

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 100 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor="#FFBB39"
            />
          }
        >
          <View
            style={{
              paddingHorizontal: 20,
              paddingTop: 0,
              paddingBottom: 24,
              gap: 24,
            }}
          >
            {/* Top Action Header */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingTop: 8,
              }}
            >
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
              >
                <Text
                  style={{
                    fontFamily: "PlusJakartaSans_700Bold",
                    fontSize: 20,
                    lineHeight: 26,
                    color: "#E9E1D8",
                    letterSpacing: -0.4,
                  }}
                >
                  My Projects
                </Text>
                <View
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 999,
                    backgroundColor: "#2D2924",
                  }}
                >
                  <Text
                    style={{
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 12,
                      lineHeight: 16,
                      color: "#FFBB39",
                    }}
                  >
                    {counts.all} total
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() => router.push("/publish")}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 12,
                  backgroundColor: "#FFBB39",

                  shadowColor: "#E0A01B",
                  shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: 0.25,
                  shadowRadius: 16,
                  elevation: 4,
                }}
                accessibilityRole="button"
                accessibilityLabel="New Project"
              >
                <Plus size={18} color="#432C00" />
                <Text
                  style={{
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 12,
                    lineHeight: 16,
                    color: "#432C00",
                  }}
                >
                  New Project
                </Text>
              </Pressable>
            </View>

            {/* Search + Filter button */}
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
            >
              <View
                style={{
                  flex: 1,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  backgroundColor: "#1E1B16",
                  borderRadius: 12,
                  height: 44,
                  paddingHorizontal: 12,
                }}
              >
                <Search size={20} color="#9D8F7A" />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search by title, hash, tag..."
                  placeholderTextColor="#9D8F7A"
                  style={{
                    flex: 1,
                    color: "#E9E1D8",
                    fontFamily: "Inter_400Regular",
                    fontSize: 14,
                    lineHeight: 20,
                    height: 44,
                    paddingVertical: 0,
                  }}
                  returnKeyType="search"
                  accessibilityLabel="Search projects"
                />
                {searchQuery.length > 0 && (
                  <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
                    <X size={16} color="#9D8F7A" />
                  </Pressable>
                )}
              </View>

              <Pressable
                style={({ pressed }) => ({
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  backgroundColor: "#1E1B16",
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: pressed ? 0.8 : 1,
                  position: "relative",
                })}
                accessibilityRole="button"
                accessibilityLabel="Filter options"
              >
                <SlidersHorizontal size={20} color="#D5C4AE" />
                <View
                  style={{
                    position: "absolute",
                    top: 10,
                    right: 10,
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: "#FE581B",
                  }}
                />
              </Pressable>
            </View>

            {/* Filter Pill Bar */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
              style={{ marginHorizontal: -20 }}
            >
              <View style={{ width: 20 }} />
              {FILTER_TABS.map((tab) => {
                const isActive = filterTab === tab.key;
                const cnt = countForTab(tab.key);
                return (
                  <Pressable
                    key={tab.key}
                    onPress={() => setFilterTab(tab.key as any)}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 6,
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      borderRadius: 999,
                      backgroundColor: isActive ? "#FFBB39" : "#1E1B16",
                      shadowColor: isActive ? "#FEBA38" : "transparent",
                      shadowOffset: { width: 0, height: 0 },
                      shadowOpacity: isActive ? 0.28 : 0,
                      shadowRadius: 16,
                      elevation: isActive ? 4 : 0,
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isActive }}
                  >
                    <Text
                      style={{
                        fontFamily: "Inter_600SemiBold",
                        fontSize: 12,
                        lineHeight: 16,
                        color: isActive ? "#432C00" : "#D5C4AE",
                      }}
                    >
                      {tab.label}
                    </Text>
                    <View
                      style={{
                        backgroundColor: isActive
                          ? "rgba(67,44,0,0.15)"
                          : "#231F1A",
                        borderRadius: 999,
                        paddingHorizontal: 6,
                        paddingVertical: 1,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: "Inter_600SemiBold",
                          fontSize: 10,
                          lineHeight: 12,
                          color: isActive ? "#432C00" : "#9D8F7A",
                        }}
                      >
                        {cnt}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
              <View style={{ width: 20 }} />
            </ScrollView>

            {/* Error banner */}
            {error && (
              <View
                style={{
                  padding: 16,
                  backgroundColor: "rgba(255,180,171,0.1)",
                  borderRadius: 12,
                  gap: 8,
                }}
              >
                <Text
                  style={{
                    fontFamily: "Inter_400Regular",
                    fontSize: 14,
                    color: "#FFB4AB",
                  }}
                >
                  {error}
                </Text>
                <Pressable
                  onPress={fetchProjects}
                  style={{
                    alignSelf: "flex-start",
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    backgroundColor: "#FFB4AB",
                    borderRadius: 8,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 12,
                      color: "#690005",
                    }}
                  >
                    Retry
                  </Text>
                </Pressable>
              </View>
            )}

            {/* Project Cards */}
            {loading && !refreshing ? (
              <View style={{ gap: 16 }}>
                {[1, 2, 3].map((i) => (
                  <View
                    key={i}
                    style={{
                      backgroundColor: "#1E1B16",
                      borderRadius: 16,
                      padding: 16,
                      gap: 12,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                      }}
                    >
                      <View
                        style={{
                          width: 130,
                          height: 26,
                          borderRadius: 999,
                          backgroundColor: "#2D2924",
                        }}
                      />
                      <View
                        style={{
                          width: 80,
                          height: 16,
                          borderRadius: 4,
                          backgroundColor: "#2D2924",
                        }}
                      />
                    </View>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <View
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: 5,
                          backgroundColor: "#2D2924",
                        }}
                      />
                      <View
                        style={{
                          flex: 1,
                          height: 18,
                          borderRadius: 4,
                          backgroundColor: "#2D2924",
                        }}
                      />
                    </View>
                    <View
                      style={{
                        width: "100%",
                        height: 42,
                        borderRadius: 8,
                        backgroundColor: "#110E09",
                      }}
                    />
                    <View
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                      }}
                    >
                      <View
                        style={{
                          width: 100,
                          height: 16,
                          borderRadius: 4,
                          backgroundColor: "#2D2924",
                        }}
                      />
                      <View
                        style={{
                          width: 90,
                          height: 16,
                          borderRadius: 4,
                          backgroundColor: "#2D2924",
                        }}
                      />
                    </View>
                  </View>
                ))}
              </View>
            ) : projects.length === 0 ? (
              <View style={{ alignItems: "center", paddingVertical: 60 }}>
                <Text
                  style={{
                    fontFamily: "PlusJakartaSans_600SemiBold",
                    fontSize: 18,
                    color: "#E9E1D8",
                    textAlign: "center",
                  }}
                >
                  {searchQuery.trim() ? "No results found" : "No projects yet"}
                </Text>
                <Text
                  style={{
                    fontFamily: "Inter_400Regular",
                    fontSize: 14,
                    color: "#9D8F7A",
                    textAlign: "center",
                    marginTop: 8,
                  }}
                >
                  {searchQuery.trim()
                    ? `No projects match "${searchQuery}"`
                    : "Start by publishing your first idea or invention."}
                </Text>
                {searchQuery.trim() && (
                  <Pressable
                    onPress={() => setSearchQuery("")}
                    style={{
                      marginTop: 16,
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      borderRadius: 8,
                      backgroundColor: "#1E1B16",
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: "Inter_600SemiBold",
                        fontSize: 14,
                        color: "#FFBB39",
                      }}
                    >
                      Clear Search
                    </Text>
                  </Pressable>
                )}
              </View>
            ) : (
              <View style={{ gap: 16 }}>
                {projects
                  .filter((project): project is Project => Boolean(project && project.id))
                  .map((project) => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      onPress={() => handlePress(project.id)}
                      onLongPress={() => handleLongPress(project)}
                    />
                  ))}
              </View>
            )}

            {/* Stats Banner */}
            {/* {showBanner && <StatsBanner publishedCount={counts.published} />} */}
          </View>
        </ScrollView>
      </SafeAreaView>
    </Screen>
  );
}
