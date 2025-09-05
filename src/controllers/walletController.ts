import { Request, Response } from 'express';
import { SolanaService } from '../services/solanaService';
import { WalletService } from '../services/walletService';
import { ENV, SUCCESS_MESSAGES, ERROR_MESSAGES, TokenType } from '../utils/constants';
import { convertToRawAmount } from '../utils/tokenUtils';
import { Program, AnchorProvider, web3, Wallet, Idl } from '@coral-xyz/anchor';
import { Transaction, VersionedTransaction, PublicKey } from '@solana/web3.js';
import idl from '../idl/veitflare.json';
import { Veitflare } from '../types/veitflare';

// Use a dummy wallet for the backend to construct transactions without signing
const dummyWallet: Wallet = {
    payer: web3.Keypair.generate(), // This keypair will not be used for signing
    publicKey: new web3.PublicKey('11111111111111111111111111111111'),
    signTransaction: async <T extends Transaction | VersionedTransaction>(tx: T): Promise<T> => {
        throw new Error('DummyWallet cannot sign transactions.');
    },
    signAllTransactions: async <T extends Transaction | VersionedTransaction>(txs: T[]): Promise<T[]> => {
        throw new Error('DummyWallet cannot sign transactions.');
    },
};

const solanaService = new SolanaService(ENV.SOLANA_RPC_URL);
const provider = new AnchorProvider(solanaService.connection, dummyWallet, {
    commitment: 'confirmed',
});

// The program Id is extracted from the IDL file.
const program = new Program(idl as Idl, provider) as Program<Veitflare>;
solanaService.setProgram(program);

const walletService = new WalletService(solanaService);

export class WalletController {

    public async getWalletBalances(req: Request, res: Response) {
        try {
            const { ownerPublicKey } = req.query;
            console.log(`Received request for wallet balances for owner: ${ownerPublicKey}`);

            if (!ownerPublicKey || typeof ownerPublicKey !== 'string') {
                return res.status(400).json({
                    error: 'Missing or invalid ownerPublicKey query parameter',
                });
            }

            const owner = new web3.PublicKey(ownerPublicKey);
            console.log(`Processing wallet balances request for owner: ${owner.toBase58()}`);
            const balances = await walletService.getWalletBalances(owner);

            res.status(200).json({ balances });
        } catch (error: any) {
            console.error('Error fetching wallet balances:', error);
            res.status(500).json({
                error: error.message || 'Failed to fetch wallet balances',
            });
        }
    }

    public async createWallet(req: Request, res: Response) {
        try {
            const {
                owner,
                name,
                amount,
                tokenType,
                unlockTimestamp,
                recipientAddress,
            } = req.body;

            if (!owner || !name || !amount || !tokenType || !unlockTimestamp) {
                return res.status(400).json({
                    error: 'Missing required fields: owner, name, amount, tokenType, unlockTimestamp',
                });
            }

            // Validate token type
            if (!['SOL', 'USDC', 'BONK', 'USDT', 'JUP', 'RAY', 'USDG'].includes(tokenType)) {
                return res.status(400).json({
                    error: 'Invalid token type',
                });
            }

            const ownerPk = new PublicKey(owner);
            const recipientPk = recipientAddress ? new PublicKey(recipientAddress) : ownerPk;

            // Convert amount to raw amount based on token decimals
            const rawAmount = convertToRawAmount(amount, tokenType as TokenType);

            // Add timing log
            console.log(`Creating wallet for owner: ${owner}, name: ${name}, amount: ${amount}, tokenType: ${tokenType}, unlockTimestamp: ${unlockTimestamp}`);
            const startTime = Date.now();

            const transaction = await walletService.createWallet(
                ownerPk,
                name,
                rawAmount,
                tokenType as TokenType,
                unlockTimestamp,
                recipientPk
            );

            // Set the recent blockhash and fee payer
            const { blockhash } = await solanaService.connection.getLatestBlockhash();
            transaction.recentBlockhash = blockhash;
            transaction.feePayer = ownerPk;

            const serializedTransaction = transaction.serialize({
                requireAllSignatures: false,
            });
            
            const endTime = Date.now();
            console.log(`Created wallet transaction in ${endTime - startTime}ms`);

            res.status(201).json({
                message: SUCCESS_MESSAGES.TRANSACTION_CREATED,
                transaction: serializedTransaction.toString('base64'),
            });
        } catch (error: any) {
            console.error('Error creating wallet transaction:', error);
            res.status(500).json({
                error: error.message || 'Failed to create wallet transaction',
            });
        }
    }

    public async withdrawFunds(req: Request, res: Response) {
        try {
            const { recipient, ownerPublicKey, tokenType } = req.body; // Added ownerPublicKey, removed walletId

            if (!recipient || !ownerPublicKey || !tokenType) { // Updated condition
                return res.status(400).json({
                    error: 'Missing required fields: recipient, ownerPublicKey, tokenType', // Updated error message
                });
            }

            // Validate token type
            if (!['SOL', 'USDC', 'BONK', 'USDT', 'JUP', 'RAY', 'USDG'].includes(tokenType)) {
                return res.status(400).json({
                    error: 'Invalid token type',
                });
            }

            const recipientPk = new PublicKey(recipient);
            const ownerPk = new PublicKey(ownerPublicKey); // Convert ownerPublicKey to PublicKey

            // Add timing log
            console.log(`Creating withdrawal transaction for owner: ${ownerPublicKey}, recipient: ${recipient}, tokenType: ${tokenType}`);
            const startTime = Date.now();
            
            const transaction = await walletService.withdrawFunds(
                recipientPk,
                ownerPk, // Pass ownerPk
                tokenType as TokenType
            );

            // Set the recent blockhash and fee payer
            const { blockhash } = await solanaService.connection.getLatestBlockhash();
            transaction.recentBlockhash = blockhash;
            transaction.feePayer = recipientPk; // The recipient is the one who will sign and pay for the transaction

            const serializedTransaction = transaction.serialize({
                requireAllSignatures: false,
            });
            
            const endTime = Date.now();
            console.log(`Created withdrawal transaction in ${endTime - startTime}ms`);

            res.status(200).json({
                message: SUCCESS_MESSAGES.TRANSACTION_CREATED,
                transaction: serializedTransaction.toString('base64'),
            });
        } catch (error: any) {
            console.error('Error creating withdrawal transaction:', error);
            if (error.message.includes(ERROR_MESSAGES.WALLET_LOCKED)) {
                return res.status(400).json({ error: ERROR_MESSAGES.WALLET_LOCKED });
            }
            res.status(500).json({
                error: error.message || 'Failed to create withdrawal transaction',
            });
        }
    }

    public async getWalletDetails(req: Request, res: Response) {
        try {
            const { ownerPublicKey } = req.query;

            if (!ownerPublicKey || typeof ownerPublicKey !== 'string') {
                return res.status(400).json({
                    error: 'Missing or invalid ownerPublicKey query parameter',
                });
            }

            const owner = new web3.PublicKey(ownerPublicKey);
            
            // Add timing log
            console.log(`Fetching wallet details for owner: ${ownerPublicKey}`);
            const startTime = Date.now();
            
            const walletDetails = await walletService.getWalletDetails(owner);
            
            const endTime = Date.now();
            console.log(`Fetched wallet details in ${endTime - startTime}ms`);

            if (!walletDetails) {
                return res.status(404).json({ error: ERROR_MESSAGES.WALLET_NOT_FOUND });
            }

            res.status(200).json({
                message: SUCCESS_MESSAGES.WALLET_FETCHED,
                wallet: walletDetails,
            });
        } catch (error: any) {
            console.error('Error fetching wallet details:', error);
            res.status(500).json({
                error: error.message || 'Failed to fetch wallet details',
            });
        }
    }

    public async getUserWallets(req: Request, res: Response) {
        try {
            const { ownerPublicKey } = req.query;

            if (!ownerPublicKey || typeof ownerPublicKey !== 'string') {
                return res.status(400).json({
                    error: 'Missing or invalid ownerPublicKey query parameter',
                });
            }

            const owner = new web3.PublicKey(ownerPublicKey);
            
            // Add timing log
            console.log(`Fetching wallets for owner: ${ownerPublicKey}`);
            const startTime = Date.now();
            
            const wallets = await walletService.getUserWallets(owner);
            
            const endTime = Date.now();
            console.log(`Fetched ${wallets.length} wallets in ${endTime - startTime}ms`);

            res.status(200).json({
                wallets,
            });
        } catch (error: any) {
            console.error('Error fetching user wallets:', error);
            res.status(500).json({
                error: error.message || 'Failed to fetch user wallets',
            });
        }
    }
}
