import { T } from '@/components/ui/T';
import React from "react";
import { View, Text, Pressable, ActivityIndicator } from "react-native";
import type { GrantLicenseFormData } from "./GrantLicenseForm";
import { PERSON_DIRECTORY } from "@/utils/search";
import { ShieldCheck, ArrowLeft } from "lucide-react-native";
import { ChainStatusBadge } from "@/components/ui/ChainStatusBadge";
import type { ChainStatus } from '@/types/records';

interface LicenseReviewProps {
  data: GrantLicenseFormData;
  submitting: boolean;
  submission: { txid: string; status: ChainStatus } | null;
  onGrant: () => void;
  onBack: () => void;
  onDone: () => void;
}

export function LicenseReview({
  data,
  submitting,
  submission,
  onGrant,
  onBack,
  onDone,
}: LicenseReviewProps) {
  const licensee = PERSON_DIRECTORY.find((p) => p.did === data.licenseeDid);

  if (submission) {
    return (
      <View className="py-8 items-center px-4">
        <View className="w-16 h-16 rounded-3xl bg-emerald-500/10 items-center justify-center mb-4">
          <ShieldCheck size={36} color="#10B981" />
        </View>
        <Text className="text-xl font-semibold text-text text-center">
          {submission.status === 'confirmed' ? 'License Granted' : submission.status === 'pending' ? 'License submitted' : 'License rejected'}
        </Text>
        <View className="mt-2 mb-6">
          <ChainStatusBadge status={submission.status} size="md" />
        </View>

        <Text className="text-sm text-muted text-center max-w-[280px] mb-8">
          {submission.status === 'pending' ? 'Awaiting ledger confirmation.' : submission.txid}
        </Text>

        <Pressable
          onPress={onDone}
          className="w-full py-3.5 rounded-xl bg-amber-400active:bg-amber-600 items-center justify-center mb-3"
        >
          <Text className="text-sm font-semibold text-background"><T k="auto.bc435313ce">{"Back to project"}</T></Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="gap-y-5">
      <View className="flex-row items-center justify-between pb-2 border-b border-border/40">
        <Pressable
          onPress={onBack}
          className="flex-row items-center"
          hitSlop={6}
        >
          <ArrowLeft size={16} color="#E0A01B" />
          <Text className="text-xs text-primary font-semibold ml-1"><T k="auto.be01d17fd1">{"Edit terms"}</T></Text>
        </Pressable>
        <Text className="text-xs uppercase tracking-wider text-muted font-medium"><T k="auto.f2acdeced4">{"Summary Review"}</T></Text>
      </View>

      <View className="bg-surface border border-border rounded-2xl p-4 gap-y-3.5">
        <View className="flex-row items-center justify-between">
          <Text className="text-xs text-muted"><T k="auto.5abfca265e">{"Licensee"}</T></Text>
          <Text className="text-sm font-semibold text-text">
            {licensee?.name ?? data.licenseeDid}
          </Text>
        </View>

        <View className="flex-row items-center justify-between">
          <Text className="text-xs text-muted"><T k="auto.4651a34e4d">{"Scope"}</T></Text>
          <Text className="text-sm text-text font-medium">{data.scope}</Text>
        </View>

        <View className="flex-row items-center justify-between">
          <Text className="text-xs text-muted"><T k="auto.770986e4f9">{"Royalty Rate"}</T></Text>
          <Text className="text-base font-semibold text-primary">
            {data.royalty}%
          </Text>
        </View>

        <View className="flex-row items-center justify-between">
          <Text className="text-xs text-muted"><T k="auto.9b32845f3b">{"License Type"}</T></Text>
          <Text className="text-sm text-text">
            {data.exclusive ? "Exclusive" : "Non-exclusive"}
          </Text>
        </View>

        <View className="flex-row items-center justify-between">
          <Text className="text-xs text-muted"><T k="auto.9d38cd1bbe">{"Agreement Reference"}</T></Text>
          <Text className="text-xs font-mono text-muted">{data.termsCid}</Text>
        </View>
      </View>

      <View className="p-3.5 rounded-xl bg-background/60 border border-amber/30">
        <Text className="text-xs text-primary leading-5"><T k="auto.5f148ae817">{"This is recorded on the chain and can only be undone by revoking."}</T></Text>
      </View>

      <Pressable
        onPress={onGrant}
        disabled={submitting}
        className="w-full py-3.5 rounded-xl bg-amber-400active:bg-amber-600 items-center justify-center mt-2"
      >
        {submitting ? (
          <ActivityIndicator size="small" color="#14110C" />
        ) : (
          <Text className="text-sm font-semibold text-background"><T k="licensing.grantLicense">{"Grant license"}</T></Text>
        )}
      </Pressable>
    </View>
  );
}
