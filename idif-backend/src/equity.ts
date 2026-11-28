/**
 * Equity token issuance on the L1 order-match chain.
 *
 * The order chain — not L0 — allows BLOCKTYPE_TOKEN_CREATION (`signToken`), so
 * equity tokens are minted there. The issuer is a funded service key; the
 * campaign owner's PQ public key receives the initial supply. The token is
 * fixed-supply (`tokenstop=true`); the campaign record carries the token id.
 *
 * Required env when enabled:
 *   IDIF_EQUITY_MINTING=1
 *   IDIF_ORDER_URL=https://ordereu1.bigtangle.org
 *   IDIF_EQUITY_ISSUER_KEY_HEX=<funded PQ key on the order chain>
 *   IDIF_ORDER_NETWORK=main|test            (default test)
 *   IDIF_ORDER_GENESIS_HASH=<override>      (optional; fetched from the node)
 */
import {
  MainNetParams,
  NetworkParameters,
  TestParams,
  Wallet,
} from 'bigt-ai-ts';
import { Token } from 'bigt-ai-ts/dist/net/bigt-ai/core/Token.js';
import { TokenInfo } from 'bigt-ai-ts/dist/net/bigt-ai/core/TokenInfo.js';
import { MultiSignAddress } from 'bigt-ai-ts/dist/net/bigt-ai/core/MultiSignAddress.js';
import { MemoInfo } from 'bigt-ai-ts/dist/net/bigt-ai/core/MemoInfo.js';
import { UtilGeneseBlock } from 'bigt-ai-ts/dist/net/bigt-ai/core/UtilGeneseBlock.js';
import { PQKey } from 'bigt-ai-ts/dist/net/bigt-ai/crypto/pq/PQKey.js';
import { PQConstants } from 'bigt-ai-ts/dist/net/bigt-ai/crypto/pq/PQConstants.js';
import { Sha256Hash } from 'bigt-ai-ts/dist/net/bigt-ai/core/Sha256Hash.js';
import { SignatureBundle } from 'bigt-ai-ts/dist/net/bigt-ai/crypto/pq/SignatureBundle.js';
import { Utils } from 'bigt-ai-ts/dist/net/bigt-ai/core/Utils.js';
import { createHash } from 'node:crypto';
import { TokenKeyValues } from 'bigt-ai-ts/dist/net/bigt-ai/core/TokenKeyValues.js';
import { KeyValue } from 'bigt-ai-ts/dist/net/bigt-ai/core/KeyValue.js';

const ORDER_CHAIN_ID = 'ordermatch';

/**
 * Dedicated domain for the campaign-owner issuance proof. The app and backend
 * must sign/verify this exact domain; it is deliberately independent of the
 * mutable PQ transaction domain used by the chain relay.
 */
export const EQUITY_OWNER_PROOF_DOMAIN = 'IDIF-EQUITY-OWNER-PROOF-v1';

class OrderMainParams extends MainNetParams {
  constructor() {
    super();
    (this as unknown as { setChainId(chainId: string): void }).setChainId(ORDER_CHAIN_ID);
  }
  genesisMintsBIG(): boolean {
    return false;
  }
  orderSettlementChain(): boolean {
    return true;
  }
}

class OrderTestParams extends TestParams {
  constructor() {
    super();
    (this as unknown as { setChainId(chainId: string): void }).setChainId(ORDER_CHAIN_ID);
  }
  genesisMintsBIG(): boolean {
    return false;
  }
  orderSettlementChain(): boolean {
    return true;
  }
}

export interface EquityMintInput {
  tokenId: string;
  name: string;
  symbol: string;
  totalUnits: number;
  ownerPubkey: string;
  ownerDid: string;
  legalDocHash: string;
}

export interface EquityMintResult {
  tokenId: string;
  txid: string;
  genesisHash: string;
  /** False until the order-chain domain key co-signs the issuance. */
  approved: boolean;
  /** The confirmed token carries the expected equity security profile. */
  profileOk: boolean;
  /** True when this call reused an existing proposal/token instead of minting. */
  resumed: boolean;
  /** Exact issuer-signed transaction digest, when known. */
  proposalDigest?: string | null;
}

export interface PreparedEquitySubmission {
  txid: string;
  proposalDigest: string;
  genesisHash: string;
}

export interface EquityMintConfig {
  url: string;
  issuerKeyHex: string;
  genesisHash?: string;
  network: 'main' | 'test';
  /** Optional operator key for the order-chain domain co-signature. */
  domainKeyHex?: string;
}

export interface EquityExpectation {
  tokenId: string;
  ownerPubkey: string;
  ownerDid: string;
  legalDocHash: string;
  totalUnits: number;
  /** Exact issuer-signed transaction digest, when one has been prepared. */
  proposalDigest?: string;
}

export interface EquityProposalState {
  txid: string;
  proposalDigest: string;
  valid: boolean;
  error?: string;
}

export interface EquityChainState {
  tokenExists: boolean;
  profileOk: boolean;
  proposal: EquityProposalState | null;
  /** Transaction digest of the confirmed creation block, when available. */
  proposalDigest?: string | null;
}

export interface TokenStatus {
  reachable: boolean;
  exists: boolean;
  profileOk: boolean;
  /** Block that contains the confirmed token creation, when returned. */
  blockHashHex: string | null;
}

export function equityMintConfig(): EquityMintConfig | null {
  if (process.env.IDIF_EQUITY_MINTING !== '1') return null;
  const issuerKeyHex = process.env.IDIF_EQUITY_ISSUER_KEY_HEX;
  if (!issuerKeyHex) return null;
  return {
    url: (process.env.IDIF_ORDER_URL ?? 'http://localhost:10092').replace(/\/+$/, ''),
    issuerKeyHex,
    genesisHash: process.env.IDIF_ORDER_GENESIS_HASH,
    network: process.env.IDIF_ORDER_NETWORK === 'main' ? 'main' : 'test',
    domainKeyHex: process.env.IDIF_ORDER_DOMAIN_KEY_HEX,
  };
}

export function equityTokenId(campaignId: string, ownerDid: string): string {
  return createHash('sha256')
    .update(`equity:${campaignId}:${ownerDid}`)
    .digest('hex');
}

/** Hash the campaign's committed terms document, mirroring the app client. */
export function equityLegalDocHash(termsCid: string): string {
  return createHash('sha256').update(`terms:${termsCid}`).digest('hex');
}

export function equityIssueMessage(input: {
  campaignId: string;
  tokenId: string;
  model: string;
  ownerPubkey: string;
  totalUnits: number;
  legalDocHash: string;
}): string {
  return `idif-equity:${input.campaignId}:${input.tokenId}:${input.model}:${input.ownerPubkey}:${input.totalUnits}:${input.legalDocHash}`;
}

function withOwnerProofDomain<T>(fn: () => T): T {
  const constants = PQConstants as unknown as { TX_DOMAIN: string };
  const prior = constants.TX_DOMAIN;
  constants.TX_DOMAIN = EQUITY_OWNER_PROOF_DOMAIN;
  try {
    return fn();
  } finally {
    constants.TX_DOMAIN = prior;
  }
}

/** Sign the issuance message with the dedicated owner-proof domain. */
export function signEquityOwnerProof(key: PQKey, message: string): string {
  return withOwnerProofDomain(() =>
    Utils.HEX.encode(
      key.sign(Sha256Hash.of(new TextEncoder().encode(message))).serialize(),
    ),
  );
}

export function verifyEquityOwnerSignature(
  message: string,
  ownerPubkey: string,
  signatureHex: string,
): boolean {
  try {
    const sig = SignatureBundle.deserialize(Utils.HEX.decode(signatureHex));
    return withOwnerProofDomain(() =>
      PQKey.verify(
        Sha256Hash.of(new TextEncoder().encode(message)),
        sig,
        Utils.HEX.decode(ownerPubkey),
      ),
    );
  } catch {
    return false;
  }
}

export function orderParams(network: 'main' | 'test'): NetworkParameters {
  return network === 'main' ? new OrderMainParams() : new OrderTestParams();
}

export function validateEquityMint(input: EquityMintInput): string | null {
  if (!/^[0-9a-f]{64}$/i.test(input.tokenId)) return 'tokenId must be 32 bytes of hex';
  if (!input.name.trim() || input.name.length > 5000) return 'invalid token name';
  if (!input.symbol.trim() || input.symbol.length > 100) return 'invalid token symbol';
  if (
    !Number.isSafeInteger(input.totalUnits) ||
    input.totalUnits <= 0 ||
    input.totalUnits > 1e12
  ) {
    return 'totalUnits must be a positive integer';
  }
  if (!/^05[0-9a-f]+$/i.test(input.ownerPubkey) || input.ownerPubkey.length < 66) {
    return 'ownerPubkey must be a prefixed PQ public key';
  }
  if (!input.ownerDid.trim()) return 'ownerDid is required';
  if (!/^[0-9a-f]{64}$/i.test(input.legalDocHash)) {
    return 'legalDocHash must be 32 bytes of hex';
  }
  return null;
}

/**
 * Verify the exact equity profile that ORDER must persist. This is used both on
 * the pending proposal before the domain key signs and on the confirmed token
 * before funding opens.
 */
export function validateEquityTokenProfile(
  token: Token,
  expected: EquityExpectation,
): string | null {
  if ((token.getTokenid() ?? '').toLowerCase() !== expected.tokenId.toLowerCase()) {
    return 'token id does not match the issuance';
  }
  if (!token.isTokenstop()) return 'token is not fixed-supply';
  if ((token.getAmount() ?? 0n) !== BigInt(expected.totalUnits)) {
    return 'token supply does not match the issuance';
  }
  const raw = token.getTokenKeyValues()?.getKeyvalues() ?? [];
  const values = new Map<string, string>();
  for (const entry of raw as Array<{ getKey(): string; getValue(): string }>) {
    values.set(entry.getKey(), entry.getValue());
  }
  if (values.get('asset.class') !== 'equity') return 'token is not an equity asset';
  if (values.get('asset.issuer') !== expected.ownerDid) {
    return 'token issuer does not match the campaign owner';
  }
  if (values.get('asset.legalDocHash') !== expected.legalDocHash) {
    return 'token legal document hash does not match the issuance';
  }
  if (values.get('asset.authorizedShares') !== String(expected.totalUnits)) {
    return 'token authorized shares do not match the issuance';
  }
  return null;
}

async function resolveGenesisHash(
  config: EquityMintConfig,
  params: NetworkParameters,
): Promise<string> {
  if (config.genesisHash) return config.genesisHash;
  try {
    const res = await fetch(`${config.url}/blocksFromChainLength`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ start: '0', end: '0' }),
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) {
      const body = (await res.json()) as { blockbytelist?: string[] };
      const raw = body.blockbytelist?.[0];
      if (raw) {
        const block = params
          .getDefaultSerializer()
          .makeBlock(new Uint8Array(Buffer.from(raw, 'base64')));
        return block.getHashAsString();
      }
    }
  } catch {
    // Fall through to the deterministic no-distribution genesis.
  }
  return UtilGeneseBlock.createGenesis(params, []).getHashAsString();
}

export function buildEquityToken(input: EquityMintInput, genesisHash: string): Token {
  const token = Token.buildSimpleTokenInfo2(
    true,
    null,
    input.tokenId,
    input.symbol,
    input.name,
    1,
    0,
    BigInt(input.totalUnits),
    true,
    0,
    genesisHash,
  );
  const keyValues = new TokenKeyValues();
  keyValues.addKeyvalue(new KeyValue('asset.class', 'equity'));
  keyValues.addKeyvalue(new KeyValue('asset.issuer', input.ownerDid));
  keyValues.addKeyvalue(new KeyValue('asset.legalDocHash', input.legalDocHash));
  keyValues.addKeyvalue(
    new KeyValue('asset.authorizedShares', String(input.totalUnits)),
  );
  token.setTokenKeyValues(keyValues);
  return token;
}

/**
 * Validate a pending token-creation block before any domain signature is made.
 * The check covers the exact token terms and the recipient output, not just
 * metadata that happens to be readable later.
 */
type ProposalTransaction = {
  getData(): Uint8Array;
  getOutputs(): unknown[];
  getHash(): Sha256Hash;
  getDataSignature(): Uint8Array | string | null;
};

function verifyIssuerSignature(
  transaction: ProposalTransaction,
  issuerPubkey: string,
): boolean {
  const raw = transaction.getDataSignature();
  if (!raw) return false;
  const text = typeof raw === 'string' ? raw : new TextDecoder().decode(raw);
  let entries: Array<{ publickey?: string; signature?: string }>;
  try {
    const parsed = JSON.parse(text) as {
      multiSignBies?: Array<{ publickey?: string; signature?: string }>;
    };
    entries = parsed.multiSignBies ?? [];
  } catch {
    return false;
  }
  const wanted = issuerPubkey.toLowerCase();
  for (const entry of entries) {
    if (String(entry.publickey ?? '').toLowerCase() !== wanted) continue;
    try {
      return PQKey.verify(
        transaction.getHash(),
        SignatureBundle.deserialize(Utils.HEX.decode(String(entry.signature))),
        Utils.HEX.decode(wanted),
      );
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Validate the exact creation transaction before any domain signature is made
 * and again when the confirmed block is read back. The transaction digest can
 * be persisted before submission so the domain signature is bound to one
 * proposal even if ORDER re-parents the block header.
 */
export function validateEquityProposalBlock(
  block: {
    getTransactions(): Array<{
      getData(): Uint8Array;
      getOutputs(): unknown[];
      getHash(): Sha256Hash;
      getDataSignature(): Uint8Array | string | null;
    }> | null;
  },
  expected: EquityExpectation,
  issuerPubkey?: string,
): string | null {
  const transactions = block.getTransactions();
  if (!transactions || transactions.length === 0) {
    return 'pending proposal has no transactions';
  }
  const transaction = transactions[0] as ProposalTransaction;
  let token: Token | null;
  try {
    token = new TokenInfo().parseChecked(transaction.getData()).getToken();
  } catch {
    return 'pending proposal token data is unreadable';
  }
  if (!token) return 'pending proposal has no token';
  const profileError = validateEquityTokenProfile(token, expected);
  if (profileError) return profileError;

  if (
    expected.proposalDigest &&
    transaction.getHash().toString().toLowerCase() !==
      expected.proposalDigest.toLowerCase()
  ) {
    return 'pending proposal transaction does not match the persisted issuance';
  }
  if (issuerPubkey && !verifyIssuerSignature(transaction, issuerPubkey)) {
    return 'pending proposal is not signed by the configured issuer';
  }

  const ownerHash = Utils.HEX.encode(
    Utils.sha256hash160(Utils.HEX.decode(expected.ownerPubkey)),
  );
  let recipientFound = false;
  let amountFound = false;
  for (const output of transaction.getOutputs() as Array<{
    getScriptPubKey(): { isSentToAddress(): boolean; getPubKeyHash(): Uint8Array };
    getValue(): { getValue(): bigint; getTokenid(): Uint8Array };
  }>) {
    try {
      const script = output.getScriptPubKey();
      if (!script.isSentToAddress()) continue;
      if (Utils.HEX.encode(script.getPubKeyHash()) !== ownerHash) continue;
      recipientFound = true;
      const coin = output.getValue();
      const tokenHex = Utils.HEX.encode(coin.getTokenid()).toLowerCase();
      if (
        tokenHex === expected.tokenId.toLowerCase() &&
        coin.getValue() === BigInt(expected.totalUnits)
      ) {
        amountFound = true;
      }
    } catch {
      // A non-standard output cannot be the owner allocation.
    }
  }
  if (!recipientFound) return 'pending proposal does not pay the campaign owner';
  if (!amountFound) return 'pending proposal supply/recipient amount is incorrect';
  return null;
}

function readBlockHashHex(token: Record<string, unknown>): string | null {
  for (const key of ['blockHashHex', 'blockhashHex', 'blockHash', 'blockhash']) {
    const value = token[key];
    if (typeof value === 'string' && /^[0-9a-f]{64}$/i.test(value)) return value;
  }
  const object = token.blockHash ?? token.blockhash;
  if (object && typeof object === 'object') {
    const record = object as Record<string, unknown>;
    if (typeof record.hex === 'string' && /^[0-9a-f]{64}$/i.test(record.hex)) {
      return record.hex;
    }
    for (const key of ['bytes', 'reversedBytes']) {
      const encoded = record[key];
      if (typeof encoded !== 'string' || !encoded) continue;
      const bytes = Buffer.from(encoded, 'base64');
      if (bytes.length !== 32) continue;
      const hex = Buffer.from(key === 'reversedBytes' ? bytes.reverse() : bytes).toString('hex');
      return hex;
    }
  }
  return null;
}

async function fetchBlockByHash(
  config: EquityMintConfig,
  blockHashHex: string,
): Promise<{
  getTransactions(): Array<{
    getData(): Uint8Array;
    getOutputs(): unknown[];
    getHash(): Sha256Hash;
    getDataSignature(): Uint8Array | string | null;
  }> | null;
} | null> {
  try {
    const res = await fetch(`${config.url}/getBlockByHash`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/octet-stream' },
      body: JSON.stringify({ hashHex: blockHashHex }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    let bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.length === 0) return null;
    // ORDER may return either raw block bytes or {"dataHex":"..."}.
    if (bytes[0] === 0x7b) {
      try {
        const body = JSON.parse(Buffer.from(bytes).toString('utf8')) as {
          dataHex?: string;
        };
        if (typeof body.dataHex === 'string') {
          bytes = new Uint8Array(Utils.HEX.decode(body.dataHex));
        }
      } catch {
        return null;
      }
    }
    return orderParams(config.network).getDefaultSerializer().makeBlock(bytes);
  } catch {
    return null;
  }
}

interface RawProposal {
  txid: string;
  proposalDigest: string;
  block: {
    getHashAsString(): string;
    getTransactions(): Array<{
      getData(): Uint8Array;
      getOutputs(): unknown[];
      getHash(): Sha256Hash;
      getDataSignature(): Uint8Array | string | null;
    }> | null;
  };
}

async function fetchPendingProposal(
  config: EquityMintConfig,
  tokenId: string,
): Promise<RawProposal | null> {
  const res = await fetch(`${config.url}/getTokenSignByTokenid`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ tokenid: tokenId }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`order chain rejected the proposal lookup (${res.status})`);
  const body = (await res.json()) as {
    multiSignList?: Array<{ blockhashHex?: string; blockbytes?: string }>;
  };
  const entry = body.multiSignList?.[0];
  const encoded = entry?.blockhashHex ?? entry?.blockbytes;
  if (!encoded) return null;
  const block = orderParams(config.network)
    .getDefaultSerializer()
    .makeBlock(new Uint8Array(Utils.HEX.decode(encoded)));
  const transaction = block.getTransactions()?.[0];
  if (!transaction) throw new Error('pending proposal has no transactions');
  return {
    txid: block.getHashAsString(),
    proposalDigest: transaction.getHash().toString(),
    block,
  };
}

function configuredIssuerPubkey(config: EquityMintConfig): string {
  return PQKey.fromPrivateKeyHex(config.issuerKeyHex.trim()).getPublicKeyAsHex();
}

async function inspectPendingProposal(
  config: EquityMintConfig,
  expected: EquityExpectation,
): Promise<EquityProposalState | null> {
  const proposal = await fetchPendingProposal(config, expected.tokenId);
  if (!proposal) return null;
  const error = validateEquityProposalBlock(
    proposal.block,
    { ...expected, proposalDigest: expected.proposalDigest ?? undefined },
    configuredIssuerPubkey(config),
  );
  return {
    txid: proposal.txid,
    proposalDigest: proposal.proposalDigest,
    valid: error === null,
    error: error ?? undefined,
  };
}

async function tokenStatus(
  url: string,
  tokenId: string,
  expected?: EquityExpectation,
): Promise<TokenStatus> {
  let res: Response;
  try {
    res = await fetch(`${url}/getTokenById`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ tokenid: tokenId }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return { reachable: false, exists: false, profileOk: false, blockHashHex: null };
  }
  if (!res.ok) return { reachable: false, exists: false, profileOk: false, blockHashHex: null };
  try {
    const body = (await res.json()) as { tokens?: unknown[] };
    if (!Array.isArray(body.tokens) || body.tokens.length === 0) {
      return { reachable: true, exists: false, profileOk: false, blockHashHex: null };
    }
    const token = body.tokens[0] as Record<string, unknown>;
    if (!expected) {
      return {
        reachable: true,
        exists: true,
        profileOk: false,
        blockHashHex: readBlockHashHex(token),
      };
    }
    const raw = token.tokenKeyValues ?? token.tokenkeyvalues;
    const entries = Array.isArray(raw)
      ? raw
      : (raw as { keyvalues?: unknown[] } | null)?.keyvalues ??
        (raw as { keyValues?: unknown[] } | null)?.keyValues ??
        [];
    const values = new Map<string, string>();
    for (const entry of entries as Array<Record<string, unknown>>) {
      const key = String(entry.key ?? entry.name ?? '');
      const value = String(entry.value ?? '');
      if (key) values.set(key, value);
    }
    return {
      reachable: true,
      exists: true,
      profileOk:
        values.get('asset.class') === 'equity' &&
        values.get('asset.issuer') === expected.ownerDid &&
        values.get('asset.legalDocHash') === expected.legalDocHash &&
        values.get('asset.authorizedShares') === String(expected.totalUnits),
      blockHashHex: readBlockHashHex(token),
    };
  } catch {
    return { reachable: false, exists: false, profileOk: false, blockHashHex: null };
  }
}

/**
 * Read-only reconciliation. It never signs; an operator without the domain key
 * can still observe that a co-signed token is confirmed and reopen funding.
 * Confirmed tokens are verified from the original creation block, so a later
 * share transfer does not invalidate an already-proven issuance.
 */
export async function inspectEquityIssuance(
  expected: EquityExpectation,
  config = equityMintConfig(),
): Promise<EquityChainState> {
  if (!config) throw new Error('equity minting is not configured');
  if (!/^[0-9a-f]{64}$/i.test(expected.tokenId)) throw new Error('invalid tokenId');
  const status = await tokenStatus(config.url, expected.tokenId, expected);
  if (!status.reachable) throw new Error('order chain is unreachable');
  if (status.exists) {
    if (!status.profileOk) {
      return { tokenExists: true, profileOk: false, proposal: null };
    }
    if (!status.blockHashHex) {
      return { tokenExists: true, profileOk: false, proposal: null };
    }
    const block = await fetchBlockByHash(config, status.blockHashHex);
    if (!block) {
      return { tokenExists: true, profileOk: false, proposal: null };
    }
    const error = validateEquityProposalBlock(
      block,
      expected,
      configuredIssuerPubkey(config),
    );
    const transaction = block.getTransactions()?.[0];
    return {
      tokenExists: true,
      profileOk: error === null,
      proposal: null,
      proposalDigest: transaction?.getHash().toString() ?? null,
    };
  }
  const proposal = await inspectPendingProposal(config, expected);
  return {
    tokenExists: false,
    profileOk: false,
    proposal,
  };
}

export async function mintEquityToken(
  input: EquityMintInput,
  config = equityMintConfig(),
  beforeSubmit?: (prepared: PreparedEquitySubmission) => Promise<void>,
): Promise<EquityMintResult> {
  if (!config) {
    throw new Error('equity minting is not configured');
  }
  const invalid = validateEquityMint(input);
  if (invalid) throw new Error(invalid);

  const expected: EquityExpectation = {
    tokenId: input.tokenId,
    ownerPubkey: input.ownerPubkey,
    ownerDid: input.ownerDid,
    legalDocHash: input.legalDocHash,
    totalUnits: input.totalUnits,
  };
  const before = await inspectEquityIssuance(expected, config);
  if (before.tokenExists) {
    return {
      tokenId: input.tokenId,
      txid: before.proposal?.txid ?? '',
      genesisHash: config.genesisHash ?? '',
      approved: before.profileOk,
      profileOk: before.profileOk,
      resumed: true,
      proposalDigest: before.proposalDigest ?? null,
    };
  }
  if (before.proposal) {
    if (!before.proposal.valid) {
      throw new Error(before.proposal.error ?? 'pending proposal does not match');
    }
    return {
      tokenId: input.tokenId,
      txid: before.proposal.txid,
      genesisHash: config.genesisHash ?? '',
      approved: false,
      profileOk: false,
      resumed: true,
      proposalDigest: null,
    };
  }

  const params = orderParams(config.network);
  const genesisHash = await resolveGenesisHash(config, params);
  const key = PQKey.fromPrivateKeyHex(config.issuerKeyHex.trim());
  const wallet = Wallet.fromKeysURL(params, [key], `${config.url}/`);
  const ownerPubkey = new Uint8Array(Buffer.from(input.ownerPubkey, 'hex'));

  const token = buildEquityToken(input, genesisHash);
  const addresses = [
    new MultiSignAddress(input.tokenId, '', key.getPublicKeyAsHex()),
  ];

  // Build and sign the proposal without submitting it, so its exact
  // transaction digest can be persisted before ORDER sees the block. A lost
  // response can then be reconciled to this one proposal.
  const walletWithSubmit = wallet as unknown as {
    adjustSolveAndSign(block: unknown): Promise<unknown>;
  };
  const submit = walletWithSubmit.adjustSolveAndSign.bind(wallet);
  let preparedBlock: unknown = null;
  walletWithSubmit.adjustSolveAndSign = async (block: unknown) => {
    preparedBlock = block;
    return block;
  };
  let block: { getHashAsString(): string; getTransactions(): Array<{ getHash(): Sha256Hash }> | null };
  try {
    block = (await wallet.createToken(
      key,
      '',
      false,
      token,
      addresses,
      ownerPubkey,
      new MemoInfo('equity-issue'),
    )) as unknown as typeof block;
  } finally {
    walletWithSubmit.adjustSolveAndSign = submit;
  }
  const transaction = block.getTransactions()?.[0];
  if (!transaction) throw new Error('issuer proposal has no transactions');
  const proposalDigest = transaction.getHash().toString();
  if (!preparedBlock) throw new Error('issuer proposal was not prepared');
  await beforeSubmit?.({
    txid: block.getHashAsString(),
    proposalDigest,
    genesisHash,
  });
  await submit(preparedBlock);
  return {
    tokenId: input.tokenId,
    txid: block.getHashAsString(),
    genesisHash,
    approved: false,
    profileOk: false,
    resumed: false,
    proposalDigest,
  };
}

/**
 * Operator step: validate the exact pending issuance, then have the order-chain
 * domain key co-sign it. Nothing is signed if the proposal is missing or does
 * not match the persisted campaign terms.
 */
export async function approveEquityToken(
  expected: EquityExpectation,
  config = equityMintConfig(),
): Promise<{ approved: boolean; txid: string | null; status: EquityChainState }> {
  if (!config) throw new Error('equity minting is not configured');
  if (!/^[0-9a-f]{64}$/i.test(expected.tokenId)) throw new Error('invalid tokenId');

  const state = await inspectEquityIssuance(expected, config);
  if (state.tokenExists) {
    return { approved: state.profileOk, txid: null, status: state };
  }
  if (!config.domainKeyHex) throw new Error('order domain key is not configured');
  if (!state.proposal) throw new Error('no pending equity issuance proposal');
  if (!state.proposal.valid) {
    throw new Error(state.proposal.error ?? 'pending proposal does not match');
  }

  // Fetch and validate the exact block we are about to sign (closing the gap
  // between inspection and signature).
  const proposal = await fetchPendingProposal(config, expected.tokenId);
  if (!proposal) throw new Error('no pending equity issuance proposal');
  const invalid = validateEquityProposalBlock(
    proposal.block,
    expected,
    configuredIssuerPubkey(config),
  );
  if (invalid) throw new Error(invalid);

  const txid = await signProposalBlock(config, expected.tokenId, proposal.block);
  const status = await waitForConfirmedToken(config, expected);
  return {
    approved: status.tokenExists && status.profileOk,
    txid,
    status,
  };
}

async function signProposalBlock(
  config: EquityMintConfig,
  tokenId: string,
  block: {
    getTransactions(): Array<{
      getData(): Uint8Array;
      getOutputs(): unknown[];
      getHash(): Sha256Hash;
      getDataSignature(): Uint8Array | string | null;
    }> | null;
    getHashAsString(): string;
  },
): Promise<string> {
  const params = orderParams(config.network);
  const key = PQKey.fromPrivateKeyHex(config.domainKeyHex!.trim());
  const wallet = Wallet.fromKeysURL(params, [key], `${config.url}/`);
  const transaction = block.getTransactions()?.[0] as unknown as
    | {
        getData(): Uint8Array;
        getHash(): Sha256Hash;
        getDataSignature(): Uint8Array | string | null;
        setDataSignature(value: Uint8Array): void;
      }
    | undefined;
  if (!transaction) throw new Error('pending proposal has no transactions');

  let tokenIndex = 0;
  try {
    tokenIndex = new TokenInfo().parseChecked(transaction.getData()).getToken()?.getTokenindex() ?? 0;
  } catch {
    tokenIndex = 0;
  }

  const existing: unknown[] = [];
  const raw = transaction.getDataSignature();
  if (raw) {
    const text = typeof raw === 'string' ? raw : new TextDecoder().decode(raw);
    try {
      const parsed = JSON.parse(text) as { multiSignBies?: unknown[] };
      if (Array.isArray(parsed.multiSignBies)) existing.push(...parsed.multiSignBies);
    } catch {
      // A malformed signature payload will be rejected by the order chain; do
      // not reuse it.
    }
  }
  const signature = await key.signWithAesKey(transaction.getHash(), null);
  existing.push({
    tokenid: tokenId,
    tokenindex: tokenIndex,
    address: key.toAddress().toHex(),
    publickey: Utils.HEX.encode(key.getPrefixedPublicKeyBytes()),
    signature: Utils.HEX.encode(signature.serialize()),
  });
  transaction.setDataSignature(
    new TextEncoder().encode(JSON.stringify({ multiSignBies: existing })),
  );

  const adjusted = await (
    wallet as unknown as {
      checkBlockPrototype(oldBlock: unknown): Promise<typeof block>;
    }
  ).checkBlockPrototype(block);
  await (
    wallet as unknown as {
      adjustSolveAndSign(block: unknown): Promise<unknown>;
    }
  ).adjustSolveAndSign(adjusted);
  return block.getHashAsString();
}

async function waitForConfirmedToken(
  config: EquityMintConfig,
  expected: EquityExpectation,
  attempts = 10,
): Promise<EquityChainState> {
  let last: EquityChainState = {
    tokenExists: false,
    profileOk: false,
    proposal: null,
  };
  for (let i = 0; i < attempts; i += 1) {
    last = await inspectEquityIssuance(expected, config);
    if (last.tokenExists) return last;
    await new Promise((resolve) => setTimeout(resolve, 1_500));
  }
  return last;
}

/** Read-only token/profile reconciliation used by the issue/approve routes. */
export async function equityTokenStatus(
  config: EquityMintConfig,
  tokenId: string,
  expected?: EquityExpectation,
): Promise<TokenStatus> {
  return tokenStatus(config.url, tokenId, expected);
}
