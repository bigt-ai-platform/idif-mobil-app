import { Message } from './Message';
import { NetworkParameters } from '../params/NetworkParameters';
/**
 * Alerts are signed messages that are broadcast on the peer-to-peer network if they match a hard-coded signing key.
 * The private keys are held by a small group of core Bitcoin developers, and alerts may be broadcast in the event of
 * an available upgrade or a serious network problem. Alerts have an expiration time, data that specifies what
 * set of software versions it matches and the ability to cancel them by broadcasting another type of alert.
 *
 * The right course of action on receiving an alert is usually to either ensure a human will see it (display on screen,
 * log, email), or if you decide to use alerts for notifications that are specific to your app in some way, to parse it.
 * For example, you could treat it as an upgrade notification specific to your app. Satoshi designed alerts to ensure
 * that software upgrades could be distributed independently of a hard-coded website, in order to allow everything to
 * be purely peer-to-peer. You don't have to use this of course, and indeed it often makes more sense not to.
 *
 * Before doing anything with an alert, you should check {@link AlertMessage#isSignatureValid}.
 *
 * Instances of this class are not safe for use by multiple threads.
 */
export declare class AlertMessage extends Message {
    private content;
    private signature;
    private version;
    private relayUntil;
    private expiration;
    private id;
    private cancel;
    private minVer;
    private maxVer;
    private priority;
    private comment;
    private statusBar;
    private reserved;
    constructor(params: NetworkParameters, payloadBytes: Uint8Array);
    toString(): string;
    protected parse(): void;
    /**
     * Returns true if the digital signature attached to the message verifies. Don't do anything with the alert if it
     * doesn't verify, because that would allow arbitrary attackers to spam your users.
     */
    isSignatureValid(): boolean;
    /**
     * The time at which the alert should stop being broadcast across the network. Note that you can still receive
     * the alert after this time from other nodes if the alert still applies to them or to you.
     */
    getRelayUntil(): Date;
    setRelayUntil(relayUntil: Date): void;
    /**
     * The time at which the alert ceases to be relevant. It should not be presented to the user or app administrator
     * after this time.
     */
    getExpiration(): Date;
    setExpiration(expiration: Date): void;
    /**
     * The numeric identifier of this alert. Each alert should have a unique ID, but the signer can choose any number.
     * If an alert is broadcast with a cancel field higher than this ID, this alert is considered cancelled.
     * @return uint32
     */
    getId(): number;
    setId(id: number): void;
    /**
     * A marker that results in any alerts with an ID lower than this value to be considered cancelled.
     * @return uint32
     */
    getCancel(): number;
    setCancel(cancel: number): void;
    /**
     * The inclusive lower bound on software versions that are considered for the purposes of this alert. Bitcoin Core
     * compares this against a protocol version field, but as long as the subVer field is used to restrict it your
     * alerts could use any version numbers.
     * @return uint32
     */
    getMinVer(): number;
    setMinVer(minVer: number): void;
    /**
     * The inclusive upper bound on software versions considered for the purposes of this alert. Bitcoin Core
     * compares this against a protocol version field, but as long as the subVer field is used to restrict it your
     * alerts could use any version numbers.
     */
    getMaxVer(): number;
    setMaxVer(maxVer: number): void;
    /**
     * Provides an integer ordering amongst simultaneously active alerts.
     * @return uint32
     */
    getPriority(): number;
    setPriority(priority: number): void;
    /**
     * This field is unused. It is presumably intended for the author of the alert to provide a justification for it
     * visible to protocol developers but not users.
     */
    getComment(): string;
    setComment(comment: string): void;
    /**
     * A string that is intended to display in the status bar of Bitcoin Core's GUI client. It contains the user-visible
     * message. English only.
     */
    getStatusBar(): string;
    setStatusBar(statusBar: string): void;
    /**
     * This field is never used.
     */
    getReserved(): string;
    setReserved(reserved: string): void;
    getVersion(): number;
    bitcoinSerializeToStream(stream: any): void;
    private writeByteArrayToStream;
    private writeVarIntToStream;
    private writeUint32ToStream;
    private writeUint64ToStream;
    private writeStrToStream;
}
//# sourceMappingURL=AlertMessage.d.ts.map