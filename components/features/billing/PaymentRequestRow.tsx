import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { ProjectedPaymentRequest } from "../../../domain/projectors";
import { USD_PER_BIG } from "../../../constants/config";
import { shortenHash } from "../../../utils/format";
import { useT } from "@/hooks/useT";
import { useNow } from "@/hooks/useNow";
import { Icon } from "../../ui/Icon";
import { QrCode, XCircle, ExternalLink } from "lucide-react-native";

interface PaymentRequestRowProps {
  request: ProjectedPaymentRequest;
  mode: "received" | "sent";
  onPay?: (request: ProjectedPaymentRequest) => void;
  onCancel?: (request: ProjectedPaymentRequest) => void;
  onShowQR?: (request: ProjectedPaymentRequest) => void;
}

export function PaymentRequestRow({
  request,
  mode,
  onPay,
  onCancel,
  onShowQR,
}: PaymentRequestRowProps) {
  const { t } = useT();

  const usdValue =
    request.token === "BIG" ? request.amount * USD_PER_BIG : request.amount;

  const dueTime = new Date(request.due).getTime();
  const now = useNow();
  const diffDays = Math.ceil((dueTime - now) / (1000 * 60 * 60 * 24));
  const isOverdue = diffDays < 0;

  const dueText = isOverdue
    ? t("billing.overdue", "Overdue")
    : diffDays === 0
      ? t("billing.dueToday", "Due today")
      : t("billing.dueInDays", `Due in ${diffDays}d`, { days: diffDays });

  const statusColor =
    request.status === "paid"
      ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
      : request.status === "cancelled"
        ? "bg-stone-500/15 border-stone-500/30 text-stone-400"
        : "bg-amber-500/15 border-amber-500/30 text-primary/90";

  const personLabel =
    mode === "received"
      ? `${t("billing.from", "From")}: ${shortenHash(request.fromDid, 6)}`
      : `${t("billing.to", "To")}: ${shortenHash(request.to, 6)}`;

  return (
    <View className="p-4 rounded-2xl mb-3 bg-[#25211B] border border-[#35302A]">
      <View className="flex-row items-center justify-between mb-1.5">
        <Text className="text-[#A39B8F] text-xs font-mono">{personLabel}</Text>
        <View
          className={`px-2 py-0.5 rounded-full border ${statusColor.split(" ").slice(0, 2).join(" ")}`}
        >
          <Text
            className={`text-[10px] font-semibold uppercase ${statusColor.split(" ").slice(2).join(" ")}`}
          >
            {request.status}
          </Text>
        </View>
      </View>

      <View className="flex-row items-baseline justify-between mb-1">
        <View className="flex-row items-baseline gap-1.5">
          <Text className="text-white text-lg font-bold">
            {request.amount} {request.token}
          </Text>
          <Text className="text-[#A39B8F] text-xs">
            ≈ ${usdValue.toFixed(2)} USD
          </Text>
        </View>
        <Text
          className={`text-xs font-medium ${isOverdue ? "text-rose-400" : "text-[#A39B8F]"}`}
        >
          {dueText}
        </Text>
      </View>

      {request.memo ? (
        <Text className="text-[#D3CBBF] text-xs mb-3 italic">
          &quot;{request.memo}&quot;
        </Text>
      ) : null}

      {request.status === "open" && (
        <View className="flex-row items-center justify-end gap-2 mt-2 pt-2 border-t border-[#35302A]">
          {mode === "received" && onPay && (
            <TouchableOpacity
              onPress={() => onPay(request)}
              className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 active:bg-amber-600"
            >
              <Icon icon={ExternalLink} size={14} color="#14110C" />
              <Text className="text-[#14110C] text-xs font-bold">
                {t("billing.pay", "Pay")}
              </Text>
            </TouchableOpacity>
          )}

          {mode === "sent" && (
            <>
              {onShowQR && (
                <TouchableOpacity
                  onPress={() => onShowQR(request)}
                  className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D1A16] border border-[#35302A]"
                >
                  <Icon icon={QrCode} size={14} color="#E0A01B" />
                  <Text className="text-primary/90 text-xs font-semibold">
                    {t("billing.showQR", "QR")}
                  </Text>
                </TouchableOpacity>
              )}
              {onCancel && (
                <TouchableOpacity
                  onPress={() => onCancel(request)}
                  className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/30"
                >
                  <Icon icon={XCircle} size={14} color="#F43F5E" />
                  <Text className="text-rose-400 text-xs font-semibold">
                    {t("billing.cancel", "Cancel")}
                  </Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
      )}
    </View>
  );
}
