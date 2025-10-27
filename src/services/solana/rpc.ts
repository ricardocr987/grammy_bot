import { 
  createSolanaRpc,
  createSolanaRpcSubscriptions,
  getSignatureFromTransaction,
  sendAndConfirmTransactionFactory,
  generateKeyPairSigner,
  createSignerFromKeyPair,
  type KeyPairSigner,
  type TransactionSigner,
  type MessageSigner,
} from "@solana/kit";
import { config } from '../../config';
import { Connection } from "@solana/web3.js";

// Create RPC client from config using @solana/kit
export const rpc = createSolanaRpc(config.RPC_ENDPOINT);
export const rpcSubscriptions = createSolanaRpcSubscriptions(config.RPC_ENDPOINT.replace('http', 'ws'));
export const sendAndConfirmTransaction = sendAndConfirmTransactionFactory({ rpc, rpcSubscriptions });

export const solanaConnection = new Connection(
  config.RPC_ENDPOINT,
  'confirmed'
);

// Re-export signer types and utilities
export { 
  generateKeyPairSigner,
  createSignerFromKeyPair,
  type KeyPairSigner,
  type TransactionSigner,
  type MessageSigner,
};