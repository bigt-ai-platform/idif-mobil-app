import { AbstractResponse } from './AbstractResponse';
import { MultiSignAddress } from '../core/MultiSignAddress';
export declare class PermissionedAddressesResponse extends AbstractResponse {
    private multiSignAddresses;
    private domainName;
    private isRootPermissioned;
    static create(domainName: string, isRootPermissioned: boolean, multiSignAddresses: MultiSignAddress[]): PermissionedAddressesResponse;
    getMultiSignAddresses(): MultiSignAddress[] | null;
    setMultiSignAddresses(multiSignAddresses: MultiSignAddress[] | null): void;
    getIsRootPermissioned(): boolean;
    setRootPermissioned(isRootPermissioned: boolean): void;
    getDomainName(): string | null;
    setDomainName(domainName: string | null): void;
}
//# sourceMappingURL=PermissionedAddressesResponse.d.ts.map