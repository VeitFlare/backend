import { TokenType } from './constants';
export declare function toBaseUnit(amount: number, tokenType: TokenType): number;
export declare function fromBaseUnit(amount: number, tokenType: TokenType): number;
export declare function isValidPublicKey(publicKey: string): boolean;
export declare function generateWalletId(): string;
export declare function formatTimestamp(timestamp: number): string;
export declare function isUnlocked(unlockTimestamp: number): boolean;
export declare function getTimeRemaining(unlockTimestamp: number): {
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
};
export declare function isValidUnlockTimestamp(timestamp: number): boolean;
//# sourceMappingURL=helpers.d.ts.map