"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SUCCESS_MESSAGES = exports.ERROR_MESSAGES = exports.TOKEN_MINTS = exports.TOKEN_TYPE_MAP = exports.TOKEN_INFO = exports.ENV = void 0;
exports.ENV = {
    PORT: process.env.PORT || 3001,
    SOLANA_RPC_URL: process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com',
    SOLANA_COMMITMENT: process.env.SOLANA_COMMITMENT || 'confirmed',
    NETWORK: process.env.NETWORK || 'devnet',
    PROGRAM_ID: '3BKcKKW11oHmooqqodS4FzVQRBD8RTLdGuxJnLA58L39',
};
exports.TOKEN_INFO = {
    SOL: {
        name: 'Solana',
        decimals: 9,
        mintAddressDevnet: 'So11111111111111111111111111111111111111112',
        mintAddressMainnet: 'So11111111111111111111111111111111111111112',
    },
    USDC: {
        name: 'USD Coin',
        decimals: 6,
        mintAddressDevnet: '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU',
        mintAddressMainnet: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    },
    BONK: {
        name: 'Bonk',
        decimals: 9,
        mintAddressDevnet: '38EAcMu2J1TN1aM6jSFfRUf5CHD64MsLDvx7C7k6zsV9',
        mintAddressMainnet: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
    },
    USDT: {
        name: 'Tether',
        decimals: 9,
        mintAddressDevnet: 'CkUbey4AoxnLu7psBjjgiHshngDaJdRiQt5zbVsy9u76',
        mintAddressMainnet: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
    },
    JUP: {
        name: 'Jupiter',
        decimals: 9,
        mintAddressDevnet: 'HL91BvakPJeTC4H7PbXEFgef7xcwXPXv1Qan1eaekAfe',
        mintAddressMainnet: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
    },
    RAY: {
        name: 'Raydium',
        decimals: 9,
        mintAddressDevnet: '5J6jgzzu6RZ5mYPPdikwHH3B8Q4uPKrMPDKkWL4CWSa9',
        mintAddressMainnet: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R',
    },
    USDG: {
        name: 'USDG',
        decimals: 9,
        mintAddressDevnet: 'G4GmojHbxac6CVXnJPoVkPGVTAGCCTN27hMGgtqMBget',
        mintAddressMainnet: 'USDGdSUr2b4hx6ABF5pXb17NgxiqPoeE6FGzUvJSHKb',
    },
};
exports.TOKEN_TYPE_MAP = {
    SOL: 0,
    USDC: 1,
    BONK: 2,
    USDT: 3,
    JUP: 4,
    RAY: 5,
    USDG: 6,
};
exports.TOKEN_MINTS = {
    SOL: exports.TOKEN_INFO.SOL.mintAddressDevnet,
    USDC: exports.ENV.NETWORK === 'mainnet' ? exports.TOKEN_INFO.USDC.mintAddressMainnet : exports.TOKEN_INFO.USDC.mintAddressDevnet,
    BONK: exports.ENV.NETWORK === 'mainnet' ? exports.TOKEN_INFO.BONK.mintAddressMainnet : exports.TOKEN_INFO.BONK.mintAddressDevnet,
    USDT: exports.ENV.NETWORK === 'mainnet' ? exports.TOKEN_INFO.USDT.mintAddressMainnet : exports.TOKEN_INFO.USDT.mintAddressDevnet,
    JUP: exports.ENV.NETWORK === 'mainnet' ? exports.TOKEN_INFO.JUP.mintAddressMainnet : exports.TOKEN_INFO.JUP.mintAddressDevnet,
    RAY: exports.ENV.NETWORK === 'mainnet' ? exports.TOKEN_INFO.RAY.mintAddressMainnet : exports.TOKEN_INFO.RAY.mintAddressDevnet,
    USDG: exports.ENV.NETWORK === 'mainnet' ? exports.TOKEN_INFO.USDG.mintAddressMainnet : exports.TOKEN_INFO.USDG.mintAddressDevnet,
};
exports.ERROR_MESSAGES = {
    WALLET_NOT_FOUND: 'Time-locked wallet not found',
    WALLET_LOCKED: 'Wallet is still locked',
    INSUFFICIENT_FUNDS: 'Insufficient funds',
    INVALID_TOKEN_TYPE: 'Invalid token type',
    INVALID_TIMESTAMP: 'Invalid unlock timestamp',
    TRANSACTION_FAILED: 'Transaction failed',
};
exports.SUCCESS_MESSAGES = {
    WALLET_CREATED: 'Time-locked wallet created successfully',
    FUNDS_WITHDRAWN: 'Funds withdrawn successfully',
    WALLET_FETCHED: 'Wallet details fetched successfully',
    TRANSACTION_CREATED: 'Transaction created successfully',
};
//# sourceMappingURL=constants.js.map