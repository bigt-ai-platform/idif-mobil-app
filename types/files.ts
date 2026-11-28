export type SortKey = 'name' | 'date' | 'size';
export type ViewMode = 'list' | 'grid';

export interface StorageFolder {
  id: string;
  name: string;
  color: 'amber' | 'green' | 'orange' | 'rose';
  iconName: string;
  itemCount: number;
  sizeBytes: number;
  lastModified: string;
}

export interface StoredFile {
  id: string;
  folderId: string;
  name: string;
  extension: string;
  sizeBytes: number;
  uploadedAt: string;
  status: 'encrypted' | 'sealed' | 'signed' | 'attested';
  projectId: string | null;
  /** Live uploads: content-gateway CID and mime. */
  cid?: string;
  mime?: string;
}
