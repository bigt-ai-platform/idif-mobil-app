import { useEffect, useState } from 'react';
import { isBackendLive } from '@/services/backend/config';
import { getJson } from '@/services/backend/http';
import { syncBackendState } from '@/services/backend/sync';
import { chainService } from '@/services/chainService';
import type { ChainStatus } from '@/types/records';

/** Track the submitted transaction, not another record for the same asset or plan. */
export function useSubmissionStatus() {
  const [submission, setSubmission] = useState<{ txid: string; status: ChainStatus } | null>(null);
  useEffect(() => {
    if (submission?.status !== 'pending') return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh(txid: string) {
      try {
        const record = isBackendLive
          ? await getJson<{ status: ChainStatus }>('idif', `/events/${encodeURIComponent(txid)}`)
          : chainService.getStatus(txid);
        if (active && record && record.status !== 'pending') {
          setSubmission({ txid, status: record.status });
          if (isBackendLive && record.status === 'confirmed') void syncBackendState().catch((error) => console.warn('backend sync failed', error));
          return;
        }
      } catch { /* A failed status read does not invalidate a submission. */ }
      if (active) timer = setTimeout(() => void refresh(txid), 3000);
    }
    void refresh(submission.txid);
    return () => { active = false; clearTimeout(timer); };
  }, [submission]);
  return { submission, setSubmission };
}
