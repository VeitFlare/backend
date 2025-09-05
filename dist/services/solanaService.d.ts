import { Connection, PublicKey, Transaction, Keypair, Commitment } from '@solana/web3.js';
import { Program } from '@coral-xyz/anchor';
import { TokenType } from '../utils/constants';
import { Veitflare } from '../types/veitflare';
export declare const TOKEN_MINTS: Record<TokenType, string>;
export declare class SolanaService {
    connection: Connection;
    private program;
    constructor(rpcUrl: string, commitment?: Commitment);
    setProgram(program: Program<Veitflare>): void;
    getSOLBalance(publicKey: PublicKey): Promise<number>;
    getUserTokenBalance(walletAddress: PublicKey, tokenType: TokenType): Promise<number>;
    getTokenAccountBalance(tokenAccountAddress: PublicKey): Promise<number>;
    createAssociatedTokenAccount(payer: Keypair, owner: PublicKey, tokenType: TokenType): Promise<PublicKey>;
    getWalletPDA(owner: PublicKey): Promise<[PublicKey, number]>;
    initializeWallet(ownerPublicKey: PublicKey, recipient: PublicKey | null, amount: number, unlockTimestamp: number, tokenType: TokenType): Promise<Transaction>;
    withdrawFromWallet(recipientPublicKey: PublicKey, owner: PublicKey, tokenType: TokenType): Promise<Transaction>;
    getWalletState(owner: PublicKey): Promise<{
        amount: BN;
        unlockTimestamp: BN;
        owner: PublicKey;
        recipient: PublicKey;
        tokenType: number;
        mint: PublicKey | null;
        bump: number;
    }>;
    getWalletPDABalance(owner: PublicKey): Promise<number>;
    isWalletUnlocked(unlockTimestamp: number): boolean;
}
//# sourceMappingURL=solanaService.d.ts.map