/**
 * dai board tasks (`social.dai-task`).
 *
 * Reads come from the dai service's `/board` projection; writes are
 * author-signed records anchored through the same indexer as every other
 * social record. The board stores the task `spec` and lifecycle status; the
 * app's project association rides in a `project:<id>` tag.
 */
import { request } from './backend/http';
import { chainService } from './chainService';
import { randomHex } from './backend/records';
import { isBackendLive } from './backend/config';
import { useLedgerStore } from '@/store/ledgerStore';
import { useAuthStore } from '@/store/authStore';

export type BoardTaskStatus =
  | 'pending'
  | 'claimed'
  | 'done'
  | 'blocked'
  | 'archived';

export interface BoardTask {
  id: string;
  title: string;
  spec?: string | null;
  status: BoardTaskStatus | string;
  priority: number;
  tags: string[];
  result?: string | null;
  updatedAt: number;
}

export const taskService = {
  async list(did?: string): Promise<BoardTask[]> {
    const viewer = did ?? useAuthStore.getState().activeDid;
    try {
      const res = await request<{ tasks?: BoardTask[] }>(
        'dai',
        `/board?did=${encodeURIComponent(viewer)}`,
        { method: 'GET', token: null },
      );
      return res.tasks ?? [];
    } catch {
      return [];
    }
  },

  async create(input: {
    title: string;
    spec?: string;
    projectId?: string;
  }): Promise<string> {
    const taskId = randomHex(32);
    // dai's chain schema caps task tags at 32 chars. A 64-hex project id does
    // not fit, so only include the tag when it fits; the board still anchors
    // the task and the project association remains an app-side hint.
    const projectTag = input.projectId ? `project:${input.projectId}` : undefined;
    const tags = projectTag && projectTag.length <= 32 ? [projectTag] : undefined;
    await chainService.anchor(
      'dai-task',
      {
        taskId,
        title: input.title.trim(),
        // The dai board schema calls the body `spec`, and lifecycle starts at
        // `pending` (there is no `open` state on chain).
        spec: input.spec?.trim() || '',
        status: 'pending',
        projectId: input.projectId,
        tags,
      } as never,
      { to: taskId },
    );
    return taskId;
  },

  async setStatus(
    taskId: string,
    status: 'in-progress' | 'done' | 'blocked' | 'archived',
  ): Promise<void> {
    if (!isBackendLive) {
      const ledger = useLedgerStore.getState();
      const existing = ledger.records.find(
        (record) =>
          record.type === 'dai-task' &&
          (record.payload as { taskId?: string }).taskId === taskId,
      );
      if (existing) {
        ledger.update(existing.txid, {
          payload: { ...existing.payload, status } as never,
          status: 'confirmed',
          final: true,
        });
      }
      return;
    }
    await chainService.anchor(
      'dai-task',
      {
        taskId,
        // The chain treats a title on a transition as a rename; omit it.
        title: '',
        status,
      } as never,
      { to: taskId },
    );
  },

  projectIdOf(task: BoardTask): string | undefined {
    const tag = task.tags.find((entry) => entry.startsWith('project:'));
    return tag ? tag.slice('project:'.length) : undefined;
  },
};
