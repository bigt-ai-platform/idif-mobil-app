export interface Certificate {
  projectId: string;
  projectTitle: string;
  fingerprint: string; // SHA-256 hex
  txId: string;
  network: string;
  blockNumber: string;
  protectionType: string;
  timestamp: string; // ISO
  inventorName: string;
  verificationUrl: string;
}

export interface VerificationResult {
  matched: boolean;
  fingerprint: string;
  matchedProjectTitle?: string;
  matchedTimestamp?: string;
}
