var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { SpentBlock } from "./SpentBlock.js";
import { Sha256Hash } from "./Sha256Hash.js";
import { TokenType } from "./TokenType.js";
import { TokenKeyValues } from "./TokenKeyValues.js";
import { NetworkParameters } from "../params/NetworkParameters.js";
import { UtilGeneseBlock } from "./UtilGeneseBlock.js";
import jackson_jsDefault from 'jackson-js';
const { JsonProperty } = jackson_jsDefault;
import { DataInputStream } from '../utils/DataInputStream.js';
import { UnsafeByteArrayOutputStream } from './UnsafeByteArrayOutputStream.js';
import { Utils } from '../utils/Utils.js';
import { bigIntToBytes, bytesToBigInt } from './BigIntegerConverter.js';
export class Token extends SpentBlock {
    addKeyvalue(kv) {
        this.tokenKeyValues ?? (this.tokenKeyValues = new TokenKeyValues());
        this.tokenKeyValues.addKeyvalue(kv);
    }
    getTokenid() {
        return this.tokenid;
    }
    setTokenid(tokenid) {
        this.tokenid = tokenid;
    }
    getTokenindex() {
        return this.tokenindex;
    }
    setTokenindex(tokenindex) {
        this.tokenindex = tokenindex;
    }
    getAmount() {
        return this.amount;
    }
    setAmount(amount) {
        this.amount = amount;
    }
    getTokenname() {
        return this.tokenname;
    }
    setTokenname(tokenname) {
        this.tokenname = tokenname;
    }
    getDescription() {
        return this.description;
    }
    setDescription(description) {
        this.description = description;
    }
    getDomainName() {
        // Remove null check since domainName is always initialized to ""
        return this.domainName;
    }
    setDomainName(domainName) {
        this.domainName = domainName;
    }
    getDomainNameBlockHash() {
        return this.domainNameBlockHash;
    }
    setDomainNameBlockHash(domainNameBlockHash) {
        this.domainNameBlockHash = domainNameBlockHash;
    }
    getRevoked() {
        return this.revoked;
    }
    setRevoked(revoked) {
        this.revoked = revoked;
    }
    getSignnumber() {
        return this.signnumber;
    }
    setSignnumber(signnumber) {
        this.signnumber = signnumber;
    }
    getTokentype() {
        return this.tokentype;
    }
    setTokentype(tokentype) {
        this.tokentype = tokentype;
    }
    isTokenstop() {
        return this.tokenstop;
    }
    setTokenstop(tokenstop) {
        this.tokenstop = tokenstop;
    }
    getPrevblockhash() {
        return this.prevblockhash;
    }
    setPrevblockhash(prevblockhash) {
        if (prevblockhash instanceof Sha256Hash) {
            this.prevblockhash = prevblockhash;
            return;
        }
        let hex = "";
        if (typeof prevblockhash === "string") {
            hex = prevblockhash.trim();
        }
        else if (prevblockhash != null && typeof prevblockhash === "object") {
            // jackson-js may parse Sha256Hash as an object ({ hash: "..." }).
            hex = String(prevblockhash.hash || prevblockhash.hex || "").trim();
        }
        this.prevblockhash = hex ? Sha256Hash.wrap(new Uint8Array(Utils.HEX.decode(hex))) : null;
    }
    getTokenKeyValues() {
        return this.tokenKeyValues;
    }
    setTokenKeyValues(tokenKeyValues) {
        this.tokenKeyValues = tokenKeyValues;
    }
    getClassification() {
        return this.classification;
    }
    setClassification(classification) {
        this.classification = classification;
    }
    getLanguage() {
        return this.language;
    }
    setLanguage(language) {
        this.language = language;
    }
    getDecimals() {
        return this.decimals;
    }
    setDecimals(decimals) {
        this.decimals = decimals;
    }
    getTokenFullname() {
        if (this.domainName === null ||
            this.domainName === "null" ||
            this.domainName.length === 0) {
            return this.tokenname || "";
        }
        else {
            if (this.getTokentype() === TokenType.domainname) {
                return this.tokenname || "";
            }
            else {
                return `${this.tokenname}@${this.domainName}`;
            }
        }
    }
    getTokenFullDomainname() {
        if (this.domainName === null ||
            this.domainName === "null" ||
            this.domainName.length === 0) {
            return this.tokenname || "";
        }
        else {
            if (this.getTokentype() === TokenType.domainname) {
                return this.tokenname || "";
            }
            else {
                return `${this.tokenname}.${this.domainName}`;
            }
        }
    }
    getTokennameDisplay() {
        return this.getTokenFullname();
    }
    isTokenDomainname() {
        return this.tokentype === TokenType.domainname;
    }
    static buildSimpleTokenInfo(confirmed, prevblockhash, tokenid, tokenname, description, signnumber, tokenindex, amount, tokenstop, tokenKeyValues, revoked, language, classification, tokentype, decimals, domainName, domainNameBlockHash) {
        const tokens = new Token();
        tokens.setTokenid(tokenid);
        tokens.setTokenname(tokenname);
        tokens.setDescription(description);
        tokens.tokenstop = tokenstop;
        tokens.tokentype = tokentype;
        tokens.signnumber = signnumber;
        tokens.amount = amount;
        tokens.tokenindex = tokenindex;
        tokens.setConfirmed(confirmed);
        tokens.prevblockhash = prevblockhash;
        tokens.tokenKeyValues = tokenKeyValues;
        tokens.revoked = revoked;
        tokens.language = language;
        tokens.classification = classification;
        tokens.decimals = decimals;
        tokens.domainName = domainName ?? "";
        tokens.domainNameBlockHash = domainNameBlockHash;
        return tokens;
    }
    static buildSimpleTokenInfo2(confirmed, prevblockhash, tokenid, tokenname, description, signnumber, tokenindex, amount, tokenstop, decimals, predecessingDomainBlockHash) {
        return Token.buildSimpleTokenInfo(confirmed, prevblockhash, tokenid, tokenname, description, signnumber, tokenindex, amount, tokenstop, null, false, null, null, TokenType.token, decimals, null, predecessingDomainBlockHash);
    }
    static genesisToken(params) {
        const genesisToken = Token.buildSimpleTokenInfo2(true, null, NetworkParameters.BIGT_AI_TOKENID_STRING, NetworkParameters.BIGT_AI_TOKENNAME, "Bigt-Ai Currency", 1, 0, NetworkParameters.BigtAiCoinTotal, true, NetworkParameters.BIGT_AI_DECIMAL, "");
        genesisToken.setBlockHash(UtilGeneseBlock.createGenesis(params).getHash());
        genesisToken.setTokentype(TokenType.currency);
        return genesisToken;
    }
    static buildDomainnameTokenInfo(confirmed, prevblockhash, tokenid, tokenname, description, signnumber, tokenindex, tokenstop, domainname, predecessingDomainBlockHash) {
        return Token.buildSimpleTokenInfo(confirmed, prevblockhash, tokenid, tokenname, description, signnumber, tokenindex, 1n, tokenstop, null, false, null, null, TokenType.domainname, 0, domainname, predecessingDomainBlockHash);
    }
    constructor(tokenid, tokenname) {
        super();
        this.tokenindex = 0;
        this.tokenname = null;
        this.description = null;
        this.domainName = "";
        this.domainNameBlockHash = null;
        this.signnumber = 0;
        this.tokentype = 0;
        this.tokenstop = false;
        this.prevblockhash = null;
        this.amount = null;
        this.decimals = 0;
        this.classification = null;
        this.language = null;
        this.revoked = false;
        this.tokenKeyValues = null;
        if (tokenid)
            this.tokenid = tokenid;
        if (tokenname)
            this.tokenname = tokenname;
    }
    static buildSubtangleTokenInfo(confirmed, prevblockhash, tokenid, tokenname, description, domainname) {
        const tokens = new Token();
        tokens.setTokenid(tokenid);
        tokens.setTokenname(tokenname);
        tokens.setDescription(description);
        tokens.setDomainName(domainname);
        tokens.tokenstop = true;
        tokens.tokentype = TokenType.subtangle;
        tokens.signnumber = 1;
        tokens.amount = 0n;
        tokens.tokenindex = 1;
        tokens.setConfirmed(confirmed);
        tokens.prevblockhash = prevblockhash;
        return tokens;
    }
    toByteArray() {
        const baos = new UnsafeByteArrayOutputStream();
        const superBytes = new Uint8Array(super.toByteArray());
        baos.writeBytes(superBytes, 0, superBytes.length);
        Utils.writeNBytesString(baos, this.tokenid);
        baos.writeLong(Number(this.tokenindex));
        Utils.writeNBytesString(baos, this.tokenname);
        Utils.writeNBytesString(baos, this.description);
        Utils.writeNBytesString(baos, this.domainName);
        Utils.writeNBytesString(baos, this.domainNameBlockHash);
        baos.writeInt(this.signnumber);
        baos.writeInt(this.tokentype);
        baos.writeBoolean(this.tokenstop);
        const prevBytes = this.prevblockhash === null || this.prevblockhash === undefined
            ? null
            : (this.prevblockhash instanceof Sha256Hash
                ? this.prevblockhash.getBytes()
                : Utils.HEX.decode(String(this.prevblockhash)));
        Utils.writeNBytes(baos, prevBytes ? new Uint8Array(prevBytes) : null);
        const amountBytes = bigIntToBytes(this.amount ?? 0n);
        Utils.writeNBytes(baos, amountBytes);
        baos.writeInt(this.decimals);
        Utils.writeNBytesString(baos, this.classification);
        Utils.writeNBytesString(baos, this.language);
        baos.writeBoolean(this.revoked === true);
        if (this.tokenKeyValues != null) {
            const kvBytes = this.tokenKeyValues.toByteArray();
            baos.writeInt(kvBytes.length);
            baos.writeBytes(new Uint8Array(kvBytes), 0, kvBytes.length);
        }
        else {
            baos.writeInt(0);
        }
        baos.close();
        return baos.toByteArray();
    }
    parseDIS(dis) {
        super.parseDIS(dis);
        this.tokenid = Utils.readNBytesString(dis);
        this.tokenindex = dis.readLong();
        this.tokenname = Utils.readNBytesString(dis);
        this.description = Utils.readNBytesString(dis);
        this.domainName = Utils.readNBytesString(dis) ?? "";
        this.domainNameBlockHash = Utils.readNBytesString(dis);
        this.signnumber = dis.readInt();
        this.tokentype = dis.readInt();
        this.tokenstop = dis.readBoolean();
        const prevBytes = Utils.readNBytes(dis);
        if (prevBytes) {
            this.prevblockhash = Sha256Hash.wrap(prevBytes);
        }
        const amountBytes = Utils.readNBytes(dis);
        if (amountBytes) {
            this.amount = bytesToBigInt(amountBytes);
        }
        this.decimals = dis.readInt();
        this.classification = Utils.readNBytesString(dis);
        this.language = Utils.readNBytesString(dis);
        this.revoked = dis.readBoolean();
        const kvLen = dis.readInt();
        if (kvLen > 0) {
            const kvBytes = dis.readBytes(kvLen);
            this.tokenKeyValues = TokenKeyValues.parse(kvBytes);
        }
        return this;
    }
    parse(buf) {
        const dis = new DataInputStream(buf);
        try {
            this.parseDIS(dis);
            dis.close();
        }
        catch (e) {
            throw new Error(e);
        }
        return this;
    }
    toString() {
        return (`Token \n [tokenid=${this.tokenid}, tokenindex=${this.tokenindex}, tokenname=${this.tokenname}` +
            ` \n , description=${this.description}, domainName=${this.domainName}, domainNameBlockHash=${this.domainNameBlockHash}` +
            ` \n , signnumber=${this.signnumber}, tokentype=${this.tokentype}, tokenstop=${this.tokenstop}` +
            `\n , prevblockhash=${this.prevblockhash}, amount=${this.amount}, decimals=${this.decimals}` +
            ` \n , classification=${this.classification}, language=${this.language}, revoked=${this.revoked}]`);
    }
}
Token.TOKEN_MAX_NAME_LENGTH = 100;
Token.TOKEN_MAX_DESC_LENGTH = 5000;
Token.TOKEN_MAX_URL_LENGTH = 100;
Token.TOKEN_MAX_ID_LENGTH = 100;
Token.TOKEN_MAX_LANGUAGE_LENGTH = 2;
Token.TOKEN_MAX_CLASSIFICATION_LENGTH = 100;
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], Token.prototype, "tokenid", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], Token.prototype, "tokenindex", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], Token.prototype, "tokenname", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], Token.prototype, "description", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], Token.prototype, "domainName", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], Token.prototype, "domainNameBlockHash", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], Token.prototype, "signnumber", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], Token.prototype, "tokentype", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Boolean)
], Token.prototype, "tokenstop", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Sha256Hash)
], Token.prototype, "prevblockhash", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", BigInt)
], Token.prototype, "amount", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], Token.prototype, "decimals", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], Token.prototype, "classification", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], Token.prototype, "language", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Boolean)
], Token.prototype, "revoked", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", TokenKeyValues)
], Token.prototype, "tokenKeyValues", void 0);
