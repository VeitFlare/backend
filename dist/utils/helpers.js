"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toBaseUnit = toBaseUnit;
exports.fromBaseUnit = fromBaseUnit;
exports.isValidPublicKey = isValidPublicKey;
exports.generateWalletId = generateWalletId;
exports.formatTimestamp = formatTimestamp;
exports.isUnlocked = isUnlocked;
exports.getTimeRemaining = getTimeRemaining;
exports.isValidUnlockTimestamp = isValidUnlockTimestamp;
const web3_js_1 = require("@solana/web3.js");
const constants_1 = require("./constants");
function toBaseUnit(amount, tokenType) {
    const decimals = constants_1.TOKEN_INFO[tokenType].decimals;
    return amount * Math.pow(10, decimals);
}
function fromBaseUnit(amount, tokenType) {
    const decimals = constants_1.TOKEN_INFO[tokenType].decimals;
    return amount / Math.pow(10, decimals);
}
function isValidPublicKey(publicKey) {
    try {
        new web3_js_1.PublicKey(publicKey);
        return true;
    }
    catch (error) {
        return false;
    }
}
function generateWalletId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}
function formatTimestamp(timestamp) {
    return new Date(timestamp * 1000).toLocaleString();
}
function isUnlocked(unlockTimestamp) {
    return Date.now() >= unlockTimestamp * 1000;
}
function getTimeRemaining(unlockTimestamp) {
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
function isValidUnlockTimestamp(timestamp) {
    const now = Date.now() / 1000;
    const maxTimestamp = now + 10 * 365 * 24 * 60 * 60;
    return timestamp > now && timestamp < maxTimestamp;
}
//# sourceMappingURL=helpers.js.map