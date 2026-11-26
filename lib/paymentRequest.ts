/**
 * Payment-request encoding shared by the wallet handoff and the QR sheet.
 *
 * Mirrors `../wallet/expo-app/sources/lib/paymentRequest.ts`: the wallet scanner
 * reads a JSON object `{ address, quantity, tokenid, memo, chain }`, and the
 * tappable link opens the wallet's Send Payment screen at
 * `bigtai:///home/payment`. `chain` defaults to the L1 order-match chain so a
 * request is paid there (fee-free) unless the caller explicitly targets L0.
 */
import {
  DEFAULT_PAYMENT_CHAIN_ID,
  DEFAULT_PAYMENT_TOKEN_ID,
  L0_CHAIN_ID,
} from "@/constants/chains";

export interface PaymentRequestFields {
  /** Recipient address (Bigt-Ai PQ or EC address). */
  address: string;
  /** Amount in display units, e.g. 100 or "0.5". */
  amount?: number | string;
  /** Token symbol or id; BIG maps to the base token id `bc`. */
  token?: string;
  memo?: string;
  /** `ordermatch` (default L1 order chain) or `0` for L0 settlement. */
  chainId?: string;
}

/** Base token id for a symbol, preserving any explicit on-chain id. */
export function tokenIdFor(token: string | undefined): string {
  const raw = (token ?? "").trim();
  if (!raw) return DEFAULT_PAYMENT_TOKEN_ID;
  if (raw.toUpperCase() === "BIG") return DEFAULT_PAYMENT_TOKEN_ID;
  return raw;
}

function amountText(amount: PaymentRequestFields["amount"]): string | undefined {
  if (amount === undefined || amount === null) return undefined;
  const text = String(amount).trim();
  return /^\d+(\.\d+)?$/.test(text) && Number(text) > 0 ? text : undefined;
}

function fields(f: PaymentRequestFields): {
  address: string;
  amount?: string;
  tokenid: string;
  memo?: string;
  chain: string;
} {
  return {
    address: f.address,
    amount: amountText(f.amount),
    tokenid: tokenIdFor(f.token),
    memo: f.memo?.trim() || undefined,
    chain: f.chainId?.trim() || DEFAULT_PAYMENT_CHAIN_ID,
  };
}

/** Scannable QR payload understood by the wallet (`quantity`, `tokenid`, `chain`). */
export function buildPaymentRequestJson(f: PaymentRequestFields): string {
  const v = fields(f);
  const payload: Record<string, string> = { address: v.address, tokenid: v.tokenid, chain: v.chain };
  if (v.amount) payload.quantity = v.amount;
  if (v.memo) payload.memo = v.memo;
  return JSON.stringify(payload);
}

/** Tappable link that re-opens the wallet's Send Payment screen prefilled. */
export function buildPaymentRequestLink(
  f: PaymentRequestFields,
  hostBase: string = "bigtai://",
): string {
  const v = fields(f);
  const parts: string[] = [];
  const add = (key: string, value?: string) => {
    if (value) parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
  };
  add("address", v.address);
  add("amount", v.amount);
  add("tokenid", v.tokenid);
  add("memo", v.memo);
  add("chain", v.chain);
  const base = /^[a-z][a-z0-9+.-]*:\/\/$/i.test(hostBase)
    ? hostBase
    : hostBase.replace(/\/+$/, "");
  return `${base}/home/payment?${parts.join("&")}`;
}

/** True when the request targets L0 settlement rather than an L1 order chain. */
export function isSettlementChain(chainId: string | undefined): boolean {
  return (chainId ?? DEFAULT_PAYMENT_CHAIN_ID) === L0_CHAIN_ID;
}
