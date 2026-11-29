import { AddressFormatException } from './AddressFormatException';
export declare class WrongNetworkException extends AddressFormatException {
    verCode: number;
    acceptableVersions: number[];
    constructor(verCode: number, acceptableVersions: number[]);
}
//# sourceMappingURL=WrongNetworkException.d.ts.map