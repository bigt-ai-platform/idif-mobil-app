import { AbstractResponse } from './AbstractResponse.js';
export class ErrorResponse extends AbstractResponse {
    static create(error) {
        const res = new ErrorResponse();
        res.setErrorcode(error);
        return res;
    }
}
