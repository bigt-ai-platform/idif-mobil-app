import { mockDelay } from './mockDelay';
import { mockProjects } from '@/data/projects';
import type { Project, ProjectStatus } from '@/types';

// In-memory mutable store for this session
let projects = [...mockProjects];

export const projectService = {
  async list(): Promise<Project[]> {
    return mockDelay([...projects]);
  },

  async getById(id: string): Promise<Project> {
    const project = projects.find((p) => p.id === id);
    if (!project) throw new Error('Project not found.');
    return mockDelay({ ...project });
  },

  async create(
    data: Pick<Project, 'title' | 'description' | 'category' | 'tags' | 'isPublic' | 'folderId'>
  ): Promise<Project> {
    const now = new Date().toISOString();
    const newProject: Project = {
      id: 'proj_' + Math.random().toString(36).slice(2),
      ...data,
      status: 'draft',
      hash: '',
      txId: null,
      ownerId: 'usr_001',
      collaborators: [],
      files: [],
      createdAt: now,
      publishedAt: null,
    };
    projects = [newProject, ...projects];
    return mockDelay(newProject, 600, 1000);
  },

  async publish(projectId: string): Promise<Project> {
    // Simulate multi-step blockchain publishing
    await mockDelay(null, 1000, 1500); // step 1: fingerprint
    await mockDelay(null, 800, 1200); // step 2: submit tx
    await mockDelay(null, 600, 1000); // step 3: confirm

    projects = projects.map((p) => {
      if (p.id !== projectId) return p;
      return {
        ...p,
        status: 'published' as ProjectStatus,
        hash: generateMockHash(),
        txId: generateMockTxId(),
        publishedAt: new Date().toISOString(),
      };
    });
    const updated = projects.find((p) => p.id === projectId);
    if (!updated) throw new Error('Project not found.');
    return { ...updated };
  },

  async updateStatus(projectId: string, status: ProjectStatus): Promise<Project> {
    projects = projects.map((p) =>
      p.id === projectId ? { ...p, status } : p
    );
    const updated = projects.find((p) => p.id === projectId);
    if (!updated) throw new Error('Project not found.');
    return mockDelay({ ...updated });
  },
};

function generateMockHash(): string {
  return Array.from({ length: 64 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join('');
}

function generateMockTxId(): string {
  return (
    '0x' +
    Array.from({ length: 64 }, () =>
      Math.floor(Math.random() * 16).toString(16)
    ).join('')
  );
}
