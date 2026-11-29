import jackson_jsDefault from 'jackson-js';
const { JsonStringifier, JsonParser } = jackson_jsDefault;
import { Sha256Hash } from './Sha256Hash.js';
;
export class Sha256HashSerializer extends JsonStringifier {
    stringify(value) {
        const hex = Array.from(value.getBytes()).map(b => b.toString(16).padStart(2, '0')).join('');
        return JSON.stringify(hex);
    }
}
export class Sha256HashDeserializer extends JsonParser {
    parse(value) {
        const hexString = JSON.parse(value);
        const bytes = new Uint8Array(hexString.match(/.{1,2}/g).map(byte => parseInt(byte, 16)));
        const hash = Sha256Hash.wrap(bytes);
        if (hash === null) {
            throw new Error('Invalid hash');
        }
        return hash;
    }
}
