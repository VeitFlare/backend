import { PublicKey, Transaction } from '@solana/web3.js';
import { SolanaService } from './solanaService';
import { TokenType } from '../utils/constants';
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
export declare class WalletService {
    private solanaService;
    constructor(solanaService: SolanaService);
    getWalletBalances(ownerPublicKey: PublicKey): Promise<Record<TokenType, number>>;
    createWallet(ownerPublicKey: PublicKey, name: string, amount: number, tokenType: TokenType, unlockTimestamp: number, recipientAddress?: PublicKey): Promise<Transaction>;
    withdrawFunds(recipientPublicKey: PublicKey, ownerPublicKey: PublicKey, tokenType: TokenType): Promise<Transaction>;
    getWalletDetails(ownerPublicKey: PublicKey): Promise<{
        id: string;
        amount: any;
        unlockTimestamp: any;
        owner: string;
        recipient: string;
        tokenType: TokenType;
        isUnlocked: boolean;
        actualBalance: number;
    }>;
    getUserWallets(ownerPublicKey: PublicKey): Promise<any[]>;
}
//# sourceMappingURL=walletService.d.ts.map