import { DataClass } from './DataClass';
import { Contact } from './Contact';
import { DataInputStream } from '../utils/DataInputStream';
export declare class ContactInfo extends DataClass {
    private contactList;
    toByteArray(): Uint8Array;
    parseDIS(dis: DataInputStream): this;
    parse(buf: Uint8Array): ContactInfo;
    getContactList(): Contact[];
    setContactList(contactList: Contact[]): void;
}
//# sourceMappingURL=ContactInfo.d.ts.map