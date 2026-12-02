/**
 * hooks/useMatches.ts
 * Fetch matches for the active persona. Respects entitlements:
 * free users get { totalCount, locked: true, matches: [] }.
 */

import { useState, useEffect, useCallback } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useIdifState } from '@/hooks/useIdifState';
import { getEntitlements } from '@/utils/entitlements';
import { matchingService, type MatchResult, type RecommendOptions } from '@/services/matchingService';
import { useMatchingStore } from '@/store/matchingStore';
import { AI_ASSIST_ENABLED } from '@/constants/config';

export interface UseMatchesResult {
  data: MatchResult[];
  totalCount: number;
  locked: boolean;
  loading: boolean;
  error: string | null;
  retry: () => void;
}

export function useMatches(opts?: Partial<RecommendOptions>): UseMatchesResult {
  const activeDid = useAuthStore((s) => s.activeDid);
  const personaName = useAuthStore((s) => s.personaName);
  const storedRole = useAuthStore((s) => s.user?.role);
  const ledger = useIdifState();
  const hiddenIds = useMatchingStore((s) => s.hiddenIds);

  // Derive role from persona name if not explicitly stored
  const role: RecommendOptions['kind'] =
    (storedRole as RecommendOptions['kind']) ??
    (personaName === 'Talia Osei' || personaName === 'Kai Western'
      ? 'investor'
      : personaName === 'NimbusWorks GmbH'
        ? 'supporter'
        : personaName === 'Ben Iro'
          ? 'freelancer'
          : 'creator');

  const entitlements = getEntitlements(ledger.subscriptions, activeDid);
  const locked = !entitlements.premiumMatching;

  const [data, setData] = useState<MatchResult[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!AI_ASSIST_ENABLED) {
      setData([]);
      setTotalCount(0);
      setError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await matchingService.recommend({
        persona: activeDid,
        kind: opts?.kind ?? role,
        hiddenIds: [...hiddenIds],
        projectId: opts?.projectId,
      });
      setTotalCount(result.totalCount);
      // Free users: keep count but return no items
      if (locked) {
        setData([]);
      } else {
        setData(result.matches);
      }
    } catch (err: any) {
      setError(err?.message ?? 'matching.serviceError');
    } finally {
      setLoading(false);
    }
  }, [activeDid, role, locked, hiddenIds, opts?.kind, opts?.projectId]);

  useEffect(() => {
    void fetch();
  }, [fetch]);

  return { data, totalCount, locked, loading, error, retry: fetch };
}
