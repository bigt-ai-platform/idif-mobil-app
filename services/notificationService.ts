import { mockDelay } from './mockDelay';
import { mockNotifications } from '@/data/notifications';
import type { Notification } from '@/types';

let notifications = [...mockNotifications];

export const notificationService = {
  async list(): Promise<Notification[]> {
    return mockDelay([...notifications]);
  },

  async markRead(id: string): Promise<void> {
    notifications = notifications.map((n) =>
      n.id === id ? { ...n, isRead: true } : n
    );
    await mockDelay(null, 200, 400);
  },

  async markAllRead(): Promise<void> {
    notifications = notifications.map((n) => ({ ...n, isRead: true }));
    await mockDelay(null, 200, 400);
  },

  getUnreadCount(): number {
    return notifications.filter((n) => !n.isRead).length;
  },
};
