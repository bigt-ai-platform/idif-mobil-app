export class BaseTaggableObject {
    constructor() {
        this.tags = null;
    }
    maybeGetTag(tag) {
        if (this.tags == null)
            return null;
        const b = this.tags.get(tag);
        return b === undefined ? null : b;
    }
    getTag(tag) {
        const b = this.maybeGetTag(tag);
        if (b == null)
            throw new Error("Unknown tag " + tag);
        return b;
    }
    setTag(tag, value) {
        if (tag == null)
            throw new Error("tag is null");
        if (value == null)
            throw new Error("value is null");
        if (this.tags == null)
            this.tags = new Map();
        this.tags.set(tag, value);
    }
    getTags() {
        return new Map(this.tags ?? []);
    }
}
