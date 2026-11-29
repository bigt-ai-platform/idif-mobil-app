import { PriceLevel } from './PriceLevel';
export declare class Order {
    private level;
    private id;
    private remainingQuantity;
    constructor(level: PriceLevel, id: string, size: number);
    getLevel(): PriceLevel;
    getId(): string;
    getRemainingQuantity(): number;
    reduce(quantity: number): void;
    resize(size: number): void;
}
//# sourceMappingURL=Order.d.ts.map