import { JsonStringifier, JsonParser } from 'jackson-js';
import { Sha256Hash } from './Sha256Hash';
export declare class Sha256HashSerializer extends JsonStringifier<Sha256Hash> {
    stringify(value: Sha256Hash): string;
}
export declare class Sha256HashDeserializer extends JsonParser<Sha256Hash> {
    parse(value: any): Sha256Hash;
}
//# sourceMappingURL=Sha256HashSerializer.d.ts.map