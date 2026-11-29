import { SpentBlock } from './SpentBlock.js';
export class SpentBlockData extends SpentBlock {
    constructor(blockhash, spent, confirmed, spenderBlockHash) {
        super();
        this.setBlockHash(blockhash);
        this.setSpent(spent);
        this.setSpenderBlockHash(spenderBlockHash);
        this.setConfirmed(confirmed);
    }
}
