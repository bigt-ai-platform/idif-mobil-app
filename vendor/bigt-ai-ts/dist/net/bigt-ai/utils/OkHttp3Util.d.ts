/** A raw POST body exactly as it must reach the node. */
export interface BinaryTransportRequest {
    url: string;
    data: Uint8Array;
    headers: Record<string, string>;
}
/** The node's raw response body and HTTP status. */
export interface BinaryTransportResponse {
    status: number;
    data: Uint8Array;
}
export type BinaryHttpTransport = (request: BinaryTransportRequest) => Promise<BinaryTransportResponse>;
export declare class OkHttp3Util {
    private static readonly logger;
    static readonly timeoutMinute = 45;
    private static instance;
    /**
     * Optional byte-exact POST transport. Axios/XHR is correct in a browser, but
     * the Capacitor Android app runs the web export with `CapacitorHttp`
     * enabled: its native bridge decodes every `Uint8Array` body with
     * `TextDecoder` before handing it to the native layer, so all bytes that
     * are not valid UTF-8 become U+FFFD and a signed transaction arrives
     * mangled (`ProtocolException ... ArrayIndexOutOfBounds ... out of bounds
     * for byte[N]` at the node). The host app installs a transport that sends
     * the exact bytes (base64 + `dataType: 'file'`); this package stays
     * platform-independent.
     */
    private static transport;
    /** Install (or, with null, clear) the byte-exact transport. */
    static setTransport(transport: BinaryHttpTransport | null): void;
    /** Headers sent with every request (see the axios request interceptor). */
    private static requestHeaders;
    private static readonly objectMapper;
    static readonly contextRoot: string;
    private static getAxiosInstance;
    static post(url: string, data: Uint8Array): Promise<string>;
    static postClass<T>(reqCmd: string, params: any, responseClass: new () => T): Promise<T>;
    static postAndGetBlock(url: string, data: string): Promise<string>;
    static postStringSingle(url: string, data: Uint8Array): Promise<string>;
    private static checkResponse;
}
//# sourceMappingURL=OkHttp3Util.d.ts.map