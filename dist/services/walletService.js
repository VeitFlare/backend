"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WalletService = void 0;
const web3_js_1 = require("@solana/web3.js");
const spl_token_1 = require("@solana/spl-token");
const constants_1 = require("../utils/constants");
const helpers_1 = require("../utils/helpers");
class WalletService {
    constructor(solanaService) {
        this.solanaService = solanaService;
    }
    async getWalletBalances(ownerPublicKey) {
        console.log(`Getting wallet balances for owner: ${ownerPublicKey.toBase58()}`);
        const balances = {};
        const tokenTypes = Object.keys(constants_1.TOKEN_MINTS);
        const balancePromises = tokenTypes.map(async (tokenType) => {
            if (tokenType === 'SOL') {
                const solBalance = await this.solanaService.getSOLBalance(ownerPublicKey);
                balances[tokenType] = solBalance;
            }
            else {
                const tokenBalance = await this.solanaService.getUserTokenBalance(ownerPublicKey, tokenType);
                balances[tokenType] = tokenBalance;
            }
        });
        await Promise.all(balancePromises);
        console.log(`Finished getting wallet balances for owner: ${ownerPublicKey.toBase58()}`, balances);
        return balances;
    }
    async createWallet(ownerPublicKey, name, amount, tokenType, unlockTimestamp, recipientAddress) {
        if (amount <= 0) {
            throw new Error('Insufficient funds');
        }
        if (!(0, helpers_1.isValidUnlockTimestamp)(unlockTimestamp)) {
            throw new Error('Invalid timestamp');
        }
        let recipient = null;
        if (recipientAddress) {
            recipient = recipientAddress;
        }
        const transaction = await this.solanaService.initializeWallet(ownerPublicKey, recipient, amount, unlockTimestamp, tokenType);
        return transaction;
    }
    async withdrawFunds(recipientPublicKey, ownerPublicKey, tokenType) {
        try {
            const walletState = await this.solanaService.getWalletState(ownerPublicKey);
            const unlockTimestamp = typeof walletState.unlockTimestamp === 'object' && walletState.unlockTimestamp.toNumber
                ? walletState.unlockTimestamp.toNumber()
                : walletState.unlockTimestamp;
            if (!this.solanaService.isWalletUnlocked(unlockTimestamp)) {
                throw new Error('Wallet is still locked');
            }
            if (tokenType !== 'SOL') {
                const [walletPDA] = await this.solanaService.getWalletPDA(ownerPublicKey);
                const mintAddress = new web3_js_1.PublicKey(constants_1.TOKEN_MINTS[tokenType]);
                const pdaTokenAccount = await (0, spl_token_1.getAssociatedTokenAddress)(mintAddress, walletPDA, true);
                const balance = await this.solanaService.getTokenAccountBalance(pdaTokenAccount);
                if (balance === 0) {
                    throw new Error('This wallet is already empty and cannot be withdrawn from again.');
                }
            }
            const transaction = await this.solanaService.withdrawFromWallet(recipientPublicKey, ownerPublicKey, tokenType);
            return transaction;
        }
        catch (error) {
            if (error.message && error.message.includes('Account does not exist')) {
                throw new Error('Time-locked wallet not found');
            }
            throw error;
        }
    }
    async getWalletDetails(ownerPublicKey) {
        try {
            const walletState = await this.solanaService.getWalletState(ownerPublicKey);
            const [walletPDA] = await this.solanaService.getWalletPDA(ownerPublicKey);
            const walletPDABalance = await this.solanaService.getWalletPDABalance(ownerPublicKey);
            let tokenType = 'SOL';
            switch (walletState.tokenType) {
                case 0:
                    tokenType = 'SOL';
                    break;
                case 1:
                    tokenType = 'USDC';
                    break;
                case 2:
                    tokenType = 'BONK';
                    break;
                case 3:
                    tokenType = 'USDT';
                    break;
                case 4:
                    tokenType = 'JUP';
                    break;
                case 5:
                    tokenType = 'RAY';
                    break;
                case 6:
                    tokenType = 'USDG';
                    break;
            }
            return {
                id: walletPDA.toBase58(),
                amount: walletState.amount.toNumber(),
                unlockTimestamp: typeof walletState.unlockTimestamp === 'object' && walletState.unlockTimestamp.toNumber
                    ? walletState.unlockTimestamp.toNumber()
                    : walletState.unlockTimestamp,
                owner: walletState.owner.toBase58(),
                recipient: walletState.recipient.toBase58(),
                tokenType: tokenType,
                isUnlocked: this.solanaService.isWalletUnlocked(typeof walletState.unlockTimestamp === 'object' && walletState.unlockTimestamp.toNumber
                    ? walletState.unlockTimestamp.toNumber()
                    : walletState.unlockTimestamp),
                actualBalance: walletPDABalance,
            };
        }
        catch (error) {
            throw new Error('Time-locked wallet not found');
        }
    }
    async getUserWallets(ownerPublicKey) {
        try {
            const walletState = await this.solanaService.getWalletState(ownerPublicKey);
            const [walletPDA] = await this.solanaService.getWalletPDA(ownerPublicKey);
            const walletPDABalance = await this.solanaService.getWalletPDABalance(ownerPublicKey);
            let tokenType = 'SOL';
            switch (walletState.tokenType) {
                case 0:
                    tokenType = 'SOL';
                    break;
                case 1:
                    tokenType = 'USDC';
                    break;
                case 2:
                    tokenType = 'BONK';
                    break;
                case 3:
                    tokenType = 'USDT';
                    break;
                case 4:
                    tokenType = 'JUP';
                    break;
                case 5:
                    tokenType = 'RAY';
                    break;
                case 6:
                    tokenType = 'USDG';
                    break;
            }
            const unlockTimestamp = typeof walletState.unlockTimestamp === 'object' && walletState.unlockTimestamp.toNumber
                ? walletState.unlockTimestamp.toNumber()
                : walletState.unlockTimestamp;
            const walletDetails = {
                id: walletPDA.toBase58(),
                name: 'My Time-Locked Wallet',
                amount: walletState.amount.toNumber(),
                unlockTimestamp: unlockTimestamp,
                owner: walletState.owner.toBase58(),
                recipient: walletState.recipient.toBase58(),
                tokenType: tokenType,
                isUnlocked: this.solanaService.isWalletUnlocked(unlockTimestamp),
                actualBalance: walletPDABalance,
            };
            return [walletDetails];
        }
        catch (error) {
            return [];
        }
    }
}
exports.WalletService = WalletService;
//# sourceMappingURL=walletService.js.map