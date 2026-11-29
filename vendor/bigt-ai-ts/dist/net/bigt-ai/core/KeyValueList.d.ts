import { DataClass } from './DataClass';
import { KeyValue } from './KeyValue';
import { DataInputStream } from '../utils/DataInputStream';
export declare class KeyValueList extends DataClass {
    private keyvalues;
    addKeyvalue(kv: KeyValue): void;
    toByteArray(): Uint8Array;
    parseDIS(dis: DataInputStream): this;
    parse(buf: Uint8Array): this;
    getKeyvalues(): KeyValue[];
    setKeyvalues(keyvalues: KeyValue[]): void;
}
//# sourceMappingURL=KeyValueList.d.ts.map