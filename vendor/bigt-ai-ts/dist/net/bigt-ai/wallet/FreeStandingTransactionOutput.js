/*******************************************************************************
 *  Copyright   2018  Inasset GmbH.
 *
 *******************************************************************************/
import { TransactionOutput } from "../core/TransactionOutput.js";
import { TransactionOutPoint } from "../core/TransactionOutPoint.js";
// Add missing import
export class FreeStandingTransactionOutput extends TransactionOutput {
    /**
     * Construct a free standing Transaction Output.
     *
     * @param params The network parameters.
     * @param output The stored output (free standing).
     */
    constructor(params, output) {
        super(params, null, output.getValue(), output.getScript().getProgram());
        this.output = output;
        this.networkParams = params;
    }
    /**
     * Get the {@link UTXO}.
     *
     * @return The stored output.
     */
    getUTXO() {
        return this.output;
    }
    getIndex() {
        return this.output.getIndex();
    }
    getParentTransactionHash() {
        return this.output.getTxHash();
    }
    // Use the parent class implementation for getValue and getScriptBytes
    // since we already set them properly in the constructor
    /**
     * Creates a TransactionOutPoint for this output.
     * @param blockHash The block hash.
     * @return A TransactionOutPoint referencing this output.
     */
    getOutPointFor(blockHash) {
        const txId = this.getParentTransactionHash();
        const outputIndex = this.getIndex();
        return TransactionOutPoint.fromTransactionOutPoint4(this.networkParams, outputIndex, blockHash, txId);
    }
}
