import { Request, Response } from 'express';
export declare class WalletController {
    getWalletBalances(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    createWallet(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    withdrawFunds(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    getWalletDetails(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    getUserWallets(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
}
//# sourceMappingURL=walletController.d.ts.map