/**
 * L1-SOCIAL chain relay.
 *
 * The app's signed `social.*` records are submitted as Bigt-ai `SocialRecord`
 * data-class transactions by a funded service key. Authorship stays in the
 * record `sig`; the relay key only pays the fee.
 *
 * Enable with `IDIF_CHAIN_ANCHOR=1`, `BIGT_AI_L1_URL`, and `IDIF_ANCHOR_KEY_HEX`
 * (or `ANCHOR_KEY_HEX`).
 *
 * The local E2E deploy (../blockchain) funds a dedicated relay key in its
 * genesis bootstrap; do not reuse the staked validator key. Set
 * `IDIF_CHAIN_PARAMS=main` for the Mainnet SOCIAL deploy (default: test).
 */
import {
  Coin,
  MainNetParams,
  NetworkParameters,
  TestParams,
  Transaction,
  Wallet,
} from 'bigt-ai-ts';
import { PQKey } from 'bigt-ai-ts/dist/net/bigt-ai/crypto/pq/PQKey.js';
import { Utils } from 'bigt-ai-ts/dist/net/bigt-ai/core/Utils.js';
import { PQConstants } from 'bigt-ai-ts/dist/net/bigt-ai/crypto/pq/PQConstants.js';
import type { SocialRecord } from './records.ts';

const BIG = NetworkParameters.getBIGT_AI_TOKENID();

/**
 * Consensus PQ transaction domain used by ../blockchain's `bigt-ai-core`.
 *
 * Some `bigt-ai-ts` builds shipped `BIGT-AI-PQ-TX-v1`, but L1-SOCIAL derives
 * the signature hash from `BIGTANGLE-PQ-TX-v1`. Signing with the wrong domain
 * is accepted by the TS verifier and rejected by the Java node with
 * `ScriptException: Script resulted in a non-true stack`. Align the constant
 * before any key signs a relay transaction.
 */
const CHAIN_PQ_TX_DOMAIN = 'BIGTANGLE-PQ-TX-v1';

const mutableConstants = PQConstants as unknown as { TX_DOMAIN: string };
if (mutableConstants.TX_DOMAIN !== CHAIN_PQ_TX_DOMAIN) {
  console.warn(
    `chain relay: aligning bigt-ai-ts PQ tx domain ${mutableConstants.TX_DOMAIN} -> ${CHAIN_PQ_TX_DOMAIN}`,
  );
  mutableConstants.TX_DOMAIN = CHAIN_PQ_TX_DOMAIN;
}

function hexToBytes(hex: string): Uint8Array {
  return Uint8Array.from(hex.match(/../g)!.map((h) => parseInt(h, 16)));
}

function equal(a: Uint8Array | string, b: Uint8Array | string): boolean {
  const A = typeof a === 'string' ? hexToBytes(a) : a;
  const B = typeof b === 'string' ? hexToBytes(b) : b;
  return A.length === B.length && A.every((v, i) => v === B[i]);
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export type ChainTxStatus = 'confirmed' | 'pending' | 'unknown';

/**
 * Combine status replies from multiple L1 nodes.
 *
 * The SOCIAL network runs a validator and a sync follower. The follower can
 * report an old `BATCHED` status for a transaction the validator has already
 * confirmed, so a single endpoint is not authoritative. A confirmation from
 * any node wins; otherwise keep polling if any node still sees the tx.
 */
export function mergeChainStatuses(statuses: ChainTxStatus[]): ChainTxStatus {
  if (statuses.includes('confirmed')) return 'confirmed';
  if (statuses.length === 0 || statuses.every((status) => status === 'unknown')) {
    return 'unknown';
  }
  return 'pending';
}

/** Status endpoints: explicit list, otherwise the submit endpoint alone. */
export function chainStatusUrls(
  submitUrl: string,
  raw = process.env.BIGT_AI_L1_STATUS_URLS,
): string[] {
  const configured = (raw ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  return [...new Set((configured.length > 0 ? configured : [submitUrl]).map(normalizeUrl))];
}

function normalizeUrl(url: string): string {
  return url.endsWith('/') ? url : `${url}/`;
}

/** Transient: every funded UTXO is spent and change is not confirmed yet. */
export class ChainFundingError extends Error {
  constructor() {
    super('chain relay: no funded BIG output for the anchor key');
    this.name = 'ChainFundingError';
  }
}

export interface ChainSubmitter {
  submit(record: SocialRecord): Promise<string>;
  status(txid: string): Promise<ChainTxStatus>;
}

export class ChainRelay implements ChainSubmitter {
  private readonly params: NetworkParameters;
  private readonly wallet: any;
  private readonly url: string;
  private readonly statusUrls: string[];
  /** Serialize submissions: two concurrent txs must not select one UTXO. */
  private tail: Promise<unknown> = Promise.resolve();

  constructor(options: { url: string; privHex: string; params?: 'main' | 'test' }) {
    this.params = options.params === 'main' ? MainNetParams.get() : TestParams.get();
    const key =
      typeof (PQKey as { fromPrivateKeyHex?: (hex: string) => unknown }).fromPrivateKeyHex ===
      'function'
        ? (PQKey as unknown as { fromPrivateKeyHex(hex: string): unknown }).fromPrivateKeyHex(
            options.privHex.trim(),
          )
        : PQKey.fromPrivateKey(Utils.HEX.decode(options.privHex.trim()));
    this.url = normalizeUrl(options.url);
    this.statusUrls = chainStatusUrls(this.url);
    this.wallet = Wallet.fromKeysURL(this.params, [key], this.url);
  }

  submit(record: SocialRecord): Promise<string> {
    const run = this.tail.then(
      () => this.submitNow(record),
      () => this.submitNow(record),
    );
    this.tail = run.catch(() => undefined);
    return run;
  }

  async status(txid: string): Promise<ChainTxStatus> {
    const statuses = await Promise.all(
      this.statusUrls.map(async (url) => {
        try {
          const res = await fetch(`${url}getTransactionStatus`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify({ txHash: txid }),
            signal: AbortSignal.timeout(10_000),
          });
          if (!res.ok) return 'unknown' as const;
          const raw = (await res.json()) as { text?: string; status?: string };
          let body: { status?: string } = raw;
          if (typeof raw.text === 'string') {
            try {
              body = JSON.parse(raw.text) as { status?: string };
            } catch {
              return 'unknown' as const;
            }
          }
          const status = String(body.status ?? '').toUpperCase();
          if (status === 'CONFIRMED') return 'confirmed' as const;
          if (status === 'UNKNOWN' || !status) return 'unknown' as const;
          return 'pending' as const;
        } catch {
          return 'unknown' as const;
        }
      }),
    );
    return mergeChainStatuses(statuses);
  }

  private async submitNow(record: SocialRecord): Promise<string> {
    // Change outputs stay unconfirmed until the next SOCIAL block (~12s). When
    // a burst of records exhausts the confirmed UTXO pool, wait for change
    // instead of failing the record. The worker is asynchronous, so this wait
    // does not affect API latency.
    const deadline = Date.now() + 30_000;
    for (;;) {
      try {
        return await this.submitOnce(record);
      } catch (error) {
        // The worker catches this and ends the pass; the next tick retries
        // after the chain confirms change. Do not burn the deadline per row.
        if (error instanceof ChainFundingError) throw error;
        if (Date.now() >= deadline) throw error;
        await sleep(2000);
      }
    }
  }

  private async submitOnce(record: SocialRecord): Promise<string> {
    const coins = await this.wallet.calculateAllSpendCandidates(null, false);
    const tx = new Transaction(this.params);
    tx.setData(new TextEncoder().encode(JSON.stringify(record)));
    tx.setDataClassName('SocialRecord');

    let beneficiary: any = null;
    let amount = Coin.valueOf(0n, BIG).negate();
    if (this.wallet.getFee()) amount = amount.add(Coin.FEE_DEFAULT.negate());
    for (const spendable of coins) {
      const utxo = spendable.getUTXO();
      if (!utxo || !equal(utxo.getValue().getTokenid(), BIG)) continue;
      beneficiary = await this.wallet.getECKey(null, utxo.getAddress());
      amount = amount.add(utxo.getValue());
      tx.addInput2(utxo.getBlockHash(), spendable);
      if (!amount.isNegative()) {
        if (amount.isPositive()) tx.addOutputEckey(amount, beneficiary);
        break;
      }
    }
    if (beneficiary === null || amount.isNegative()) {
      throw new ChainFundingError();
    }
    await this.wallet.signTransaction(tx, null, 'THROW');
    await this.wallet.submitTransaction(tx);
    return tx.getHash().toString();
  }
}

export function chainRelayFromEnv(): ChainRelay | null {
  if (process.env.IDIF_CHAIN_ANCHOR !== '1') return null;
  const url = process.env.BIGT_AI_L1_URL ?? 'http://localhost:10091';
  const params =
    (process.env.IDIF_CHAIN_PARAMS ?? process.env.CHAIN_PARAMS) === 'main'
      ? 'main'
      : 'test';
  const privHex =
    process.env.IDIF_ANCHOR_KEY_HEX ??
    process.env.ANCHOR_KEY_HEX ??
    // Local E2E only: ../blockchain funds this key in its genesis CSV.
    (process.env.IDIF_CHAIN_ANCHOR_DEV_KEY === '1'
      ? process.env.POS_VALIDATOR_KEY
      : undefined);
  if (!privHex) {
    throw new Error(
      'IDIF_CHAIN_ANCHOR=1 requires IDIF_ANCHOR_KEY_HEX (or ANCHOR_KEY_HEX)',
    );
  }
  return new ChainRelay({ url, privHex, params });
}
