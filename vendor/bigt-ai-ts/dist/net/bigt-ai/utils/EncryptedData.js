export class EncryptedData {
    constructor(initialisationVector, encryptedBytes) {
        this.initialisationVector = initialisationVector;
        this.encryptedBytes = encryptedBytes;
    }
}
