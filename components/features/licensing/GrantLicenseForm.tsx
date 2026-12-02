import { T } from '@/components/ui/T';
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
  >(isBackendLive ? undefined : PERSON_DIRECTORY.find((p) => p.did !== currentDid));
  const [scope, setScope] = useState("");
  const [royaltyStr, setRoyaltyStr] = useState("");
  const [exclusive, setExclusive] = useState(false);
  const [terms, setTerms] = useState("");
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
        <Text className="text-xs uppercase tracking-wider text-muted font-medium mb-1.5"><T k="auto.5abfca265e">{"Licensee"}</T></Text>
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
              <Text className="text-sm text-muted ml-2"><T k="auto.f8b1e5addd">{"Choose person or organization"}</T></Text>
            </View>
          )}
          <Text className="text-xs font-semibold text-primary"><T k="auto.64fbd995d3">{"Change"}</T></Text>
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
          <Text className="text-xs text-rose-400 mt-1"><T k="auto.7164fec538">{"Enter a valid Ed25519 did:key."}</T></Text>
        ) : null}
      </View>

      {/* Scope */}
      <View>
        <Text className="text-xs uppercase tracking-wider text-muted font-medium mb-1.5"><T k="auto.4651a34e4d">{"Scope"}</T></Text>
        <TextInput
          value={scope}
          onChangeText={setScope}
          placeholder="e.g. Territory, field of use, or channel"
          placeholderTextColor="#A39B8F"
          multiline
          style={{ minHeight: 44 }}
          className="p-3 rounded-xl bg-surface border border-border text-sm text-text"
        />
      </View>

      {/* Royalty % */}
      <View>
        <Text className="text-xs uppercase tracking-wider text-muted font-medium mb-1.5"><T k="auto.aa2e1a9844">{"Royalty %"}</T></Text>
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
          <Text className="text-sm font-semibold text-text"><T k="auto.1a87fa4766">{"Exclusive License"}</T></Text>
          <Text className="text-xs text-muted mt-0.5"><T k="auto.74ad120743">{"No other licenses can be granted in this scope while this is active."}</T></Text>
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
        <Text className="text-xs uppercase tracking-wider text-muted font-medium mb-1.5"><T k="auto.51b3b04f5e">{"Terms & Agreement CID"}</T></Text>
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
        ><T k="auto.675eee3d9c">{"Review license"}</T></Text>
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
