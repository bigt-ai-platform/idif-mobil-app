import { AbstractResponse } from "./AbstractResponse";
import { OrderRecord } from "../core/OrderRecord";
import { Token } from "../core/Token";
export declare class OrderdataResponse extends AbstractResponse {
    allOrdersSorted: OrderRecord[] | null;
    private tokennames;
    static createOrderRecordResponse(allOrdersSorted: OrderRecord[], tokennames: Map<string, Token>): OrderdataResponse;
    getAllOrdersSorted(): OrderRecord[] | null;
    setAllOrdersSorted(allOrdersSorted: OrderRecord[] | null): void;
    getTokennames(): Map<string, Token> | null;
    setTokennames(tokennames: Map<string, Token> | null): void;
}
//# sourceMappingURL=OrderdataResponse.d.ts.map