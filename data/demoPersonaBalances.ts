/**
 * Mock-only persona balances. Live balances come from the L1 order chain
 * (`walletReadService.fetchOrderBalances`); this map is never read in a live
 * build. Kept under `data/` so demo fixtures stay out of production services.
 */
export const PERSONA_BASE_BALANCES: Record<string, number> = {
  'did:idif:ada-okoye': 12450,
  'did:idif:ben-iro': 3420,
  'did:idif:talia-osei': 85000,
  'did:idif:nimbusworks': 140000,
  'did:idif:neelesh-chaudhary': 6800,
  'did:idif:priya-sharma': 15200,
  'did:idif:kai-western': 92000,
};
