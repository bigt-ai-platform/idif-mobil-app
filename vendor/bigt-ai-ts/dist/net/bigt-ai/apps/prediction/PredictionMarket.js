import { KeyValue } from '../../core/KeyValue.js';
import { TokenKeyValues } from '../../core/TokenKeyValues.js';
export class PredictionAction {
    static create() {
        return JSON.stringify({ action: 'create' });
    }
    static split() {
        return JSON.stringify({ action: 'split' });
    }
    static merge() {
        return JSON.stringify({ action: 'merge' });
    }
    /** committee+witness: a committee member posts, or (staked) anyone proposes, an outcome. */
    static resolve(outcome) {
        return JSON.stringify({ action: 'resolve', outcome });
    }
    /** staked alias for resolve — a bonded optimistic proposal. */
    static propose(outcome) {
        return JSON.stringify({ action: 'resolve', outcome });
    }
    /** anyone: bonded challenge to a live proposal / committee outcome. */
    static dispute(outcome) {
        return JSON.stringify({ action: 'dispute', outcome });
    }
    /** staked mode: bond collateral backing one of the two live outcomes. */
    static vote(outcome) {
        return JSON.stringify({ action: 'vote', outcome });
    }
    static redeem() {
        return JSON.stringify({ action: 'redeem' });
    }
    /** Liveness heartbeat: push resolutionTimeSec forward. */
    static heartbeat(resolutionTimeSec) {
        return JSON.stringify({ action: 'heartbeat', resolutionTimeSec });
    }
}
export class PredictionMarketConfig {
    /** Config key-values for the contract token (no amount/token keys — the engine ignores them). */
    static keyValues(input) {
        const committee = input.committeeAddresses ?? [];
        const oracle = input.oracle ?? (committee.length > 0 ? 'committee' : 'staked');
        const tkv = new TokenKeyValues();
        const add = (key, value) => {
            const kv = new KeyValue();
            kv.setKey(key);
            kv.setValue(value);
            tkv.addKeyvalue(kv);
        };
        add('classname', PredictionMarketConfig.CONTRACT_CLASSNAME);
        add('S', input.supply.toString());
        add('collateralTokenid', input.collateralTokenid);
        const outcomes = input.outcomeTokenids ??
            (input.yesTokenid && input.noTokenid ? [input.yesTokenid, input.noTokenid] : undefined);
        if (!outcomes || outcomes.length < 2) {
            throw new Error('prediction market: need at least 2 outcome tokens (outcomeTokenids or yesTokenid+noTokenid)');
        }
        if (input.outcomeNames) {
            if (input.outcomeNames.length !== outcomes.length || input.outcomeNames.some((name) => !name.trim() || name.includes(','))) {
                throw new Error('prediction market: outcome names must match the tokens and cannot contain commas');
            }
            add('outcomeNames', input.outcomeNames.map((name) => name.trim()).join(','));
        }
        if (input.outcomeTokenids) {
            add('outcomeTokenids', outcomes.join(','));
        }
        else {
            add('yesTokenid', outcomes[0]);
            add('noTokenid', outcomes[1]);
        }
        add('question', input.question);
        add('resolutionTimeSec', String(input.resolutionTimeSec));
        add('disputeWindowSec', String(input.disputeWindowSec));
        add('autoInvalidSec', String(input.autoInvalidSec));
        add('disputeBond', input.disputeBond.toString());
        add('oracle', oracle);
        if (oracle === 'committee') {
            add('committee', committee.join(','));
        }
        else {
            add('proposalBond', (input.proposalBond ?? input.disputeBond).toString());
            add('voteWindowSec', String(input.voteWindowSec ?? input.disputeWindowSec));
        }
        return tkv;
    }
}
PredictionMarketConfig.CONTRACT_CLASSNAME = 'net.bigt-ai.server.service.PredictionContract';
