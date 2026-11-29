const DEFAULT_TIMEOUT_MS = 10000;
export class ServerInfoClient {
    /** Registered nodes from one registry (`POST /serverinfolist`). */
    static async list(registryUrl, timeoutMs = DEFAULT_TIMEOUT_MS) {
        const base = registryUrl == null ? "" : registryUrl.trim().replace(/\/+$/, "");
        if (!base)
            return [];
        const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
        const timer = setTimeout(() => ctrl?.abort(), timeoutMs);
        try {
            const res = await fetch(`${base}/serverinfolist`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: "{}",
                signal: ctrl?.signal,
            });
            if (!res.ok)
                return [];
            const parsed = (await res.json());
            return parsed?.serverInfoList ?? [];
        }
        catch {
            return [];
        }
        finally {
            clearTimeout(timer);
        }
    }
    /**
     * Union the active URLs for `chain` across several registries (decentralized
     * bootstrap: never trust one registry). Order is registry order, deduped.
     */
    static async listAll(registries, chain) {
        const urls = [];
        for (const registry of registries) {
            const infos = await ServerInfoClient.list(registry);
            for (const url of ServerInfoClient.activeUrlsForChain(infos, chain)) {
                if (!urls.includes(url))
                    urls.push(url);
            }
        }
        return urls;
    }
    /**
     * Active node URLs ordered for `chain`: chain-matched entries first, then
     * unlabelled (legacy) entries as a fallback. A different chain's node is
     * never returned.
     */
    static activeUrlsForChain(infos, chain) {
        const matched = [];
        const unknown = [];
        for (const info of infos ?? []) {
            const url = info?.url?.trim();
            if (!url)
                continue;
            if (info.status && info.status.toLowerCase() !== "active")
                continue;
            const entryChain = info.chain;
            if (!entryChain)
                unknown.push(url);
            else if (ServerInfoClient.chainMatches(chain, entryChain))
                matched.push(url);
        }
        return matched.concat(unknown);
    }
    /**
     * Whether a registry entry's chain matches this node's chain. A node without
     * a chain accepts anything; an entry advertising a different chain never
     * matches.
     */
    static chainMatches(nodeChain, entryChain) {
        if (!nodeChain)
            return true;
        if (!entryChain)
            return true;
        return nodeChain.trim().toLowerCase() === entryChain.trim().toLowerCase();
    }
}
