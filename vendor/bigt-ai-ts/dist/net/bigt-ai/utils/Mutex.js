export class Mutex {
    constructor() {
        this.locked = false;
        this.queue = [];
    }
    lock() {
        return new Promise(resolve => {
            if (!this.locked) {
                this.locked = true;
                resolve();
            }
            else {
                this.queue.push(resolve);
            }
        });
    }
    unlock() {
        if (!this.locked) {
            return;
        }
        const next = this.queue.shift();
        if (next) {
            this.locked = true;
            next();
        }
        else {
            this.locked = false;
        }
    }
}
