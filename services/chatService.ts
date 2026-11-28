/**
 * Group chat over the dai social graph.
 *
 * Messages are signed `social.message` records carrying a small JSON envelope
 * blob (cid) plus the plaintext body for group chats. Encrypted DM/MLS chat is
 * intentionally out of scope here; the UI marks DMs as read-only.
 */
import { getJson } from './backend/http';
import { ensureIdentity } from './backend/identity';
import { postSignedRecord, uploadBlob } from './backend/records';
import { utf8 } from './backend/did';

export interface ChatSummary {
  kind: 'dm' | 'group';
  peer?: string;
  groupId?: string;
  displayName?: string;
  lastBody?: string;
  lastTs?: number;
  unread?: number;
}

export interface ChatMessage {
  cid: string;
  from: string;
  body?: string;
  ts: number;
  retracted?: boolean;
}

export async function listChats(): Promise<ChatSummary[]> {
  const { did } = await ensureIdentity();
  const body = await getJson<{ chats?: ChatSummary[] }>(
    'feed',
    `/chats?did=${encodeURIComponent(did)}`,
  );
  return body.chats ?? [];
}

export async function listGroupMessages(groupId: string): Promise<ChatMessage[]> {
  const { did } = await ensureIdentity();
  const body = await getJson<{ messages?: ChatMessage[] }>(
    'feed',
    `/chats/group?did=${encodeURIComponent(did)}&groupId=${encodeURIComponent(groupId)}&limit=100`,
  );
  return (body.messages ?? []).slice().reverse();
}

export async function sendGroupMessage(
  groupId: string,
  text: string,
): Promise<void> {
  const value = text.trim();
  if (!value) return;
  const { did } = await ensureIdentity();
  const envelope = await uploadBlob(
    did,
    utf8(JSON.stringify({ v: 1, kind: 'group-message', body: value })),
    'application/json',
  );
  await postSignedRecord({
    type: 'social.message',
    from: did,
    to: groupId,
    groupId,
    cid: envelope.cid,
    mime: 'application/json',
    body: value,
    ts: Date.now(),
  });
}
