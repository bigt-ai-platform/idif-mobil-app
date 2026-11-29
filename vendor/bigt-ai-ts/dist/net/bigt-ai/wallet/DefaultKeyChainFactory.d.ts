import { KeyChainFactory } from './KeyChainFactory';
import { DeterministicSeed } from './DeterministicSeed';
import { KeyCrypter } from '../crypto/KeyCrypter';
import { DeterministicKeyChain } from './DeterministicKeyChain';
import { DeterministicKey } from '../crypto/DeterministicKey';
/**
 * Default factory for creating keychains while de-serializing.
 */
export declare class DefaultKeyChainFactory implements KeyChainFactory {
    makeKeyChain(key: any, firstSubKey: any, seed: DeterministicSeed, crypter: KeyCrypter, isMarried: boolean): DeterministicKeyChain;
    makeWatchingKeyChain(key: any, firstSubKey: any, accountKey: DeterministicKey, isFollowingKey: boolean, isMarried: boolean): DeterministicKeyChain;
}
//# sourceMappingURL=DefaultKeyChainFactory.d.ts.map