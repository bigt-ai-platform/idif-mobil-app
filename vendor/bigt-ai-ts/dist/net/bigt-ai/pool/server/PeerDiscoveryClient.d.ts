import { PeerInfo } from './NodeRecord';
export declare class PeerDiscoveryClient {
    private readonly bootnodes;
    static fromDnsSeeds(dnsSeeds: string[]): Promise<PeerDiscoveryClient>;
    constructor(bootnodes: string[]);
    discover(maxNodes?: number): Promise<PeerInfo[]>;
    private queryPeers;
}
//# sourceMappingURL=PeerDiscoveryClient.d.ts.map