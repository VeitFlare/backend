import { PublicKey } from '@solana/web3.js';
import { TokenType, TOKEN_INFO } from './constants';

// Convert token amount to base units (considering decimals)
export function toBaseUnit(amount: number, tokenType: TokenType): number {
  const decimals = TOKEN_INFO[tokenType].decimals;
  return amount * Math.pow(10, decimals);
}

// Convert base units to token amount (considering decimals)
export function fromBaseUnit(amount: number, tokenType: TokenType): number {
  const decimals = TOKEN_INFO[tokenType].decimals;
  return amount / Math.pow(10, decimals);
}

// Validate Solana public key
export function isValidPublicKey(publicKey: string): boolean {
  try {
    new PublicKey(publicKey);
    return true;
  } catch (error) {
    return false;
  }
}

// Generate a unique wallet ID
export function generateWalletId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

// Convert timestamp to readable date string
export function formatTimestamp(timestamp: number): string {
  return new Date(timestamp * 1000).toLocaleString();
}

// Check if unlock time has passed
export function isUnlocked(unlockTimestamp: number): boolean {
  return Date.now() >= unlockTimestamp * 1000;
}

// Calculate time remaining until unlock
export function getTimeRemaining(unlockTimestamp: number): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
} {
  const now = Date.now();
  const unlockTime = unlockTimestamp * 1000;
  const diff = unlockTime - now;

  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diff % (1000 * 60)) / 1000);

  return { days, hours, minutes, seconds };
}

// Validate unlock timestamp
export function isValidUnlockTimestamp(timestamp: number): boolean {
  // Must be in the future and within a reasonable range (e.g., 10 years)
  const now = Date.now() / 1000;
  const maxTimestamp = now + 10 * 365 * 24 * 60 * 60; // 10 years from now
  
  return timestamp > now && timestamp < maxTimestamp;
}