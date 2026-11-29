import { DataClass } from './DataClass';
import { Uploadfile } from './Uploadfile';
export declare class UploadfileInfo extends DataClass {
    private fUploadfiles;
    toByteArray(): Uint8Array;
    parse(buf: Uint8Array): UploadfileInfo;
    getfUploadfiles(): Uploadfile[];
    setfUploadfiles(fUploadfiles: Uploadfile[]): void;
}
//# sourceMappingURL=UploadfileInfo.d.ts.map