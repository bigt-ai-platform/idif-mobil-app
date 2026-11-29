export var TransactionSigner;
(function (TransactionSigner) {
    /**
     * This class wraps transaction proposed to complete keeping a metadata that may be updated, used and effectively
     * shared by transaction signers.
     */
    class ProposedTransaction {
        constructor(partialTx) {
            this.partialTx = partialTx;
            this.keyPaths = new Map();
        }
    }
    TransactionSigner.ProposedTransaction = ProposedTransaction;
    class MissingSignatureException extends Error {
        constructor(message) {
            super(message);
            this.name = "MissingSignatureException";
            Object.setPrototypeOf(this, MissingSignatureException.prototype);
        }
    }
    TransactionSigner.MissingSignatureException = MissingSignatureException;
})(TransactionSigner || (TransactionSigner = {}));
