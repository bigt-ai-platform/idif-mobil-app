import { PQKey } from '../crypto/pq/PQKey';
import { ECKey } from '../core/ECKey';
import { KeyParameter } from '../crypto/KeyCrypter';
import { KeyBag } from './KeyBag';
import { RedeemData } from './RedeemData';
/**
 * A DecryptingKeyBag filters a pre-existing key bag, decrypting keys as they are requested using the provided
 * AES key. If the keys are encrypted and no AES key provided, {@link net.bigt-ai.core.PQKey.KeyIsEncryptedException}
 * will be thrown.
 */
export declare class DecryptingKeyBag implements KeyBag {
    protected readonly target: KeyBag;
    protected readonly aesKey: KeyParameter | null;
    constructor(target: KeyBag, aesKey: KeyParameter | null);
    maybeDecrypt(key: ECKey | PQKey | null): Promise<ECKey | PQKey | null>;
    private maybeDecryptRedeemData;
    findKeyFromPubHash(pubkeyHash: Uint8Array): Promise<ECKey | PQKey | null>;
    findKeyFromPubKey(pubkey: Uint8Array): Promise<ECKey | PQKey | null>;
    findRedeemDataFromScriptHash(scriptHash: Uint8Array): Promise<RedeemData | null>;
}
//# sourceMappingURL=DecryptingKeyBag.d.ts.map