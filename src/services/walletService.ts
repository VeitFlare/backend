import { PublicKey, Transaction } from '@solana/web3.js';
import { getAssociatedTokenAddress } from '@solana/spl-token';
import { SolanaService } from './solanaService';
import { TokenType, TOKEN_MINTS } from '../utils/constants';
import { isValidUnlockTimestamp } from '../utils/helpers';

// Wallet data interface
export interface WalletData {
  id: string;
  name: string;
  owner: string;
  recipient: string | null;
  amount: number;
  tokenType: TokenType;
  unlockTimestamp: number;
  createdAt: number;
  transactionSignature: string;
}

// Wallet service class
export class WalletService {
  private solanaService: SolanaService;

  constructor(solanaService: SolanaService) {
    this.solanaService = solanaService;
  }

  // Get all token balances for a user
  public async getWalletBalances(ownerPublicKey: PublicKey): Promise<Record<TokenType, number>> {
    console.log(`Getting wallet balances for owner: ${ownerPublicKey.toBase58()}`);
    const balances: Record<TokenType, number> = {} as Record<TokenType, number>;
    const tokenTypes = Object.keys(TOKEN_MINTS) as TokenType[];

    const balancePromises = tokenTypes.map(async (tokenType) => {
      if (tokenType === 'SOL') {
        const solBalance = await this.solanaService.getSOLBalance(ownerPublicKey);
        balances[tokenType] = solBalance;
      } else {
        const tokenBalance = await this.solanaService.getUserTokenBalance(ownerPublicKey, tokenType);
        balances[tokenType] = tokenBalance;
      }
    });

    await Promise.all(balancePromises);
    console.log(`Finished getting wallet balances for owner: ${ownerPublicKey.toBase58()}`, balances);
    return balances;
  }

  // Create a new time-locked wallet
  public async createWallet(
    ownerPublicKey: PublicKey,
    name: string,
    amount: number,
    tokenType: TokenType,
    unlockTimestamp: number,
    recipientAddress?: PublicKey
  ): Promise<Transaction> {
    // Validate inputs
    if (amount <= 0) {
      throw new Error('Insufficient funds');
    }

    if (!isValidUnlockTimestamp(unlockTimestamp)) {
      throw new Error('Invalid timestamp');
    }

    // Parse recipient address if provided
    let recipient: PublicKey | null = null;
    if (recipientAddress) {
      recipient = recipientAddress;
    }

    // Initialize wallet on-chain
    const transaction = await this.solanaService.initializeWallet(
      ownerPublicKey,
      recipient,
      amount,
      unlockTimestamp,
      tokenType,
    );

    return transaction;
  }

  // Withdraw funds from a time-locked wallet
  public async withdrawFunds(
    recipientPublicKey: PublicKey, // Assuming the owner is the recipient
    ownerPublicKey: PublicKey, // The original owner of the wallet
    tokenType: TokenType
  ): Promise<Transaction> {
    try {
      // Get wallet state to check if it exists and is unlocked
      const walletState = await this.solanaService.getWalletState(ownerPublicKey);
      
      // Check if wallet is unlocked
      const unlockTimestamp = typeof walletState.unlockTimestamp === 'object' && walletState.unlockTimestamp.toNumber 
        ? walletState.unlockTimestamp.toNumber() 
        : walletState.unlockTimestamp;
        
      if (!this.solanaService.isWalletUnlocked(unlockTimestamp)) {
        throw new Error('Wallet is still locked');
      }

      // Check if the wallet is already empty before building the transaction
      if (tokenType !== 'SOL') {
        const [walletPDA] = await this.solanaService.getWalletPDA(ownerPublicKey);
        const mintAddress = new PublicKey(TOKEN_MINTS[tokenType]);
        const pdaTokenAccount = await getAssociatedTokenAddress(mintAddress, walletPDA, true);
        const balance = await this.solanaService.getTokenAccountBalance(pdaTokenAccount);

        if (balance === 0) {
          throw new Error('This wallet is already empty and cannot be withdrawn from again.');
        }
      }

      // Perform withdrawal
      const transaction = await this.solanaService.withdrawFromWallet(
        recipientPublicKey,
        ownerPublicKey,
        tokenType
      );

      return transaction;
    } catch (error: any) {
      if (error.message && error.message.includes('Account does not exist')) {
        throw new Error('Time-locked wallet not found');
      }
      throw error;
    }
  }

  // Get wallet details
  public async getWalletDetails(ownerPublicKey: PublicKey) {
    try {
      const walletState = await this.solanaService.getWalletState(ownerPublicKey);
      const [walletPDA] = await this.solanaService.getWalletPDA(ownerPublicKey);
      const walletPDABalance = await this.solanaService.getWalletPDABalance(ownerPublicKey);
      
      // Determine token type from on-chain data
      let tokenType: TokenType = 'SOL';
      switch (walletState.tokenType) {
        case 0: tokenType = 'SOL'; break;
        case 1: tokenType = 'USDC'; break;
        case 2: tokenType = 'BONK'; break;
        case 3: tokenType = 'USDT'; break;
        case 4: tokenType = 'JUP'; break;
        case 5: tokenType = 'RAY'; break;
        case 6: tokenType = 'USDG'; break;
      }
      
      return {
        id: walletPDA.toBase58(), // Using the actual wallet PDA address
        amount: walletState.amount.toNumber(),
        unlockTimestamp: typeof walletState.unlockTimestamp === 'object' && walletState.unlockTimestamp.toNumber 
          ? walletState.unlockTimestamp.toNumber() 
          : walletState.unlockTimestamp,
        owner: walletState.owner.toBase58(),
        recipient: walletState.recipient.toBase58(),
        tokenType: tokenType,
        isUnlocked: this.solanaService.isWalletUnlocked(
          typeof walletState.unlockTimestamp === 'object' && walletState.unlockTimestamp.toNumber 
            ? walletState.unlockTimestamp.toNumber() 
            : walletState.unlockTimestamp
        ),
        actualBalance: walletPDABalance, // Actual SOL balance of the PDA
      };
    } catch (error) {
      throw new Error('Time-locked wallet not found');
    }
  }

  // Get all wallets for a user
  public async getUserWallets(ownerPublicKey: PublicKey): Promise<any[]> {
    try {
      // Attempt to fetch the on-chain state for the user's wallet PDA
      const walletState = await this.solanaService.getWalletState(ownerPublicKey);
      const [walletPDA] = await this.solanaService.getWalletPDA(ownerPublicKey);
      const walletPDABalance = await this.solanaService.getWalletPDABalance(ownerPublicKey);

      // Determine token type from on-chain data
      let tokenType: TokenType = 'SOL';
      switch (walletState.tokenType) {
        case 0: tokenType = 'SOL'; break;
        case 1: tokenType = 'USDC'; break;
        case 2: tokenType = 'BONK'; break;
        case 3: tokenType = 'USDT'; break;
        case 4: tokenType = 'JUP'; break;
        case 5: tokenType = 'RAY'; break;
        case 6: tokenType = 'USDG'; break;
      }

      // If it exists, format it and return it in an array
      const unlockTimestamp = typeof walletState.unlockTimestamp === 'object' && walletState.unlockTimestamp.toNumber 
        ? walletState.unlockTimestamp.toNumber() 
        : walletState.unlockTimestamp;
        
      const walletDetails = {
        id: walletPDA.toBase58(), // Using the actual wallet PDA address
        name: 'My Time-Locked Wallet', // Name is not stored on-chain, using a default
        amount: walletState.amount.toNumber(),
        unlockTimestamp: unlockTimestamp,
        owner: walletState.owner.toBase58(),
        recipient: walletState.recipient.toBase58(),
        tokenType: tokenType,
        isUnlocked: this.solanaService.isWalletUnlocked(unlockTimestamp),
        actualBalance: walletPDABalance, // Actual SOL balance of the PDA
      };
      return [walletDetails];
    } catch (error) {
      // If getWalletState throws an error (e.g., account not found),
      // it means the user has no wallet. Return an empty array.
      return [];
    }
  }
}