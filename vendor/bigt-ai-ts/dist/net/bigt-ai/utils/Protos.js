// This file will contain placeholder definitions for protobuf-generated enums and interfaces.
// In a real project, these would be generated from .proto files using a tool like `protoc`.
export var Protos;
(function (Protos) {
    let Wallet;
    (function (Wallet) {
        let EncryptionType;
        (function (EncryptionType) {
            EncryptionType[EncryptionType["UNENCRYPTED"] = 0] = "UNENCRYPTED";
            EncryptionType[EncryptionType["AES256_SHA256_HMAC"] = 1] = "AES256_SHA256_HMAC";
            // Add other encryption types as needed
        })(EncryptionType = Wallet.EncryptionType || (Wallet.EncryptionType = {}));
    })(Wallet = Protos.Wallet || (Protos.Wallet = {}));
})(Protos || (Protos = {}));
