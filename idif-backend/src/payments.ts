/**
 * External payment verification for pledge and payout settlement.
 *
 * A signed pledge/payout record only requests a transfer. Before the worker
 * marks it settled it asks a trusted verifier to confirm that the referenced
 * transfer actually happened on-chain, to this payee, for this amount and
 * currency. The store never treats its own stored values as proof.
 *
 * Configure `IDIF_PAYMENT_VERIFIER_URL` (and optional
 * `IDIF_PAYMENT_VERIFIER_TOKEN`). The verifier receives:
 *   { kind, txRef, amount, currency, payeeDid, payerDid? }
 * and must answer `{ verified: true }` only after checking the transfer.
 *
 * Without a verifier no automatic settlement runs. The trusted operator
 * endpoints remain available for a verified relay.
 */

export type PaymentKind = 'pledge' | 'payout';

export interface PaymentVerificationInput {
  kind: PaymentKind;
  txRef: string;
  amount: number;
  currency: string;
  payeeDid: string;
  payerDid?: string;
}

export interface PaymentVerifier {
  verify(input: PaymentVerificationInput): Promise<boolean>;
}

export class HttpPaymentVerifier implements PaymentVerifier {
  private readonly url: string;
  private readonly token?: string;

  constructor(url: string, token?: string) {
    this.url = url;
    this.token = token;
  }

  async verify(input: PaymentVerificationInput): Promise<boolean> {
    try {
      const res = await fetch(this.url, {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
          ...(this.token ? { authorization: `Bearer ${this.token}` } : {}),
        },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) return false;
      const body = (await res.json()) as {
        verified?: unknown;
        confirmed?: unknown;
      };
      return body.verified === true || body.confirmed === true;
    } catch {
      return false;
    }
  }
}

/** Build the production verifier from the environment, or null when unset. */
export function paymentVerifierFromEnv(): PaymentVerifier | null {
  const url = (process.env.IDIF_PAYMENT_VERIFIER_URL ?? '').trim();
  if (!url) return null;
  return new HttpPaymentVerifier(url, process.env.IDIF_PAYMENT_VERIFIER_TOKEN?.trim());
}
