// debug-backend.ts - Run this with: npx ts-node debug-backend.ts
import { Connection, PublicKey } from '@solana/web3.js';
import { getAssociatedTokenAddress, getAccount } from '@solana/spl-token';
import * as dotenv from 'dotenv';

dotenv.config();

const ownerPublicKeyString = '17cw3Q2gJF6poaFPn2c4hg5JTTwYZgC1XB4TPUGrMW6';
const usdcMint = '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU';
const rpcUrl = process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com';

const run = async () => {
  console.log('=== Backend Environment Debug ===');
  console.log('RPC URL:', rpcUrl);
  console.log('Node version:', process.version);
  console.log('Environment:', process.env.NODE_ENV);
  
  const ownerPublicKey = new PublicKey(ownerPublicKeyString);
  const mintPublicKey = new PublicKey(usdcMint);
  
  // Test 1: Basic connection
  const connection1 = new Connection(rpcUrl, 'confirmed');
  console.log('\n--- Test 1: Basic Connection ---');
  console.log('Connection endpoint:', connection1.rpcEndpoint);
  console.log('Connection commitment:', connection1.commitment);
  
  // Test 2: Fresh connection with explicit config
  const connection2 = new Connection(rpcUrl, {
    commitment: 'confirmed',
    confirmTransactionInitialTimeout: 60000,
    wsEndpoint: undefined,
    httpHeaders: {},
    disableRetryOnRateLimit: false,
  });
  console.log('\n--- Test 2: Explicit Config Connection ---');
  console.log('Connection endpoint:', connection2.rpcEndpoint);
  
  // Test 3: Get ATA address
  const associatedTokenAddress = await getAssociatedTokenAddress(mintPublicKey, ownerPublicKey);
  console.log('\n--- Test 3: ATA Derivation ---');
  console.log(`Derived ATA: ${associatedTokenAddress.toBase58()}`);
  
  // Test 4: Try with connection 1
  console.log('\n--- Test 4: Check with Connection 1 ---');
  try {
    const accountInfo1 = await getAccount(connection1, associatedTokenAddress);
    console.log(`[✓] SUCCESS: Found account. Balance: ${accountInfo1.amount.toString()}`);
  } catch (error: any) {
    console.log(`[✗] FAILED: Account not found.`, error.message);
  }
  
  // Test 5: Try with connection 2 (explicit config)
  console.log('\n--- Test 5: Check with Connection 2 (Explicit Config) ---');
  try {
    const accountInfo2 = await getAccount(connection2, associatedTokenAddress);
    console.log(`[✓] SUCCESS: Found account. Balance: ${accountInfo2.amount.toString()}`);
  } catch (error: any) {
    console.log(`[✗] FAILED: Account not found.`, error.message);
  }
  
  // Test 6: Try with a completely fresh connection
  console.log('\n--- Test 6: Check with Fresh Connection ---');
  try {
    const freshConnection = new Connection(rpcUrl, 'confirmed');
    const accountInfo3 = await getAccount(freshConnection, associatedTokenAddress);
    console.log(`[✓] SUCCESS: Found account. Balance: ${accountInfo3.amount.toString()}`);
  } catch (error: any) {
    console.log(`[✗] FAILED: Account not found.`, error.message);
  }
  
  // Test 7: Check for any connection pooling or caching issues
  console.log('\n--- Test 7: Multiple Attempts with Same Connection ---');
  for (let i = 0; i < 3; i++) {
    try {
      const accountInfo = await getAccount(connection1, associatedTokenAddress);
      console.log(`Attempt ${i + 1}: [✓] SUCCESS. Balance: ${accountInfo.amount.toString()}`);
    } catch (error: any) {
      console.log(`Attempt ${i + 1}: [✗] FAILED.`, error.message);
    }
    // Small delay between attempts
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  console.log('\n=== Debug Complete ===');
};

run().catch(console.error);
