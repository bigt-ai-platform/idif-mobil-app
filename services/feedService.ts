import { chainService } from './chainService';
import type { ProjectedPost } from '@/domain/projectors';
import { useLedgerStore } from '@/store/ledgerStore';
import { buildState } from '@/domain/projectors';
import { useProfileStore } from '@/store/profileStore';

export interface PublishPostParams {
  body: string;
  attachmentCids?: string[];
  linkedIpId?: string;
}

export const feedService = {
  async list({
    tab,
    currentDid,
  }: {
    tab: 'for-you' | 'following';
    currentDid?: string;
  }): Promise<ProjectedPost[]> {
    const records = useLedgerStore.getState().records;
    const state = buildState(records);
    const following = useProfileStore.getState().followingDids;

    let posts = [...state.posts];

    if (tab === 'following') {
      posts = posts.filter(
        (p) => following.includes(p.authorDid) || (currentDid && p.authorDid === currentDid)
      );
    }

    // Sort newest first
    posts.sort((a, b) => Date.parse(b.ts) - Date.parse(a.ts));
    return posts;
  },

  async publish(params: PublishPostParams): Promise<{ txid: string; postId: string }> {
    const postId = `post-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const result = await chainService.anchor(
      'post-anchor',
      {
        postId,
        body: params.body.trim(),
        attachmentCids: params.attachmentCids,
        linkedIpId: params.linkedIpId,
      },
      { to: postId }
    );

    return { txid: result.txid, postId };
  },
};
