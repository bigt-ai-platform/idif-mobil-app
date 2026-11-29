/**
 * Main entry point for the bigt-ai-ts library
 *
 * This library provides types and utilities for working with the Bigt-Ai blockchain protocol,
 * including core components like addresses, transactions, blocks, cryptographic functions, etc.
 */
// Core types
export { Address } from './net/bigt-ai/core/Address.js';
export { Block } from './net/bigt-ai/core/Block.js';
export { Coin } from './net/bigt-ai/core/Coin.js';
export { CoinConstants } from './net/bigt-ai/core/CoinConstants.js';
/** Legacy secp256k1 key. Prefer PQKey for new keys; ECKey is retained for legacy address compatibility. */
export { ECKey, KeyType } from './net/bigt-ai/core/ECKey.js';
export { ECPoint } from './net/bigt-ai/core/ECPoint.js';
export { Sha256Hash } from './net/bigt-ai/core/Sha256Hash.js';
export { Transaction } from './net/bigt-ai/core/Transaction.js';
export { BlockType } from './net/bigt-ai/core/BlockType.js';
export { TransactionInput } from './net/bigt-ai/core/TransactionInput.js';
export { TransactionOutput } from './net/bigt-ai/core/TransactionOutput.js';
export { TransactionOutPoint } from './net/bigt-ai/core/TransactionOutPoint.js';
export { UTXO } from './net/bigt-ai/core/UTXO.js';
export { Token } from './net/bigt-ai/core/Token.js';
export { BloomFilter } from './net/bigt-ai/core/BloomFilter.js';
export { PartialMerkleTree } from './net/bigt-ai/core/PartialMerkleTree.js';
export { VarInt } from './net/bigt-ai/core/VarInt.js';
export { Utils } from './net/bigt-ai/core/Utils.js';
export { BigIntegerConverter } from './net/bigt-ai/core/BigIntegerConverter.js';
/** @deprecated Use SignatureBundle instead */
export { ECDSASignature } from './net/bigt-ai/core/ECDSASignature.js';
export { SigHash } from './net/bigt-ai/core/SigHash.js';
export { VersionedChecksummedBytes } from './net/bigt-ai/core/VersionedChecksummedBytes.js';
// Network parameters
export { NetworkParameters } from './net/bigt-ai/params/NetworkParameters.js';
// Crypto utilities and serializers
export { BitcoinSerializer } from './net/bigt-ai/core/BitcoinSerializer.js';
export { UtilGeneseBlock } from './net/bigt-ai/core/UtilGeneseBlock.js';
// Wallet functionality
export { DumpedPrivateKey } from './net/bigt-ai/core/DumpedPrivateKey.js';
// Additional blockchain elements
export { SpentBlock } from './net/bigt-ai/core/SpentBlock.js';
export { SpentBlockData } from './net/bigt-ai/core/SpentBlockData.js';
export { Spent } from './net/bigt-ai/core/Spent.js';
export { TXReward } from './net/bigt-ai/core/TXReward.js';
export { RewardInfo } from './net/bigt-ai/core/RewardInfo.js';
// Multi-signature support
export { MultiSign } from './net/bigt-ai/core/MultiSign.js';
export { MultiSignAddress } from './net/bigt-ai/core/MultiSignAddress.js';
export { PayMultiSign } from './net/bigt-ai/core/PayMultiSign.js';
export { PayMultiSignAddress } from './net/bigt-ai/core/PayMultiSignAddress.js';
export { PayMultiSignExt } from './net/bigt-ai/core/PayMultiSignExt.js';
// Script types - exported AFTER all other modules to avoid circular dependencies
// Import Script class and register it with both ScriptHelper and ScriptBuilder
import { Script } from './net/bigt-ai/script/Script.js';
import { registerScriptClass } from './net/bigt-ai/script/ScriptHelper.js';
import { registerScriptForBuilder } from './net/bigt-ai/script/ScriptBuilder.js';
// Register Script class immediately after import - this enables ScriptHelper and ScriptBuilder to work
registerScriptClass(Script);
registerScriptForBuilder(Script);
export { Script };
export { ScriptBuilder } from './net/bigt-ai/script/ScriptBuilder.js';
export { ScriptChunk } from './net/bigt-ai/script/ScriptChunk.js';
export { ScriptHelper } from './net/bigt-ai/script/ScriptHelper.js';
export { PayMultiSignInfo } from './net/bigt-ai/core/PayMultiSignInfo.js';
export { TestParams } from './net/bigt-ai/params/TestParams.js';
export { MainNetParams } from './net/bigt-ai/params/MainNetParams.js';
export { Base58 } from './net/bigt-ai/utils/Base58.js';
// Wallet functionality
export { Wallet } from './net/bigt-ai/wallet/Wallet.js';
export { WalletProtobufSerializer } from './net/bigt-ai/wallet/WalletProtobufSerializer.js';
export { Escrow, escrowSpendAmount } from './net/bigt-ai/wallet/Escrow.js';
// Crypto functionality
export { KeyCrypterScrypt } from './net/bigt-ai/crypto/KeyCrypterScrypt.js';
// Post-quantum cryptography
export { PQConstants } from './net/bigt-ai/crypto/pq/PQConstants.js';
export { PQKey } from './net/bigt-ai/crypto/pq/PQKey.js';
export { KeyBundle, KeyBundleEntry } from './net/bigt-ai/crypto/pq/KeyBundle.js';
export { SignatureBundle, SignatureBundleEntry } from './net/bigt-ai/crypto/pq/SignatureBundle.js';
export { PQAddress } from './net/bigt-ai/crypto/pq/PQAddress.js';
export { PQKeyDerivation } from './net/bigt-ai/crypto/pq/PQKeyDerivation.js';
export { PQScriptUtils } from './net/bigt-ai/crypto/pq/PQScriptUtils.js';
export { BcPQSignatureProvider, UnsupportedOperationException } from './net/bigt-ai/crypto/pq/PQSignatureProvider.js';
export { GenesisOutput } from './net/bigt-ai/core/UtilGeneseBlock.js';
export { BaseTaggableObject } from './net/bigt-ai/utils/BaseTaggableObject.js';
// DID and agent-to-agent communication
export { DidKey } from './net/bigt-ai/crypto/DidKey.js';
export { ECDH } from './net/bigt-ai/crypto/ECDH.js';
export { ChallengeAuth } from './net/bigt-ai/crypto/ChallengeAuth.js';
// Peer discovery
export { PeerDiscoveryClient } from './net/bigt-ai/pool/server/PeerDiscoveryClient.js';
export { DnsDiscoveryResolver } from './net/bigt-ai/pool/server/DnsDiscoveryResolver.js';
export { ServerInfoClient } from './net/bigt-ai/pool/server/ServerInfoClient.js';
export { ServerInfo } from './net/bigt-ai/response/ServerInfo.js';
export { MemoInfo } from './net/bigt-ai/core/MemoInfo.js';
export { OrderOpenInfo } from './net/bigt-ai/core/OrderOpenInfo.js';
export { Side } from './net/bigt-ai/core/Side.js';
export { FreeStandingTransactionOutput } from './net/bigt-ai/wallet/FreeStandingTransactionOutput.js';
export { TokenType } from './net/bigt-ai/core/TokenType.js';
// Prediction market (docs/prediction-market.md, l1-prediction-server)
export { KeyValue } from './net/bigt-ai/core/KeyValue.js';
export { TokenKeyValues } from './net/bigt-ai/core/TokenKeyValues.js';
export { ContractEventInfo } from './net/bigt-ai/core/ContractEventInfo.js';
export { ContractEventCancelInfo } from './net/bigt-ai/core/ContractEventCancelInfo.js';
export { PredictionAction, PredictionMarketConfig } from './net/bigt-ai/apps/prediction/PredictionMarket.js';
export { PredictionMarketOrders } from './net/bigt-ai/apps/prediction/PredictionMarketOrders.js';
