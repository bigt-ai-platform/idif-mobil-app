export declare class VerificationException extends Error {
    constructor(message?: string, cause?: Error);
    cause?: Error;
}
export declare namespace VerificationException {
    class InfeasiblePrototypeException extends VerificationException {
        constructor(message: string);
    }
    class LargerThanMaxBlockSize extends VerificationException {
        constructor();
    }
    class DuplicatedOutPoint extends VerificationException {
        constructor();
    }
    class NegativeValueOutput extends VerificationException {
        constructor();
    }
    class CoinbaseScriptSizeOutOfRange extends VerificationException {
        constructor();
    }
    class HeightOutOfRange extends VerificationException {
        constructor();
    }
    class UnexpectedCoin extends VerificationException {
        constructor();
    }
    class EmptyScriptSig extends VerificationException {
        constructor();
    }
    class MerkleRootMismatchException extends VerificationException {
        constructor();
    }
    class MissingSignatureException extends VerificationException {
        constructor();
    }
}
//# sourceMappingURL=VerificationException.d.ts.map