export class ScriptProvider {
}
// Global instance to be used when dependency injection isn't possible
let globalScriptProvider = null;
export function getGlobalScriptProvider() {
    if (!globalScriptProvider) {
        globalScriptProvider = new ScriptProvider();
    }
    return globalScriptProvider;
}
