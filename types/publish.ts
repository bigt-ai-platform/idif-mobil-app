export type PublishProtection =
  | "patent"
  | "trademark"
  | "copyright"
  | "tradesecret"
  | "design";

export type PublishVisibility = "private" | "invite" | "public";
export type DraftFileStatus = "uploading" | "done" | "failed";
export type PublishCategory =
  | "Mobile Apps"
  | "Projects"
  | "Prototypes"
  | "Ideas";

export type Category = PublishCategory;

export interface DraftFile {
  id: string;
  name: string;
  uri: string;
  sizeBytes: number;
  mimeType: string;
  status: DraftFileStatus;
  progress: number;
  error?: string;
}

export type JurisdictionCode = "US" | "EP" | "GB" | "DE" | "CN" | "IN" | "CA" | "AU" | "JP" | "KR";

export interface PublishDraft {
  files: DraftFile[];
  title: string;
  description: string;
  category: PublishCategory;
  visibility: PublishVisibility;
  protection: PublishProtection | null;
  fingerprint: string;
  feeTokens: number;
  feeUsd: number;
  agreement: boolean;
  license: "proprietary" | "open" | "custom";
  jurisdictions: JurisdictionCode[];
  coAuthors: string[];
  timestampOnly: boolean;
  /**
   * Result of a successful IP registration that happened before the workspace
   * step failed. Kept so a retry does not anchor a second registration.
   */
  ipRegistration?: {
    ipId: string;
    txid: string;
    docCid: string;
    docHash: string;
    /** Title committed by the registration; a changed title needs a new one. */
    title: string;
    /** Selected-file set at registration time; changed files need a new one. */
    filesKey: string;
  };
}

export interface PublishResult {
  success: boolean;
  projectId: string;
  txId: string;
  fingerprint: string;
  timestamp: string;
}

export const CATEGORY_OPTIONS: readonly PublishCategory[] = [
  "Mobile Apps",
  "Projects",
  "Prototypes",
  "Ideas",
] as const;

export const PROTECTION_OPTIONS: Array<{
  key: PublishProtection;
  title: string;
  description: string;
  bestFor: string;
}> = [
  {
    key: "patent",
    title: "Patent",
    description: "Protect novel technical inventions and functional claims.",
    bestFor: " new methods, systems, and technical inventions.",
  },
  {
    key: "trademark",
    title: "Trademark",
    description: "Protect names, brands, and commercial identity.",
    bestFor: " brand names, taglines, and product identity.",
  },
  {
    key: "copyright",
    title: "Copyright",
    description: "Protect writing, code, designs, and creative works.",
    bestFor: " written materials, code, and creative assets.",
  },
  {
    key: "tradesecret",
    title: "Trade secret",
    description: "Protect confidential know-how and internal methods.",
    bestFor: " systems, recipes, confidential processes, and know-how.",
  },
  {
    key: "design",
    title: "Design",
    description: "Protect the visual appearance or ornamental features of a product.",
    bestFor: " product shapes, visual layouts, and ornamental features.",
  },
];

export const VISIBILITY_OPTIONS: Array<{
  key: PublishVisibility;
  label: string;
  description: string;
}> = [
  {
    key: "private",
    label: "Private",
    description: "Only you and your selected collaborators.",
  },
  {
    key: "invite",
    label: "Invite-only",
    description: "Share with trusted collaborators and reviewers.",
  },
  {
    key: "public",
    label: "Public",
    description: "Publish to the IDIF public registry.",
  },
];
