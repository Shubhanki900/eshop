import { AuthError } from "@packages/error-handler";
import { NextFunction, Response } from "express";

export const isSeller = ( req: any, res: Response, next: NextFunction ) =>
{
    console.log('=== isSeller middleware ===');
  console.log('req.role:', req.role);
  console.log('req.seller:', req.seller);
    if (req.role !== "seller") {
        return next(new AuthError("Access denied: Seller only"));
    }
    console.log('isSeller middleware passed');
    next();
};

export const isUser = (req: any, res: Response, next: NextFunction) => {
    if (req.role !== "user") {
        return next(new AuthError("Access denied: User only"));
    }
    next();
};
