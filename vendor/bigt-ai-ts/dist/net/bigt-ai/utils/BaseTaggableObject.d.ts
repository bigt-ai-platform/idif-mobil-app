export declare class BaseTaggableObject {
    protected tags: Map<string, Uint8Array> | null;
    maybeGetTag(tag: string): Uint8Array | null;
    getTag(tag: string): Uint8Array;
    setTag(tag: string, value: Uint8Array): void;
    getTags(): Map<string, Uint8Array>;
}
//# sourceMappingURL=BaseTaggableObject.d.ts.map