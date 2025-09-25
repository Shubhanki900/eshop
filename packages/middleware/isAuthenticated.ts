import prisma from "@packages/libs/prisma";
import { NextFunction, Response } from "express";
import jwt from "jsonwebtoken";

const isAuthenticated = async (req: any, res: Response, next: NextFunction) => {
  try {
    console.log('🔍 isAuthenticated - Checking for tokens...');
    console.log('Available cookies:', Object.keys(req.cookies));
    
    // FIXED: Check for the correct cookie names that your app actually uses
    const token = 
      req.cookies.user_access_token ||     // Check user token first
      req.cookies.seller_access_token ||   // Then seller token  
      req.cookies.access_token ||          // Legacy fallback
      req.headers.authorization?.split(" ")[1];

    console.log('Token found:', token ? 'YES' : 'NO');
    console.log('user_access_token exists:', !!req.cookies.user_access_token);
    console.log('seller_access_token exists:', !!req.cookies.seller_access_token);

    if (!token) {
      console.log('❌ No token found in cookies or headers');
      return res.status(401).json({ message: "Unauthorized! Token missing." });
    }

    // verify token
    console.log('🔐 Verifying token...');
    const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET!) as {
      id: string;
      role: "user" | "seller";
    };

    console.log('✅ Token verified. User ID:', decoded.id, 'Role:', decoded.role);

    if (!decoded) {
      return res.status(401).json({
        message: "Unauthorized! Invalid token.",
      });
    }

    // FIXED: Handle both users and sellers properly
    console.log('🔍 Looking up account in database...');
    
    if (decoded.role === "seller") {
      // For sellers, check sellers table
      const sellerAccount = await prisma.sellers.findUnique({
        where: { id: decoded.id },
      });
      
      if (!sellerAccount) {
        console.log('❌ Seller not found in database');
        return res.status(401).json({ message: "Account not found!" });
      }
      
      console.log('✅ Seller found:', sellerAccount.email);
      req.user = sellerAccount;    // Your getUser function expects req.user
      req.seller = sellerAccount;  // Your getSeller function expects req.seller
      req.role = decoded.role;
      
    } else {
      // For users, check users table
      const userAccount = await prisma.users.findUnique({
        where: { id: decoded.id },
      });

      if (!userAccount) {
        console.log('❌ User not found in database');
        return res.status(401).json({ message: "Account not found!" });
      }
      
      console.log('✅ User found:', userAccount.email);
      req.user = userAccount;
      req.role = decoded.role;
    }

    console.log('✅ Authentication successful, proceeding to next middleware');
    return next();
    
  } catch (error) {
    console.error('❌ Authentication error:', error);
    return res
      .status(401)
      .json({ message: "Unauthorized! Token expired or invalid." });
  }
};

export default isAuthenticated;