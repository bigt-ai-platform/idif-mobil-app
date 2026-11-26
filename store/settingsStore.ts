import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { resolveLocale, type AppLocale } from '@/constants/config';
import i18n from '@/i18n';

const deviceLocale: AppLocale = resolveLocale(getLocales()[0]?.languageCode);

export type SettlementFailureReason =
  | 'none'
  | 'insufficient_funds'
  | 'timeout'
  | 'wrong_amount'
  | 'wrong_recipient';

interface SettingsState {
  simulateFailure: boolean;
  settlementFailureReason: SettlementFailureReason;
  previewEscrow: boolean;
  showTechDetails: boolean;
  filesSortKey: 'name' | 'date' | 'size';
  filesViewMode: 'list' | 'grid';
  locale: AppLocale;
  smartIdEnabled: boolean;
  autoLockMinutes: number;
  pseudoGermanEnabled: boolean;
  /** Whether the user has acknowledged the risk disclosure at least once */
  riskAcknowledged: boolean;
  setPseudoGermanEnabled: (v: boolean) => void;
  resetLocalData: () => Promise<void>;
  setLocale: (locale: AppLocale) => void;
  setSmartIdEnabled: (v: boolean) => void;
  setAutoLockMinutes: (v: number) => void;
  setSimulateFailure: (value: boolean) => void;
  setSettlementFailureReason: (reason: SettlementFailureReason) => void;
  setPreviewEscrow: (value: boolean) => void;
  setShowTechDetails: (value: boolean) => void;
  setFilesSortKey: (key: 'name' | 'date' | 'size') => void;
  setFilesViewMode: (mode: 'list' | 'grid') => void;
  setRiskAcknowledged: (v: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      simulateFailure: false,
      settlementFailureReason: 'none',
      previewEscrow: false,
      showTechDetails: false,
      pseudoGermanEnabled: false,
      riskAcknowledged: false,
      filesSortKey: 'date',
      filesViewMode: 'list',
      locale: deviceLocale,
      smartIdEnabled: true,
      autoLockMinutes: 5,
      setPseudoGermanEnabled: (pseudoGermanEnabled) => set({ pseudoGermanEnabled }),
      resetLocalData: async () => {
        const keys = await AsyncStorage.getAllKeys();
        const localKeys = keys.filter((k) => k.startsWith('idif-') || k.startsWith('idif_'));
        await AsyncStorage.multiRemove(localKeys);
        set({
          simulateFailure: false,
          settlementFailureReason: 'none',
          previewEscrow: false,
          showTechDetails: false,
          pseudoGermanEnabled: false,
        });
      },
      setLocale: (locale) => {
        void i18n.changeLanguage(locale);
        set({ locale });
      },
      setSmartIdEnabled: (smartIdEnabled) => set({ smartIdEnabled }),
      setAutoLockMinutes: (autoLockMinutes) => set({ autoLockMinutes }),
      setSimulateFailure: (value) => set({ simulateFailure: value }),
      setSettlementFailureReason: (settlementFailureReason) => set({ settlementFailureReason }),
      setPreviewEscrow: (previewEscrow) => set({ previewEscrow }),
      setShowTechDetails: (value) => set({ showTechDetails: value }),
      setFilesSortKey: (key) => set({ filesSortKey: key }),
      setFilesViewMode: (mode) => set({ filesViewMode: mode }),
      setRiskAcknowledged: (v) => set({ riskAcknowledged: v }),
    }),
    {
      name: 'idif-settings',
      version: 3,
      migrate: (persisted: any) => {
        if (persisted && typeof persisted === 'object') {
          const rest = { ...persisted };
          delete rest.userPin;
          return rest;
        }
        return persisted;
      },
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        if (state?.locale) {
          void i18n.changeLanguage(state.locale);
        }
      },
    }
  )
);
