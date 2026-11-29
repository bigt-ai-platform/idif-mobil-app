export class Preconditions {
    static checkArgument(expression, errorMessage) {
        if (!expression) {
            throw new Error(errorMessage || "IllegalArgumentException");
        }
    }
    static checkState(expression, errorMessage) {
        if (!expression) {
            throw new Error(errorMessage || "IllegalStateException");
        }
    }
    static checkNotNull(reference, errorMessage) {
        if (reference == null) {
            throw new Error(errorMessage || "NullPointerException");
        }
        return reference;
    }
}
