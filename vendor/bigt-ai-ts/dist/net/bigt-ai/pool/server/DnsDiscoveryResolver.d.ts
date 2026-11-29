import { PeerInfo } from './NodeRecord';
interface RootRecord {
    entryHash: string;
    seq: number;
    signature: Uint8Array;
}
export declare class DnsDiscoveryResolver {
    static resolve(url: string): Promise<PeerInfo[]>;
    static resolveEnrTree(enrTreeUrl: string): Promise<PeerInfo[]>;
    static resolveSeedDomain(domain: string, defaultPort: number): Promise<PeerInfo[]>;
    private static resolveEnrTreeRecursive;
    static queryTxt(domain: string): Promise<string[]>;
    static parseRootRecord(txt: string): RootRecord | null;
    static parseBranchRecord(txt: string): string[];
}
export {};
//# sourceMappingURL=DnsDiscoveryResolver.d.ts.map