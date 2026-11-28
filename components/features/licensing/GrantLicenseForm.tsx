import React, { useState } from "react";
import { View, Text, TextInput, Pressable, Switch } from "react-native";
import { PersonPickerSheet } from "./PersonPickerSheet";
import { PERSON_DIRECTORY, type PersonSearchResult } from "@/utils/search";
import { Avatar } from "@/components/ui/Avatar";
import { Users, FileText } from "lucide-react-native";
import { isValidDidKey } from "@/services/backend/did";
import { isBackendLive } from "@/services/backend/config";

export interface GrantLicenseFormData {
  licenseeDid: string;
  scope: string;
  royalty: number;
  exclusive: boolean;
  termsCid: string;
}

interface GrantLicenseFormProps {
  currentDid: string;
  onReview: (data: GrantLicenseFormData) => void;
}

export function GrantLicenseForm({
  currentDid,
  onReview,
}: GrantLicenseFormProps) {
  const [selectedPerson, setSelectedPerson] = useState<
    PersonSearchResult | undefined
  >(PERSON_DIRECTORY.find((p) => p.did !== currentDid));
  const [scope, setScope] = useState("EU manufacturing");
  const [royaltyStr, setRoyaltyStr] = useState("4.5");
  const [exclusive, setExclusive] = useState(false);
  const [terms, setTerms] = useState("cid:mock-license-terms-agreement");
  const [manualDid, setManualDid] = useState("");
  const [pickerVisible, setPickerVisible] = useState(false);

  const resolvedDid = manualDid.trim() || selectedPerson?.did || "";
  const recipientValid = isBackendLive
    ? isValidDidKey(resolvedDid)
    : /^did:/.test(resolvedDid);
  const royaltyNum = parseFloat(royaltyStr) || 0;
  const isValid =
    Boolean(resolvedDid) &&
    recipientValid &&
    scope.trim().length > 0 &&
    royaltyNum >= 0 &&
    royaltyNum <= 100 &&
    terms.trim().length > 0;

  function handleSubmit() {
    if (!isValid || !resolvedDid) return;
    onReview({
      licenseeDid: resolvedDid,
      scope: scope.trim(),
      royalty: Math.round(royaltyNum * 10) / 10,
      exclusive,
      termsCid: terms.trim(),
    });
  }

  return (
    <View className="gap-y-4">
      {/* Licensee Picker */}
      <View>
        <Text className="text-xs uppercase tracking-wider text-muted font-medium mb-1.5">
          Licensee
        </Text>
        <Pressable
          onPress={() => setPickerVisible(true)}
          className="p-3.5 rounded-xl bg-surface border border-border flex-row items-center justify-between active:bg-surface/70"
        >
          {selectedPerson ? (
            <View className="flex-row items-center flex-1 mr-2">
              <Avatar name={selectedPerson.name} size="sm" />
              <View className="ml-2.5 flex-1">
                <Text className="text-sm font-semibold text-text">
                  {selectedPerson.name}
                </Text>
                <Text className="text-xs text-muted">
                  {selectedPerson.handle}
                </Text>
              </View>
            </View>
          ) : (
            <View className="flex-row items-center">
              <Users size={18} color="#A39B8F" />
              <Text className="text-sm text-muted ml-2">
                Choose person or organization
              </Text>
            </View>
          )}
          <Text className="text-xs font-semibold text-primary">Change</Text>
        </Pressable>
        <TextInput
          value={manualDid}
          onChangeText={setManualDid}
          placeholder="…or paste a did:key licensee"
          placeholderTextColor="#A39B8F"
          autoCapitalize="none"
          autoCorrect={false}
          testID="licensee-did-input"
          accessibilityLabel="Licensee DID"
          className="p-3 rounded-xl bg-surface border border-border text-xs text-text font-mono mt-2"
        />
        {isBackendLive && manualDid.trim() && !isValidDidKey(manualDid.trim()) ? (
          <Text className="text-xs text-rose-400 mt-1">
            Enter a valid Ed25519 did:key.
          </Text>
        ) : null}
      </View>

      {/* Scope */}
      <View>
        <Text className="text-xs uppercase tracking-wider text-muted font-medium mb-1.5">
          Scope
        </Text>
        <TextInput
          value={scope}
          onChangeText={setScope}
          placeholder="e.g. EU manufacturing and commercialization"
          placeholderTextColor="#A39B8F"
          multiline
          style={{ minHeight: 44 }}
          className="p-3 rounded-xl bg-surface border border-border text-sm text-text"
        />
      </View>

      {/* Royalty % */}
      <View>
        <Text className="text-xs uppercase tracking-wider text-muted font-medium mb-1.5">
          Royalty %
        </Text>
        <TextInput
          value={royaltyStr}
          onChangeText={setRoyaltyStr}
          keyboardType="decimal-pad"
          placeholder="4.5"
          placeholderTextColor="#A39B8F"
          className="p-3 rounded-xl bg-surface border border-border text-sm text-text"
        />
        <Text className="text-xs text-muted mt-1">
          Licensee pays {royaltyStr || "0"}% of revenue derived from this IP.
        </Text>
      </View>

      {/* Exclusive Switch Row */}
      <View className="p-3.5 rounded-xl bg-surface border border-border flex-row items-center justify-between">
        <View className="flex-1 mr-3">
          <Text className="text-sm font-semibold text-text">
            Exclusive License
          </Text>
          <Text className="text-xs text-muted mt-0.5">
            No other licenses can be granted in this scope while this is active.
          </Text>
        </View>
        <Switch
          value={exclusive}
          onValueChange={setExclusive}
          thumbColor={exclusive ? "#E0A01B" : "#A39B8F"}
          trackColor={{ false: "#35302A", true: "#E0A01B40" }}
        />
      </View>

      {/* Terms CID */}
      <View>
        <Text className="text-xs uppercase tracking-wider text-muted font-medium mb-1.5">
          Terms & Agreement CID
        </Text>
        <TextInput
          value={terms}
          onChangeText={setTerms}
          placeholder="cid:agreement-hash"
          placeholderTextColor="#A39B8F"
          className="p-3 rounded-xl bg-surface border border-border text-sm text-text font-mono"
        />
      </View>

      {/* Submit Button */}
      <Pressable
        onPress={handleSubmit}
        disabled={!isValid}
        className={`w-full py-3.5 rounded-xl mt-4 items-center justify-center ${
          isValid
            ? "bg-amber-400active:bg-amber-600"
            : "bg-surface border border-border/60 opacity-40"
        }`}
      >
        <Text
          className={`text-sm font-semibold ${isValid ? "text-background" : "text-muted"}`}
        >
          Review license
        </Text>
      </Pressable>

      <PersonPickerSheet
        visible={pickerVisible}
        selectedDid={selectedPerson?.did}
        excludeDid={currentDid}
        onSelect={setSelectedPerson}
        onClose={() => setPickerVisible(false)}
      />
    </View>
  );
}
