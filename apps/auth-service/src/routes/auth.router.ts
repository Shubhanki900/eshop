import express, { Router } from "express";
import { createShop, createStripeConnectLink, getSeller, getUser, loginSeller, loginUser, refreshToken, registerSeller, resetUserPassword, userForgotPassword, userRegistration, verifySeller, verifyUser, verifyUserForgotPassword, resendSellerOtp, logout, autoRefreshToken } from "../controller/auth.controller";
import isAuthenticated from "@packages/middleware/isAuthenticated";
import { isSeller } from "@packages/middleware/authorizeRoles";

const router: Router = express.Router();

// User routes
router.post("/user-registrations", userRegistration);
router.post("/verify-user", verifyUser);
router.post("/login-user", loginUser);
router.post( "/refresh-token-user", refreshToken );
router.post("/refresh-token", refreshToken);
router.get("/logged-in-user", isAuthenticated, getUser);
router.post("/forgot-password-user", userForgotPassword);
router.post("/reset-password-user", resetUserPassword);
router.post("/verify-forgot-password-user", verifyUserForgotPassword);

// Seller routes
router.post("/seller-registrations", registerSeller);
router.post("/verify-seller", verifySeller);
router.post("/login-seller", loginSeller);
router.get("/logged-in-seller", isAuthenticated, isSeller, getSeller);
router.post( "/resend-otp", resendSellerOtp );
router.post("/api/refresh-token", refreshToken);

// Shop routes
router.post("/create-shop", createShop); // ← This was missing!
router.post( "/create-stripe-link", createStripeConnectLink );
// Add these new routes to your auth routes file
router.post('/auto-refresh-token', autoRefreshToken);
router.get('/logout', logout);

export default router;