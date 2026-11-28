import { chainService } from './chainService';
import type { ProjectedPost } from '@/domain/projectors';
import { useLedgerStore } from '@/store/ledgerStore';
import { buildState } from '@/domain/projectors';
import { useProfileStore } from '@/store/profileStore';
import { useBlockedStore } from '@/store/blockedStore';
import { isBackendLive } from './backend/config';
import { listFeed } from './backend/api';
import { blobUrl, uploadBlob } from './backend/records';
import { ensureIdentity } from './backend/identity';
import { utf8 } from './backend/did';
import { readFileBytes } from './fileDigest';

export interface PublishPostAttachment {
  uri: string;
  mime?: string;
  name?: string;
}

export interface PublishPostParams {
  body: string;
  attachmentCids?: string[];
  attachments?: PublishPostAttachment[];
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
    if (isBackendLive) {
      const items = await listFeed({ tab, did: currentDid, limit: 40 });
      const blocked = new Set(useBlockedStore.getState().blockedDids);
      const posts = await Promise.all(
        items
          .filter((item) => item.author && !blocked.has(item.author))
          .map(async (item): Promise<ProjectedPost> => {
            let body = item.snippet ?? '';
            const isText = !item.mime || item.mime.startsWith('text/');
            if (!body && isText) {
              try {
                const response = await fetch(blobUrl(item.author, item.cid));
                if (response.ok) body = await response.text();
              } catch {
                // Keep the card visible even if the blob is temporarily unavailable.
              }
            }
            const isImage = Boolean(item.mime?.startsWith('image/'));
            return {
              id: item.cid,
              txid: item.cid,
              authorDid: item.author,
              body,
              attachmentCids: [
                ...(item.images ?? []),
                ...(isImage ? [item.cid] : []),
              ],
              linkedIpVerified: false,
              ts: new Date(item.ts).toISOString(),
              chainStatus: 'confirmed',
            };
          }),
      );
      // Home is already filtered by the follow graph server-side; the public
      // tab still honours the device's local block list.
      return posts;
    }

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
    if (isBackendLive) {
      const did = (await ensureIdentity()).did;
      const body = params.body.trim();
      const uploaded = await uploadBlob(did, utf8(body), 'text/plain');
      const imageCids: string[] = [];
      for (const attachment of params.attachments ?? []) {
        const bytes = await readFileBytes(attachment.uri);
        const blob = await uploadBlob(
          did,
          bytes,
          attachment.mime || 'application/octet-stream',
        );
        imageCids.push(blob.cid);
      }

      const result = await chainService.anchor(
        'post-anchor',
        {
          postId: uploaded.cid,
          cid: uploaded.cid,
          body,
          mime: 'text/plain',
          images: imageCids.length > 0 ? imageCids : undefined,
          linkedIpId: params.linkedIpId,
        },
        { to: uploaded.cid },
      );
      return { txid: result.txid, postId: uploaded.cid };
    }

    const postId = `post-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const mockAttachments = (params.attachments ?? []).map(
      (_, index) => `cid:mock-uploaded-image-${index + 1}`,
    );
    const result = await chainService.anchor(
      'post-anchor',
      {
        postId,
        body: params.body.trim(),
        attachmentCids: [
          ...(params.attachmentCids ?? []),
          ...mockAttachments,
        ],
        linkedIpId: params.linkedIpId,
      },
      { to: postId }
    );

    return { txid: result.txid, postId };
  },
};
