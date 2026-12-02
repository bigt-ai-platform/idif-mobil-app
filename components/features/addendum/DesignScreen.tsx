import { T } from '@/components/ui/T';
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import {
  ChevronLeft,
  Check,
  Search,
} from "lucide-react-native";
import * as Clipboard from "expo-clipboard";
import { useRouter, useLocalSearchParams } from "expo-router";

import {
  StatusBadge,
  Button,
  ChainStatusBadge,
} from "@/components/ui";
import { useLedgerStore } from "@/store/ledgerStore";
import { chainService } from "@/services/chainService";
import { taskService, type BoardTask } from "@/services/taskService";
import { getRecordStatus } from "@/services/backend/api";
import { isBackendLive } from "@/services/backend/config";
import { settlementService } from "@/services/settlementService";
import { useAuthStore } from "@/store/authStore";
import { useIdifState } from "@/hooks/useIdifState";
import { useToast } from "@/hooks";
import { PERSON_DIRECTORY } from "@/utils/search";

// Core theme palette matching tailwind.config.js
const colors = {
  background: "#14110C",
  surface: "#25211B",
  surfaceVariant: "#2A251F",
  border: "#35302A",
  primary: "#E0A01B",
  primaryPressed: "#B97F0F",
  text: "#FFFFFF",
  muted: "#A39B8F",
  onSurfaceVariant: "#D5C4AE",
  success: "#3DBE7A",
  danger: "#E0414B",
};

export type ScreenKind = "people" | "projects" | "tasks" | "worklog";

/* -------------------------------------------------------------------------- */
/*                                Header Bar                                  */
/* -------------------------------------------------------------------------- */
export function Header({
  title,
  subtitle,
  onBack,
  rightElement,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightElement?: React.ReactNode;
}) {
  const router = useRouter();
  const params = useLocalSearchParams<{
    returnTo?: string;
    projectId?: string;
  }>();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (params.returnTo) {
      router.replace(params.returnTo as never);
    } else if (params.projectId) {
      router.replace(`/(tabs)/projects/${params.projectId}` as never);
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/projects" as never);
    }
  };

  return (
    <View style={{ marginBottom: 20 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <TouchableOpacity
          accessibilityLabel="Go back"
          onPress={handleBack}
          activeOpacity={0.7}
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ChevronLeft size={20} color={colors.primary} />
        </TouchableOpacity>

        {rightElement ? <View>{rightElement}</View> : null}
      </View>

      <View style={{ marginTop: 12 }}>
        <Text
          style={{
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 24,
            lineHeight: 32,
            color: colors.text,
            letterSpacing: -0.3,
          }}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={{
              fontFamily: "Inter_400Regular",
              fontSize: 14,
              lineHeight: 20,
              color: colors.muted,
              marginTop: 4,
            }}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                             Worklog Screen                                 */
/* -------------------------------------------------------------------------- */
export function WorklogScreen() {
  const [description, setDescription] = useState("");
  const [hours, setHours] = useState("");
  const [projectId, setProjectId] = useState("");
  const [payoutAmount, setPayoutAmount] = useState("");
  const [txRef, setTxRef] = useState("");
  const [verification, setVerification] = useState<
    "Not checked" | "Verified" | "Not found"
  >("Not checked");
  const [busy, setBusy] = useState(false);

  const router = useRouter();
  const toast = useToast();
  const activeDid = useAuthStore((s) => s.activeDid);
  const walletLocked = useAuthStore((s) => s.walletLocked);
  const ledgerState = useIdifState();
  const worklogs = ledgerState.worklogs.filter(
    (entry) => entry.from === activeDid,
  );
  const projects = ledgerState.projects.filter(
    (project) =>
      project.ownerDid === activeDid ||
      ledgerState.members.some(
        (member) => member.groupId === project.groupId && member.did === activeDid,
      ),
  );
  const selectedProject =
    projects.find((project) => project.id === projectId) ?? projects[0];

  async function submitWorklog() {
    if (!description.trim() || Number(hours) <= 0) {
      toast.show("Please enter a description and positive hours.", "error");
      return;
    }
    if (!selectedProject) {
      toast.show("Create or join a project before logging work.", "error");
      return;
    }
    if (walletLocked) {
      router.push("/wallet-locked?returnTo=worklog" as never);
      return;
    }
    setBusy(true);
    try {
      const now = new Date();
      const periodStart = new Date(now.getFullYear(), now.getMonth(), 1)
        .toISOString()
        .slice(0, 10);
      await chainService.anchor(
        "worklog",
        {
          projectId: selectedProject.groupId || selectedProject.id,
          hours: Number(hours),
          desc: description.trim(),
          periodStart,
          periodEnd: now.toISOString().slice(0, 10),
          status: "submitted",
          memberDid: activeDid,
        },
        { from: activeDid, to: selectedProject.groupId || selectedProject.id },
      );
      toast.show("Worklog appended to ledger.", "success");
      setDescription("");
      setHours("");
    } catch (error) {
      toast.show(
        error instanceof Error ? error.message : "Failed to record worklog",
        "error",
      );
    } finally {
      setBusy(false);
    }
  }

  async function verifyPayout() {
    if (!txRef.trim()) {
      toast.show("Please enter transaction reference to verify.", "error");
      return;
    }
    if (!selectedProject) {
      toast.show("Select a project before verifying a payout.", "error");
      return;
    }
    const amount = Number(payoutAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.show("Enter a positive payout amount.", "error");
      return;
    }
    try {
      const result = await settlementService.verify({
        txRef: txRef.trim(),
        toAddress: activeDid,
        token: "BIG",
        amount,
        memo: `${selectedProject.title} worklog payout`,
      });
      const status = result.settled ? "Verified" : "Not found";
      setVerification(status);
      toast.show(
        result.settled
          ? "Payout settlement verified on chain."
          : "Transaction reference not found yet.",
        result.settled ? "success" : "error",
      );
    } catch {
      setVerification("Not found");
      toast.show("Unable to verify payout reference.", "error");
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 64,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Header
          title="Worklog & Payouts"
          subtitle="Cryptographically record work and verify wallet-to-wallet transfers."
        />

        {/* Log contribution card */}
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 16,
            gap: 14,
            marginBottom: 16,
          }}
        >
          <Text
            style={{
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 16,
              color: colors.text,
            }}
          ><T k="auto.edb251a0a2">{"Log New Contribution"}</T></Text>

          <View>
            <Text
              style={{
                fontFamily: "Inter_500Medium",
                fontSize: 13,
                color: colors.muted,
                marginBottom: 6,
              }}
            ><T k="auto.f6f4da8d93">{"Project"}</T></Text>
            {projects.length ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {projects.map((project) => {
                  const active = selectedProject?.id === project.id;
                  return (
                    <Pressable
                      key={project.id}
                      testID={`worklog-project-${project.id}`}
                      onPress={() => setProjectId(project.id)}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 999,
                        borderWidth: 1,
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active ? `${colors.primary}22` : colors.background,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: "Inter_600SemiBold",
                          fontSize: 12,
                          color: active ? colors.primary : colors.muted,
                        }}
                      >
                        {project.title}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : (
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 13,
                  color: colors.muted,
                }}
              ><T k="auto.86f5434f46">{"No projects yet. Create or join a project to log work."}</T></Text>
            )}
          </View>

          <View>
            <Text
              style={{
                fontFamily: "Inter_500Medium",
                fontSize: 13,
                color: colors.muted,
                marginBottom: 6,
              }}
            ><T k="auto.5c5e4267fd">{"Description of Work"}</T></Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="What task or component did you complete?"
              placeholderTextColor={colors.muted}
              multiline
              numberOfLines={3}
              style={{
                minHeight: 80,
                borderRadius: 12,
                backgroundColor: colors.background,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 12,
                fontFamily: "Inter_400Regular",
                fontSize: 14,
                color: colors.text,
                textAlignVertical: "top",
              }}
            />
          </View>

          <View>
            <Text
              style={{
                fontFamily: "Inter_500Medium",
                fontSize: 13,
                color: colors.muted,
                marginBottom: 6,
              }}
            ><T k="auto.5129e3147e">{"Hours Worked"}</T></Text>
            <TextInput
              value={hours}
              onChangeText={setHours}
              keyboardType="decimal-pad"
              placeholder="e.g. 4.5"
              placeholderTextColor={colors.muted}
              style={{
                height: 48,
                borderRadius: 12,
                backgroundColor: colors.background,
                borderWidth: 1,
                borderColor: colors.border,
                paddingHorizontal: 14,
                fontFamily: "Inter_500Medium",
                fontSize: 15,
                color: colors.text,
              }}
            />
          </View>

          <Button
            label={busy ? "Submitting to ledger…" : "Sign & Submit Worklog"}
            disabled={busy}
            onPress={() => {
              void submitWorklog();
            }}
          />
        </View>

        {/* Ledger worklogs history */}
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 16,
            gap: 12,
            marginBottom: 16,
          }}
        >
          <Text
            style={{
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 16,
              color: colors.text,
            }}
          ><T k="auto.f61d029bbf">{"Recent Worklogs"}</T></Text>
          {worklogs.length ? (
            worklogs.map((entry) => (
              <View
                key={entry.txid}
                style={{
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: colors.background,
                  borderWidth: 1,
                  borderColor: colors.border,
                  gap: 4,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Text
                    style={{
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 14,
                      color: colors.text,
                      flex: 1,
                    }}
                  >
                    {entry.payload.desc}
                  </Text>
                  <StatusBadge
                    status={
                      entry.payload.status === "settled"
                        ? "protected"
                        : "pending"
                    }
                    label={`${entry.payload.hours}h · ${entry.payload.status}`}
                  />
                </View>
                <Text
                  style={{
                    fontFamily: "Inter_400Regular",
                    fontSize: 11,
                    color: colors.muted,
                  }}
                >
                  Tx: {entry.txid.slice(0, 14)}…{entry.txid.slice(-6)}
                </Text>
              </View>
            ))
          ) : (
            <Text
              style={{
                fontFamily: "Inter_400Regular",
                fontSize: 13,
                color: colors.muted,
              }}
            ><T k="auto.25d36098fb">{"No worklogs recorded for active identity."}</T></Text>
          )}
        </View>

        {/* Payout verification card */}
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 16,
            gap: 14,
          }}
        >
          <Text
            style={{
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 16,
              color: colors.text,
            }}
          ><T k="auto.e7f570773b">{"Verify Payout Receipt"}</T></Text>
          <TextInput
            value={txRef}
            onChangeText={setTxRef}
            placeholder="Enter payment reference (txRef)"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            autoCorrect={false}
            style={{
              height: 48,
              borderRadius: 12,
              backgroundColor: colors.background,
              borderWidth: 1,
              borderColor: colors.border,
              paddingHorizontal: 14,
              fontFamily: "Inter_500Medium",
              fontSize: 15,
              color: colors.text,
            }}
          />
          <View>
            <Text
              style={{
                fontFamily: "Inter_500Medium",
                fontSize: 13,
                color: colors.muted,
                marginBottom: 6,
              }}
            ><T k="auto.87ddc25d56">{"Payout Amount (BIG)"}</T></Text>
            <TextInput
              value={payoutAmount}
              onChangeText={setPayoutAmount}
              keyboardType="decimal-pad"
              placeholder="390"
              placeholderTextColor={colors.muted}
              testID="payout-amount-input"
              style={{
                height: 48,
                borderRadius: 12,
                backgroundColor: colors.background,
                borderWidth: 1,
                borderColor: colors.border,
                paddingHorizontal: 14,
                fontFamily: "Inter_500Medium",
                fontSize: 15,
                color: colors.text,
              }}
            />
          </View>
          <Button
            label="Verify on chain"
            variant="secondary"
            onPress={() => {
              void verifyPayout();
            }}
          />

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingTop: 8,
              borderTopWidth: 1,
              borderTopColor: colors.border,
            }}
          >
            <Text
              style={{
                fontFamily: "Inter_400Regular",
                fontSize: 13,
                color: colors.muted,
              }}
            ><T k="auto.042dc08bcd">{"Settlement Status"}</T></Text>
            <StatusBadge
              status={verification === "Verified" ? "protected" : "pending"}
              label={verification}
            />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Search Screen                                 */
/* -------------------------------------------------------------------------- */
export function PeopleScreen() {
  const [filter, setFilter] = useState("");
  const router = useRouter();
  const state = useIdifState();

  const directory = isBackendLive
    ? Array.from(
        new Map(
          [
            ...state.members.map((member) => ({
              did: member.did,
              role: member.role,
            })),
            ...state.projects.map((project) => ({
              did: project.ownerDid,
              role: "Owner",
            })),
          ]
            .filter((entry) => entry.did)
            .map((entry) => [entry.did, entry]),
        ).values(),
      ).map((person) => ({
        name: `IDIF member ${person.did.slice(-6)}`,
        role: person.role,
        did: person.did,
        specialty: "",
        verified: false,
      }))
    : PERSON_DIRECTORY.map((person) => ({
        name: person.name,
        role: person.role,
        did: person.did,
        specialty: person.skills.join(", "),
        verified: true,
      }));

  const filtered = directory.filter(
    (p) =>
      p.name.toLowerCase().includes(filter.toLowerCase()) ||
      p.specialty.toLowerCase().includes(filter.toLowerCase()),
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 64,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Header
          title="Peer Directory"
          subtitle="Discover verified collaborators with signed cryptographic credentials."
        />

        {isBackendLive ? (
          <Text
            style={{
              marginBottom: 12,
              fontFamily: "Inter_400Regular",
              fontSize: 11,
              lineHeight: 16,
              color: colors.muted,
            }}
          ><T k="auto.519081a34a">{"This directory lists people in your shared workspaces. Open a profile from the feed or search to see a public account."}</T></Text>
        ) : null}

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            paddingHorizontal: 14,
            height: 48,
            borderRadius: 12,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            marginBottom: 16,
          }}
        >
          <Search size={18} color={colors.muted} />
          <TextInput
            value={filter}
            onChangeText={setFilter}
            placeholder="Search by name, role or specialty"
            placeholderTextColor={colors.muted}
            style={{
              flex: 1,
              fontFamily: "Inter_500Medium",
              fontSize: 15,
              color: colors.text,
            }}
          />
        </View>

        <View style={{ gap: 10 }}>
          {filtered.map((person) => (
            <View
              key={person.did}
              style={{
                backgroundColor: colors.surface,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 16,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View style={{ flex: 1, paddingRight: 12 }}>
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                >
                  <Text
                    style={{
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 15,
                      color: colors.text,
                    }}
                  >
                    {person.name}
                  </Text>
                  <StatusBadge
                    status="protected"
                    label={person.verified ? "Verified" : "On ledger"}
                  />
                </View>
                <Text
                  style={{
                    fontFamily: "Inter_400Regular",
                    fontSize: 13,
                    color: colors.primary,
                    marginTop: 2,
                  }}
                >
                  {person.specialty
                    ? `${person.role} · ${person.specialty}`
                    : person.role}
                </Text>
                <Text
                  style={{
                    fontFamily: "Inter_400Regular",
                    fontSize: 11,
                    color: colors.muted,
                    marginTop: 4,
                  }}
                >
                  {person.did}
                </Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => {
                  router.push(`/people/${encodeURIComponent(person.did)}` as never);
                }}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 10,
                  backgroundColor: colors.surfaceVariant,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text
                  style={{
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 12,
                    color: colors.primary,
                  }}
                ><T k="feed.viewProfile">{"View profile"}</T></Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Projects Screen                              */
/* -------------------------------------------------------------------------- */
export function ProjectsScreen() {
  const router = useRouter();
  const state = useIdifState();

  const projects = state.projects
    .filter((project) => project.visibility !== "private")
    .map((project) => ({
      id: project.id,
      title: project.title,
      stage: project.stage,
      collaborators: state.members.filter(
        (member) => member.groupId === project.groupId,
      ).length,
    }));

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 64,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Header
          title="Open Projects"
          subtitle="Discover protected collaborative workspaces seeking contributors."
        />

        <View style={{ gap: 12 }}>
          {projects.length === 0 ? (
            <Text
              style={{
                fontFamily: "Inter_400Regular",
                fontSize: 13,
                lineHeight: 20,
                color: colors.muted,
              }}
            ><T k="auto.9d383d6682">{"No open projects yet. Projects you can discover will appear here."}</T></Text>
          ) : null}
          {projects.map((proj) => (
            <TouchableOpacity
              key={proj.id}
              activeOpacity={0.7}
              onPress={() => {
                router.push(`/(tabs)/projects/${proj.id}` as never);
              }}
              style={{
                backgroundColor: colors.surface,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 16,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                }}
              >
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text
                    style={{
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 15,
                      color: colors.text,
                    }}
                  >
                    {proj.title}
                  </Text>
                  <Text
                    style={{
                      fontFamily: "Inter_400Regular",
                      fontSize: 13,
                      color: colors.muted,
                      marginTop: 4,
                    }}
                  >
                    {proj.collaborators} contributors
                  </Text>
                </View>
                <StatusBadge status="protected" label={proj.stage} />
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Tasks Screen                                */
/* -------------------------------------------------------------------------- */
export function TasksScreen() {
  const state = useIdifState();
  const activeDid = useAuthStore((s) => s.activeDid);
  const toast = useToast();
  const [board, setBoard] = useState<BoardTask[]>([]);
  const [title, setTitle] = useState("");
  const [spec, setSpec] = useState("");
  const [busy, setBusy] = useState(false);

  const refreshBoard = async () => {
    if (!isBackendLive) return;
    setBoard(await taskService.list(activeDid));
  };

  useEffect(() => {
    if (!isBackendLive) return;
    let cancelled = false;
    taskService
      .list(activeDid)
      .then((rows) => {
        if (!cancelled) setBoard(rows);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [activeDid]);

  const rows = isBackendLive
    ? board.map((task) => ({
        id: task.id,
        title: task.title,
        detail:
          task.spec?.trim() ||
          taskService.projectIdOf(task) ||
          "dai board task",
        status:
          task.status === "done"
            ? ("protected" as const)
            : ("pending" as const),
        label: String(task.status),
        done: task.status === "done",
      }))
    : state.tasks.map((record) => {
        const payload = record.payload;
        return {
          id: payload.taskId,
          title: payload.title,
          detail: payload.description || payload.projectId || "Task",
          status:
            payload.status === "done"
              ? ("protected" as const)
              : ("pending" as const),
          label: String(payload.status),
          done: payload.status === "done",
        };
      });

  async function createTask() {
    if (!title.trim() || busy) return;
    setBusy(true);
    try {
      const project = state.projects.find(
        (entry) => entry.ownerDid === activeDid,
      );
      await taskService.create({
        title,
        spec,
        projectId: project?.id,
      });
      setTitle("");
      setSpec("");
      await refreshBoard();
      toast.show("Task anchored to the ledger.", "success");
    } catch (error) {
      toast.show(
        error instanceof Error && error.message === "WALLET_LOCKED"
          ? "Unlock your wallet to create a task."
          : "Could not create the task.",
        "error",
      );
    } finally {
      setBusy(false);
    }
  }

  async function markDone(taskId: string) {
    try {
      await taskService.setStatus(taskId, "done");
      await refreshBoard();
      toast.show("Task marked done.", "success");
    } catch (error) {
      toast.show(
        error instanceof Error && error.message === "WALLET_LOCKED"
          ? "Unlock your wallet to update the task."
          : "Could not update the task.",
        "error",
      );
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 64,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Header
          title="Verifiable Tasks"
          subtitle="dai board tasks anchored as signed social.dai-task records."
        />

        <View
          style={{
            marginTop: 8,
            marginBottom: 14,
            padding: 14,
            borderRadius: 14,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            gap: 8,
          }}
        >
          <Text
            style={{
              fontFamily: "Inter_600SemiBold",
              fontSize: 13,
              color: colors.text,
            }}
          ><T k="auto.17b2b838c5">{"New task"}</T></Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Task title"
            placeholderTextColor={colors.muted}
            testID="task-title-input"
            style={{
              borderRadius: 10,
              borderWidth: 1,
              borderColor: colors.border,
              paddingHorizontal: 12,
              paddingVertical: 9,
              color: colors.text,
              fontFamily: "Inter_400Regular",
              fontSize: 14,
            }}
          />
          <TextInput
            value={spec}
            onChangeText={setSpec}
            placeholder="Specification / acceptance criteria"
            placeholderTextColor={colors.muted}
            multiline
            testID="task-spec-input"
            style={{
              minHeight: 64,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: colors.border,
              paddingHorizontal: 12,
              paddingVertical: 9,
              color: colors.text,
              fontFamily: "Inter_400Regular",
              fontSize: 13,
            }}
          />
          <TouchableOpacity
            onPress={() => void createTask()}
            disabled={busy || !title.trim()}
            testID="task-create-btn"
            style={{
              alignSelf: "flex-start",
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 10,
              backgroundColor:
                title.trim() && !busy ? colors.primary : colors.surfaceVariant,
            }}
          >
            <Text
              style={{
                fontFamily: "Inter_600SemiBold",
                fontSize: 12,
                color: colors.background,
              }}
            >
              {busy ? "Anchoring…" : "Anchor task"}
            </Text>
          </TouchableOpacity>
        </View>

        {rows.length === 0 ? (
          <View
            style={{
              padding: 18,
              borderRadius: 14,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <Text
              style={{
                fontFamily: "Inter_600SemiBold",
                fontSize: 14,
                color: colors.text,
              }}
            ><T k="auto.29a7325a8b">{"No tasks anchored yet"}</T></Text>
            <Text
              style={{
                marginTop: 4,
                fontFamily: "Inter_400Regular",
                fontSize: 12,
                lineHeight: 18,
                color: colors.muted,
              }}
            ><T k="auto.3080cc4082">{"Create the first task above; it is signed by your wallet key."}</T></Text>
          </View>
        ) : null}

        <View style={{ gap: 10 }}>
          {rows.map((task) => (
            <View
              key={task.id}
              style={{
                backgroundColor: colors.surface,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 16,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 14,
                    color: colors.text,
                  }}
                >
                  {task.title}
                </Text>
                <Text
                  style={{
                    fontFamily: "Inter_400Regular",
                    fontSize: 12,
                    color: colors.muted,
                    marginTop: 4,
                  }}
                  numberOfLines={2}
                >
                  {task.detail}
                </Text>
              </View>
              <View style={{ alignItems: "flex-end", gap: 6 }}>
                <StatusBadge status={task.status} label={task.label} />
                {!task.done ? (
                  <TouchableOpacity
                    onPress={() => void markDone(task.id)}
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: "Inter_600SemiBold",
                        fontSize: 10,
                        color: colors.primary,
                      }}
                    ><T k="auto.0911cce79b">{"Mark done"}</T></Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* -------------------------------------------------------------------------- */
/*                            Main DesignScreen Router                        */
/* -------------------------------------------------------------------------- */
export function DesignScreen({ kind }: { kind: ScreenKind }) {
  if (kind === "worklog") return <WorklogScreen />;
  if (kind === "people") return <PeopleScreen />;
  if (kind === "projects") return <ProjectsScreen />;
  if (kind === "tasks") return <TasksScreen />;

  return <ProjectsScreen />;
}

/* -------------------------------------------------------------------------- */
/*                               ProtectionCard                               */
/* -------------------------------------------------------------------------- */
export function ProtectionCard() {
  const [contact, setContact] = useState("");
  const [expanded, setExpanded] = useState(false);
  const toast = useToast();

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 16,
        gap: 12,
      }}
    >
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => setExpanded(!expanded)}
      >
        <Text
          style={{
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 15,
            color: colors.text,
          }}
        ><T k="auto.8621848350">{"Request Legal Filing via Certified Partner (Optional)"}</T></Text>
        <Text
          style={{
            fontFamily: "Inter_400Regular",
            fontSize: 13,
            color: colors.muted,
            marginTop: 4,
            lineHeight: 18,
          }}
        ><T k="auto.6ae272090f">{"Prepare provisional patent, trademark, copyright, trade secret or industrial design filing with accredited counsel."}</T></Text>
      </TouchableOpacity>

      {expanded ? (
        <View style={{ gap: 10, marginTop: 4 }}>
          <TextInput
            value={contact}
            onChangeText={setContact}
            placeholder="Email address for legal correspondence"
            placeholderTextColor={colors.muted}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            style={{
              height: 48,
              borderRadius: 12,
              backgroundColor: colors.background,
              borderWidth: 1,
              borderColor: colors.border,
              paddingHorizontal: 14,
              fontFamily: "Inter_500Medium",
              fontSize: 15,
              color: colors.text,
            }}
          />
          <Button
            label="Submit interest form"
            variant="secondary"
            onPress={() => {
              if (!contact.trim() || !contact.includes("@")) {
                toast.show("Please enter a valid email address.", "error");
                return;
              }
              toast.show(
                "Interest form submitted. Certified legal partner will contact you.",
                "success",
              );
              setContact("");
              setExpanded(false);
            }}
          />
        </View>
      ) : null}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                         CertificateDetailsScreen                           */
/* -------------------------------------------------------------------------- */
type DetailRow = { label: string; value: string; copy?: string };

function shortHash(value: string, head = 10, tail = 8) {
  if (value.length <= head + tail + 1) return value;
  return `${value.slice(0, head)}…${value.slice(-tail)}`;
}

export function CertificateDetailsScreen({
  ipId: requestedIpId,
  txid: requestedTxid,
}: { ipId?: string; txid?: string } = {}) {
  const router = useRouter();
  const toast = useToast();
  const records = useLedgerStore((s) => s.records);
  // Prefer the exact anchor the caller came from. Falling back to "latest"
  // keeps the guide's unparameterised link working, but publish success always
  // passes the ipId/txid it just created.
  const registrations = records.filter((item) => item.type === "ip-register");
  const byTxid = requestedTxid
    ? registrations.find((item) => item.txid === requestedTxid) ?? null
    : null;
  const byIpId = requestedIpId
    ? [...registrations]
        .filter(
          (item) => (item.payload as { ipId?: string }).ipId === requestedIpId,
        )
        .sort((a, b) => Date.parse(b.ts) - Date.parse(a.ts))[0] ?? null
    : null;
  const record =
    byTxid ??
    byIpId ??
    (requestedTxid || requestedIpId
      ? null
      : [...registrations].sort(
          (a, b) => Date.parse(b.ts) - Date.parse(a.ts),
        )[0] ?? null);
  const [verification, setVerification] = useState<string>("Not checked");
  const [verified, setVerified] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(false);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/profile");
  }

  const payload = (record?.payload ?? {}) as {
    ipId?: string;
    docHash?: string;
  };
  const certificateId = record
    ? `CERT-${record.txid.slice(2, 14).toUpperCase()}`
    : null;

  const details: DetailRow[] = [
    {
      label: "Certificate ID",
      value: certificateId ? shortHash(certificateId, 12, 6) : "Pending",
      copy: certificateId ?? undefined,
    },
    {
      label: "Signer DID",
      value: record ? shortHash(record.from, 14, 6) : "Pending",
      copy: record?.from,
    },
    {
      label: "IP ID",
      value: payload.ipId ? shortHash(payload.ipId, 8, 6) : "Pending",
      copy: payload.ipId,
    },
    {
      label: "Transaction",
      value: record ? shortHash(record.txid, 14, 8) : "Pending",
      copy: record?.txid,
    },
    {
      label: "Document hash",
      value: payload.docHash ? shortHash(payload.docHash, 14, 8) : "—",
      copy: payload.docHash,
    },
    {
      label: "Anchor",
      value: record?.block
        ? `L1 block ${record.block}`
        : "IDIF record (no L1 block published)",
    },
    {
      label: "Record status",
      value: record?.status ?? "Pending",
    },
  ];

  async function verify() {
    if (!record) {
      setVerification("Not found");
      setVerified(false);
      toast.show("Record not found in the local ledger.", "error");
      return;
    }
    setChecking(true);
    try {
      if (isBackendLive) {
        // IP records are owned by the IDIF backend, not the dai feed service.
        // Ask IDIF for the submission status of this exact txid.
        const result = await getRecordStatus(record.txid);
        const status = String(result.status ?? "unknown");
        const confirmed = status.toLowerCase() === "confirmed";
        setVerification(
          result.chainConfirmedAt
            ? `${status} · L1 ${result.chainConfirmedAt}`
            : status,
        );
        setVerified(confirmed);
        toast.show(
          confirmed
            ? `Verified by IDIF · ${status}`
            : `Status: ${status}`,
          confirmed ? "success" : "error",
        );
        return;
      }

      const result = await chainService.getTransactionStatus(record.txid);
      if (result.found) {
        setVerification(
          `${result.status} · ${result.confirmations} confirmations`,
        );
        setVerified(true);
        toast.show(
          `Verified on chain · ${result.confirmations} confirmations`,
          "success",
        );
      } else {
        setVerification("Not found");
        setVerified(false);
        toast.show("Record not found on the ledger.", "error");
      }
    } catch {
      setVerification("Check failed");
      setVerified(false);
      toast.show("Could not reach the ledger. Try again.", "error");
    } finally {
      setChecking(false);
    }
  }

  async function copyRow(row: DetailRow) {
    if (!row.copy) return;
    await Clipboard.setStringAsync(row.copy);
    toast.show(`${row.label} copied.`, "info");
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      {/* App bar */}
      <View
        className="flex-row items-center border-b"
        style={{
          height: 64,
          paddingHorizontal: 20,
          backgroundColor: colors.background,
          borderBottomColor: "rgba(80,69,52,0.2)",
        }}
      >
        <Pressable
          onPress={goBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={10}
          className="items-center justify-center"
          style={{ width: 32, height: 32, marginRight: 12 }}
        >
          <ChevronLeft size={22} color={colors.muted} strokeWidth={2} />
        </Pressable>
        <Text className="text-sm font-semibold text-text"><T k="publish.certificate">{"Certificate"}</T></Text>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 24,
          paddingBottom: 40,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Intro */}
        <Text className="font-display text-3xl font-semibold text-text"><T k="auto.054df7b42d">{"Cryptographic certificate"}</T></Text>
        <Text className="mt-1.5 text-sm leading-5 text-muted"><T k="auto.7f8cc80169">{"Independently verify immutable ownership and timestamp anchors."}</T></Text>

        {!record ? (
          <View className="mt-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4">
            <Text className="text-sm font-semibold text-primary"><T k="auto.473e36ae79">{"No anchored claim found"}</T></Text>
            <Text className="mt-1 text-xs leading-5 text-muted"><T k="auto.9f08e2f2c0">{"This certificate has no matching IP registration in the current ledger cache. Publish the record or refresh the ledger first."}</T></Text>
          </View>
        ) : null}

        {/* Status card */}
        <View
          className="rounded-2xl border bg-surface"
          style={{
            marginTop: 24,
            padding: 16,
            borderColor: "rgba(157,143,122,0.25)",
          }}
        >
          <View className="flex-row items-center justify-between">
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text className="text-xs uppercase tracking-wider text-muted"><T k="auto.03128bed90">{"Verification"}</T></Text>
              <Text className="mt-1 text-sm text-text" numberOfLines={1}>
                {verification}
              </Text>
            </View>
            <ChainStatusBadge
              status={verified ? "confirmed" : (record?.status ?? "pending")}
            />
          </View>

          <View style={{ marginTop: 16 }}>
            <Button
              label={checking ? "Checking…" : "Verify on ledger"}
              disabled={checking}
              onPress={() => {
                void verify();
              }}
            />
          </View>
        </View>

        {/* Details card */}
        <View className="mt-2 mb-2 flex-row items-baseline justify-between">
          <Text className="ml-1 mt-6 text-xs font-medium uppercase tracking-wider text-muted"><T k="auto.5b3cbdc6c1">{"On-chain details"}</T></Text>
          <Text className="mt-6 text-xs text-muted"><T k="auto.ab4e649f29">{"Tap to copy"}</T></Text>
        </View>

        <View
          className="overflow-hidden rounded-2xl border bg-surface"
          style={{ borderColor: "rgba(157,143,122,0.25)" }}
        >
          {details.map((row, idx) => {
            const isLast = idx === details.length - 1;
            const canCopy = Boolean(row.copy);
            return (
              <Pressable
                key={row.label}
                onPress={() => copyRow(row)}
                disabled={!canCopy}
                accessibilityRole={canCopy ? "button" : undefined}
                accessibilityLabel={canCopy ? `Copy ${row.label}` : undefined}
                className="active:bg-black/5"
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 14,
                  borderBottomWidth: isLast ? 0 : 1,
                  borderBottomColor: "rgba(157,143,122,0.15)",
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <Text className="text-xs uppercase tracking-wider text-muted">
                  {row.label}
                </Text>
                <Text
                  className="text-sm text-text"
                  style={{
                    fontVariant: ["tabular-nums"],
                    flexShrink: 1,
                    textAlign: "right",
                  }}
                  numberOfLines={1}
                >
                  {row.value}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text
          className="mt-6 text-center text-xs text-muted"
          style={{ letterSpacing: 0.3 }}
        ><T k="auto.d80b5cd998">{"Records are immutable once anchored to the ledger."}</T></Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export default DesignScreen;
