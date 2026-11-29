import { Side } from '../core/Side';
export interface OrderBookListener {
    match(restingOrderId: string, incomingOrderId: string, incomingSide: Side, price: number, executedQuantity: number, remainingQuantity: number): void;
    add(orderId: string, side: Side, price: number, size: number): void;
    cancel(orderId: string, canceledQuantity: number, remainingQuantity: number): void;
}
export declare class OrderBookEvents implements OrderBookListener {
    private events;
    constructor();
    collect(): OrderBookEvents.Event[];
    match(restingOrderId: string, incomingOrderId: string, incomingSide: Side, price: number, executedQuantity: number, remainingQuantity: number): void;
    add(orderId: string, side: Side, price: number, size: number): void;
    cancel(orderId: string, canceledQuantity: number, remainingQuantity: number): void;
}
export declare namespace OrderBookEvents {
    interface Event {
    }
    class Match implements Event {
        readonly restingOrderId: string;
        readonly incomingOrderId: string;
        readonly incomingSide: Side;
        readonly price: number;
        readonly executedQuantity: number;
        readonly remainingQuantity: number;
        constructor(restingOrderId: string, incomingOrderId: string, incomingSide: Side, price: number, executedQuantity: number, remainingQuantity: number);
        toString(): string;
    }
    class Add implements Event {
        readonly orderId: string;
        readonly side: Side;
        readonly price: number;
        readonly size: number;
        constructor(orderId: string, side: Side, price: number, size: number);
        toString(): string;
    }
    class Cancel implements Event {
        readonly orderId: string;
        readonly canceledQuantity: number;
        readonly remainingQuantity: number;
        constructor(orderId: string, canceledQuantity: number, remainingQuantity: number);
        toString(): string;
    }
}
//# sourceMappingURL=OrderBookEvents.d.ts.map