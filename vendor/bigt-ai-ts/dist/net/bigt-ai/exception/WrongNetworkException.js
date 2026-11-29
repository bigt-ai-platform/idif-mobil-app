import { AddressFormatException } from './AddressFormatException.js';
export class WrongNetworkException extends AddressFormatException {
    constructor(verCode, acceptableVersions) {
        super(`Version code of address did not match acceptable versions for network: ${verCode} not in [${acceptableVersions.join(', ')}]`);
        this.name = "WrongNetworkException";
        this.verCode = verCode;
        this.acceptableVersions = acceptableVersions;
        Object.setPrototypeOf(this, WrongNetworkException.prototype);
    }
}
