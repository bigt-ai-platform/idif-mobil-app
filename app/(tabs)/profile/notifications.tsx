import React, { useState, useMemo, useEffect } from "react";
import { View, ScrollView, StatusBar, Text, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Header } from "@/components/ui/Header";
import {
  NotificationFilters,
  NotificationGroup,
  NotificationsEmpty,
  type NotificationFilterKey,
} from "@/components/features/notifications";
import { useIdifState } from "@/hooks/useIdifState";
import { useAuthStore } from "@/store/authStore";
import { useProfileStore } from "@/store/profileStore";
import type { NotificationItem } from "@/domain/projectors";
import { useNow } from "@/hooks/useNow";
import { useT } from "@/hooks/useT";
import { listNotifications, type NotificationDto } from "@/services/backend/api";
import { isBackendLive } from "@/services/backend/config";

export default function NotificationsScreen() {
  const router = useRouter();
  const { t } = useT();
  const state = useIdifState();
  const activeDid = useAuthStore((s) => s.activeDid);

  const readIds = useProfileStore((s) => s.readNotificationIds);
  const dismissedIds = useProfileStore((s) => s.dismissedNotificationIds);
  const markRead = useProfileStore((s) => s.markNotificationRead);
  const markAllRead = useProfileStore((s) => s.markAllNotificationsRead);
  const dismiss = useProfileStore((s) => s.dismissNotification);

  const [filter, setFilter] = useState<NotificationFilterKey>("all");
  const [serverNotifications, setServerNotifications] = useState<
    NotificationItem[]
  >([]);

  useEffect(() => {
    if (!isBackendLive || !activeDid) return;
    let cancelled = false;
    listNotifications(activeDid)
      .then((rows: NotificationDto[]) => {
        if (cancelled) return;
        setServerNotifications(
          rows.map((row) => ({
            id: `server-${row.id}`,
            title: row.title || row.body || "Notification",
            body: row.body,
            ts: new Date(row.ts ?? Date.now()).toISOString(),
            forDid: activeDid,
            type: row.type ?? "server",
            read: row.read,
          })),
        );
      })
      .catch(() => {
        // The projection-derived notifications still render if feed-api is down.
      });
    return () => {
      cancelled = true;
    };
  }, [activeDid]);

  // Filter notifications for activeDid and not dismissed
  const activeNotifications = useMemo(() => {
    const seen = new Set<string>();
    return [...serverNotifications, ...state.notifications].filter((n) => {
      if (n.forDid && n.forDid !== activeDid) return false;
      if (dismissedIds.includes(n.id)) return false;
      if (seen.has(n.id)) return false;
      seen.add(n.id);
      return true;
    });
  }, [state.notifications, serverNotifications, activeDid, dismissedIds]);

  // Apply tab filter
  const filteredNotifications = useMemo(() => {
    switch (filter) {
      case "invitations":
        return activeNotifications.filter((n) => n.type === "invitation");
      case "funding":
        return activeNotifications.filter(
          (n) =>
            n.type === "pledge-received" ||
            n.type === "milestone-reached" ||
            n.campaignId,
        );
      case "tasks":
        return activeNotifications.filter((n) => n.type === "task");
      case "account":
        return activeNotifications.filter(
          (n) =>
            n.type === "billing" ||
            n.type === "identity" ||
            n.type === "transfer" ||
            n.type === "license",
        );
      case "all":
      default:
        return activeNotifications;
    }
  }, [activeNotifications, filter]);

  // Split into Today vs Earlier (last 24 hours vs before)
  const now = useNow();
  const oneDayAgo = now - 24 * 60 * 60 * 1000;
  const todayItems: NotificationItem[] = [];
  const earlierItems: NotificationItem[] = [];

  filteredNotifications.forEach((n) => {
    const time = n.ts ? Date.parse(n.ts) : 0;
    if (time >= oneDayAgo) {
      todayItems.push(n);
    } else {
      earlierItems.push(n);
    }
  });

  const allReadIds = useMemo(
    () => [
      ...readIds,
      ...serverNotifications.filter((item) => item.read).map((item) => item.id),
    ],
    [readIds, serverNotifications],
  );

  const handleMarkAllRead = () => {
    markAllRead(activeNotifications.map((n) => n.id));
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <StatusBar barStyle="light-content" backgroundColor="#14110C" />
      <Header
        title={t("notifications.title", "Notifications")}
        onBack={() => router.back()}
        rightElement={
          activeNotifications.length > 0 ? (
            <Pressable onPress={handleMarkAllRead} hitSlop={8}>
              <Text className="text-xs font-semibold text-primary">
                {t("notifications.markAllRead", "Mark all read")}
              </Text>
            </Pressable>
          ) : undefined
        }
      />

      <NotificationFilters activeFilter={filter} onChangeFilter={setFilter} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingVertical: 16, paddingBottom: 40 }}
      >
        {filteredNotifications.length === 0 ? (
          <NotificationsEmpty />
        ) : (
          <>
            <NotificationGroup
              title={t("notifications.today", "Today")}
              items={todayItems}
              readIds={allReadIds}
              onMarkRead={markRead}
              onDismiss={dismiss}
            />
            <NotificationGroup
              title={t("notifications.earlier", "Earlier")}
              items={earlierItems}
              readIds={allReadIds}
              onMarkRead={markRead}
              onDismiss={dismiss}
            />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
