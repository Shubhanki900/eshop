import { NextFunction, Request, Response } from "express";
import { checkOtpRestrictions, handleForgotPassword, sendOtp, trackOtpRequests, validateRegistrationData, verifyOtp, verifyUserForgotPasswordOtp, resendOtp } from "../utils/auth.helper";
import bcrypt from "bcryptjs";
import { AuthError, ValidationError } from "@packages/error-handler";
import prisma from "@packages/libs/prisma";
import jwt from "jsonwebtoken";
import { setCookie } from "../utils/cookies/setCookie";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: "2025-06-30.basil" 
});

export const userRegistration = async (req: Request, res: Response, next: NextFunction) => {
    try {
        console.log("=== userRegistration called ===");
        console.log("Request body:", req.body);

        validateRegistrationData(req.body, "user");
        const { name, email } = req.body;
        
        const existingUser = await prisma.users.findUnique({ where: { email } });
        if (existingUser) {
            return next(new ValidationError("User already exists with this email"));
        }
        
        // Fixed: removed 'next' parameter from helper functions
        await checkOtpRestrictions(email);
        await trackOtpRequests(email);
        await sendOtp(name, email, "user-activation-mail");

        res.status(200).json({
            message: "OTP sent to email. Please verify your account.",
        });

    } catch (error) {
        console.error("Error in userRegistration:", error);
        return next(error);
    }
};

export const verifyUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        console.log("=== verifyUser called ===");
        const { email, otp, password, name } = req.body;

        if (!email || !otp || !password || !name) {
            return next(new ValidationError("All fields are required!"));
        }

        const existingUser = await prisma.users.findUnique({ where: { email } });
        if (existingUser) {
            return next(new ValidationError("User already exists with this account"));
        }

        // Fixed: removed 'next' parameter
        await verifyOtp(email, otp);
        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await prisma.users.create({
            data: { name, email, password: hashedPassword },
        });

        res.status(201).json({
            success: true,
            message: "User registered successfully!",
            user: { id: user.id, name: user.name, email: user.email }
        });
    } catch (error) {
        console.error("Error creating user:", error);
        return next(error);
    }
};

export const loginUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        console.log("=== loginUser called ===");
        const { email, password } = req.body;
        
        if (!email || !password) {
            return next(new ValidationError("Email and password are required"));
        }

        const user = await prisma.users.findUnique({ where: { email } });
        if (!user) return next(new AuthError("User doesn't exist!"));

        const isMatch = await bcrypt.compare(password, user.password!);
        if (!isMatch) return next(new AuthError("Invalid email or password"));

        res.clearCookie("seller_access_token");
        res.clearCookie("seller_refresh_token");

        const accessToken = jwt.sign({ id: user.id, role: "user" }, process.env.ACCESS_TOKEN_SECRET!, { expiresIn: "15m" });
        const refreshToken = jwt.sign({ id: user.id, role: "user" }, process.env.REFRESH_TOKEN_SECRET!, { expiresIn: "7d" });

        setCookie(res, "user_access_token", accessToken);
        setCookie(res, "user_refresh_token", refreshToken);

        res.status(200).json({
            message: "Login Successful",
            user: { id: user.id, email: user.email, name: user.name },
        });
    } catch (error) {
        console.error("Error in loginUser:", error);
        return next(error);
    }
};

export const getUser = async (req: any, res: Response, next: NextFunction) => {
  try {
    const user = req.user;
    res.status(201).json({
      success: true,
      user,
    });
  } catch (error) {
    next(error);
  }
};

export const refreshToken = async (req: any, res: Response, next: NextFunction) => {
    try {
        console.log("=== refreshToken called ===");
        const token = req.cookies["user_refresh_token"] || req.cookies["seller_refresh_token"] || req.headers.authorization?.split(" ")[1];
        
        if (!token) {
            return res.status(401).json({ 
                message: "Unauthorized! No refresh token.",
                shouldClearTokens: true 
            });
        }

        let decoded;
        try {
            decoded = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET!) as { id: string, role: string };
        } catch (jwtError: any) {
            console.log('Refresh token verification failed:', jwtError.message);
            res.clearCookie('user_refresh_token');
            res.clearCookie('seller_refresh_token');
            res.clearCookie('user_access_token');
            res.clearCookie('seller_access_token');
            
            return res.status(401).json({ 
                message: "Forbidden! Invalid refresh token.",
                shouldClearTokens: true 
            });
        }
        
        if (!decoded?.id || !decoded?.role) {
            return res.status(401).json({ 
                message: "Forbidden! Invalid refresh token.",
                shouldClearTokens: true 
            });
        }

        const account = decoded.role === "user"
            ? await prisma.users.findUnique({ where: { id: decoded.id } })
            : await prisma.sellers.findUnique({ 
                where: { id: decoded.id },
                include: { 
                    shop: { 
                        include: { 
                            avatar: true, 
                            reviews: true 
                        } 
                    } 
                }
            });

        // Enhanced account not found handling
        if (!account) {
            console.log(`Account not found for ${decoded.role} ID: ${decoded.id}`);
            
            // Clear the invalid refresh token cookies
            res.clearCookie('user_refresh_token');
            res.clearCookie('seller_refresh_token');
            res.clearCookie('user_access_token');
            res.clearCookie('seller_access_token');
            
            return res.status(401).json({ 
                message: 'Account not found - refresh token cleared',
                reason: `${decoded.role} account not found in database`,
                shouldClearTokens: true 
            });
        }

        // Generate new access token
        const newAccessToken = jwt.sign(
            { id: decoded.id, role: decoded.role }, 
            process.env.ACCESS_TOKEN_SECRET!, 
            { expiresIn: "15m" }
        );

        // Set new access token cookie
        setCookie(res, `${decoded.role}_access_token`, newAccessToken);
        
        console.log(`New access token generated for ${decoded.role}: ${decoded.id}`);

        return res.status(200).json({ 
            success: true, 
            message: "Token refreshed successfully" 
        });
        
    } catch (error) {
        console.error("Error in refreshToken:", error);
        return next(error);
    }
};

// NEW: Add automatic token refresh endpoint
export const autoRefreshToken = async (req: any, res: Response, next: NextFunction) => {
    try {
        console.log("=== autoRefreshToken called ===");
        
        const userRefreshToken = req.cookies["user_refresh_token"];
        const sellerRefreshToken = req.cookies["seller_refresh_token"];
        const token = userRefreshToken || sellerRefreshToken;
        
        if (!token) {
            return res.status(401).json({ 
                success: false,
                message: "No refresh token found",
                shouldClearTokens: true 
            });
        }

        let decoded;
        try {
            decoded = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET!) as { id: string, role: string };
        } catch (jwtError: any) {
            console.log('Auto refresh token verification failed:', jwtError.message);
            res.clearCookie('user_refresh_token');
            res.clearCookie('seller_refresh_token');
            res.clearCookie('user_access_token');
            res.clearCookie('seller_access_token');
            
            return res.status(401).json({ 
                success: false,
                message: "Invalid refresh token",
                shouldClearTokens: true 
            });
        }

        const account = decoded.role === "user"
            ? await prisma.users.findUnique({ where: { id: decoded.id } })
            : await prisma.sellers.findUnique({ 
                where: { id: decoded.id },
                include: { 
                    shop: { 
                        include: { 
                            avatar: true, 
                            reviews: true 
                        } 
                    } 
                }
            });

        if (!account) {
            console.log(`Account not found for auto refresh ${decoded.role} ID: ${decoded.id}`);
            res.clearCookie('user_refresh_token');
            res.clearCookie('seller_refresh_token');
            res.clearCookie('user_access_token');
            res.clearCookie('seller_access_token');
            
            return res.status(401).json({ 
                success: false,
                message: 'Account not found',
                shouldClearTokens: true 
            });
        }

        // Generate new access token
        const newAccessToken = jwt.sign(
            { id: decoded.id, role: decoded.role }, 
            process.env.ACCESS_TOKEN_SECRET!, 
            { expiresIn: "15m" }
        );

        // Set new access token cookie
        setCookie(res, `${decoded.role}_access_token`, newAccessToken);
        
        console.log(`Auto refresh: New access token generated for ${decoded.role}: ${decoded.id}`);

        // Return user/seller data along with success response
        if (decoded.role === "user") {
            return res.status(200).json({ 
                success: true, 
                message: "Token refreshed successfully",
                user: { id: account.id, name: account.name, email: account.email }
            });
        } else {
            const { password, ...sellerWithoutPassword } = account as any;
            return res.status(200).json({ 
                success: true, 
                message: "Token refreshed successfully",
                seller: sellerWithoutPassword
            });
        }
        
    } catch (error) {
        console.error("Error in autoRefreshToken:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error during token refresh"
        });
    }
};

export const userForgotPassword = async (req: Request, res: Response, next: NextFunction) => {
    await handleForgotPassword(req, res, next, "user");
};

export const verifyUserForgotPassword = async (req: Request, res: Response, next: NextFunction) => {
    await verifyUserForgotPasswordOtp(req, res, next);
};

export const resetUserPassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
        console.log("=== resetUserPassword called ===");
        const { email, newPassword } = req.body;
        
        if (!email || !newPassword) return next(new ValidationError("Email and new password are required!"));

        const user = await prisma.users.findUnique({ where: { email } });
        if (!user) return next(new ValidationError("User not found!"));

        const isSamePassword = await bcrypt.compare(newPassword, user.password!);
        if (isSamePassword) return next(new ValidationError("New password cannot be the same as the old password"));

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await prisma.users.update({ where: { email }, data: { password: hashedPassword } });

        res.status(200).json({ message: "Password reset successfully!" });
    } catch (error) {
        console.error("Error in resetUserPassword:", error);
        next(error);
    }
};

export const registerSeller = async (req: Request, res: Response, next: NextFunction) => {
    try {
        console.log("=== registerSeller called ===");
        console.log("Request body:", { ...req.body, password: req.body.password ? '[HIDDEN]' : 'undefined' });

        // Validate request body
        if (!req.body) {
            console.log("No request body found");
            return next(new ValidationError("Request body is required"));
        }

        const { name, email, phone_number, country } = req.body;
        
        // Basic validation
        if (!name || !email || !phone_number || !country) {
            console.log("Missing required fields:", { name, email, phone_number, country });
            return next(new ValidationError("All fields (name, email, phone_number, country) are required"));
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return next(new ValidationError("Invalid email format"));
        }

        console.log("Basic validation passed");

        // Call validation helper
        validateRegistrationData(req.body, "seller");
        console.log("Helper validation passed");

        console.log("Checking existing seller for email:", email);
        const existingSeller = await prisma.sellers.findUnique({ where: { email } });
        
        if (existingSeller) {
            console.log("Seller already exists");
            return next(new ValidationError("Seller already exists with this email!"));
        }

        console.log("Seller doesn't exist, proceeding with OTP");

        // Fixed: removed 'next' parameter from helper functions
        await checkOtpRestrictions(email);
        await trackOtpRequests(email);
        await sendOtp(name, email, "seller-activation");
        console.log("OTP sent successfully");

        res.status(200).json({ 
            success: true,
            message: "OTP sent to email. Please verify your account." 
        });

    } catch (error) {
        console.error("Error in registerSeller:", error);
        next(error);
    }
};

export const verifySeller = async (req: Request, res: Response, next: NextFunction) => {
    try {
        console.log("=== verifySeller called ===");
        console.log("Request body:", { ...req.body, password: '[HIDDEN]', otp: req.body.otp });

        const { email, otp, password, name, phone_number, country } = req.body;

        if (!email || !otp || !password || !name || !phone_number || !country) {
            console.log("Missing required fields");
            return next(new ValidationError("All fields are required!"));
        }

        const existingSeller = await prisma.sellers.findUnique({ where: { email } });
        if (existingSeller) {
            return next(new ValidationError("Seller already exists with this email!"));
        }

        // Fixed: removed 'next' parameter
        await verifyOtp(email, otp);
        console.log("OTP verified successfully");

        const hashedPassword = await bcrypt.hash(password, 10);

        const seller = await prisma.sellers.create({
            data: { 
                name: name.trim(), 
                email, 
                password: hashedPassword, 
                country, 
                phone_number
            },
        });

        console.log("Seller created successfully:", seller.id);

        res.status(201).json({
            success: true,
            message: "Seller registered successfully!",
            seller: { 
                id: seller.id, 
                name: seller.name, 
                email: seller.email, 
                phone_number: seller.phone_number, 
                country: seller.country 
            }
        });
    } catch (error) {
        console.error("Error creating seller:", error);
        next(error);
    }
};

export const loginSeller = async (req: Request, res: Response, next: NextFunction) => {
    try {
        console.log("=== loginSeller called ===");
        const { email, password } = req.body;
        
        if (!email || !password) return next(new ValidationError("Email and password are required!"));

        const seller = await prisma.sellers.findUnique({ where: { email } });
        if (!seller) return next(new ValidationError("Invalid email or password!"));

        const isMatch = await bcrypt.compare(password, seller.password!);
        if (!isMatch) return next(new ValidationError("Invalid email or password!"));

        res.clearCookie("user_access_token");
        res.clearCookie("user_refresh_token");

        const accessToken = jwt.sign({ id: seller.id, role: "seller" }, process.env.ACCESS_TOKEN_SECRET!, { expiresIn: "15m" });
        const refreshToken = jwt.sign({ id: seller.id, role: "seller" }, process.env.REFRESH_TOKEN_SECRET!, { expiresIn: "7d" });

        setCookie(res, "seller_access_token", accessToken);
        setCookie(res, "seller_refresh_token", refreshToken);

        res.status(200).json({
            message: "Login successful!",
            seller: { id: seller.id, email: seller.email, name: seller.name },
        });
    } catch (error) {
        console.error("Error in loginSeller:", error);
        next(error);
    }
};

export const getSeller = async (req: any, res: Response, next: NextFunction) => {
    try {
        console.log('=== getSeller function ===');
        console.log('req.seller exists:', !!req.seller);
        
        if (!req.seller) {
            return next(new AuthError("Seller not authenticated"));
        }

        if (req.seller.shop !== undefined) {
            const { password, ...sellerWithoutPassword } = req.seller;
            return res.status(200).json({
                success: true,
                seller: sellerWithoutPassword,
                message: "Seller data retrieved successfully"
            });
        }

        const seller = await prisma.sellers.findUnique({
            where: { id: req.seller.id },
            include: { 
                shop: { 
                    include: { 
                        avatar: true, 
                        reviews: true 
                    } 
                } 
            },
        });

        if (!seller) {
            return next(new AuthError("Seller not found"));
        }

        const { password, ...sellerWithoutPassword } = seller;

        return res.status(200).json({
            success: true,
            seller: sellerWithoutPassword,
            message: "Seller data retrieved successfully"
        });
        
    } catch (error) {
        console.error("Error in getSeller:", error);
        return next(error);
    }
};

// Replace your current createShop function with this:
export const createShop = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, bio, address, opening_hours, website, category, sellerId } = req.body;

    console.log('=== createShop called ===');
    console.log('Request body:', {
      name,
      bio,
      address,
      opening_hours,
      website,
      category,
      sellerId
    });

    // Step 1: Create a placeholder image first to satisfy the unique constraint
    console.log('Creating placeholder image...');
    const placeholderImage = await prisma.images.create({
      data: {
        file_id: `shop-avatar-${sellerId}-${Date.now()}`, // Unique file_id
        url: '/images/default-shop-avatar.png', // Default avatar path
        // shopId will be set after shop creation
      }
    });
    console.log('Placeholder image created:', placeholderImage.id);

    // Step 2: Prepare shop data with the image reference
    const shopData: any = {
      name: name.trim(),
      bio: bio.trim(),
      address: address.trim(),
      opening_hours: opening_hours.trim(),
      category,
      sellerId,
      imagesId: placeholderImage.id, // This satisfies the unique constraint
    };

    // Only add website if provided and not empty
    if (website && website.trim() !== '') {
      shopData.website = website.trim();
    }

    console.log('Creating shop with data:', {
      ...shopData,
      imagesId: placeholderImage.id
    });

    // Step 3: Create the shop with the image reference
    const shop = await prisma.shops.create({
      data: shopData,
      include: {
        avatar: true,  // ✅ This will work after schema update
        sellers: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        },
      }
    });
    console.log('Shop created successfully:', shop.id);

    // Step 4: Update the image to reference back to the shop (bidirectional relationship)
    await prisma.images.update({
      where: { id: placeholderImage.id },
      data: { shopId: shop.id }
    });
    console.log('Image updated with shopId');

    res.status(201).json({
      success: true,
      shop,
      message: 'Shop created successfully'
    });
    return;

  } catch (error: unknown) {
    const err = error as any;
    console.error('Error in createShop:', err);
    
    // ... rest of your error handling code stays the same
    
    // Handle general errors
    res.status(500).json({
      error: 'Failed to create shop',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
    return;
  }
};

export const createStripeConnectLink = async (req: Request, res: Response, next: NextFunction) => {
    try {
        console.log("=== createStripeConnectLink called ===");
        console.log("Request body:", req.body);

        const { sellerId } = req.body;
        if (!sellerId) return next(new ValidationError("Seller ID is required!"));

        const seller = await prisma.sellers.findUnique({ where: { id: sellerId } });
        if (!seller) return next(new ValidationError("Seller is not available with this id!"));

        if (!process.env.STRIPE_SECRET_KEY) {
            console.error("STRIPE_SECRET_KEY not found in environment variables");
            return next(new ValidationError("Stripe configuration error"));
        }

        const account = await stripe.accounts.create({
            type: "express",
            email: seller.email,
            country: "GB", // You might want to use seller.country here
            capabilities: { 
                card_payments: { requested: true }, 
                transfers: { requested: true } 
            },
        });

        await prisma.sellers.update({ 
            where: { id: sellerId }, 
            data: { stripeId: account.id } 
        });

        const accountLink = await stripe.accountLinks.create({
            account: account.id,
            refresh_url: `${process.env.FRONTEND_URL || "http://localhost:3000"}/success`,
            return_url: `${process.env.FRONTEND_URL || "http://localhost:3000"}/success`,
            type: "account_onboarding",
        });

        res.json({ success: true, url: accountLink.url });
    } catch (error) {
        console.error("Error in createStripeConnectLink:", error);
        return next(error);
    }
};

// Add the resend OTP controller function
export const resendSellerOtp = async (req: Request, res: Response, next: NextFunction) => {
    await resendOtp(req, res, next);
};

// NEW: Add logout functionality
export const logout = async (req: Request, res: Response, next: NextFunction) => {
    try {
        console.log("=== logout called ===");
        
        // Clear all auth cookies
        res.clearCookie("user_access_token");
        res.clearCookie("user_refresh_token");
        res.clearCookie("seller_access_token");
        res.clearCookie("seller_refresh_token");
        
        res.status(200).json({
            success: true,
            message: "Logged out successfully"
        });
    } catch (error) {
        console.error("Error in logout:", error);
        return next(error);
    }
};