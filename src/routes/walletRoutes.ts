import express, { Router } from 'express';
import { WalletController } from '../controllers/walletController';

const router: Router = express.Router();
const walletController = new WalletController();

// Route to get all token balances for a wallet
router.get('/balances', walletController.getWalletBalances);

// Create a new time-locked wallet
router.post('/', walletController.createWallet);

// Withdraw funds from a wallet
router.post('/withdraw', walletController.withdrawFunds);

// Get wallet details
router.get('/:walletId', walletController.getWalletDetails);

// Get all wallets for a user
router.get('/', walletController.getUserWallets);

export default router;
