import { TokenKeyValues } from '../../core/TokenKeyValues';
/**
 * Prediction-market helpers: action JSON carried in
 * `ContractEventInfo.offerSystem` and the contract token's config
 * `TokenKeyValues`. Mirrors the Java engine contract
 * (`net.bigt-ai.server.service.PredictionContract`, docs/prediction-market.md).
 *
 * Oracle modes:
 *  - `committee` (v1): an M-of-N resolver committee + bonded disputes.
 *  - `staked` (v2, phase 4): permissionless optimistic proposal with a bond,
 *    bonded challenge, token-holder vote, slash the liar.
 */
export type PredictionOracle = 'committee' | 'staked';
export interface PredictionConfigInput {
    supply: bigint;
    collateralTokenid: string;
    /**
     * Multi-outcome markets (phase 5): N >= 2 ordered winner-take-all outcome
     * token ids. When present it supersedes the legacy `yesTokenid`/`noTokenid`
     * pair and is written as the comma-separated `outcomeTokenids` key-value.
     */
    outcomeTokenids?: string[];
    outcomeNames?: string[];
    /** binary market: outcome index 0. */
    yesTokenid?: string;
    /** binary market: outcome index 1. */
    noTokenid?: string;
    question: string;
    resolutionTimeSec: number;
    disputeWindowSec: number;
    autoInvalidSec: number;
    disputeBond: bigint;
    /** committee mode: resolver addresses. Leave empty for a staked market. */
    committeeAddresses?: string[];
    /** default: 'committee' when committeeAddresses is non-empty, else 'staked'. */
    oracle?: PredictionOracle;
    /** staked mode: minimum collateral bond to propose/challenge. */
    proposalBond?: bigint;
    /** staked mode: token-holder vote length after a challenge (seconds). */
    voteWindowSec?: number;
}
export declare class PredictionAction {
    static create(): string;
    static split(): string;
    static merge(): string;
    /** committee+witness: a committee member posts, or (staked) anyone proposes, an outcome. */
    static resolve(outcome: string): string;
    /** staked alias for resolve — a bonded optimistic proposal. */
    static propose(outcome: string): string;
    /** anyone: bonded challenge to a live proposal / committee outcome. */
    static dispute(outcome: string): string;
    /** staked mode: bond collateral backing one of the two live outcomes. */
    static vote(outcome: string): string;
    static redeem(): string;
    /** Liveness heartbeat: push resolutionTimeSec forward. */
    static heartbeat(resolutionTimeSec: number): string;
}
export declare class PredictionMarketConfig {
    static CONTRACT_CLASSNAME: string;
    /** Config key-values for the contract token (no amount/token keys — the engine ignores them). */
    static keyValues(input: PredictionConfigInput): TokenKeyValues;
}
//# sourceMappingURL=PredictionMarket.d.ts.map