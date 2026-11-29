export declare class Preconditions {
    static checkArgument(expression: boolean, errorMessage?: string): void;
    static checkState(expression: boolean, errorMessage?: string): void;
    static checkNotNull<T>(reference: T | null | undefined, errorMessage?: string): T;
}
//# sourceMappingURL=Preconditions.d.ts.map