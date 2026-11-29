export class ECIESPublicKeyEncoder {
    getEncoded(publicKey) {
        return publicKey.encode(false);
    }
}
