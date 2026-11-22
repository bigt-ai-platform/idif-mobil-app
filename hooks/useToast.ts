import { useCallback, useRef } from 'react';
import { useToastStore } from '@/store/toastStore';

export type ToastVariant = 'success' | 'error' | 'info';

/**
 * Returns a show() helper that triggers a toast notification.
 */
export function useToast() {
  const show = useToastStore((s) => s.show);
  return { show };
}
