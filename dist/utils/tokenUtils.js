"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatTokenAmount = formatTokenAmount;
exports.convertToRawAmount = convertToRawAmount;
const constants_1 = require("./constants");
function formatTokenAmount(amount, tokenType) {
    const tokenInfo = constants_1.TOKEN_INFO[tokenType];
    if (!tokenInfo)
        return amount.toString();
    const decimalAmount = amount / Math.pow(10, tokenInfo.decimals);
    return decimalAmount.toFixed(tokenInfo.decimals);
}
function convertToRawAmount(amount, tokenType) {
    const tokenInfo = constants_1.TOKEN_INFO[tokenType];
    if (!tokenInfo)
        return amount;
    return Math.round(amount * Math.pow(10, tokenInfo.decimals));
}
//# sourceMappingURL=tokenUtils.js.map