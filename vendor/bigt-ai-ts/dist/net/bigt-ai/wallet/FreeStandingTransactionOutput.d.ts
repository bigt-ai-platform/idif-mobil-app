/*******************************************************************************
 *  Copyright   2018  Inasset GmbH.
 *
 *******************************************************************************/
import { UTXO } from "../core/UTXO";
import { Sha256Hash } from "../core/Sha256Hash";
import { NetworkParameters } from "../params/NetworkParameters";
import { TransactionOutput } from "../core/TransactionOutput";
import { TransactionOutPoint } from "../core/TransactionOutPoint";
export declare class FreeStandingTransactionOutput extends TransactionOutput {
    private output;
    private networkParams;
    /**
     * Construct a free standing Transaction Output.
     *
     * @param params The network parameters.
     * @param output The stored output (free standing).
     */
    constructor(params: NetworkParameters, output: UTXO);
    /**
     * Get the {@link UTXO}.
     *
     * @return The stored output.
     */
    getUTXO(): UTXO;
    getIndex(): number;
    getParentTransactionHash(): Sha256Hash;
    /**
     * Creates a TransactionOutPoint for this output.
     * @param blockHash The block hash.
     * @return A TransactionOutPoint referencing this output.
     */
    getOutPointFor(blockHash: Sha256Hash): TransactionOutPoint;
}
//# sourceMappingURL=FreeStandingTransactionOutput.d.ts.map