import { config } from '../config/config.js';
import { ethers } from 'ethers';

export function getProviderAndWallet() {
  if (!config.blockchain.enabled) return { skipped: true };
  const provider = new ethers.JsonRpcProvider(config.blockchain.rpcUrl);
  const wallet = new ethers.Wallet(config.blockchain.privateKey, provider);
  return { provider, wallet };
}

export async function recordAgreementOnChain(metadata) {
  if (!config.blockchain.enabled) return { skipped: true };
  // Placeholder: in real implementation, interact with deployed contract
  return { txHash: '0x' + 'deadbeef'.repeat(8), contractAddress: config.blockchain.contractAddress };
}
