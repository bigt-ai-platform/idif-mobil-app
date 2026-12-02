import { useAuthStore } from '@/store/authStore';
import { useLedgerStore } from '@/store/ledgerStore';
import { buildState } from '@/domain/projectors';
import { isBackendLive } from './backend/config';
import { defaultL0Url, defaultL1OrderUrl } from '@/constants/chains';
import { hexToBytes } from './backend/did';
import { PERSONA_BASE_BALANCES } from '@/data/demoPersonaBalances';
import type { WalletFile } from './walletFileService';

export interface WalletBalances {
  availableBig: number;
  availableUsd: number;
  /** False when the balance can only be read in the companion wallet. */
  balanceKnown: boolean;
  /** BIG held on L0 (settlement chain). */
  l0Big: number;
  /** BIG held on the L1 order-match chain. */
  l1Big: number;
  /** Whether the corresponding chain answered the balance query. */
  l0Known: boolean;
  l1Known: boolean;
  projectTokens: Array<{
    tokenId: string;
    tokenName: string;
    units: number;
    pendingUnits?: number;
    status: 'owned' | 'pending' | 'unknown';
    campaignId: string;
    campaignTitle: string;
  }>;
}

const BIG_DECIMALS = 8;

/** The node indexes outputs by hash160(prefixed public key), not by address. */
async function walletHash160s(file: WalletFile): Promise<string[]> {
  const { Utils } = await import('bigt-ai-ts/dist/net/bigt-ai/utils/Utils');
  const keys = [file.wallet, ...(file.keys ?? [])];
  const seen = new Set<string>();
  const hashes: string[] = [];
  for (const key of keys) {
    if (!key?.pubkey || seen.has(key.pubkey)) continue;
    seen.add(key.pubkey);
    try {
      hashes.push(Utils.HEX.encode(Utils.sha256hash160(hexToBytes(key.pubkey))));
    } catch {
      // Ignore a malformed/legacy key; the remaining keys still count.
    }
  }
  return hashes;
}

type OrderBalanceRow = Record<string, unknown>;
interface OrderBalancesPayload {
  balance?: OrderBalanceRow[];
  tokennames?: Record<string, { decimals?: number }>;
}

const decodeBig = (data: OrderBalancesPayload | null): number | null => {
  const rows = data?.balance;
  if (!Array.isArray(rows)) return null;
  let raw = 0n;
  for (const row of rows) {
    const token = String(row.tokenHex ?? row.tokenid ?? 'bc').toLowerCase();
    if (token !== 'bc') continue;
    raw += BigInt(String(row.value ?? 0));
  }
  return Number(raw) / 10 ** BIG_DECIMALS;
};

async function fetchOrderBalances(file: WalletFile): Promise<OrderBalancesPayload | null> {
  const hashes = await walletHash160s(file);
  if (hashes.length === 0) return null;

  // BIG and project tokens live on the L1 order-match chain.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8_000);
  try {
    const baseUrl = defaultL1OrderUrl().replace(/\/+$/, '');
    const response = await fetch(`${baseUrl}/getBalances`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(hashes),
      signal: controller.signal,
    });
    if (response.ok) {
      const data = (await response.json()) as OrderBalancesPayload;
      if (Array.isArray(data.balance)) return data;
    }
  } catch {
    // Fall through to the l1-social chain relay.
  } finally {
    clearTimeout(timer);
  }

  // ORDER is the only source of ownership for BIG and project tokens. Do not
  // substitute the SOCIAL relay: a balance from another chain is not evidence
  // that these shares were distributed.
  return null;
}

/** BIG held on L0 (settlement). Read-only; writes stay on the wallet's rail. */
async function fetchL0Balances(file: WalletFile): Promise<OrderBalancesPayload | null> {
  const hashes = await walletHash160s(file);
  if (hashes.length === 0) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8_000);
  try {
    const response = await fetch(`${defaultL0Url()}/getBalances`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(hashes),
      signal: controller.signal,
    });
    if (response.ok) {
      const data = (await response.json()) as OrderBalancesPayload;
      if (Array.isArray(data.balance)) return data;
    }
  } catch {
    // Balance is unknown; the wallet still shows the other chain.
  } finally {
    clearTimeout(timer);
  }
  return null;
}

export const walletReadService = {
  async getBalances(did?: string): Promise<WalletBalances> {
    const activeDid = did ?? useAuthStore.getState().activeDid;
    const records = useLedgerStore.getState().records;
    const state = buildState(records);

    let baseBig = 0;
    let balanceKnown = false;
    let l0Big = 0;
    let l1Big = 0;
    let l0Known = false;
    let l1Known = false;
    let orderData: OrderBalancesPayload | null = null;
    if (!isBackendLive) {
      baseBig = PERSONA_BASE_BALANCES[activeDid] ?? 5000;
      l0Big = baseBig;
      l0Known = true;
      balanceKnown = true;
    } else {
      const { useWalletStore } = await import('@/store/walletStore');
      const wallet = useWalletStore.getState().wallet;
      if (wallet) {
        const [order, l0] = await Promise.all([
          fetchOrderBalances(wallet),
          fetchL0Balances(wallet),
        ]);
        orderData = order;
        const orderBig = decodeBig(order);
        const mainBig = decodeBig(l0);
        l0Known = mainBig !== null;
        l1Known = orderBig !== null;
        l0Big = mainBig ?? 0;
        l1Big = orderBig ?? 0;
        baseBig = l0Big + l1Big;
        balanceKnown = l0Known || l1Known;
      }
    }
    const bigToUsdRate = 0.5;

    // Owned project tokens come from confirmed ORDER outputs. Confirmed
    // pledges are reconciled against those outputs: whatever ORDER has not
    // delivered yet stays pending, and when ORDER is unavailable ownership is
    // unknown rather than borrowed from another chain.
    const projectTokens: WalletBalances['projectTokens'] = [];
    const byToken = new Map<string, WalletBalances['projectTokens'][number]>();
    let orderKnown = false;
    if (isBackendLive) {
      const data = orderData;
      orderKnown = data !== null;
      for (const row of data?.balance ?? []) {
        const tokenId = String(row.tokenHex ?? row.tokenid ?? '').toLowerCase();
        if (!tokenId || tokenId === 'bc') continue;
        const camp = state.campaigns.find(
          (c) => c.tokenId?.toLowerCase() === tokenId,
        );
        if (!camp) continue;
        const metaKey = Object.keys(data?.tokennames ?? {}).find(
          (key) => key.toLowerCase() === tokenId,
        );
        const decimals = Number(data?.tokennames?.[metaKey ?? '']?.decimals ?? 0);
        const units = Number(row.value ?? 0) / 10 ** decimals;
        const token: WalletBalances['projectTokens'][number] = {
          tokenId,
          tokenName: camp.tokenId ?? tokenId,
          units,
          status: 'owned',
          campaignId: camp.id,
          campaignTitle: camp.title,
        };
        byToken.set(tokenId, token);
        projectTokens.push(token);
      }
    }

    const myPledges = state.pledges.filter(
      (p) => p.from === activeDid && p.status === 'confirmed',
    );
    myPledges.forEach((pl) => {
      const camp = state.campaigns.find((c) => c.id === pl.to);
      if (!camp?.tokenId) return;
      const tokenKey = camp.tokenId.toLowerCase();
      const pledgedUnits = pl.payload.units ?? pl.payload.amount;
      const existing = byToken.get(tokenKey);
      const owned = existing?.units ?? 0;
      // Operator-recorded deliveries are the receipt for this pledge. Only
      // legacy records without a receipt fall back to current ownership.
      const delivered =
        pl.payload.distributedUnits ??
        (isBackendLive ? Math.min(pledgedUnits, owned) : pledgedUnits);
      const pending = Math.max(0, pledgedUnits - delivered);

      // Demo/persona mode has no ORDER connection; keep the local projection.
      if (!isBackendLive) {
        if (existing) existing.units += pledgedUnits;
        else {
          const token: WalletBalances['projectTokens'][number] = {
            tokenId: tokenKey,
            tokenName: camp.tokenId,
            units: pledgedUnits,
            status: 'owned',
            campaignId: camp.id,
            campaignTitle: camp.title,
          };
          byToken.set(tokenKey, token);
          projectTokens.push(token);
        }
        return;
      }

      if (!orderKnown) {
        if (existing) {
          existing.status = 'unknown';
          existing.pendingUnits = pending > 0 ? pending : undefined;
        } else {
          const token: WalletBalances['projectTokens'][number] = {
            tokenId: tokenKey,
            tokenName: camp.tokenId,
            units: 0,
            pendingUnits: pending > 0 ? pending : undefined,
            status: 'unknown',
            campaignId: camp.id,
            campaignTitle: camp.title,
          };
          byToken.set(tokenKey, token);
          projectTokens.push(token);
        }
        return;
      }

      if (existing) {
        existing.pendingUnits = pending > 0 ? pending : undefined;
        // Keep the current ORDER holding visible even when a separate pledge
        // allocation is still pending.
        existing.status = 'owned';
      } else {
        const token: WalletBalances['projectTokens'][number] = {
          tokenId: tokenKey,
          tokenName: camp.tokenId,
          units: 0,
          pendingUnits: pending > 0 ? pending : undefined,
          status: pending > 0 ? 'pending' : 'owned',
          campaignId: camp.id,
          campaignTitle: camp.title,
        };
        byToken.set(tokenKey, token);
        projectTokens.push(token);
      }
    });

    return {
      availableBig: baseBig,
      availableUsd: Math.round(baseBig * bigToUsdRate),
      balanceKnown,
      l0Big,
      l1Big,
      l0Known,
      l1Known,
      projectTokens,
    };
  },

  async getWallet(did?: string) {
    const activeDid = did ?? useAuthStore.getState().activeDid;
    const balances = await this.getBalances(activeDid);
    const totalBig = isBackendLive
      ? balances.availableBig
      : PERSONA_BASE_BALANCES[activeDid] ?? 0;
    return {
      address: activeDid,
      totalBig,
      totalUsd: Math.round(totalBig * 0.5),
      balanceKnown: balances.balanceKnown,
      l0Big: balances.l0Big,
      l1Big: balances.l1Big,
      projectTokens: balances.projectTokens,
    };
  },
};
