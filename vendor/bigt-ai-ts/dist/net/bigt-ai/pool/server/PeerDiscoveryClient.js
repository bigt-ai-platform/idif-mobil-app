import { OkHttp3Util } from '../../utils/OkHttp3Util.js';
import { Json } from '../../utils/Json.js';
import { DnsDiscoveryResolver } from './DnsDiscoveryResolver.js';
export class PeerDiscoveryClient {
    static async fromDnsSeeds(dnsSeeds) {
        const bootnodes = [];
        for (const seed of dnsSeeds) {
            const peers = await DnsDiscoveryResolver.resolve(seed);
            for (const p of peers) {
                const url = `http://${p.host}:${p.tcpPort}/getPeers`;
                if (!bootnodes.includes(url)) {
                    bootnodes.push(url);
                }
            }
        }
        return new PeerDiscoveryClient(bootnodes);
    }
    constructor(bootnodes) {
        this.bootnodes = bootnodes;
    }
    async discover(maxNodes = 100) {
        if (this.bootnodes.length === 0)
            return [];
        const seen = new Set();
        const peers = [];
        for (const bootnode of this.bootnodes) {
            try {
                const list = await this.queryPeers(bootnode);
                for (const p of list) {
                    if (!seen.has(p.nodeId)) {
                        seen.add(p.nodeId);
                        peers.push(p);
                    }
                }
            }
            catch {
                // skip unreachable bootnode
            }
            if (peers.length >= maxNodes)
                break;
        }
        return peers.slice(0, maxNodes);
    }
    async queryPeers(node) {
        const url = node.endsWith('/getPeers')
            ? node
            : `${node.replace(/\/+$/, '')}/getPeers`;
        const response = await OkHttp3Util.post(url, new Uint8Array(0));
        const result = Json.jsonmapper().parse(response);
        if (!result || !result.peers)
            return [];
        return result.peers;
    }
}
