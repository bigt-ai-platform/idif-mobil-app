/** Core domain types for the IDIF app */

// ─── User ─────────────────────────────────────────────────────────────────────

export type UserTier = 'FREE' | 'PRO' | 'ENTERPRISE';

export interface User {
  id: string;
  name: string;
  username: string; // Pschentrix ID
  email: string;
  avatarUrl: string;
  bio: string;
  role: string;
  tier: UserTier;
  walletBalance: number; // in USD
  joinedAt: string; // ISO date
  projectCount: number;
  collaboratorCount: number;
}

// ─── Project ──────────────────────────────────────────────────────────────────

export type ProjectStatus = 'draft' | 'published' | 'pending' | 'failed';
export type IPKind = 'patent' | 'copyright' | 'trademark' | 'tradesecret' | 'design';
export type LicenseType = 'proprietary' | 'open' | 'custom';
export interface ProjectVersion { version: string; date: string; fingerprint: string; fileCount: number; }
export type FileType = 'pdf' | 'doc' | 'image' | 'video' | 'audio' | 'other';

export interface ProjectFile {
  id: string;
  name: string;
  type: FileType;
  sizeBytes: number;
  uploadedAt: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  status: ProjectStatus;
  /** SHA-256 hash of the project content */
  hash: string;
  /** Blockchain transaction ID — null if not yet published */
  txId: string | null;
  folderId: string | null;
  ownerId: string;
  collaborators: string[]; // User IDs
  files: ProjectFile[];
  tags: string[];
  createdAt: string;
  publishedAt: string | null;
  category: string;
  isPublic: boolean;
  ipKind?: IPKind;
  license?: LicenseType;
  jurisdictions?: string[];
  coAuthors?: string[];
  versions?: ProjectVersion[];
  validated?: boolean;
  milestonesReached?: number;
}

// ─── Folder ───────────────────────────────────────────────────────────────────

export type FolderColorName = 'blue' | 'yellow' | 'red' | 'teal';

export interface Folder {
  id: string;
  name: string;
  color: FolderColorName;
  projectCount: number;
  ownerId: string;
  createdAt: string;
}

// ─── Collaborator ─────────────────────────────────────────────────────────────

export type CollaboratorRole = 'viewer' | 'editor' | 'admin';
export type CollaboratorStatus = 'active' | 'pending' | 'removed';

export interface Collaborator {
  id: string;
  userId: string;
  projectId: string;
  name: string;
  avatarUrl: string;
  role: CollaboratorRole;
  status: CollaboratorStatus;
  payRate: number; // per contribution, USD
  totalEarned: number;
  joinedAt: string;
}

// ─── Funding ──────────────────────────────────────────────────────────────────

export type CampaignStatus = 'active' | 'completed' | 'draft' | 'cancelled';

export interface Campaign {
  id: string;
  projectId: string;
  title: string;
  description: string;
  goal: number; // USD
  raised: number; // USD
  backerCount: number;
  status: CampaignStatus;
  startDate: string;
  endDate: string;
  coverImageUrl: string;
  perks: CampaignPerk[];
}

export interface CampaignPerk {
  id: string;
  title: string;
  amount: number;
  description: string;
  backerCount: number;
}

export interface Supporter {
  id: string;
  name: string;
  avatarUrl: string;
  amount: number;
  perkId: string | null;
  message: string;
  backedAt: string;
}

// ─── Wallet & Transactions ────────────────────────────────────────────────────

export type TransactionType = 'credit' | 'debit' | 'fee' | 'payout';
export type TransactionStatus = 'completed' | 'pending' | 'failed';

export interface Transaction {
  id: string;
  type: TransactionType;
  status: TransactionStatus;
  amount: number; // USD
  description: string;
  projectId: string | null;
  createdAt: string;
  txId: string | null; // blockchain tx
}

// ─── Notifications ────────────────────────────────────────────────────────────

export type NotificationType =
  | 'publish_success'
  | 'publish_failed'
  | 'collaborator_invited'
  | 'collaborator_accepted'
  | 'funding_received'
  | 'payout_complete'
  | 'milestone_reached'
  | 'system';

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  isRead: boolean;
  projectId: string | null;
  createdAt: string;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface AuthSession {
  userId: string;
  token: string;
  expiresAt: string;
}
