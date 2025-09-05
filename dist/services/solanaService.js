"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SolanaService = exports.TOKEN_MINTS = void 0;
const web3_js_1 = require("@solana/web3.js");
const spl_token_1 = require("@solana/spl-token");
const anchor_1 = require("@coral-xyz/anchor");
const anchor_2 = require("@coral-xyz/anchor");
const constants_1 = require("../utils/constants");
exports.TOKEN_MINTS = {
    SOL: 'So11111111111111111111111111111111111111112',
    USDC: '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU',
    BONK: '38EAcMu2J1TN1aM6jSFfRUf5CHD64MsLDvx7C7k6zsV9',
    USDT: 'CkUbey4AoxnLu7psBjjgiHshngDaJdRiQt5zbVsy9u76',
    JUP: 'HL91BvakPJeTC4H7PbXEFgef7xcwXPXv1Qan1eaekAfe',
    RAY: '5J6jgzzu6RZ5mYPPdikwHH3B8Q4uPKrMPDKkWL4CWSa9',
    USDG: 'G4GmojHbxac6CVXnJPoVkPGVTAGCCTN27hMGgtqMBget',
};
class SolanaService {
    constructor(rpcUrl, commitment = 'confirmed') {
        this.program = null;
        this.connection = new web3_js_1.Connection(rpcUrl, commitment);
    }
    setProgram(program) {
        this.program = program;
    }
    async getSOLBalance(publicKey) {
        try {
            const balance = await this.connection.getBalance(publicKey);
            return balance / web3_js_1.LAMPORTS_PER_SOL;
        }
        catch (error) {
            console.error(`Error fetching SOL balance for ${publicKey.toBase58()}:`, error);
            return 0;
        }
    }
    async getUserTokenBalance(walletAddress, tokenType) {
        try {
            const mintAddress = new web3_js_1.PublicKey(exports.TOKEN_MINTS[tokenType]);
            const tokenAccount = await (0, spl_token_1.getAssociatedTokenAddress)(mintAddress, walletAddress);
            console.log(`Checking token balance for ${tokenType} - Mint: ${mintAddress.toBase58()}, ATA: ${tokenAccount.toBase58()}, Wallet: ${walletAddress.toBase58()}`);
            const accountInfo = await (0, spl_token_1.getAccount)(this.connection, tokenAccount);
            return Number(accountInfo.amount);
        }
        catch (error) {
            return 0;
        }
    }
    async getTokenAccountBalance(tokenAccountAddress) {
        try {
            const accountInfo = await (0, spl_token_1.getAccount)(this.connection, tokenAccountAddress);
            return Number(accountInfo.amount);
        }
        catch (error) {
            return 0;
        }
    }
    async createAssociatedTokenAccount(payer, owner, tokenType) {
        const mintAddress = new web3_js_1.PublicKey(exports.TOKEN_MINTS[tokenType]);
        const associatedTokenAddress = await (0, spl_token_1.getAssociatedTokenAddress)(mintAddress, owner);
        try {
            await (0, spl_token_1.getAccount)(this.connection, associatedTokenAddress);
            return associatedTokenAddress;
        }
        catch (error) {
            const transaction = new web3_js_1.Transaction().add((0, spl_token_1.createAssociatedTokenAccountInstruction)(payer.publicKey, associatedTokenAddress, owner, mintAddress));
            await (0, web3_js_1.sendAndConfirmTransaction)(this.connection, transaction, [payer]);
            return associatedTokenAddress;
        }
    }
    async getWalletPDA(owner) {
        if (!this.program) {
            throw new Error('Program not initialized');
        }
        return web3_js_1.PublicKey.findProgramAddressSync([
            Buffer.from('time_locked_wallet'),
            owner.toBuffer(),
        ], this.program.programId);
    }
    async initializeWallet(ownerPublicKey, recipient, amount, unlockTimestamp, tokenType) {
        if (!this.program) {
            throw new Error('Program not initialized');
        }
        const freshConnection = new web3_js_1.Connection(this.connection.rpcEndpoint, this.connection.commitment);
        try {
            const [walletPDA, bump] = await this.getWalletPDA(ownerPublicKey);
            let tx;
            if (tokenType === 'SOL') {
                console.log(`Creating SOL wallet with amount: ${amount} lamports`);
                tx = await this.program.methods
                    .initializeLockSol(new anchor_2.BN(amount.toString()), new anchor_2.BN(unlockTimestamp.toString()), bump)
                    .accounts({
                    time_locked_wallet: walletPDA,
                    owner: ownerPublicKey,
                    recipient: recipient || ownerPublicKey,
                    system_program: anchor_1.web3.SystemProgram.programId,
                })
                    .transaction();
            }
            else {
                const mintAddress = new web3_js_1.PublicKey(exports.TOKEN_MINTS[tokenType]);
                const ownerTokenAccount = await (0, spl_token_1.getAssociatedTokenAddress)(mintAddress, ownerPublicKey);
                const pdaTokenAccount = await (0, spl_token_1.getAssociatedTokenAddress)(mintAddress, walletPDA, true);
                const accountInfo = await this.connection.getAccountInfo(ownerTokenAccount);
                if (!accountInfo) {
                    throw new Error(`Owner doesn't have a token account for ${tokenType}. Please create one first.`);
                }
                const tokenInfo = constants_1.TOKEN_INFO[tokenType];
                const rawAmount = new anchor_2.BN(amount);
                tx = await this.program.methods
                    .initializeLockSpl(rawAmount, new anchor_2.BN(unlockTimestamp), constants_1.TOKEN_TYPE_MAP[tokenType], bump)
                    .accounts({
                    time_locked_wallet: walletPDA,
                    owner: ownerPublicKey,
                    recipient: recipient || ownerPublicKey,
                    mint: mintAddress,
                    ownerTokenAccount: ownerTokenAccount,
                    pdaTokenAccount: pdaTokenAccount,
                    token_program: spl_token_1.TOKEN_PROGRAM_ID,
                    associated_token_program: spl_token_1.ASSOCIATED_TOKEN_PROGRAM_ID,
                    system_program: anchor_1.web3.SystemProgram.programId,
                })
                    .transaction();
            }
            return tx;
        }
        catch (error) {
            console.error('Error initializing wallet:', error);
            throw error;
        }
    }
    async withdrawFromWallet(recipientPublicKey, owner, tokenType) {
        if (!this.program) {
            throw new Error('Program not initialized');
        }
        try {
            const [walletPDA, bump] = await this.getWalletPDA(owner);
            let tx;
            if (tokenType === 'SOL') {
                tx = await this.program.methods
                    .withdrawSol()
                    .accountsPartial({
                    timeLockedWallet: walletPDA,
                    recipient: recipientPublicKey,
                    systemProgram: anchor_1.web3.SystemProgram.programId,
                })
                    .transaction();
            }
            else {
                const mintAddress = new web3_js_1.PublicKey(exports.TOKEN_MINTS[tokenType]);
                const pdaTokenAccount = await (0, spl_token_1.getAssociatedTokenAddress)(mintAddress, walletPDA, true);
                const recipientTokenAccount = await (0, spl_token_1.getAssociatedTokenAddress)(mintAddress, recipientPublicKey);
                tx = await this.program.methods
                    .withdrawSpl()
                    .accountsPartial({
                    timeLockedWallet: walletPDA,
                    recipient: recipientPublicKey,
                    mint: mintAddress,
                    pdaTokenAccount: pdaTokenAccount,
                    recipientTokenAccount: recipientTokenAccount,
                    tokenProgram: spl_token_1.TOKEN_PROGRAM_ID,
                    associatedTokenProgram: spl_token_1.ASSOCIATED_TOKEN_PROGRAM_ID,
                    systemProgram: anchor_1.web3.SystemProgram.programId,
                })
                    .transaction();
            }
            const { blockhash } = await this.connection.getLatestBlockhash();
            tx.recentBlockhash = blockhash;
            return tx;
        }
        catch (error) {
            console.error('Error withdrawing from wallet:', error);
            throw error;
        }
    }
    async getWalletState(owner) {
        if (!this.program) {
            throw new Error('Program not initialized');
        }
        try {
            const [walletPDA] = await this.getWalletPDA(owner);
            const walletState = await this.program.account.timeLockedWallet.fetch(walletPDA);
            return walletState;
        }
        catch (error) {
            console.error('Error fetching wallet state:', error);
            throw error;
        }
    }
    async getWalletPDABalance(owner) {
        try {
            const [walletPDA] = await this.getWalletPDA(owner);
            const balance = await this.connection.getBalance(walletPDA);
            return balance / web3_js_1.LAMPORTS_PER_SOL;
        }
        catch (error) {
            console.error('Error fetching wallet PDA balance:', error);
            throw error;
        }
    }
    isWalletUnlocked(unlockTimestamp) {
        return Date.now() >= unlockTimestamp * 1000;
    }
}
exports.SolanaService = SolanaService;
//# sourceMappingURL=solanaService.js.map