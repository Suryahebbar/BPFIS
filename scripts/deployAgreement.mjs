import fs from 'fs';
import path from 'path';
import solc from 'solc';
import { ethers } from 'ethers';
import dotenv from 'dotenv';

dotenv.config();

const contractPath = path.resolve('contracts', 'IntegrationAgreement.sol');
const source = fs.readFileSync(contractPath, 'utf8');

const input = {
  language: 'Solidity',
  sources: { 'IntegrationAgreement.sol': { content: source } },
  settings: { outputSelection: { '*': { '*': ['abi', 'evm.bytecode'] } } }
};

const output = JSON.parse(solc.compile(JSON.stringify(input)));
if (output.errors && output.errors.some(e => e.severity === 'error')) {
  console.error(output.errors);
  process.exit(1);
}

const { abi, evm } = output.contracts['IntegrationAgreement.sol']['IntegrationAgreement'];

const provider = new ethers.JsonRpcProvider(process.env.BLOCKCHAIN_RPC_URL || 'http://127.0.0.1:8545');
const wallet = new ethers.Wallet(process.env.BLOCKCHAIN_PRIVATE_KEY, provider);

(async () => {
  const factory = new ethers.ContractFactory(abi, evm.bytecode.object, wallet);
  const contract = await factory.deploy();
  const tx = await contract.deploymentTransaction().wait();
  console.log('Contract deployed at', await contract.getAddress());
  console.log('Tx hash', tx.hash);
})();
