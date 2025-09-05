"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const walletController_1 = require("../controllers/walletController");
const router = express_1.default.Router();
const walletController = new walletController_1.WalletController();
router.get('/balances', walletController.getWalletBalances);
router.post('/', walletController.createWallet);
router.post('/withdraw', walletController.withdrawFunds);
router.get('/:walletId', walletController.getWalletDetails);
router.get('/', walletController.getUserWallets);
exports.default = router;
//# sourceMappingURL=walletRoutes.js.map