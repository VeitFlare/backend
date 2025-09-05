import {
  Connection,
  PublicKey,
  Transaction,
  SystemProgram,
  Keypair,
  LAMPORTS_PER_SOL,
  sendAndConfirmTransaction,
  TransactionInstruction,
  Commitment,
} from '@solana/web3.js';
import {
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
  getAssociatedTokenAddress,
  createAssociatedTokenAccountInstruction,
  getAccount,
  Account,
} from '@solana/spl-token';
import { Program, AnchorProvider, web3 } from '@coral-xyz/anchor';
import { BN } from '@coral-xyz/anchor';
import { TOKEN_INFO, TokenType, TOKEN_TYPE_MAP } from '../utils/constants';
import { Veitflare } from '../types/veitflare';

// Token mint addresses (using correct devnet addresses)
export const TOKEN_MINTS: Record<TokenType, string> = {
  SOL: 'So11111111111111111111111111111111111111112',
  USDC: '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU',
  BONK: '38EAcMu2J1TN1aM6jSFfRUf5CHD64MsLDvx7C7k6zsV9',
  USDT: 'CkUbey4AoxnLu7psBjjgiHshngDaJdRiQt5zbVsy9u76',
  JUP: 'HL91BvakPJeTC4H7PbXEFgef7xcwXPXv1Qan1eaekAfe',
  RAY: '5J6jgzzu6RZ5mYPPdikwHH3B8Q4uPKrMPDKkWL4CWSa9',
  USDG: 'G4GmojHbxac6CVXnJPoVkPGVTAGCCTN27hMGgtqMBget',
};

// Solana Service Class
export class SolanaService {
  public connection: Connection;
  private program: Program<Veitflare> | null = null;

  constructor(rpcUrl: string, commitment: Commitment = 'confirmed') {
    this.connection = new Connection(rpcUrl, commitment);
  }

  // Set the Anchor program (to be initialized after program deployment)
  public setProgram(program: Program<Veitflare>) {
    this.program = program;
  }

  // Get SOL balance for an account
  public async getSOLBalance(publicKey: PublicKey): Promise<number> {
    try {
      const balance = await this.connection.getBalance(publicKey);
      return balance / LAMPORTS_PER_SOL;
    } catch (error) {
      console.error(`Error fetching SOL balance for ${publicKey.toBase58()}:`, error);
      // Return 0 if we can't fetch the balance
      return 0;
    }
  }

  // Get SPL token balance
  // Get SPL token balance for a user's wallet
  public async getUserTokenBalance(walletAddress: PublicKey, tokenType: TokenType): Promise<number> {
    try {
      const mintAddress = new PublicKey(TOKEN_MINTS[tokenType]);
      const tokenAccount = await getAssociatedTokenAddress(mintAddress, walletAddress);
      console.log(`Checking token balance for ${tokenType} - Mint: ${mintAddress.toBase58()}, ATA: ${tokenAccount.toBase58()}, Wallet: ${walletAddress.toBase58()}`);
      const accountInfo = await getAccount(this.connection, tokenAccount);
      return Number(accountInfo.amount);
    } catch (error) {
      // If the account is not found, it means the balance is 0.
      return 0;
    }
  }

  // Get the balance of a specific token account
  public async getTokenAccountBalance(tokenAccountAddress: PublicKey): Promise<number> {
    try {
      const accountInfo = await getAccount(this.connection, tokenAccountAddress);
      return Number(accountInfo.amount);
    } catch (error) {
      // If the account is not found, it means the balance is 0.
      return 0;
    }
  }

  // Create associated token account if it doesn't exist
  public async createAssociatedTokenAccount(
    payer: Keypair,
    owner: PublicKey,
    tokenType: TokenType
  ): Promise<PublicKey> {
    const mintAddress = new PublicKey(TOKEN_MINTS[tokenType]);
    const associatedTokenAddress = await getAssociatedTokenAddress(mintAddress, owner);
    
    // Check if account already exists
    try {
      await getAccount(this.connection, associatedTokenAddress);
      return associatedTokenAddress;
    } catch (error) {
      // Account doesn't exist, create it
      const transaction = new Transaction().add(
        createAssociatedTokenAccountInstruction(
          payer.publicKey,
          associatedTokenAddress,
          owner,
          mintAddress
        )
      );
      
      await sendAndConfirmTransaction(this.connection, transaction, [payer]);
      return associatedTokenAddress;
    }
  }

  // Get or create PDA for time-locked wallet
  public async getWalletPDA(owner: PublicKey): Promise<[PublicKey, number]> {
    if (!this.program) {
      throw new Error('Program not initialized');
    }
    
    return PublicKey.findProgramAddressSync(
      [
        Buffer.from('time_locked_wallet'),
        owner.toBuffer(),
      ],
      this.program.programId
    );
  }

  // Initialize a time-locked wallet
  public async initializeWallet(
    ownerPublicKey: PublicKey,
    recipient: PublicKey | null,
    amount: number,
    unlockTimestamp: number,
    tokenType: TokenType,
  ): Promise<Transaction> {
    if (!this.program) {
      throw new Error('Program not initialized');
    }

    // Use a fresh connection for this critical operation to avoid stale state
    const freshConnection = new Connection(this.connection.rpcEndpoint, this.connection.commitment);

    try {
      // Get the PDA for the time-locked wallet
      const [walletPDA, bump] = await this.getWalletPDA(ownerPublicKey);

      let tx;
      
      if (tokenType === 'SOL') {
        console.log(`Creating SOL wallet with amount: ${amount} lamports`);
        tx = await this.program.methods
          .initializeLockSol(
            new BN(amount.toString()),
            new BN(unlockTimestamp.toString()),
            bump
          )
          .accounts({
            time_locked_wallet: walletPDA,
            owner: ownerPublicKey,
            recipient: recipient || ownerPublicKey,
            system_program: web3.SystemProgram.programId,
          } as any)
          .transaction();
      } else {
        const mintAddress = new PublicKey(TOKEN_MINTS[tokenType]);
        const ownerTokenAccount = await getAssociatedTokenAddress(mintAddress, ownerPublicKey);
        const pdaTokenAccount = await getAssociatedTokenAddress(mintAddress, walletPDA, true);

        // Use getAccountInfo instead of getAccount for a more reliable existence check
        const accountInfo = await this.connection.getAccountInfo(ownerTokenAccount);
        if (!accountInfo) {
          throw new Error(`Owner doesn't have a token account for ${tokenType}. Please create one first.`);
        }
        
        // Convert amount to raw amount based on token decimals
        const tokenInfo = TOKEN_INFO[tokenType];
        const rawAmount = new BN(amount);
        
        tx = await this.program.methods
          .initializeLockSpl(
            rawAmount,
            new BN(unlockTimestamp),
            TOKEN_TYPE_MAP[tokenType],
            bump
          )
          .accounts({
            time_locked_wallet: walletPDA,
            owner: ownerPublicKey,
            recipient: recipient || ownerPublicKey,
            mint: mintAddress,
            ownerTokenAccount: ownerTokenAccount,
            pdaTokenAccount: pdaTokenAccount,
            token_program: TOKEN_PROGRAM_ID,
            associated_token_program: ASSOCIATED_TOKEN_PROGRAM_ID,
            system_program: web3.SystemProgram.programId,
          } as any)
          .transaction();
      }

      return tx; // Return the transaction instead of sending it
    } catch (error) {
      console.error('Error initializing wallet:', error);
      throw error;
    }
  }

  // Withdraw from a time-locked wallet
  public async withdrawFromWallet(
    recipientPublicKey: PublicKey, // The signer is the recipient
    owner: PublicKey, // The original owner of the wallet
    tokenType: TokenType
  ): Promise<Transaction> {
    if (!this.program) {
      throw new Error('Program not initialized');
    }

    try {
      // Get the PDA for the time-locked wallet
      const [walletPDA, bump] = await this.getWalletPDA(owner);

      let tx;
      
      if (tokenType === 'SOL') {
        tx = await this.program.methods
          .withdrawSol()
          .accountsPartial({
            timeLockedWallet: walletPDA,
            recipient: recipientPublicKey,
            systemProgram: web3.SystemProgram.programId,
          })
          .transaction();
      } else {
        const mintAddress = new PublicKey(TOKEN_MINTS[tokenType]);
        const pdaTokenAccount = await getAssociatedTokenAddress(mintAddress, walletPDA, true);
        const recipientTokenAccount = await getAssociatedTokenAddress(mintAddress, recipientPublicKey);
        
        tx = await this.program.methods
          .withdrawSpl()
          .accountsPartial({
            timeLockedWallet: walletPDA,
            recipient: recipientPublicKey,
            mint: mintAddress,
            pdaTokenAccount: pdaTokenAccount,
            recipientTokenAccount: recipientTokenAccount,
            tokenProgram: TOKEN_PROGRAM_ID,
            associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
            systemProgram: web3.SystemProgram.programId,
          })
          .transaction();
      }

      // Set a recent blockhash on the transaction
      const { blockhash } = await this.connection.getLatestBlockhash();
      tx.recentBlockhash = blockhash;

      return tx; // Return the transaction instead of sending it
    } catch (error) {
      console.error('Error withdrawing from wallet:', error);
      throw error;
    }
  }

  // Get wallet state
  public async getWalletState(owner: PublicKey) {
    if (!this.program) {
      throw new Error('Program not initialized');
    }

    try {
      const [walletPDA] = await this.getWalletPDA(owner);
      const walletState = await (this.program as Program<Veitflare>).account.timeLockedWallet.fetch(walletPDA);
      return walletState;
    } catch (error) {
      console.error('Error fetching wallet state:', error);
      throw error;
    }
  }

  // Get actual SOL balance of the wallet PDA
  public async getWalletPDABalance(owner: PublicKey): Promise<number> {
    try {
      const [walletPDA] = await this.getWalletPDA(owner);
      const balance = await this.connection.getBalance(walletPDA);
      return balance / LAMPORTS_PER_SOL;
    } catch (error) {
      console.error('Error fetching wallet PDA balance:', error);
      throw error;
    }
  }

  // Check if wallet is unlocked
  public isWalletUnlocked(unlockTimestamp: number): boolean {
    return Date.now() >= unlockTimestamp * 1000; // Convert to milliseconds
  }
}