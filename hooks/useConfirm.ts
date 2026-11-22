import { useRef, useCallback } from 'react';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';

/**
 * Convenience hook for controlling a BottomSheetModal ref.
 * Returns the ref and present/dismiss handlers.
 */
export function useConfirm() {
  const sheetRef = useRef<BottomSheetModal>(null);

  const present = useCallback(() => {
    sheetRef.current?.present();
  }, []);

  const dismiss = useCallback(() => {
    sheetRef.current?.dismiss();
  }, []);

  return { sheetRef, present, dismiss };
}
