import { Coin } from '../core/Coin';
import { Address } from '../core/Address';
import { Transaction } from '../core/Transaction';
import { TransactionOutput } from '../core/TransactionOutput';
import { Sha256Hash } from '../core/Sha256Hash';
import { NetworkParameters } from '../params/NetworkParameters';
import { Script } from '../script/Script';
import { PQKey } from '../crypto/pq/PQKey';
/**
 * The three participants of a 2-of-3 escrow vault.
 *
 * The seller funds the vault, then the engine and buyer co-sign a **release**
 * that spends it (typically to the buyer's `receiveAddress`), while the engine
 * and seller co-sign a **refund** that returns it to the seller. Neither party
 * can move the funds alone, which is what makes the vault escrow rather than a
 * plain two-party payment.
 */
export interface EscrowRoles {
    seller: PQKey;
    buyer: PQKey;
    engine: PQKey;
}
export interface EscrowSpendOptions {
    params: NetworkParameters;
    /** Block hash the escrow UTXO was mined in; required when building the input. */
    blockHash: Sha256Hash;
    /** The escrow output to spend, either free-standing or a child of a funding transaction. */
    utxo: TransactionOutput;
    to: Address;
    /** Defaults to the full UTXO value; anything less leaves the remainder as fee. */
    amount?: Coin;
    memo?: string | null;
}
/**
 * A `m`-of-`n` pay-to-script-hash escrow vault over post-quantum keys.
 *
 * The redeem script is a `CHECKMULTISIG` program whose pubkeys are stored in
 * lexicographic order (see {@link ScriptBuilder.createRedeemScript}), so the
 * address depends only on the key *set*, never on the order the keys were
 * handed in. Spends push `OP_0 <sig...> <redeemProgram>` with the signatures
 * ordered by their position in that sorted list — the order
 * `OP_CHECKMULTISIG` is strict about.
 *
 * Signatures are `SignatureBundle.serialize()` blobs with no sighash byte
 * appended: for PQ keys the sighash is fixed to `SigHash.ALL` / no
 * anyone-can-pay inside the verifier itself.
 */
export declare class Escrow {
    readonly threshold: number;
    /** Pubkeys in redeem-script order, which is lexicographic, not delivery order. */
    readonly pubkeys: PQKey[];
    readonly redeemScript: Script;
    readonly outputScript: Script;
    private readonly roles;
    private constructor();
    /**
     * Builds an escrow from an explicit threshold and key set. Throws if the
     * threshold or key count is out of range (`0 < m <= n <= 16`).
     */
    static of(threshold: number, pubkeys: PQKey[], roles?: EscrowRoles): Escrow;
    /** The canonical 2-of-3 vault: seller, buyer and engine. */
    static twoOfThree(roles: EscrowRoles): Escrow;
    /** The P2SH address this vault pays into. */
    address(params: NetworkParameters): Address;
    /** Position of a key in the redeem script, or -1 when it is not a participant. */
    indexOf(pubkey: PQKey | Uint8Array): number;
    /** Engine + buyer — spends the escrow to the buyer (e.g. `receiveAddress`). */
    releaseSigners(): PQKey[];
    /** Engine + seller — returns the escrowed funds to the seller. */
    refundSigners(): PQKey[];
    /**
     * Builds the unsigned spend transaction: version 2 (PQ), one input spending
     * the escrow UTXO, one output paying `to`.
     */
    createSpend(opts: EscrowSpendOptions): Transaction;
    /**
     * Signs `inputIndex` with the given signers, collecting signatures in
     * redeem-script order until `threshold` are reached.
     *
     * @returns the number of signatures written into the scriptSig.
     */
    signInput(tx: Transaction, inputIndex: number, signers: PQKey[]): number;
    /** {@link createSpend} plus a release signature set (engine + buyer). */
    buildRelease(opts: EscrowSpendOptions): Transaction;
    /** {@link createSpend} plus a refund signature set (engine + seller). */
    buildRefund(opts: EscrowSpendOptions): Transaction;
    private requireRoles;
}
/**
 * The amount an escrow spend may pay out — the shared skeleton rule both the
 * wallet and the settlement engine must use so their signatures cover the
 * same transaction bytes.
 *
 * The mempool accepts a transaction with BIG inputs only when
 * `input >= output + FEE_DEFAULT` (MempoolService), while a non-BIG escrow
 * (e.g. a stablecoin) pays no fee at all. So a BIG escrow loses exactly the
 * default fee, and anything else pays out in full.
 *
 * @throws when a BIG escrow holds less than the fee itself.
 */
export declare function escrowSpendAmount(value: Coin): Coin;
//# sourceMappingURL=Escrow.d.ts.map