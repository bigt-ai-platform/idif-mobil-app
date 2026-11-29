export class Order {
    constructor(level, id, size) {
        this.level = level;
        this.id = id;
        this.remainingQuantity = size;
    }
    getLevel() {
        return this.level;
    }
    getId() {
        return this.id;
    }
    getRemainingQuantity() {
        return this.remainingQuantity;
    }
    reduce(quantity) {
        this.remainingQuantity -= quantity;
    }
    resize(size) {
        this.remainingQuantity = size;
    }
}
