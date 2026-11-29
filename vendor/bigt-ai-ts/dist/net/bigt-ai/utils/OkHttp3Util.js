// @ts-nocheck
import axios from "axios";
import * as https from "https";
import jackson_jsDefault from 'jackson-js';
const { ObjectMapper } = jackson_jsDefault;
export class OkHttp3Util {
    /** Install (or, with null, clear) the byte-exact transport. */
    static setTransport(transport) {
        this.transport = transport;
    }
    /** Headers sent with every request (see the axios request interceptor). */
    static requestHeaders() {
        const headers = {
            "Content-Type": "application/octet-stream; charset=utf-8",
        };
        if (this.pubkey)
            headers["pubkey"] = this.pubkey;
        if (this.signHex)
            headers["signHex"] = this.signHex;
        if (this.contentHex)
            headers["contentHex"] = this.contentHex;
        return headers;
    }
    static getAxiosInstance() {
        if (!this.instance) {
            // Create custom agent to bypass SSL verification
            const agent = new https.Agent({
                rejectUnauthorized: false,
            });
            this.instance = axios.create({
                httpsAgent: agent,
                timeout: this.timeoutMinute * 60 * 1000,
                responseType: "arraybuffer",
                headers: {
                    "Content-Type": "application/octet-stream; charset=utf-8",
                },
            });
            // Add request interceptor for headers
            this.instance.interceptors.request.use(async (config) => {
                if (this.pubkey)
                    config.headers["pubkey"] = this.pubkey;
                if (this.signHex)
                    config.headers["signHex"] = this.signHex;
                if (this.contentHex)
                    config.headers["contentHex"] = this.contentHex;
                return config;
            });
            // Add response interceptor for decompression
            this.instance.interceptors.response.use(async (response) => {
                return response;
            });
        }
        return this.instance;
    }
    static async post(url, data) {
        return this.postStringSingle(url, data);
    }
    static async postClass(reqCmd, params, responseClass // Ensure responseClass is a constructor that returns T
    ) {
        let dataToSend;
        // If params is already a Uint8Array, use it directly
        if (params instanceof Uint8Array) {
            dataToSend = params;
        }
        else {
            // If params is an object, stringify it and convert to Uint8Array
            const jsonPayload = this.objectMapper.stringify(params);
            dataToSend = new TextEncoder().encode(jsonPayload);
        }
        const responseString = await OkHttp3Util.postStringSingle(this.contextRoot + reqCmd, dataToSend);
        try {
            // The CORRECT way to parse
            const result = this.objectMapper.parse(responseString, {
                // Tell the parser the main type to use for deserialization
                mainCreator: () => [responseClass],
            });
            return result;
        }
        catch (error) {
            // If Jackson parsing fails, try a manual approach
            console.warn(`Jackson parsing failed for response, falling back to manual parsing:`, error);
            // Parse as generic object and return
            return JSON.parse(responseString);
        }
    }
    static async postAndGetBlock(url, data) {
        const response = await this.postStringSingle(url, data); // Now returns string
        const json = JSON.parse(response); // Parse the string directly
        const dataHex = json.dataHex;
        return dataHex;
    }
    static async postStringSingle(url, data) {
        this.logger.debug(`POST to ${url}`);
        let requestData = data;
        if (data && data.length === 0) {
            requestData = new Uint8Array(0);
        }
        if (this.transport) {
            const result = await this.transport({
                url,
                data: requestData,
                headers: this.requestHeaders(),
            });
            const responseBuffer = Buffer.from(result.data);
            this.checkResponse(responseBuffer, url, result.status);
            return responseBuffer.toString("utf8");
        }
        const response = await this.getAxiosInstance().post(url, requestData);
        let responseBuffer = response.data;
        if (responseBuffer instanceof ArrayBuffer) {
            responseBuffer = Buffer.from(responseBuffer);
        }
        else if (responseBuffer instanceof Uint8Array && !(responseBuffer instanceof Buffer)) {
            responseBuffer = Buffer.from(responseBuffer);
        }
        this.checkResponse(responseBuffer, url, response.status);
        return responseBuffer.toString("utf8");
    }
    static checkResponse(responseData, url, status) {
        if (status < 200 || status >= 300) {
            throw new Error(`Server: ${url} HTTP Error: ${status}`);
        }
        const responseString = responseData.toString("utf8");
        const result = JSON.parse(responseString);
        if (result.errorcode != null) {
            const error = Number(result.errorcode);
            if (error > 0) {
                if (result.message == null) {
                    throw new Error(`Server: ${url} Server Error: ${error}`);
                }
                else {
                    throw new Error(`Server: ${url} Server Error: ${result.message}`);
                }
            }
        }
    }
}
OkHttp3Util.logger = console;
OkHttp3Util.timeoutMinute = 45;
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
OkHttp3Util.transport = null;
OkHttp3Util.objectMapper = new ObjectMapper();
OkHttp3Util.contextRoot = "";
