import type { Folder } from '@/types';

export const mockFolders: Folder[] = [
  {
    id: 'folder_001',
    name: 'Design Projects',
    color: 'blue',
    projectCount: 3,
    ownerId: 'usr_001',
    createdAt: '2025-04-01T00:00:00Z',
  },
  {
    id: 'folder_002',
    name: 'Blockchain Ventures',
    color: 'teal',
    projectCount: 2,
    ownerId: 'usr_001',
    createdAt: '2025-06-15T00:00:00Z',
  },
  {
    id: 'folder_003',
    name: 'Enterprise APIs',
    color: 'yellow',
    projectCount: 2,
    ownerId: 'usr_001',
    createdAt: '2025-08-20T00:00:00Z',
  },
  {
    id: 'folder_004',
    name: 'Creative Work',
    color: 'red',
    projectCount: 1,
    ownerId: 'usr_001',
    createdAt: '2025-10-10T00:00:00Z',
  },
];
