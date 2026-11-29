import { AbstractResponse } from './AbstractResponse.js';
export class OkResponse extends AbstractResponse {
    static create() {
        const res = new OkResponse();
        res.setErrorcode(0);
        return res;
    }
}
