import { Order } from './Order.js';
export class PriceLevel {
    constructor(side, price) {
        this.side = side;
        this.price = price;
        this.orders = [];
    }
    getSide() {
        return this.side;
    }
    getPrice() {
        return this.price;
    }
    isEmpty() {
        return this.orders.length === 0;
    }
    add(orderId, size) {
        const order = new Order(this, orderId, size);
        this.orders.push(order);
        return order;
    }
    match(orderId, side, quantity, listener) {
        while (quantity > 0 && this.orders.length > 0) {
            const order = this.orders[0];
            const orderQuantity = order.getRemainingQuantity();
            if (orderQuantity > quantity) {
                order.reduce(quantity);
                listener.match(order.getId(), orderId, side, this.price, quantity, order.getRemainingQuantity());
                quantity = 0;
            }
            else {
                this.orders.shift(); // Remove the first element
                listener.match(order.getId(), orderId, side, this.price, orderQuantity, 0);
                quantity -= orderQuantity;
            }
        }
        return quantity;
    }
    delete(order) {
        const index = this.orders.indexOf(order);
        if (index > -1) {
            this.orders.splice(index, 1);
        }
    }
}
