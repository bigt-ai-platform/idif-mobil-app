import { DeterministicKeyChain } from './DeterministicKeyChain.js';
import { MarriedKeyChain } from './MarriedKeyChain.js';
import { UnreadableWalletException } from './UnreadableWalletException.js';
import { HDUtils } from '../crypto/HDUtils.js';
import { ChildNumber } from '../crypto/ChildNumber.js';
import { MainNetParams } from '../params/MainNetParams.js';
/**
 * Default factory for creating keychains while de-serializing.
 */
export class DefaultKeyChainFactory {
    makeKeyChain(key, firstSubKey, seed, crypter, isMarried) {
        let chain;
        if (isMarried) {
            chain = new MarriedKeyChain(MainNetParams.get(), seed, crypter);
        }
        else {
            chain = new DeterministicKeyChain(MainNetParams.get(), seed);
        }
        return chain;
    }
    makeWatchingKeyChain(key, firstSubKey, accountKey, isFollowingKey, isMarried) {
        const accountPath = accountKey.getPath();
        const expectedPath = [
            new ChildNumber(44 | 0x80000000),
            new ChildNumber(0 | 0x80000000),
            new ChildNumber(0 | 0x80000000)
        ];
        if (!(accountPath.length === expectedPath.length &&
            accountPath.every((val, idx) => val.equals(expectedPath[idx])))) {
            throw new UnreadableWalletException(`Expecting account key but found key with path: ${HDUtils.formatPath(accountPath)}`);
        }
        let chain;
        if (isMarried) {
            chain = new MarriedKeyChain(MainNetParams.get(), accountKey);
        }
        else {
            chain = new DeterministicKeyChain(MainNetParams.get(), accountKey);
        }
        return chain;
    }
}
