import { ServerInfo } from "../../response/ServerInfo";
/**
 * Client for a `bigt-ai-seeds` discovery registry.
 *
 * The registry is the *bootstrap* for the seed set: a node asks it for the
 * live node URLs of its own chain, then health-checks/ranks them itself (this
 * client only returns the advertised list). Plain JSON, built on `fetch` so it
 * works in Node and the browser/RN without node builtins (keeps the package
 * bundleable by webpack/Next).
 */
export interface ServerInfoListResponse {
    serverInfoList?: ServerInfo[] | null;
}
export declare class ServerInfoClient {
    /** Registered nodes from one registry (`POST /serverinfolist`). */
    static list(registryUrl: string | null | undefined, timeoutMs?: number): Promise<ServerInfo[]>;
    /**
     * Union the active URLs for `chain` across several registries (decentralized
     * bootstrap: never trust one registry). Order is registry order, deduped.
     */
    static listAll(registries: (string | null | undefined)[], chain?: string | null): Promise<string[]>;
    /**
     * Active node URLs ordered for `chain`: chain-matched entries first, then
     * unlabelled (legacy) entries as a fallback. A different chain's node is
     * never returned.
     */
    static activeUrlsForChain(infos: ServerInfo[] | null | undefined, chain?: string | null): string[];
    /**
     * Whether a registry entry's chain matches this node's chain. A node without
     * a chain accepts anything; an entry advertising a different chain never
     * matches.
     */
    static chainMatches(nodeChain?: string | null, entryChain?: string | null): boolean;
}
//# sourceMappingURL=ServerInfoClient.d.ts.map