import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PublishDraft, PublishVisibility } from '@/types/publish';

interface PublishState {
  draft: PublishDraft;
  hasHydrated: boolean;
  setDraft: (draft: PublishDraft) => void;
  updateDraft: (draft: Partial<PublishDraft>) => void;
  resetDraft: () => void;
  setDraftFromResume: (draft: Partial<PublishDraft>) => void;
  resumeDraft: (draft: Partial<PublishDraft>) => void;
  setHasHydrated: (value: boolean) => void;
}

const defaultDraft: PublishDraft = {
  files: [],
  title: '',
  description: '',
  category: 'Ideas',
  visibility: 'private',
  protection: null,
  fingerprint: '',
  feeTokens: 0,
  feeUsd: 0,
  agreement: false,
  license: "proprietary",
  jurisdictions: ["US", "EP", "GB"],
  coAuthors: [],
  timestampOnly: false,
};

export const usePublishStore = create<PublishState>()(
  persist(
    (set) => ({
      draft: defaultDraft,
      hasHydrated: false,
      setDraft: (draft) => set({ draft }),
      updateDraft: (draft) => set((state) => ({ draft: { ...state.draft, ...draft } })),
      resetDraft: () => set({ draft: defaultDraft }),
      setDraftFromResume: (draft) => set((state) => ({ draft: { ...state.draft, ...draft } })),
      resumeDraft: (draft) => set((state) => ({ draft: { ...state.draft, ...draft } })),
      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: 'idif-publish-draft',
      version: 2,
      migrate: (persistedState, version) => {
        const state = persistedState as Partial<PublishState> | undefined;
        if (version < 2 && state?.draft) return { ...state, draft: { ...defaultDraft, ...state.draft, license: state.draft.license ?? 'proprietary', jurisdictions: state.draft.jurisdictions ?? ['US', 'EP', 'GB'], coAuthors: state.draft.coAuthors ?? [], timestampOnly: state.draft.timestampOnly ?? false } };
        return state as PublishState;
      },
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);

export function hasPublishDraft(): boolean {
  const draft = usePublishStore.getState().draft;
  return draft.files.length > 0 || Boolean(draft.title || draft.description || draft.protection || draft.agreement);
}

export function getVisibilityLabel(visibility: PublishVisibility): string {
  switch (visibility) {
    case 'private':
      return 'Private';
    case 'invite':
      return 'Invite-only';
    case 'public':
      return 'Public';
    default:
      return 'Private';
  }
}
