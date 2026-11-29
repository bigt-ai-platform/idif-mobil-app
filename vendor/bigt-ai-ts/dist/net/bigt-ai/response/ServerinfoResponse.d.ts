import { AbstractResponse } from './AbstractResponse';
import { ServerInfo } from './ServerInfo';
export declare class ServerinfoResponse extends AbstractResponse {
    private serverInfoList;
    static create(serverInfoList: ServerInfo[]): ServerinfoResponse;
    getServerInfoList(): ServerInfo[] | null;
    setServerInfoList(serverInfoList: ServerInfo[] | null): void;
}
//# sourceMappingURL=ServerinfoResponse.d.ts.map