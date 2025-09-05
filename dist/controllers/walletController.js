"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WalletController = void 0;
const solanaService_1 = require("../services/solanaService");
const walletService_1 = require("../services/walletService");
const constants_1 = require("../utils/constants");
const tokenUtils_1 = require("../utils/tokenUtils");
const anchor_1 = require("@coral-xyz/anchor");
const web3_js_1 = require("@solana/web3.js");
const veitflare_json_1 = __importDefault(require("../idl/veitflare.json"));
const dummyWallet = {
    payer: anchor_1.web3.Keypair.generate(),
    publicKey: new anchor_1.web3.PublicKey('11111111111111111111111111111111'),
    signTransaction: async (tx) => {
        throw new Error('DummyWallet cannot sign transactions.');
    },
    signAllTransactions: async (txs) => {
        throw new Error('DummyWallet cannot sign transactions.');
    },
};
const solanaService = new solanaService_1.SolanaService(constants_1.ENV.SOLANA_RPC_URL);
const provider = new anchor_1.AnchorProvider(solanaService.connection, dummyWallet, {
    commitment: 'confirmed',
});
const program = new anchor_1.Program(veitflare_json_1.default, provider);
solanaService.setProgram(program);
const walletService = new walletService_1.WalletService(solanaService);
class WalletController {
    async getWalletBalances(req, res) {
        try {
            const { ownerPublicKey } = req.query;
            console.log(`Received request for wallet balances for owner: ${ownerPublicKey}`);
            if (!ownerPublicKey || typeof ownerPublicKey !== 'string') {
                return res.status(400).json({
                    error: 'Missing or invalid ownerPublicKey query parameter',
                });
            }
            const owner = new anchor_1.web3.PublicKey(ownerPublicKey);
            console.log(`Processing wallet balances request for owner: ${owner.toBase58()}`);
            const balances = await walletService.getWalletBalances(owner);
            res.status(200).json({ balances });
        }
        catch (error) {
            console.error('Error fetching wallet balances:', error);
            res.status(500).json({
                error: error.message || 'Failed to fetch wallet balances',
            });
        }
    }
    async createWallet(req, res) {
        try {
            const { owner, name, amount, tokenType, unlockTimestamp, recipientAddress, } = req.body;
            if (!owner || !name || !amount || !tokenType || !unlockTimestamp) {
                return res.status(400).json({
                    error: 'Missing required fields: owner, name, amount, tokenType, unlockTimestamp',
                });
            }
            if (!['SOL', 'USDC', 'BONK', 'USDT', 'JUP', 'RAY', 'USDG'].includes(tokenType)) {
                return res.status(400).json({
                    error: 'Invalid token type',
                });
            }
            const ownerPk = new web3_js_1.PublicKey(owner);
            const recipientPk = recipientAddress ? new web3_js_1.PublicKey(recipientAddress) : ownerPk;
            const rawAmount = (0, tokenUtils_1.convertToRawAmount)(amount, tokenType);
            console.log(`Creating wallet for owner: ${owner}, name: ${name}, amount: ${amount}, tokenType: ${tokenType}, unlockTimestamp: ${unlockTimestamp}`);
            const startTime = Date.now();
            const transaction = await walletService.createWallet(ownerPk, name, rawAmount, tokenType, unlockTimestamp, recipientPk);
            const { blockhash } = await solanaService.connection.getLatestBlockhash();
            transaction.recentBlockhash = blockhash;
            transaction.feePayer = ownerPk;
            const serializedTransaction = transaction.serialize({
                requireAllSignatures: false,
            });
            const endTime = Date.now();
            console.log(`Created wallet transaction in ${endTime - startTime}ms`);
            res.status(201).json({
                message: constants_1.SUCCESS_MESSAGES.TRANSACTION_CREATED,
                transaction: serializedTransaction.toString('base64'),
            });
        }
        catch (error) {
            console.error('Error creating wallet transaction:', error);
            res.status(500).json({
                error: error.message || 'Failed to create wallet transaction',
            });
        }
    }
    async withdrawFunds(req, res) {
        try {
            const { recipient, ownerPublicKey, tokenType } = req.body;
            if (!recipient || !ownerPublicKey || !tokenType) {
                return res.status(400).json({
                    error: 'Missing required fields: recipient, ownerPublicKey, tokenType',
                });
            }
            if (!['SOL', 'USDC', 'BONK', 'USDT', 'JUP', 'RAY', 'USDG'].includes(tokenType)) {
                return res.status(400).json({
                    error: 'Invalid token type',
                });
            }
            const recipientPk = new web3_js_1.PublicKey(recipient);
            const ownerPk = new web3_js_1.PublicKey(ownerPublicKey);
            console.log(`Creating withdrawal transaction for owner: ${ownerPublicKey}, recipient: ${recipient}, tokenType: ${tokenType}`);
            const startTime = Date.now();
            const transaction = await walletService.withdrawFunds(recipientPk, ownerPk, tokenType);
            const { blockhash } = await solanaService.connection.getLatestBlockhash();
            transaction.recentBlockhash = blockhash;
            transaction.feePayer = recipientPk;
            const serializedTransaction = transaction.serialize({
                requireAllSignatures: false,
            });
            const endTime = Date.now();
            console.log(`Created withdrawal transaction in ${endTime - startTime}ms`);
            res.status(200).json({
                message: constants_1.SUCCESS_MESSAGES.TRANSACTION_CREATED,
                transaction: serializedTransaction.toString('base64'),
            });
        }
        catch (error) {
            console.error('Error creating withdrawal transaction:', error);
            if (error.message.includes(constants_1.ERROR_MESSAGES.WALLET_LOCKED)) {
                return res.status(400).json({ error: constants_1.ERROR_MESSAGES.WALLET_LOCKED });
            }
            res.status(500).json({
                error: error.message || 'Failed to create withdrawal transaction',
            });
        }
    }
    async getWalletDetails(req, res) {
        try {
            const { ownerPublicKey } = req.query;
            if (!ownerPublicKey || typeof ownerPublicKey !== 'string') {
                return res.status(400).json({
                    error: 'Missing or invalid ownerPublicKey query parameter',
                });
            }
            const owner = new anchor_1.web3.PublicKey(ownerPublicKey);
            console.log(`Fetching wallet details for owner: ${ownerPublicKey}`);
            const startTime = Date.now();
            const walletDetails = await walletService.getWalletDetails(owner);
            const endTime = Date.now();
            console.log(`Fetched wallet details in ${endTime - startTime}ms`);
            if (!walletDetails) {
                return res.status(404).json({ error: constants_1.ERROR_MESSAGES.WALLET_NOT_FOUND });
            }
            res.status(200).json({
                message: constants_1.SUCCESS_MESSAGES.WALLET_FETCHED,
                wallet: walletDetails,
            });
        }
        catch (error) {
            console.error('Error fetching wallet details:', error);
            res.status(500).json({
                error: error.message || 'Failed to fetch wallet details',
            });
        }
    }
    async getUserWallets(req, res) {
        try {
            const { ownerPublicKey } = req.query;
            if (!ownerPublicKey || typeof ownerPublicKey !== 'string') {
                return res.status(400).json({
                    error: 'Missing or invalid ownerPublicKey query parameter',
                });
            }
            const owner = new anchor_1.web3.PublicKey(ownerPublicKey);
            console.log(`Fetching wallets for owner: ${ownerPublicKey}`);
            const startTime = Date.now();
            const wallets = await walletService.getUserWallets(owner);
            const endTime = Date.now();
            console.log(`Fetched ${wallets.length} wallets in ${endTime - startTime}ms`);
            res.status(200).json({
                wallets,
            });
        }
        catch (error) {
            console.error('Error fetching user wallets:', error);
            res.status(500).json({
                error: error.message || 'Failed to fetch user wallets',
            });
        }
    }
}
exports.WalletController = WalletController;
//# sourceMappingURL=walletController.js.map