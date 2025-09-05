// Utility functions for token handling
import { TOKEN_INFO, TokenType } from './constants';

// Format token amount with correct decimals
export function formatTokenAmount(amount: number, tokenType: TokenType): string {
  const tokenInfo = TOKEN_INFO[tokenType];
  if (!tokenInfo) return amount.toString();
  
  // Convert from raw amount to decimal amount
  const decimalAmount = amount / Math.pow(10, tokenInfo.decimals);
  return decimalAmount.toFixed(tokenInfo.decimals);
}

// Convert from decimal amount to raw amount
export function convertToRawAmount(amount: number, tokenType: TokenType): number {
  const tokenInfo = TOKEN_INFO[tokenType];
  if (!tokenInfo) return amount;
  
  // Convert from decimal amount to raw amount
  return Math.round(amount * Math.pow(10, tokenInfo.decimals));
}