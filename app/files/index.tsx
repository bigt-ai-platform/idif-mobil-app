import { useState, useEffect, useMemo, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  RefreshControl,
  Modal,
  TextInput,
  Alert,
  TouchableOpacity,
} from "react-native";
import { useRouter } from "expo-router";
import {
  ChevronLeft,
  Cloud,
  Plus,
  Folder as FolderIcon,
  FileText,
  ShieldCheck,
  Trash2,
  Edit3,
  Download,
  Copy,
  Check,
  X,
  Layers,
  HardDrive,
  ExternalLink,
  Sparkles,
} from "lucide-react-native";
import {
  Screen,
  Skeleton,
  SortViewBar,
  SearchBar,
  SegmentedControl,
  ChainStatusBadge,
  EmptyState,
  Button,
  CopyRow,
} from "@/components/ui";
import { useIdifState } from "@/hooks/useIdifState";
import { useAuthStore } from "@/store/authStore";
import { getEntitlements } from "@/utils/entitlements";
import { useToast } from "@/hooks";
import * as Clipboard from "expo-clipboard";
import * as DocumentPicker from "expo-document-picker";
import { useFiles } from "@/hooks/useFiles";
import { fileService } from "@/services/fileService";
import { isBackendLive } from "@/services/backend/config";
import { StorageMeter } from "@/components/features/files/StorageMeter";
import { FolderTile } from "@/components/features/files/FolderTile";
import { FileTile } from "@/components/features/files/FileTile";
import type { StoredFile } from "@/types/files";

type TabKey = "all" | "files" | "folders" | "ip";

/** Random size for the seeded/mock upload path; never used in live mode. */
function mockUploadSize(): number {
  return Math.floor(1024 * 1024 * (1.5 + Math.random() * 5));
}

function formatBytes(bytes: number) {
  const mb = bytes / (1024 * 1024);
  if (mb < 1) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${mb.toFixed(1)} MB`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function FilesScreen() {
  const router = useRouter();
  const toast = useToast();
  const ledger = useIdifState();
  const activeDid = useAuthStore((s) => s.activeDid);
  const entitlements = getEntitlements(ledger.subscriptions, activeDid);
  const totalQuotaBytes = entitlements.storageQuotaGb * 1024 * 1024 * 1024;

  const {
    folders,
    files,
    storage,
    loading,
    refreshing,
    error,
    sortKey,
    viewMode,
    setSortKey,
    setViewMode,
    fetchAll,
    refresh,
  } = useFiles();

  // Search & Filters state
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<TabKey>("all");
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);

  // File Details Modal state
  const [detailFile, setDetailFile] = useState<StoredFile | null>(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameInput, setRenameInput] = useState("");

  // Upload Modal state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFileName, setUploadFileName] = useState("");
  const [uploadFolderId, setUploadFolderId] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  // Default to the first folder without a state-sync effect (which would
  // trigger a second render on every load).
  const activeUploadFolderId = uploadFolderId || folders[0]?.id || "";

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // Filtered files
  const filteredFiles = useMemo(() => {
    let result = files;
    if (selectedFolderId) {
      result = result.filter((f) => f.folderId === selectedFolderId);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          f.extension.toLowerCase().includes(q) ||
          f.status.toLowerCase().includes(q),
      );
    }
    return result;
  }, [files, selectedFolderId, searchQuery]);

  // Filtered folders
  const filteredFolders = useMemo(() => {
    if (!searchQuery.trim()) return folders;
    const q = searchQuery.toLowerCase();
    return folders.filter((f) => f.name.toLowerCase().includes(q));
  }, [folders, searchQuery]);

  // Filtered IP records
  const filteredIpAssets = useMemo(() => {
    if (!searchQuery.trim()) return ledger.ipAssets;
    const q = searchQuery.toLowerCase();
    return ledger.ipAssets.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.kind.toLowerCase().includes(q) ||
        a.ipId.toLowerCase().includes(q) ||
        a.status.toLowerCase().includes(q),
    );
  }, [ledger.ipAssets, searchQuery]);

  // Selected folder object
  const activeFolder = useMemo(() => {
    return folders.find((f) => f.id === selectedFolderId) ?? null;
  }, [folders, selectedFolderId]);

  // Toggle folder selection
  const handleToggleFolder = (folderId: string) => {
    if (selectedFolderId === folderId) {
      setSelectedFolderId(null);
      toast.show("Showing all folders", "info");
    } else {
      setSelectedFolderId(folderId);
      const f = folders.find((item) => item.id === folderId);
      toast.show(`Filtered by "${f?.name ?? "Folder"}"`, "info");
    }
  };

  // Open file detail
  const handleOpenFileDetail = (file: StoredFile) => {
    setDetailFile(file);
    setRenameInput(file.name);
    setIsRenaming(false);
  };

  // Handle file rename
  const handleSaveRename = async () => {
    if (!detailFile || !renameInput.trim()) return;
    try {
      await fileService.rename(detailFile.id, renameInput.trim());
      toast.show("File renamed successfully");
      setDetailFile((prev) =>
        prev ? { ...prev, name: renameInput.trim() } : null,
      );
      setIsRenaming(false);
      refresh();
    } catch {
      toast.show("Failed to rename file", "error");
    }
  };

  // Handle file deletion
  const handleDeleteFile = (file: StoredFile) => {
    Alert.alert(
      "Delete File",
      `Are you sure you want to delete "${file.name}"? This file will be removed from your IDIF storage.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await fileService.remove(file.id);
              toast.show("File deleted");
              setDetailFile(null);
              refresh();
            } catch {
              toast.show("Unable to delete file", "error");
            }
          },
        },
      ],
    );
  };

  // Handle simulated upload
  const handlePerformUpload = async (
    customName?: string,
    customSize?: number,
  ) => {
    if (isBackendLive) {
      await handlePickDocument();
      return;
    }
    const targetFolder = activeUploadFolderId || "folder_default";
    const name = customName || uploadFileName.trim() || "New_Asset_Spec.pdf";
    const size = customSize || mockUploadSize();

    setIsUploading(true);
    try {
      await fileService.upload(targetFolder, name, size);
      toast.show(`Uploaded "${name}" successfully`);
      setShowUploadModal(false);
      setUploadFileName("");
      refresh();
    } catch {
      toast.show("Failed to upload file", "error");
    } finally {
      setIsUploading(false);
    }
  };

  // Handle picker upload
  const handlePickDocument = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        multiple: false,
        copyToCacheDirectory: true,
      });
      if (!res.canceled && res.assets && res.assets[0]) {
        const doc = res.assets[0];
        if (isBackendLive) {
          const targetFolder =
            activeUploadFolderId || "folder_default";
          setIsUploading(true);
          try {
            await fileService.uploadPicked(targetFolder, {
              uri: doc.uri,
              name: doc.name,
              sizeBytes: doc.size ?? 0,
              mimeType: doc.mimeType ?? undefined,
            });
            toast.show(`Uploaded "${doc.name}" to the content gateway`);
            setShowUploadModal(false);
            setUploadFileName("");
            refresh();
          } catch (error) {
            toast.show(
              error instanceof Error ? error.message : "Failed to upload file",
              "error",
            );
          } finally {
            setIsUploading(false);
          }
          return;
        }
        await handlePerformUpload(doc.name, doc.size ?? 2048576);
      }
    } catch {
      toast.show("Unable to access document picker", "error");
    }
  };

  if (error) {
    return (
      <Screen padded className="bg-background">
        <Pressable
          onPress={() => router.back()}
          style={{ alignSelf: "flex-start", padding: 8, marginBottom: 16 }}
        >
          <ChevronLeft size={24} color="#D5C4AE" />
        </Pressable>
        <Text
          style={{
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 20,
            color: "#FFB4AB",
          }}
        >
          {error}
        </Text>
        <Pressable
          onPress={fetchAll}
          style={{
            padding: 12,
            backgroundColor: "#FFB4AB",
            borderRadius: 8,
            marginTop: 16,
          }}
        >
          <Text
            style={{
              fontFamily: "Inter_600SemiBold",
              fontSize: 14,
              color: "#690005",
              textAlign: "center",
            }}
          >
            Retry
          </Text>
        </Pressable>
      </Screen>
    );
  }

  return (
    <Screen padded={false} className="bg-background">
      {/* Top Header Bar */}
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
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              backgroundColor: "#231F1A",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ChevronLeft size={22} color="#D5C4AE" />
          </Pressable>
          <View>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
            >
              <Text
                style={{
                  fontFamily: "PlusJakartaSans_700Bold",
                  fontSize: 22,
                  color: "#E9E1D8",
                }}
              >
                IDIF Vault
              </Text>
              <View
                style={{
                  backgroundColor: "rgba(97,222,151,0.15)",
                  paddingHorizontal: 6,
                  paddingVertical: 2,
                  borderRadius: 6,
                }}
              >
                <Text
                  style={{
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 10,
                    color: "#61DE97",
                  }}
                >
                  Decentralized
                </Text>
              </View>
            </View>
            <Text
              style={{
                fontFamily: "Inter_400Regular",
                fontSize: 12,
                color: "#9D8F7A",
              }}
            >
              Encrypted Storage & Proof Ledger
            </Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={() => setShowUploadModal(true)}
          accessibilityRole="button"
          accessibilityLabel="Upload file"
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            backgroundColor: "#FFBB39",
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: 12,
          }}
        >
          <Plus size={16} color="#16130E" strokeWidth={2.5} />
          <Text
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 13,
              color: "#16130E",
            }}
          >
            Upload
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: 50,
          gap: 20,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor="#FFBB39"
          />
        }
      >
        {/* Storage Meter & Vault Overview Card */}
        <View
          style={{
            backgroundColor: "#1C1914",
            borderRadius: 20,
            padding: 18,
            borderWidth: 1,
            borderColor: "#2F2920",
            gap: 16,
          }}
        >
          {loading && !refreshing ? (
            <View style={{ gap: 12 }}>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                }}
              >
                <Skeleton width={130} height={18} style={{ borderRadius: 6 }} />
                <Skeleton width={90} height={18} style={{ borderRadius: 6 }} />
              </View>
              <Skeleton width="100%" height={10} style={{ borderRadius: 6 }} />
            </View>
          ) : (
            <StorageMeter
              usedBytes={storage.usedBytes}
              totalBytes={totalQuotaBytes}
            />
          )}

          {/* Quick Metrics Bar */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              backgroundColor: "#241F18",
              borderRadius: 12,
              paddingVertical: 10,
              paddingHorizontal: 14,
              borderWidth: 1,
              borderColor: "#342C22",
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
            >
              <FolderIcon size={14} color="#FFBB39" />
              <Text
                style={{
                  fontFamily: "Inter_500Medium",
                  fontSize: 12,
                  color: "#D5C4AE",
                }}
              >
                <Text style={{ color: "#E9E1D8", fontFamily: "Inter_700Bold" }}>
                  {folders.length}
                </Text>{" "}
                Folders
              </Text>
            </View>
            <View
              style={{ width: 1, height: 14, backgroundColor: "#3D3428" }}
            />
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
            >
              <FileText size={14} color="#61DE97" />
              <Text
                style={{
                  fontFamily: "Inter_500Medium",
                  fontSize: 12,
                  color: "#D5C4AE",
                }}
              >
                <Text style={{ color: "#E9E1D8", fontFamily: "Inter_700Bold" }}>
                  {files.length}
                </Text>{" "}
                Files
              </Text>
            </View>
            <View
              style={{ width: 1, height: 14, backgroundColor: "#3D3428" }}
            />
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
            >
              <ShieldCheck size={14} color="#38BDF8" />
              <Text
                style={{
                  fontFamily: "Inter_500Medium",
                  fontSize: 12,
                  color: "#D5C4AE",
                }}
              >
                <Text style={{ color: "#E9E1D8", fontFamily: "Inter_700Bold" }}>
                  {ledger.ipAssets.length}
                </Text>{" "}
                IP Records
              </Text>
            </View>
          </View>
        </View>

        {/* Search Bar */}
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search files, folders or IP records..."
          onClear={() => setSearchQuery("")}
        />

        {/* Category Tabs */}
        <SegmentedControl<TabKey>
          options={[
            {
              key: "all",
              label: `All (${files.length + ledger.ipAssets.length})`,
            },
            { key: "files", label: `Files (${files.length})` },
            { key: "folders", label: `Folders (${folders.length})` },
            { key: "ip", label: `IP (${ledger.ipAssets.length})` },
          ]}
          selected={activeTab}
          onChange={setActiveTab}
        />

        {/* Active Folder Filter Tag */}
        {selectedFolderId && activeFolder && (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              backgroundColor: "rgba(255,187,57,0.12)",
              borderWidth: 1,
              borderColor: "rgba(255,187,57,0.35)",
              paddingVertical: 8,
              paddingHorizontal: 12,
              borderRadius: 12,
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
            >
              <FolderIcon size={16} color="#FFBB39" />
              <Text
                style={{
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 13,
                  color: "#FFBB39",
                }}
              >
                Filtered by Folder: {activeFolder.name}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setSelectedFolderId(null)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Clear folder filter"
            >
              <X size={16} color="#FFBB39" />
            </TouchableOpacity>
          </View>
        )}

        {/* Folders Section (visible in 'all' or 'folders' tab) */}
        {(activeTab === "all" || activeTab === "folders") && (
          <View style={{ gap: 14 }}>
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
                    fontFamily: "Inter_700Bold",
                    fontSize: 13,
                    color: "#9D8F7A",
                    textTransform: "uppercase",
                    letterSpacing: 1.2,
                  }}
                >
                  Project Directories
                </Text>
                <View
                  style={{
                    backgroundColor: "#28231C",
                    paddingHorizontal: 7,
                    paddingVertical: 2,
                    borderRadius: 10,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 11,
                      color: "#D5C4AE",
                    }}
                  >
                    {filteredFolders.length}
                  </Text>
                </View>
              </View>
              {selectedFolderId && (
                <TouchableOpacity onPress={() => setSelectedFolderId(null)}>
                  <Text
                    style={{
                      fontFamily: "Inter_500Medium",
                      fontSize: 12,
                      color: "#FFBB39",
                    }}
                  >
                    Show All
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {loading && !refreshing ? (
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                {[1, 2, 3, 4].map((i) => (
                  <View key={i} style={{ width: "48.2%" }}>
                    <Skeleton
                      width="100%"
                      height={96}
                      style={{ borderRadius: 16 }}
                    />
                  </View>
                ))}
              </View>
            ) : filteredFolders.length === 0 ? (
              <EmptyState
                title="No folders found"
                description={
                  searchQuery
                    ? `No directories matching "${searchQuery}"`
                    : "No project folders available."
                }
              />
            ) : (
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                {filteredFolders.map((folder) => (
                  <View key={folder.id} style={{ width: "48.2%" }}>
                    <FolderTile
                      folder={folder}
                      selected={selectedFolderId === folder.id}
                      onPress={() => handleToggleFolder(folder.id)}
                    />
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Recent Files Section (visible in 'all' or 'files' tab) */}
        {(activeTab === "all" || activeTab === "files") && (
          <View style={{ gap: 14 }}>
            <SortViewBar
              sortKey={sortKey}
              viewMode={viewMode}
              onSortChange={setSortKey}
              onViewModeChange={setViewMode}
              label={
                selectedFolderId
                  ? `${activeFolder?.name ?? "Folder"} Files`
                  : "Vault Files"
              }
            />

            {loading && !refreshing ? (
              <View
                style={{
                  gap: 12,
                  flexDirection: viewMode === "grid" ? "row" : "column",
                  flexWrap: viewMode === "grid" ? "wrap" : "nowrap",
                }}
              >
                {[1, 2, 3, 4].map((i) => (
                  <View
                    key={i}
                    style={{
                      width: viewMode === "grid" ? "48.2%" : "100%",
                    }}
                  >
                    <Skeleton
                      width="100%"
                      height={viewMode === "grid" ? 120 : 68}
                      style={{ borderRadius: 16 }}
                    />
                  </View>
                ))}
              </View>
            ) : filteredFiles.length === 0 ? (
              <EmptyState
                title="No files found"
                description={
                  searchQuery
                    ? `No files matching "${searchQuery}" in this view.`
                    : selectedFolderId
                      ? `No files inside ${activeFolder?.name ?? "this folder"}.`
                      : "Your encrypted vault is currently empty."
                }
              />
            ) : (
              <View
                style={{
                  gap: 12,
                  flexDirection: viewMode === "grid" ? "row" : "column",
                  flexWrap: viewMode === "grid" ? "wrap" : "nowrap",
                }}
              >
                {filteredFiles.map((file) => (
                  <View
                    key={file.id}
                    style={{
                      width: viewMode === "grid" ? "48.2%" : "100%",
                    }}
                  >
                    <FileTile
                      file={file}
                      viewMode={viewMode}
                      onPress={() => handleOpenFileDetail(file)}
                    />
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Ledger IP Records Section (visible in 'all' or 'ip' tab) */}
        {(activeTab === "all" || activeTab === "ip") && (
          <View style={{ gap: 14 }}>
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
                    fontFamily: "Inter_700Bold",
                    fontSize: 13,
                    color: "#9D8F7A",
                    textTransform: "uppercase",
                    letterSpacing: 1.2,
                  }}
                >
                  Ledger IP Records
                </Text>
                <View
                  style={{
                    backgroundColor: "#28231C",
                    paddingHorizontal: 7,
                    paddingVertical: 2,
                    borderRadius: 10,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 11,
                      color: "#D5C4AE",
                    }}
                  >
                    {filteredIpAssets.length}
                  </Text>
                </View>
              </View>
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
              >
                <ShieldCheck size={14} color="#61DE97" />
                <Text
                  style={{
                    fontFamily: "Inter_500Medium",
                    fontSize: 11,
                    color: "#61DE97",
                  }}
                >
                  Cryptographically Anchored
                </Text>
              </View>
            </View>

            {filteredIpAssets.length === 0 ? (
              <EmptyState
                title="No IP records found"
                description={
                  searchQuery
                    ? `No assets matching "${searchQuery}".`
                    : "No intellectual property has been registered yet."
                }
              />
            ) : (
              <View style={{ gap: 14 }}>
                {filteredIpAssets.map((asset) => {
                  const status =
                    (asset.status as "confirmed" | "pending" | "rejected") ||
                    "confirmed";
                  return (
                    <View
                      key={asset.ipId}
                      style={{
                        padding: 16,
                        borderRadius: 18,
                        borderWidth: 1,
                        borderColor: "#352D21",
                        backgroundColor: "#1C1914",
                        gap: 12,
                      }}
                    >
                      {/* Card Header */}
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "flex-start",
                          justifyContent: "space-between",
                          gap: 10,
                        }}
                      >
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 10,
                            flex: 1,
                          }}
                        >
                          <View
                            style={{
                              width: 38,
                              height: 38,
                              borderRadius: 10,
                              backgroundColor: "rgba(255,187,57,0.12)",
                              alignItems: "center",
                              justifyContent: "center",
                              borderWidth: 1,
                              borderColor: "rgba(255,187,57,0.25)",
                            }}
                          >
                            <ShieldCheck size={20} color="#FFBB39" />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text
                              style={{
                                color: "#E9E1D8",
                                fontFamily: "PlusJakartaSans_600SemiBold",
                                fontSize: 15,
                              }}
                              numberOfLines={1}
                            >
                              {asset.title}
                            </Text>
                            <View
                              style={{
                                flexDirection: "row",
                                alignItems: "center",
                                gap: 8,
                                marginTop: 2,
                              }}
                            >
                              <View
                                style={{
                                  backgroundColor: "#26211A",
                                  paddingHorizontal: 6,
                                  paddingVertical: 1.5,
                                  borderRadius: 4,
                                }}
                              >
                                <Text
                                  style={{
                                    fontFamily: "Inter_600SemiBold",
                                    fontSize: 10,
                                    color: "#D5C4AE",
                                    textTransform: "uppercase",
                                  }}
                                >
                                  {asset.kind || "IP Asset"}
                                </Text>
                              </View>
                              <Text
                                style={{
                                  color: "#9D8F7A",
                                  fontSize: 11,
                                  fontFamily: "Inter_400Regular",
                                }}
                              >
                                {asset.versions.length} version
                                {asset.versions.length === 1 ? "" : "s"}
                              </Text>
                            </View>
                          </View>
                        </View>

                        <ChainStatusBadge status={status} />
                      </View>

                      {/* Ledger Verification Rows */}
                      <View
                        style={{
                          backgroundColor: "#231F1A",
                          borderRadius: 12,
                          paddingHorizontal: 12,
                          paddingVertical: 4,
                        }}
                      >
                        <CopyRow
                          label="IP ID"
                          value={asset.ipId}
                          truncateLength={8}
                        />
                        <CopyRow
                          label="Tx ID"
                          value={asset.txid}
                          truncateLength={10}
                        />
                      </View>

                      {/* Footer Info */}
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "space-between",
                          paddingTop: 2,
                        }}
                      >
                        <Text
                          style={{
                            color: "#9D8F7A",
                            fontSize: 11,
                            fontFamily: "Inter_400Regular",
                          }}
                        >
                          Owner:{" "}
                          {asset.ownerDid
                            ? `${asset.ownerDid.slice(0, 10)}…${asset.ownerDid.slice(-4)}`
                            : "IDIF Local"}
                        </Text>
                        <Pressable
                          onPress={() => {
                            void Clipboard.setStringAsync(asset.ipId);
                            toast.show("IP Identifier copied to clipboard");
                          }}
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          <Copy size={12} color="#FFBB39" />
                          <Text
                            style={{
                              color: "#FFBB39",
                              fontSize: 11,
                              fontFamily: "Inter_600SemiBold",
                            }}
                          >
                            Copy ID
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* File Details Modal */}
      <Modal
        visible={Boolean(detailFile)}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailFile(null)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.7)",
            justifyContent: "flex-end",
          }}
        >
          <View
            style={{
              backgroundColor: "#1C1914",
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              padding: 24,
              gap: 20,
              borderTopWidth: 1,
              borderColor: "#352D21",
              maxHeight: "85%",
            }}
          >
            {/* Modal Header */}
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
                  gap: 10,
                  flex: 1,
                  marginRight: 12,
                }}
              >
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    backgroundColor: "rgba(255,187,57,0.12)",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <FileText size={22} color="#FFBB39" />
                </View>
                <View style={{ flex: 1 }}>
                  {isRenaming ? (
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <TextInput
                        value={renameInput}
                        onChangeText={setRenameInput}
                        autoFocus
                        style={{
                          flex: 1,
                          backgroundColor: "#26211A",
                          borderRadius: 8,
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          color: "#E9E1D8",
                          fontFamily: "Inter_500Medium",
                          fontSize: 14,
                          borderWidth: 1,
                          borderColor: "#FFBB39",
                        }}
                      />
                      <TouchableOpacity
                        onPress={handleSaveRename}
                        style={{
                          backgroundColor: "#FFBB39",
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                          borderRadius: 8,
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: "Inter_600SemiBold",
                            fontSize: 12,
                            color: "#16130E",
                          }}
                        >
                          Save
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: "PlusJakartaSans_700Bold",
                          fontSize: 16,
                          color: "#E9E1D8",
                          flexShrink: 1,
                        }}
                        numberOfLines={1}
                      >
                        {detailFile?.name}
                      </Text>
                      <TouchableOpacity
                        onPress={() => setIsRenaming(true)}
                        hitSlop={8}
                      >
                        <Edit3 size={14} color="#9D8F7A" />
                      </TouchableOpacity>
                    </View>
                  )}
                  <Text
                    style={{
                      fontFamily: "Inter_400Regular",
                      fontSize: 12,
                      color: "#9D8F7A",
                    }}
                  >
                    {detailFile ? formatBytes(detailFile.sizeBytes) : ""} •{" "}
                    {detailFile?.extension}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={() => setDetailFile(null)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: "#26211A",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <X size={18} color="#D5C4AE" />
              </TouchableOpacity>
            </View>

            {/* Details Card */}
            {detailFile && (
              <View
                style={{
                  backgroundColor: "#231F1A",
                  borderRadius: 16,
                  padding: 16,
                  gap: 12,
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
                      fontFamily: "Inter_500Medium",
                      fontSize: 13,
                      color: "#9D8F7A",
                    }}
                  >
                    Security Status
                  </Text>
                  <View
                    style={{
                      backgroundColor: "rgba(97,222,151,0.12)",
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 6,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <ShieldCheck size={12} color="#61DE97" />
                    <Text
                      style={{
                        fontFamily: "Inter_600SemiBold",
                        fontSize: 11,
                        color: "#61DE97",
                        textTransform: "capitalize",
                      }}
                    >
                      {detailFile.status}
                    </Text>
                  </View>
                </View>

                <View style={{ height: 1, backgroundColor: "#2D2820" }} />

                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Text
                    style={{
                      fontFamily: "Inter_500Medium",
                      fontSize: 13,
                      color: "#9D8F7A",
                    }}
                  >
                    Uploaded At
                  </Text>
                  <Text
                    style={{
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 12,
                      color: "#E9E1D8",
                    }}
                  >
                    {formatDate(detailFile.uploadedAt)}
                  </Text>
                </View>

                <View style={{ height: 1, backgroundColor: "#2D2820" }} />

                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Text
                    style={{
                      fontFamily: "Inter_500Medium",
                      fontSize: 13,
                      color: "#9D8F7A",
                    }}
                  >
                    File Size
                  </Text>
                  <Text
                    style={{
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 12,
                      color: "#E9E1D8",
                    }}
                  >
                    {formatBytes(detailFile.sizeBytes)} (
                    {detailFile.sizeBytes.toLocaleString()} bytes)
                  </Text>
                </View>

                <View style={{ height: 1, backgroundColor: "#2D2820" }} />

                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Text
                    style={{
                      fontFamily: "Inter_500Medium",
                      fontSize: 13,
                      color: "#9D8F7A",
                    }}
                  >
                    Directory
                  </Text>
                  <Text
                    style={{
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 12,
                      color: "#FFBB39",
                    }}
                  >
                    {folders.find((f) => f.id === detailFile.folderId)?.name ??
                      "Default Vault"}
                  </Text>
                </View>
              </View>
            )}

            {/* Actions Grid */}
            <View style={{ gap: 10 }}>
              <TouchableOpacity
                onPress={() => {
                  if (detailFile) {
                    void Clipboard.setStringAsync(detailFile.id);
                    toast.show("File ID copied to clipboard");
                  }
                }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  backgroundColor: "#26211A",
                  borderWidth: 1,
                  borderColor: "#352D21",
                  borderRadius: 14,
                  paddingVertical: 14,
                }}
              >
                <Copy size={16} color="#D5C4AE" />
                <Text
                  style={{
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 14,
                    color: "#E9E1D8",
                  }}
                >
                  Copy Cryptographic File ID
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  toast.show(`Exporting "${detailFile?.name}"...`);
                  setDetailFile(null);
                }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  backgroundColor: "#26211A",
                  borderWidth: 1,
                  borderColor: "#352D21",
                  borderRadius: 14,
                  paddingVertical: 14,
                }}
              >
                <Download size={16} color="#61DE97" />
                <Text
                  style={{
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 14,
                    color: "#61DE97",
                  }}
                >
                  Download / Decrypt File
                </Text>
              </TouchableOpacity>

              {detailFile && (
                <TouchableOpacity
                  onPress={() => handleDeleteFile(detailFile)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    backgroundColor: "rgba(239,68,68,0.1)",
                    borderWidth: 1,
                    borderColor: "rgba(239,68,68,0.25)",
                    borderRadius: 14,
                    paddingVertical: 14,
                  }}
                >
                  <Trash2 size={16} color="#EF4444" />
                  <Text
                    style={{
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 14,
                      color: "#EF4444",
                    }}
                  >
                    Delete File from Vault
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* Upload File Modal */}
      <Modal
        visible={showUploadModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowUploadModal(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.7)",
            justifyContent: "flex-end",
          }}
        >
          <View
            style={{
              backgroundColor: "#1C1914",
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              padding: 24,
              gap: 20,
              borderTopWidth: 1,
              borderColor: "#352D21",
              maxHeight: "90%",
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View>
                <Text
                  style={{
                    fontFamily: "PlusJakartaSans_700Bold",
                    fontSize: 18,
                    color: "#E9E1D8",
                  }}
                >
                  Upload to Vault
                </Text>
                <Text
                  style={{
                    fontFamily: "Inter_400Regular",
                    fontSize: 12,
                    color: "#9D8F7A",
                  }}
                >
                  Encrypted & anchored to IDIF Ledger
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowUploadModal(false)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: "#26211A",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <X size={18} color="#D5C4AE" />
              </TouchableOpacity>
            </View>

            {/* Folder Selection */}
            <View style={{ gap: 8 }}>
              <Text
                style={{
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 13,
                  color: "#D5C4AE",
                }}
              >
                Select Destination Folder:
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {folders.map((f) => (
                  <TouchableOpacity
                    key={f.id}
                    onPress={() => setUploadFolderId(f.id)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 10,
                      backgroundColor:
                        activeUploadFolderId === f.id ? "#FFBB39" : "#26211A",
                      borderWidth: 1,
                      borderColor:
                        activeUploadFolderId === f.id ? "#FFBB39" : "#352D21",
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: "Inter_600SemiBold",
                        fontSize: 12,
                        color: activeUploadFolderId === f.id ? "#16130E" : "#D5C4AE",
                      }}
                    >
                      {f.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Preset File Templates */}
            <View style={{ gap: 8 }}>
              <Text
                style={{
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 13,
                  color: "#D5C4AE",
                }}
              >
                Fast Template Uploads:
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {[
                  {
                    name: "System_Spec_v2.pdf",
                    label: "PDF Document",
                    size: 2450000,
                  },
                  {
                    name: "Circuit_Model.step",
                    label: "3D CAD",
                    size: 14800000,
                  },
                  {
                    name: "zkProof_Circuit.circom",
                    label: "Circom Circuit",
                    size: 420000,
                  },
                  {
                    name: "Embedded_FW.bin",
                    label: "Firmware Bin",
                    size: 1048576,
                  },
                ].map((preset) => (
                  <TouchableOpacity
                    key={preset.name}
                    onPress={() =>
                      handlePerformUpload(preset.name, preset.size)
                    }
                    disabled={isUploading}
                    style={{
                      backgroundColor: "#26211A",
                      borderWidth: 1,
                      borderColor: "#352D21",
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      borderRadius: 12,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <Sparkles size={14} color="#FFBB39" />
                    <Text
                      style={{
                        fontFamily: "Inter_500Medium",
                        fontSize: 12,
                        color: "#E9E1D8",
                      }}
                    >
                      {preset.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Custom file name input */}
            <View style={{ gap: 8 }}>
              <Text
                style={{
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 13,
                  color: "#D5C4AE",
                }}
              >
                Or Custom File Name:
              </Text>
              <TextInput
                value={uploadFileName}
                onChangeText={setUploadFileName}
                placeholder="e.g. AquaLoop_Patent_Draft.pdf"
                placeholderTextColor="#7D7263"
                style={{
                  backgroundColor: "#26211A",
                  borderRadius: 12,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  color: "#E9E1D8",
                  fontFamily: "Inter_400Regular",
                  fontSize: 14,
                  borderWidth: 1,
                  borderColor: "#352D21",
                }}
              />
            </View>

            {/* Actions */}
            <View style={{ gap: 10, paddingTop: 6 }}>
              <TouchableOpacity
                onPress={() => handlePerformUpload()}
                disabled={isUploading}
                style={{
                  backgroundColor: "#FFBB39",
                  borderRadius: 14,
                  paddingVertical: 14,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    fontFamily: "PlusJakartaSans_700Bold",
                    fontSize: 14,
                    color: "#16130E",
                  }}
                >
                  {isUploading ? "Encrypting & Uploading..." : "Upload File"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handlePickDocument}
                disabled={isUploading}
                style={{
                  backgroundColor: "#26211A",
                  borderWidth: 1,
                  borderColor: "#352D21",
                  borderRadius: 14,
                  paddingVertical: 14,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 14,
                    color: "#D5C4AE",
                  }}
                >
                  Browse Device Storage
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
