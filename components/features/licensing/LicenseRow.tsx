import { T } from '@/components/ui/T';
import React from "react";
import { View, Text, Pressable } from "react-native";
import type { ProjectedLicense } from "@/domain/projectors";
import { ChainStatusBadge } from "@/components/ui/ChainStatusBadge";
import { PERSON_DIRECTORY } from "@/utils/search";

interface LicenseRowProps {
  license: ProjectedLicense;
  isOwner?: boolean;
  onPress?: () => void;
  onRevoke?: (license: ProjectedLicense) => void;
  last?: boolean;
}

export function LicenseRow({
  license,
  isOwner,
  onPress,
  onRevoke,
  last,
}: LicenseRowProps) {
  const licenseePerson = PERSON_DIRECTORY.find(
    (p) => p.did === license.licensee,
  );
  const licenseeName =
    licenseePerson?.name ?? license.licensee.replace("did:idif:", "");
  const licenseeHandle =
    licenseePerson?.handle ?? `@${license.licensee.slice(9, 17)}`;

  return (
    <Pressable
      onPress={onPress}
      className={`py-3.5 flex-row items-center justify-between active:bg-surface/50 ${
        !last ? "border-b border-border/30" : ""
      }`}
    >
      <View className="flex-1 mr-3">
        <View className="flex-row items-center gap-2 mb-1 flex-wrap">
          <Text className="text-sm font-semibold text-text">
            {licenseeName}
          </Text>
          <Text className="text-xs text-muted">{licenseeHandle}</Text>
          <Text
            className={`text-[11px] font-medium capitalize ${
              license.status === "active" ? "text-emerald-400" : "text-red-400"
            }`}
          >
            {license.status}
          </Text>
          <ChainStatusBadge status={license.chainStatus} size="sm" />
        </View>

        <Text className="text-xs text-muted" numberOfLines={1}>
          {license.scope} · {license.exclusive ? "Exclusive" : "Non-exclusive"}
        </Text>
      </View>

      <View className="items-end gap-y-1">
        <Text className="text-[17px] font-semibold text-primary">
          {license.royalty}%
        </Text>
        {isOwner && license.status === "active" && onRevoke && (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onRevoke(license);
            }}
            hitSlop={6}
          >
            <Text className="text-xs text-red-400 font-medium"><T k="licensing.revoke">{"Revoke"}</T></Text>
          </Pressable>
        )}
      </View>
    </Pressable>
  );
}
