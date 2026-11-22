import { useEffect, useState } from 'react';
import type { SignedRecord } from '@/types/records';
import { chainService } from '@/services/chainService';
export function useRecordStatus(txid: string | null) {
  const [record, setRecord] = useState<SignedRecord | undefined>(() => txid ? chainService.getStatus(txid) : undefined);
  useEffect(() => {
    if (!txid) { setRecord(undefined); return; }
    const update = () => setRecord(chainService.getStatus(txid));
    update();
    const unsubscribe = chainService.subscribe(update);
    const timer = setInterval(update, 500);
    return () => { unsubscribe(); clearInterval(timer); };
  }, [txid]);
  return record;
}
