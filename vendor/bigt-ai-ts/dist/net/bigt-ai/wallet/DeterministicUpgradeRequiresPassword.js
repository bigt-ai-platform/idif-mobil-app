export class DeterministicUpgradeRequiresPassword extends Error {
    constructor(message) {
        super(message);
        this.name = "DeterministicUpgradeRequiresPassword";
        Object.setPrototypeOf(this, DeterministicUpgradeRequiresPassword.prototype);
    }
}
