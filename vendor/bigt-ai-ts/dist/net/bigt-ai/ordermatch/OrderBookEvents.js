export class OrderBookEvents {
    constructor() {
        this.events = [];
    }
    collect() {
        return this.events;
    }
    match(restingOrderId, incomingOrderId, incomingSide, price, executedQuantity, remainingQuantity) {
        this.events.push(new OrderBookEvents.Match(restingOrderId, incomingOrderId, incomingSide, price, executedQuantity, remainingQuantity));
    }
    add(orderId, side, price, size) {
        this.events.push(new OrderBookEvents.Add(orderId, side, price, size));
    }
    cancel(orderId, canceledQuantity, remainingQuantity) {
        this.events.push(new OrderBookEvents.Cancel(orderId, canceledQuantity, remainingQuantity));
    }
}
(function (OrderBookEvents) {
    class Match {
        constructor(restingOrderId, incomingOrderId, incomingSide, price, executedQuantity, remainingQuantity) {
            this.restingOrderId = restingOrderId;
            this.incomingOrderId = incomingOrderId;
            this.incomingSide = incomingSide;
            this.price = price;
            this.executedQuantity = executedQuantity;
            this.remainingQuantity = remainingQuantity;
        }
        toString() {
            return `Match [restingOrderId=${this.restingOrderId}, incomingOrderId=${this.incomingOrderId}` +
                `, incomingSide=${this.incomingSide}, price=${this.price}, executedQuantity=${this.executedQuantity}` +
                `, remainingQuantity=${this.remainingQuantity}]`;
        }
    }
    OrderBookEvents.Match = Match;
    class Add {
        constructor(orderId, side, price, size) {
            this.orderId = orderId;
            this.side = side;
            this.price = price;
            this.size = size;
        }
        toString() {
            return `Add [orderId=${this.orderId}, side=${this.side}, price=${this.price}, size=${this.size}]`;
        }
    }
    OrderBookEvents.Add = Add;
    class Cancel {
        constructor(orderId, canceledQuantity, remainingQuantity) {
            this.orderId = orderId;
            this.canceledQuantity = canceledQuantity;
            this.remainingQuantity = remainingQuantity;
        }
        toString() {
            return `Cancel [orderId=${this.orderId}, canceledQuantity=${this.canceledQuantity}, remainingQuantity=${this.remainingQuantity}]`;
        }
    }
    OrderBookEvents.Cancel = Cancel;
})(OrderBookEvents || (OrderBookEvents = {}));
