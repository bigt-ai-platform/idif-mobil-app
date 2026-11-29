import { DataClass } from './DataClass';
import { UTXO } from './UTXO';
import { OrderRecord } from './OrderRecord';
import { ContractEventRecord } from './ContractEventRecord';
export declare class Tokensums extends DataClass {
    tokenid: string | null;
    initial: bigint;
    unspent: bigint;
    order: bigint;
    contract: bigint;
    utxos: UTXO[];
    orders: OrderRecord[];
    contracts: ContractEventRecord[];
    calculate(): void;
    calcOutputs(): void;
    ordersum(): void;
    contractsum(): void;
    toString(): string;
    check(): boolean;
    toByteArray(): Uint8Array;
    unspentOrderSum(): bigint;
    getTokenid(): string | null;
    setTokenid(tokenid: string | null): void;
    getInitial(): bigint;
    setInitial(initial: bigint): void;
    getUnspent(): bigint;
    setUnspent(unspent: bigint): void;
    getOrder(): bigint;
    setOrder(order: bigint): void;
    getUtxos(): UTXO[];
    setUtxos(utxos: UTXO[]): void;
    getOrders(): OrderRecord[];
    setOrders(orders: OrderRecord[]): void;
    getContract(): bigint;
    setContract(contract: bigint): void;
    getContracts(): ContractEventRecord[];
    setContracts(contracts: ContractEventRecord[]): void;
}
//# sourceMappingURL=Tokensums.d.ts.map