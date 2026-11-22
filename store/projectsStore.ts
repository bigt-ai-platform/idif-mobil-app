import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Project } from '@/types';

interface ProjectsState {
  projects: Project[];
  selectedProjectId: string | null;
  filterTab: 'all' | 'published' | 'draft' | 'pending';
  searchQuery: string;
  setProjects: (projects: Project[]) => void;
  upsertProject: (project: Project) => void;
  deleteProject: (id: string) => void;
  renameProject: (id: string, title: string) => void;
  setSelectedProject: (id: string | null) => void;
  setFilterTab: (tab: 'all' | 'published' | 'draft' | 'pending') => void;
  setSearchQuery: (q: string) => void;
}

export const useProjectsStore = create<ProjectsState>()(
  persist(
    (set) => ({
      projects: [],
      selectedProjectId: null,
      filterTab: 'all',
      searchQuery: '',
      setProjects: (projects) => set({ projects }),
      upsertProject: (project) =>
        set((state) => {
          const exists = state.projects.some((p) => p.id === project.id);
          return {
            projects: exists
              ? state.projects.map((p) => (p.id === project.id ? project : p))
              : [project, ...state.projects],
          };
        }),
      deleteProject: (id) =>
        set((state) => ({ projects: state.projects.filter((p) => p.id !== id) })),
      renameProject: (id, title) =>
        set((state) => ({
          projects: state.projects.map((p) => (p.id === id ? { ...p, title } : p)),
        })),
      setSelectedProject: (id) => set({ selectedProjectId: id }),
      setFilterTab: (tab) => set({ filterTab: tab }),
      setSearchQuery: (q) => set({ searchQuery: q }),
    }),
    {
      name: 'idif-projects',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ projects: s.projects }),
    }
  )
);
