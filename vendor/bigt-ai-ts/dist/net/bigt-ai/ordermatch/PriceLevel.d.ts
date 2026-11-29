import { Side } from '../core/Side';
import { Order } from './Order';
import { OrderBookListener } from './OrderBookListener';
export declare class PriceLevel {
    private side;
    private price;
    private orders;
    constructor(side: Side, price: number);
    getSide(): Side;
    getPrice(): number;
    isEmpty(): boolean;
    add(orderId: string, size: number): Order;
    match(orderId: string, side: Side, quantity: number, listener: OrderBookListener): number;
    delete(order: Order): void;
}
//# sourceMappingURL=PriceLevel.d.ts.map