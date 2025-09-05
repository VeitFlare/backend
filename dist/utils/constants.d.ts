export declare const ENV: {
    PORT: string | number;
    SOLANA_RPC_URL: string;
    SOLANA_COMMITMENT: string;
    NETWORK: string;
    PROGRAM_ID: string;
};
export type TokenType = 'SOL' | 'USDC' | 'BONK' | 'USDT' | 'JUP' | 'RAY' | 'USDG';
export declare const TOKEN_INFO: Record<TokenType, {
    name: string;
    decimals: number;
    mintAddressDevnet: string;
    mintAddressMainnet: string;
}>;
export declare const TOKEN_TYPE_MAP: Record<TokenType, number>;
export declare const TOKEN_MINTS: Record<TokenType, string>;
export declare const ERROR_MESSAGES: {
    WALLET_NOT_FOUND: string;
    WALLET_LOCKED: string;
    INSUFFICIENT_FUNDS: string;
    INVALID_TOKEN_TYPE: string;
    INVALID_TIMESTAMP: string;
    TRANSACTION_FAILED: string;
};
export declare const SUCCESS_MESSAGES: {
    WALLET_CREATED: string;
    FUNDS_WITHDRAWN: string;
    WALLET_FETCHED: string;
    TRANSACTION_CREATED: string;
};
//# sourceMappingURL=constants.d.ts.map