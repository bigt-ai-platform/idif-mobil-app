import { NetworkParameters } from './NetworkParameters.js';
import { MainNetParams } from './MainNetParams.js';
import { TestParams } from './TestParams.js';
export class UtilParam {
    static fromID(id) {
        if (id === NetworkParameters.ID_MAINNET) {
            return MainNetParams.get();
        }
        else if (id === NetworkParameters.ID_UNITTESTNET) {
            return TestParams.get();
        }
        else {
            return TestParams.get();
        }
    }
}
