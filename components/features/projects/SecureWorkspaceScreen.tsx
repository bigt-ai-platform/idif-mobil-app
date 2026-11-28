import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  TouchableOpacity,
  Platform,
  KeyboardAvoidingView,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
import {
  ChevronLeft,
  CheckCircle2,
  Clock,
  CircleAlert,
} from "lucide-react-native";

import { chainService } from "@/services/chainService";
import { useAuthStore } from "@/store/authStore";
import { useIdifState } from "@/hooks/useIdifState";
import { isBackendLive } from '@/services/backend/config';
import { listGroupMessages, sendGroupMessage } from '@/services/chatService';
import { useToast } from "@/hooks";

interface TaskItem {
  id: string;
  title: string;
  description: string;
  status: "done" | "in-progress" | "open";
  assignee: string;
}

interface MessageItem {
  senderDid: string;
  senderName: string;
  senderRole: string;
  message: string;
  timestamp: string;
}

function formatTimer(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function SecureWorkspaceScreen(): React.JSX.Element {
  const router = useRouter();
  const toast = useToast();
  const params = useLocalSearchParams<{
    returnTo?: string;
    projectId?: string;
  }>();
  const activeDid = useAuthStore((s) => s.activeDid);
  const idifState = useIdifState();
  const scrollViewRef = useRef<ScrollView>(null);

  const ownedProject = idifState.projects.find(
    (project) =>
      project.ownerDid === activeDid ||
      idifState.members.some(
        (member) => member.groupId === project.groupId && member.did === activeDid,
      ),
  );
  const projectId = params.projectId || ownedProject?.groupId || ownedProject?.id;

  const [seconds, setSeconds] = useState(9858); // Initial ~02:44:18
  const [sessionActive, setSessionActive] = useState(true);
  const [noteInput, setNoteInput] = useState("");

  const [tasks, setTasks] = useState<TaskItem[]>([
    {
      id: "task-1",
      title: "Audit zero-knowledge circuit constraints",
      description: "Plonk prover verify suite passed with 0 delta errors",
      status: "done",
      assignee: "Elena Vance",
    },
    {
      id: "task-2",
      title: "Implement decentralized airspace handoff",
      description: "Routing sub-second peer-to-peer node claims",
      status: "in-progress",
      assignee: "Marcus Thorne",
    },
    {
      id: "task-3",
      title: "Draft Paris Convention schematic claims",
      description: "Prepare legal claims and notarized technical figures",
      status: "open",
      assignee: "Legal Counsel",
    },
  ]);

  const [messages, setMessages] = useState<MessageItem[]>([]);

  useEffect(() => {
    if (!isBackendLive || !projectId) return;
    let cancelled = false;
    listGroupMessages(projectId)
      .then((rows) => {
        if (cancelled) return;
        setMessages(rows.map((row) => ({
          senderDid: row.from,
          senderName: row.from.slice(0, 18),
          senderRole: 'Member',
          message: row.retracted ? 'Message retracted' : row.body || '[encrypted envelope]',
          timestamp: new Date(row.ts).toISOString(),
        })));
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, [projectId]);

  // Timer ticker
  useEffect(() => {
    if (!sessionActive) return;
    const interval = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [sessionActive]);

  const accrualAmount = ((seconds / 3600) * 110).toFixed(1);

  // Reliable navigation back to the source project
  const handleBack = () => {
    if (params.returnTo) {
      router.replace(params.returnTo as any);
    } else if (params.projectId) {
      router.replace(`/(tabs)/projects/${params.projectId}` as any);
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/projects");
    }
  };

  const handleClockOut = async () => {
    if (!projectId) {
      toast.show(
        "Open a project workspace before sealing a session.",
        "error",
      );
      return;
    }
    try {
      setSessionActive(false);
      await chainService.anchor(
        "worklog",
        {
          projectId,
          hours: Number((seconds / 3600).toFixed(2)),
          desc: "Air-gapped secure enclave session sealed & verified",
          periodStart: new Date(Date.now() - seconds * 1000).toISOString(),
          periodEnd: new Date().toISOString(),
          status: "submitted",
          memberDid: activeDid,
        },
        { from: activeDid, to: projectId },
      );
      toast.show(
        "Session sealed ✦ Worklog cryptographically anchored to the ledger",
        "success",
      );
    } catch (e) {
      toast.show(
        e instanceof Error ? e.message : "Unable to seal session — please try again",
        "error",
      );
    }
  };

  const handleSendNote = async () => {
    if (!noteInput.trim()) return;
    const text = noteInput.trim();
    setNoteInput("");
    try {
      if (isBackendLive && projectId) {
        await sendGroupMessage(projectId, text);
        const rows = await listGroupMessages(projectId);
        setMessages(rows.map((row) => ({
          senderDid: row.from,
          senderName: row.from.slice(0, 18),
          senderRole: 'Member',
          message: row.retracted ? 'Message retracted' : row.body || '[encrypted envelope]',
          timestamp: new Date(row.ts).toISOString(),
        })));
      } else {
        setMessages((prev) => [...prev, {
          senderDid: activeDid,
          senderName: "You",
          senderRole: "Collaborator",
          message: text,
          timestamp: new Date().toISOString(),
        }]);
      }
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 120);
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Could not send message', 'error');
      setNoteInput(text);
    }
  };

  const toggleTaskStatus = (taskId: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const nextStatus =
          t.status === "open"
            ? "in-progress"
            : t.status === "in-progress"
              ? "done"
              : "open";
        return { ...t, status: nextStatus };
      }),
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#14110C" }} edges={["top", "left", "right"]}>
      <StatusBar barStyle="light-content" backgroundColor="#14110C" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "padding"}
        keyboardVerticalOffset={0}
      >
      {/* Top Navigation Bar */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: 14,
          borderBottomWidth: 1,
          borderBottomColor: "#28231C",
        }}
      >
        <TouchableOpacity
          onPress={handleBack}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={{
            width: 38,
            height: 38,
            borderRadius: 12,
            backgroundColor: "#25211B",
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1,
            borderColor: "#35302A",
          }}
        >
          <ChevronLeft size={22} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={{ alignItems: "center", gap: 2 }}>
          <Text
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 16,
              color: "#FFFFFF",
            }}
          >
            Secure Workspace
          </Text>
          <Text
            style={{
              fontFamily: "Inter_400Regular",
              fontSize: 11,
              color: "#A39B8F",
            }}
          >
            Project Aether Enclave
          </Text>
        </View>

        <View
          style={{
            backgroundColor: sessionActive
              ? "rgba(61,190,122,0.12)"
              : "rgba(163,155,143,0.12)",
            paddingHorizontal: 9,
            paddingVertical: 4,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: sessionActive ? "rgba(61,190,122,0.3)" : "#35302A",
          }}
        >
          <Text
            style={{
              fontFamily: "Inter_600SemiBold",
              fontSize: 11,
              color: sessionActive ? "#3DBE7A" : "#A39B8F",
            }}
          >
            {sessionActive ? "Active" : "Sealed"}
          </Text>
        </View>
      </View>

      <ScrollView
        ref={scrollViewRef}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 18,
          paddingBottom: 24,
          gap: 20,
        }}
        style={{ flex: 1 }}
      >
        {/* Active Session & Live Accrual Card */}
        <View
          style={{
            backgroundColor: "#1E1B16",
            borderRadius: 20,
            padding: 18,
            borderWidth: 1,
            borderColor: "#35302A",
            gap: 16,
          }}
        >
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
                  color: "#FFFFFF",
                }}
              >
                Live Contribution Session
              </Text>
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 12,
                  color: "#A39B8F",
                }}
              >
                Hours cryptographically verifiable on ledger
              </Text>
            </View>

            <View
              style={{
                backgroundColor: "#25211B",
                borderWidth: 1,
                borderColor: "#35302A",
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 10,
              }}
            >
              <Text
                style={{
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 13,
                  color: "#E0A01B",
                }}
              >
                {formatTimer(seconds)}
              </Text>
            </View>
          </View>

          {/* Metrics Row */}
          <View
            style={{
              flexDirection: "row",
              backgroundColor: "#25211B",
              borderRadius: 14,
              paddingVertical: 14,
              paddingHorizontal: 12,
              borderWidth: 1,
              borderColor: "#35302A",
            }}
          >
            <View style={{ flex: 1, alignItems: "center", gap: 2 }}>
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 11,
                  color: "#A39B8F",
                }}
              >
                Accrued Value
              </Text>
              <Text
                style={{
                  fontFamily: "PlusJakartaSans_700Bold",
                  fontSize: 16,
                  color: "#E0A01B",
                }}
              >
                {accrualAmount} IDIF
              </Text>
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 10,
                  color: "#A39B8F",
                }}
              >
                ~${(Number(accrualAmount) * 3).toFixed(0)} USD
              </Text>
            </View>

            <View style={{ width: 1, backgroundColor: "#35302A" }} />

            <View style={{ flex: 1, alignItems: "center", gap: 2 }}>
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 11,
                  color: "#A39B8F",
                }}
              >
                Locked Rate
              </Text>
              <Text
                style={{
                  fontFamily: "PlusJakartaSans_700Bold",
                  fontSize: 16,
                  color: "#FFFFFF",
                }}
              >
                110 IDIF
              </Text>
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 10,
                  color: "#A39B8F",
                }}
              >
                Per verified hour
              </Text>
            </View>

            <View style={{ width: 1, backgroundColor: "#35302A" }} />

            <View style={{ flex: 1, alignItems: "center", gap: 2 }}>
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 11,
                  color: "#A39B8F",
                }}
              >
                Escrow Locked
              </Text>
              <Text
                style={{
                  fontFamily: "PlusJakartaSans_700Bold",
                  fontSize: 16,
                  color: "#3DBE7A",
                }}
              >
                4,500 IDIF
              </Text>
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 10,
                  color: "#3DBE7A",
                }}
              >
                Guaranteed
              </Text>
            </View>
          </View>

          {/* Primary Action Button */}
          <TouchableOpacity
            onPress={handleClockOut}
            disabled={!sessionActive}
            activeOpacity={0.8}
            style={{
              backgroundColor: sessionActive ? "#E0A01B" : "#35302A",
              paddingVertical: 14,
              borderRadius: 12,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text
              style={{
                fontFamily: "PlusJakartaSans_700Bold",
                fontSize: 14,
                color: sessionActive ? "#14110C" : "#A39B8F",
              }}
            >
              {sessionActive
                ? "End Session & Record Worklog"
                : "Session Sealed & Anchored"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Protected Technical Asset Viewer */}
        <View
          style={{
            backgroundColor: "#1E1B16",
            borderRadius: 20,
            padding: 18,
            borderWidth: 1,
            borderColor: "#35302A",
            gap: 14,
          }}
        >
          <View style={{ gap: 2 }}>
              <Text
                style={{
                  fontFamily: "PlusJakartaSans_600SemiBold",
                  fontSize: 15,
                  color: "#FFFFFF",
                }}
              >
                drone_mesh_protocol_v2.pdf
              </Text>
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 12,
                  color: "#A39B8F",
                }}
              >
                Air-gapped technical blueprint (28 pages · 2.4 MB)
              </Text>
            </View>

          {/* Viewer Preview Canvas */}
          <View
            style={{
              height: 120,
              borderRadius: 14,
              backgroundColor: "#14110C",
              borderWidth: 1,
              borderColor: "#2A251F",
              alignItems: "center",
              justifyContent: "center",
              padding: 16,
              position: "relative",
              overflow: "hidden",
            }}
          >
            {/* Watermark */}
            <Text
              style={{
                position: "absolute",
                fontFamily: "Inter_600SemiBold",
                fontSize: 10,
                color: "rgba(224,160,27,0.1)",
                letterSpacing: 2,
                transform: [{ rotate: "-8deg" }],
              }}
            >
              IDIF ENCLAVE · ATTESTED SESSION ONLY · DO NOT EXPORT
            </Text>

            {/* View Only Badge - top-right corner of canvas */}
            <View
              style={{
                position: "absolute",
                top: 8,
                right: 8,
                backgroundColor: "rgba(224,160,27,0.15)",
                borderWidth: 1,
                borderColor: "rgba(224,160,27,0.35)",
                paddingHorizontal: 7,
                paddingVertical: 3,
                borderRadius: 6,
              }}
            >
              <Text
                style={{
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 9,
                  color: "#E0A01B",
                  letterSpacing: 0.4,
                }}
              >
                VIEW ONLY
              </Text>
            </View>

            <Text
              style={{
                fontFamily: "Inter_500Medium",
                fontSize: 13,
                color: "#FFFFFF",
              }}
            >
              Cryptographic Mesh Specification v2.4
            </Text>
            <Text
              style={{
                fontFamily: "Inter_400Regular",
                fontSize: 11,
                color: "#A39B8F",
                marginTop: 4,
              }}
            >
              Zero-knowledge circuit schematic watermarked for session{" "}
              {activeDid.slice(0, 14)}…
            </Text>
          </View>

          <TouchableOpacity
            onPress={() =>
              toast.show("Air-gapped full viewer loaded in enclave", "info")
            }
            activeOpacity={0.75}
            style={{
              alignSelf: "flex-start",
              paddingVertical: 6,
              paddingHorizontal: 10,
              borderRadius: 8,
              backgroundColor: "#25211B",
              borderWidth: 1,
              borderColor: "#35302A",
            }}
          >
            <Text
              style={{
                fontFamily: "Inter_600SemiBold",
                fontSize: 12,
                color: "#E0A01B",
              }}
            >
              Open Full Enclave Viewer →
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tasks & Deliverables Section */}
        <View style={{ gap: 12 }}>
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
                color: "#A39B8F",
                textTransform: "uppercase",
                letterSpacing: 1.2,
              }}
            >
              Session Deliverables ({tasks.length})
            </Text>
            <Text
              style={{
                fontFamily: "Inter_400Regular",
                fontSize: 11,
                color: "#A39B8F",
              }}
            >
              Tap status to update
            </Text>
          </View>

          <View style={{ gap: 8 }}>
            {tasks.map((task) => {
              const isDone = task.status === "done";
              const isInProgress = task.status === "in-progress";
              return (
                <Pressable
                  key={task.id}
                  onPress={() => toggleTaskStatus(task.id)}
                  style={({ pressed }) => ({
                    backgroundColor: pressed ? "#2A251F" : "#1E1B16",
                    borderRadius: 14,
                    padding: 14,
                    borderWidth: 1,
                    borderColor: "#35302A",
                    flexDirection: "row",
                    alignItems: "flex-start",
                    gap: 12,
                  })}
                >
                  <View style={{ paddingTop: 2 }}>
                    {isDone ? (
                      <CheckCircle2 size={18} color="#3DBE7A" />
                    ) : isInProgress ? (
                      <Clock size={18} color="#E0A01B" />
                    ) : (
                      <CircleAlert size={18} color="#A39B8F" />
                    )}
                  </View>

                  <View style={{ flex: 1, gap: 3 }}>
                    <Text
                      style={{
                        fontFamily: "PlusJakartaSans_600SemiBold",
                        fontSize: 14,
                        color: isDone ? "#A39B8F" : "#FFFFFF",
                        textDecorationLine: isDone ? "line-through" : "none",
                      }}
                    >
                      {task.title}
                    </Text>
                    <Text
                      style={{
                        fontFamily: "Inter_400Regular",
                        fontSize: 12,
                        color: "#A39B8F",
                      }}
                    >
                      {task.description}
                    </Text>
                    <Text
                      style={{
                        fontFamily: "Inter_500Medium",
                        fontSize: 11,
                        color: "#D5C4AE",
                        marginTop: 2,
                      }}
                    >
                      Assigned to {task.assignee}
                    </Text>
                  </View>

                  <View
                    style={{
                      paddingHorizontal: 7,
                      paddingVertical: 3,
                      borderRadius: 6,
                      backgroundColor: isDone
                        ? "rgba(61,190,122,0.12)"
                        : isInProgress
                          ? "rgba(224,160,27,0.12)"
                          : "#25211B",
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: "Inter_600SemiBold",
                        fontSize: 10,
                        color: isDone
                          ? "#3DBE7A"
                          : isInProgress
                            ? "#E0A01B"
                            : "#A39B8F",
                        textTransform: "capitalize",
                      }}
                    >
                      {task.status.replace("-", " ")}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Verified Discussion Stream */}
        <View style={{ gap: 12 }}>
          <Text
            style={{
              fontFamily: "Inter_700Bold",
              fontSize: 13,
              color: "#A39B8F",
              textTransform: "uppercase",
              letterSpacing: 1.2,
            }}
          >
            Verified Session Notes ({messages.length})
          </Text>

          <View style={{ gap: 10 }}>
            {messages.map((m, idx) => {
              const isSelf = m.senderDid === activeDid;
              return (
                <View
                  key={idx}
                  style={{
                    backgroundColor: isSelf ? "#25211B" : "#1E1B16",
                    borderRadius: 14,
                    padding: 14,
                    borderWidth: 1,
                    borderColor: isSelf ? "rgba(224,160,27,0.3)" : "#35302A",
                    gap: 6,
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: "PlusJakartaSans_600SemiBold",
                          fontSize: 13,
                          color: "#FFFFFF",
                        }}
                      >
                        {m.senderName}
                      </Text>
                      <View
                        style={{
                          backgroundColor: "#2A251F",
                          paddingHorizontal: 6,
                          paddingVertical: 1.5,
                          borderRadius: 4,
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: "Inter_500Medium",
                            fontSize: 10,
                            color: "#D5C4AE",
                          }}
                        >
                          {m.senderRole}
                        </Text>
                      </View>
                    </View>
                    <Text
                      style={{
                        fontFamily: "Inter_400Regular",
                        fontSize: 11,
                        color: "#A39B8F",
                      }}
                    >
                      {new Date(m.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </Text>
                  </View>

                  <Text
                    style={{
                      fontFamily: "Inter_400Regular",
                      fontSize: 13,
                      color: "#D5C4AE",
                      lineHeight: 19,
                    }}
                  >
                    {m.message}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Docked Add Note Input Bar - Stays on top of keyboard */}
      <View
        style={{
          backgroundColor: "#1E1B16",
          borderTopWidth: 1,
          borderTopColor: "#35302A",
          paddingHorizontal: 16,
          paddingTop: 10,
          paddingBottom: Platform.OS === "ios" ? 24 : 12,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: "#25211B",
            borderRadius: 12,
            borderWidth: 1,
            borderColor: "#35302A",
            paddingHorizontal: 12,
          }}
        >
          <TextInput
            value={noteInput}
            onChangeText={setNoteInput}
            onSubmitEditing={handleSendNote}
            onFocus={() => {
              setTimeout(() => {
                scrollViewRef.current?.scrollToEnd({ animated: true });
              }, 150);
            }}
            placeholder="Add a verified session note..."
            placeholderTextColor="#A39B8F"
            style={{
              flex: 1,
              paddingVertical: 12,
              fontSize: 13,
              fontFamily: "Inter_400Regular",
              color: "#FFFFFF",
            }}
          />
          <TouchableOpacity
            onPress={handleSendNote}
            style={{
              backgroundColor: noteInput.trim() ? "#E0A01B" : "#35302A",
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 8,
            }}
          >
            <Text
              style={{
                fontFamily: "Inter_600SemiBold",
                fontSize: 12,
                color: noteInput.trim() ? "#14110C" : "#A39B8F",
              }}
            >
              Post
            </Text>
          </TouchableOpacity>
        </View>
      </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
