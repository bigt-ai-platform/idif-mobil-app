import { BloomFilter, BloomUpdate } from "../core/BloomFilter.js";
import { Utils } from "../core/Utils.js";
export class BasicKeyChain {
    constructor(params) {
        this.params = params;
        this.keys = new Map();
    }
    importKeys(...keys) {
        let count = 0;
        for (const key of keys) {
            const keyHex = Array.from(new Uint8Array(key.getPubKey())).map(b => b.toString(16).padStart(2, '0')).join('');
            if (!this.keys.has(keyHex)) {
                this.keys.set(keyHex, key);
                count++;
            }
        }
        return count;
    }
    getKeys() {
        return Array.from(this.keys.values());
    }
    removeKey(key) {
        const keyHex = Array.from(new Uint8Array(key.getPubKey())).map(b => b.toString(16).padStart(2, '0')).join('');
        return this.keys.delete(keyHex);
    }
    findKeyFromPubHash(pubKeyHash) {
        for (const key of this.keys.values()) {
            if (Utils.arraysEqual(new Uint8Array(key.getPubKeyHash()), new Uint8Array(pubKeyHash))) {
                return key;
            }
        }
        return null;
    }
    findKeyFromPubKey(pubkey) {
        const keyHex = Array.from(new Uint8Array(pubkey)).map(b => b.toString(16).padStart(2, '0')).join('');
        return this.keys.get(keyHex) || null;
    }
    numKeys() {
        return this.keys.size;
    }
    hasKey(key) {
        const keyHex = Array.from(new Uint8Array(key.getPubKey())).map(b => b.toString(16).padStart(2, '0')).join('');
        return this.keys.has(keyHex);
    }
    numBloomFilterEntries() {
        return this.numKeys() * 2;
    }
    getEarliestKeyCreationTime() {
        if (this.keys.size === 0)
            return 0;
        let earliest = Number.MAX_SAFE_INTEGER;
        for (const key of this.keys.values()) {
            earliest = Math.min(earliest, key.getCreationTimeSeconds());
        }
        return earliest;
    }
    getFilter(elementCount, falsePositiveRate, nTweak) {
        const filter = new BloomFilter(this.params, elementCount, falsePositiveRate, nTweak, BloomUpdate.UPDATE_ALL);
        for (const key of this.keys.values()) {
            filter.insert(key.getPubKey());
            filter.insert(key.getPubKeyHash());
        }
        return filter;
    }
    findKeysBefore(timestamp) {
        const result = [];
        for (const key of this.keys.values()) {
            if (key.getCreationTimeSeconds() < timestamp) {
                result.push(key);
            }
        }
        return result;
    }
    findOldestKeyAfter(timestamp) {
        let oldestKey = null;
        for (const key of this.keys.values()) {
            if (key.getCreationTimeSeconds() >= timestamp) {
                if (!oldestKey || key.getCreationTimeSeconds() < oldestKey.getCreationTimeSeconds()) {
                    oldestKey = key;
                }
            }
        }
        return oldestKey;
    }
}
