import { Block } from './Block.js';
import { Transaction } from './Transaction.js';
import { TransactionOutput } from './TransactionOutput.js';
import { NetworkParameters } from '../params/NetworkParameters.js';
import { Sha256Hash } from './Sha256Hash.js';
import { BlockType } from './BlockType.js';
import { Coin } from './Coin.js';
import { Address } from './Address.js';
import { readFileSync } from 'node:fs';
import { PQKey } from '../crypto/pq/PQKey.js';
import { KeyBundle } from '../crypto/pq/KeyBundle.js';
import { KeyBundleEntry } from '../crypto/pq/KeyBundle.js';
import { PQConstants } from '../crypto/pq/PQConstants.js';
import { Utils } from './Utils.js';
import { ScriptBuilder } from '../script/ScriptBuilder.js';
import { TransactionInput } from './TransactionInput.js';
import { RewardInfo } from './RewardInfo.js';
export class UtilGeneseBlock {
    static add(params, amount, account, coinbase) {
        // amount, many public keys
        const list = account.split(",");
        const base = new Coin(amount, NetworkParameters.getBIGT_AI_TOKENID());
        const keys = [];
        for (const s of list) {
            const pubBytes = Utils.HEX.decode(s.trim());
            // Legacy EC pubkeys (0x02/0x03/0x04 prefix, 33-65 bytes) - wrap in KeyBundle
            if (pubBytes.length > 0 &&
                (pubBytes[0] === 0x02 || pubBytes[0] === 0x03 || pubBytes[0] === 0x04)) {
                const bundle = new KeyBundle([
                    new KeyBundleEntry(PQConstants.ALG_ML_DSA_87, pubBytes),
                ]);
                keys.push(PQKey.fromPublicOnlyBytes(bundle.serialize()));
            }
            else {
                keys.push(PQKey.fromPrefixedPublicKey(pubBytes));
            }
        }
        if (keys.length <= 1) {
            coinbase.addOutput(new TransactionOutput(params, coinbase, base, ScriptBuilder.createOutputScript(PQKey.fromPublicOnly(keys[0].getPubKey())).getProgram()));
        }
        else {
            const scriptPubKey = ScriptBuilder.createMultiSigOutputScript(keys.length - 1, keys);
            coinbase.addOutput(new TransactionOutput(params, coinbase, base, scriptPubKey.getProgram()));
        }
    }
    static createGenesis(params, distribution) {
        if (distribution === undefined) {
            let csv;
            if (typeof process !== "undefined" && typeof process.env !== "undefined")
                csv = process.env[UtilGeneseBlock.GENESIS_CSV_PROPERTY] ?? process.env[UtilGeneseBlock.GENESIS_CSV_ENV];
            if (csv != null && csv.trim().length > 0)
                return UtilGeneseBlock.createGenesisFromList(params, UtilGeneseBlock.loadGenesisOutputsFromCsv(csv.trim()));
            return UtilGeneseBlock.createGenesisFromList(params, null);
        }
        return UtilGeneseBlock.createGenesisFromList(params, distribution);
    }
    static createGenesisFromList(params, distribution) {
        const genesisBlock = Block.setBlock7(params, Sha256Hash.ZERO_HASH, Sha256Hash.ZERO_HASH, BlockType.BLOCKTYPE_INITIAL, 0, 0, 0);
        genesisBlock.setTime(1532896109);
        const coinbase = new Transaction(params);
        const inputBuilder = new ScriptBuilder();
        inputBuilder.data(new TextEncoder().encode(params.getChainId()));
        coinbase.addInput(TransactionInput.fromScriptBytes(params, coinbase, inputBuilder.build().getProgram()));
        const rewardInfo = new RewardInfo(Sha256Hash.ZERO_HASH, 0, new Set(), 0);
        coinbase.setData(rewardInfo.toByteArray());
        if (distribution != null && distribution.length > 0) {
            for (const out of distribution)
                UtilGeneseBlock.addOutput(params, out, coinbase);
        }
        else if (params.genesisMintsBIG()) {
            UtilGeneseBlock.add(params, NetworkParameters.BigtAiCoinTotal, params.getGenesisPub(), coinbase);
        }
        genesisBlock.addTransaction(coinbase);
        genesisBlock.setHeight(0);
        return genesisBlock;
    }
    static addOutput(params, out, coinbase) {
        const base = new Coin(out.amount, NetworkParameters.getBIGT_AI_TOKENID());
        let script;
        if (out.pubkeyHex != null) {
            const pubBytes = Utils.HEX.decode(out.pubkeyHex.trim());
            let key;
            if (pubBytes.length > 0 &&
                (pubBytes[0] === 0x02 || pubBytes[0] === 0x03 || pubBytes[0] === 0x04)) {
                const bundle = new KeyBundle([
                    new KeyBundleEntry(PQConstants.ALG_ML_DSA_87, pubBytes),
                ]);
                key = PQKey.fromPublicOnlyBytes(bundle.serialize());
            }
            else {
                key = PQKey.fromPrefixedPublicKey(pubBytes);
            }
            script = ScriptBuilder.createOutputScript(key);
        }
        else {
            script = ScriptBuilder.createOutputScript(Address.fromBase58(params, out.address));
        }
        coinbase.addOutput(new TransactionOutput(params, coinbase, base, script.getProgram()));
    }
    static loadGenesisOutputsFromCsv(path) {
        const outputs = [];
        let content;
        try {
            content = readFileSync(path, 'utf8');
        }
        catch (e) {
            throw new Error("Failed to load genesis distribution CSV: " + path);
        }
        let header = true;
        for (let rawLine of content.split(/\r?\n/)) {
            const line = rawLine.trim();
            if (line.length === 0)
                continue;
            if (header) {
                header = false;
                continue;
            }
            const cols = line.split(',');
            const address = (cols[0] ?? '').trim();
            const pubkey = (cols[1] ?? '').trim();
            const value = BigInt((cols[2] ?? '0').trim() === '' ? '0' : (cols[2] ?? '0').trim());
            if (pubkey.length > 0)
                outputs.push(GenesisOutput.toPubkey(value, pubkey));
            else
                outputs.push(GenesisOutput.toAddress(value, address));
        }
        return outputs;
    }
}
UtilGeneseBlock.GENESIS_CSV_PROPERTY = "bigt-ai.genesis.csv";
UtilGeneseBlock.GENESIS_CSV_ENV = "BIGT_AI_GENESIS_CSV";
export class GenesisOutput {
    constructor(amount, address, pubkeyHex) {
        this.amount = amount;
        this.address = address;
        this.pubkeyHex = pubkeyHex;
    }
    static toAddress(amount, base58Address) {
        return new GenesisOutput(amount, base58Address, null);
    }
    static toPubkey(amount, pubkeyHex) {
        return new GenesisOutput(amount, null, pubkeyHex);
    }
}
