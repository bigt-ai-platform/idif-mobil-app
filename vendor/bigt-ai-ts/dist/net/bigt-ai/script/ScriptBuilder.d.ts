import { ScriptChunk } from './ScriptChunk';
import type { Script } from './Script';
import { Address } from '../core/Address';
import { PQKey } from '../crypto/pq/PQKey';
import { ECKey } from '../core/ECKey';
import { TransactionSignature } from '../crypto/TransactionSignature';
import { SignatureBundle } from '../crypto/pq/SignatureBundle';
/**
 * Register the Script class globally. This is called by index.ts
 */
export declare function registerScriptForBuilder(scriptClass: typeof Script): void;
export declare class ScriptBuilder {
    private chunks;
    constructor(template?: Script);
    addChunk(chunk: ScriptChunk): ScriptBuilder;
    op(opcode: number): ScriptBuilder;
    data(data: Uint8Array): ScriptBuilder;
    private addDataChunk;
    number(num: number | bigint): ScriptBuilder;
    smallNum(num: number): ScriptBuilder;
    protected bigNum(num: number | bigint): ScriptBuilder;
    build(): Script;
    static createOutputScript(to: Address | ECKey | PQKey): Script;
    static createInputScriptForPQ(sigBundle: SignatureBundle): Script;
    static createInputScriptForPQ(sigBundle: SignatureBundle, pubKey: ECKey | PQKey): Script;
    static createInputScript(signature: TransactionSignature | SignatureBundle | null, pubKey?: ECKey | PQKey): Script;
    static createMultiSigOutputScript(threshold: number, pubkeys: (ECKey | PQKey)[]): Script;
    static createMultiSigInputScript(signatures: TransactionSignature[] | Uint8Array[], multisigProgramBytes?: Uint8Array): Script;
    static createP2SHMultiSigInputScript(signatures: TransactionSignature[] | null, multisigProgram: Script): Script;
    static updateScriptWithSignature(scriptSig: Script, signature: Uint8Array, targetIndex: number, sigsPrefixCount: number, sigsSuffixCount: number): Script;
    static createP2SHOutputScript(hash: Uint8Array): Script;
    static createP2SHOutputScriptFromScript(redeemScript: Script): Script;
    static createP2SHOutputScriptWithKeys(threshold: number, pubkeys: (ECKey | PQKey)[]): Script;
    static createRedeemScript(threshold: number, pubkeys: (ECKey | PQKey)[]): Script;
    static createOpReturnScript(data: Uint8Array): Script;
    static createCLTVPaymentChannelOutput(time: bigint, from: ECKey | PQKey, to: ECKey | PQKey): Script;
    static createCLTVPaymentChannelRefund(signature: TransactionSignature): Script;
    static createCLTVPaymentChannelP2SHRefund(signature: TransactionSignature, redeemScript: Script): Script;
    static createCLTVPaymentChannelP2SHInput(from: Uint8Array, to: Uint8Array, redeemScript: Script): Script;
    static createCLTVPaymentChannelInput(from: TransactionSignature | Uint8Array, to: TransactionSignature | Uint8Array): Script;
}
//# sourceMappingURL=ScriptBuilder.d.ts.map