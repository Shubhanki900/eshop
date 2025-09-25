import { ValidationError } from "@packages/error-handler";
import { sendEmail } from "./sendMail";
import { NextFunction, Request, Response } from "express";
import prisma from "@packages/libs/prisma";
import redis from "@packages/libs/redis";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// In-memory fallback store for critical operations when Redis is down
const memoryStore = new Map<string, { value: string; expiry: number }>();

// Clean expired entries from memory store
const cleanExpiredEntries = () => {
  const now = Date.now();
  for (const [key, data] of memoryStore.entries()) {
    if (data.expiry < now) {
      memoryStore.delete(key);
    }
  }
};

// Check Redis health status
const isRedisHealthy = () => {
  return redis.status === 'ready' || redis.status === 'connect' || redis.status === 'connecting';
};

// Enhanced Redis operation with memory fallback for critical operations
const safeRedisOperation = async <T>(
  operation: () => Promise<T>,
  fallbackValue: T,
  operationName: string,
  useMemoryFallback: boolean = false,
  key?: string,
  ttl?: number
): Promise<T> => {
  try {
    // Check Redis health first
    if (!isRedisHealthy()) {
      console.warn(`Redis unhealthy (status: ${redis.status}), using ${useMemoryFallback ? 'memory' : 'default'} fallback for ${operationName}`);
      
      if (useMemoryFallback && key) {
        // Handle memory fallback operations
        if (operationName.includes('store') || operationName.includes('set')) {
          const expiry = Date.now() + (ttl || 600) * 1000;
          memoryStore.set(key, { value: String(fallbackValue), expiry });
          console.log(`Stored in memory: ${key} = ${fallbackValue} (expires in ${ttl || 600}s)`);
          return fallbackValue;
        } else if (operationName.includes('get')) {
          cleanExpiredEntries();
          const stored = memoryStore.get(key);
          if (stored && stored.expiry > Date.now()) {
            console.log(`Retrieved from memory: ${key} = ${stored.value}`);
            return stored.value as T;
          }
          console.log(`Not found in memory: ${key}`);
          return fallbackValue;
        } else if (operationName.includes('del')) {
          memoryStore.delete(key);
          console.log(`Deleted from memory: ${key}`);
          return fallbackValue;
        }
      }
      
      return fallbackValue;
    }

    const result = await operation();
    return result;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`Redis ${operationName} failed:`, errorMessage);
    
    if (useMemoryFallback && key) {
      console.log(`Using memory fallback for ${operationName}`);
      // Same memory fallback logic as above
      if (operationName.includes('store') || operationName.includes('set')) {
        const expiry = Date.now() + (ttl || 600) * 1000;
        memoryStore.set(key, { value: String(fallbackValue), expiry });
        return fallbackValue;
      } else if (operationName.includes('get')) {
        cleanExpiredEntries();
        const stored = memoryStore.get(key);
        if (stored && stored.expiry > Date.now()) {
          return stored.value as T;
        }
        return fallbackValue;
      } else if (operationName.includes('del')) {
        memoryStore.delete(key);
        return fallbackValue;
      }
    }
    
    console.log(`Using default fallback for ${operationName}`);
    return fallbackValue;
  }
};

export const validateRegistrationData = (data: any, userType: "user" | "seller") => {
    console.log(`=== Validating ${userType} registration data ===`);
    console.log('Data received:', { ...data, password: data.password ? '[HIDDEN]' : 'undefined' });

    if (!data) {
        throw new ValidationError("Request data is required");
    }

    const { name, email, password, phone_number, country } = data;

    // Common validations
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
        throw new ValidationError("Name must be at least 2 characters long");
    }

    if (!email || typeof email !== 'string') {
        throw new ValidationError("Valid email is required");
    }

    if (!emailRegex.test(email)) {
        throw new ValidationError("Invalid email format");
    }

    // Password validation for registration (not for OTP sending)
    if (password !== undefined) {
        if (!password || typeof password !== 'string' || password.length < 6) {
            throw new ValidationError("Password must be at least 6 characters long");
        }
    }

    // Seller-specific validations
    if (userType === "seller") {
        if (!phone_number || typeof phone_number !== 'string') {
            throw new ValidationError("Phone number is required");
        }

        if (phone_number.length < 10 || phone_number.length > 15) {
            throw new ValidationError("Phone number must be between 10 and 15 digits");
        }

        if (!country || typeof country !== 'string') {
            throw new ValidationError("Country is required");
        }

        // Validate phone number format
        const phoneRegex = /^\+?[1-9]\d{1,14}$/;
        if (!phoneRegex.test(phone_number)) {
            throw new ValidationError("Invalid phone number format");
        }
    }

    console.log(`${userType} validation passed`);
};

export const checkOtpRestrictions = async (email: string): Promise<void> => {
    console.log(`=== Checking OTP restrictions for ${email} ===`);

    try {
        const otpLock = await safeRedisOperation(
            () => redis.get(`otp_lock:${email}`),
            null,
            'get otp_lock',
            true,
            `otp_lock:${email}`
        );

        if (otpLock) {
            const lockTtl = await safeRedisOperation(
                () => redis.ttl(`otp_lock:${email}`),
                0,
                'get lock ttl'
            );
            const remainingMinutes = Math.ceil(lockTtl / 60);
            throw new ValidationError(`Account locked due to multiple failed attempts! Try again after ${remainingMinutes} minutes`);
        }
        
        const spamLock = await safeRedisOperation(
            () => redis.get(`otp_spam_lock:${email}`),
            null,
            'get spam lock',
            true,
            `otp_spam_lock:${email}`
        );

        if (spamLock) {
            const spamTtl = await safeRedisOperation(
                () => redis.ttl(`otp_spam_lock:${email}`),
                0,
                'get spam ttl'
            );
            const remainingMinutes = Math.ceil(spamTtl / 60);
            throw new ValidationError(`Too many OTP requests! Please wait ${remainingMinutes} minutes before requesting again.`);
        }
        
        const cooldown = await safeRedisOperation(
            () => redis.get(`otp_cooldown:${email}`),
            null,
            'get cooldown',
            true,
            `otp_cooldown:${email}`
        );

        if (cooldown) {
            throw new ValidationError("Please wait 1 minute before requesting a new OTP");
        }

        console.log('OTP restrictions check passed');
    } catch (error) {
        if (error instanceof ValidationError) {
            throw error; // Re-throw validation errors
        }
        console.error('OTP restrictions check failed, continuing anyway:', error instanceof Error ? error.message : String(error));
        // Don't block the process if Redis fails with non-validation errors
    }
};

export const trackOtpRequests = async (email: string): Promise<void> => {
    console.log(`=== Tracking OTP request for ${email} ===`);

    try {
        const otpRequestKey = `otp_request_count:${email}`;
        const currentCount = await safeRedisOperation(
            () => redis.get(otpRequestKey),
            "0",
            'get request count',
            true,
            otpRequestKey
        );

        let otpRequests = parseInt(currentCount || "0");
        
        if (otpRequests >= 5) {
            await safeRedisOperation(
                () => redis.set(`otp_spam_lock:${email}`, "locked", "EX", 3600),
                "OK",
                'set spam lock',
                true,
                `otp_spam_lock:${email}`,
                3600
            );
            throw new ValidationError("Too many OTP requests, Please wait 1 hour before requesting again");
        }
        
        await safeRedisOperation(
            () => redis.set(otpRequestKey, otpRequests + 1, "EX", 3600),
            "OK",
            'increment request count',
            true,
            otpRequestKey,
            3600
        );
        console.log(`OTP request tracked. Current count: ${otpRequests + 1}`);
    } catch (error) {
        if (error instanceof ValidationError) {
            throw error; // Re-throw validation errors
        }
        console.error('OTP tracking failed, continuing anyway:', error instanceof Error ? error.message : String(error));
        // Don't block the process if Redis fails with non-validation errors
    }
};

export const generateOtp = (): string => {
    return Math.floor(1000 + Math.random() * 9000).toString();
};

export const sendOtp = async (name: string, email: string, template: string): Promise<void> => {
    console.log(`=== Sending OTP to ${email} ===`);
    console.log(`Template: ${template}`);

    const otp = generateOtp();
    console.log(`Generated OTP for ${email}: ${otp}`);
    
    try {
        await sendEmail(email, "Verify your Email", template, { name, otp });
        
        // Store OTP with memory fallback - CRITICAL OPERATION
        await safeRedisOperation(
            () => redis.set(`otp:${email}`, otp, "EX", 600),
            otp, // Use the actual OTP as fallback value
            'store OTP',
            true, // Enable memory fallback
            `otp:${email}`,
            600
        );

        await safeRedisOperation(
            () => redis.set(`otp_cooldown:${email}`, "true", "EX", 60),
            "true",
            'set cooldown',
            true,
            `otp_cooldown:${email}`,
            60
        );

        console.log(`OTP stored successfully with key: otp:${email}`);
        console.log('OTP process completed successfully');
    } catch (error) {
        console.error('Failed to send OTP:', error);
        throw new ValidationError("Failed to send verification code. Please try again.");
    }
};

export const verifyOtp = async (email: string, otp: string): Promise<void> => {
    console.log(`=== Verifying OTP for ${email} ===`);
    console.log(`Input OTP: ${otp}`);

    try {
        const storedOtp = await safeRedisOperation(
            () => redis.get(`otp:${email}`),
            null,
            'get stored OTP',
            true, // Enable memory fallback
            `otp:${email}`
        );

        console.log(`Verifying OTP for ${email}: provided=${otp}, stored=${storedOtp}`);
        
        if (!storedOtp) {
            throw new ValidationError("OTP not found or expired. Please request a new one.");
        }
        
        const failedAttemptsKey = `otp_attempts:${email}`;
        const currentAttempts = await safeRedisOperation(
            () => redis.get(failedAttemptsKey),
            "0",
            'get failed attempts',
            true,
            failedAttemptsKey
        );

        const failedAttempts = parseInt(currentAttempts || "0");
        
        if (storedOtp !== otp) {
            if (failedAttempts >= 2) {
                await safeRedisOperation(
                    () => redis.set(`otp_lock:${email}`, "locked", "EX", 1800),
                    "locked",
                    'set account lock',
                    true,
                    `otp_lock:${email}`,
                    1800
                );

                await safeRedisOperation(
                    () => redis.del(`otp:${email}`, failedAttemptsKey),
                    1,
                    'cleanup after lock',
                    true,
                    `otp:${email}`
                );

                throw new ValidationError("Too many failed attempts. Your account is locked for 30 minutes!");
            }

            await safeRedisOperation(
                () => redis.set(failedAttemptsKey, failedAttempts + 1, "EX", 600),
                String(failedAttempts + 1),
                'increment failed attempts',
                true,
                failedAttemptsKey,
                600
            );

            throw new ValidationError(`Invalid OTP. ${2 - failedAttempts} attempts remaining.`);
        }
        
        // Clean up on successful verification
        await safeRedisOperation(
            () => redis.del(`otp:${email}`, failedAttemptsKey),
            1,
            'cleanup after success',
            true,
            `otp:${email}`
        );

        console.log(`OTP verified successfully for ${email}`);
    } catch (error) {
        console.error('OTP verification failed:', error instanceof Error ? error.message : String(error));
        if (error instanceof ValidationError) {
            throw error;
        }
        throw new ValidationError("OTP verification failed. Please try again.");
    }
};

// Fixed function signatures - removed NextFunction parameter
export const handleForgotPassword = async (req: Request, res: Response, next: NextFunction, userType: "user" | "seller") => {
    console.log(`=== Handle forgot password for ${userType} ===`);

    try {
        const { email } = req.body;
        
        if (!email) {
            return next(new ValidationError("Email is required"));
        }

        if (!emailRegex.test(email)) {
            return next(new ValidationError("Invalid email format"));
        }

        const user = userType === "user" ?
            await prisma.users.findUnique({ where: { email } }) : 
            await prisma.sellers.findUnique({ where: { email } });
            
        if (!user) {
            return next(new ValidationError(`${userType} not found with this email address`));
        }
        
        // Check restrictions and track requests
        await checkOtpRestrictions(email);
        await trackOtpRequests(email);
        await sendOtp(user.name, email, userType === "user" ? "forgot-password-user-mail" : "forgot-password-seller-mail");
        
        res.status(200).json({ 
            success: true,
            message: "Password reset code sent to your email" 
        });
    } catch (error) {
        console.error(`Error in handleForgotPassword for ${userType}:`, error instanceof Error ? error.message : String(error));
        next(error);
    }
};

export const verifyUserForgotPasswordOtp = async (req: Request, res: Response, next: NextFunction) => {
    console.log('=== Verify forgot password OTP ===');

    try {
        const { email, otp } = req.body;
        
        if (!email || !otp) {
            return next(new ValidationError("Email and OTP are required"));
        }
        
        await verifyOtp(email, otp);
        
        res.status(200).json({ 
            success: true,
            message: "OTP verified successfully. You can now reset your password." 
        });
    } catch (error) {
        console.error('Error in verifyUserForgotPasswordOtp:', error instanceof Error ? error.message : String(error));
        next(error);
    }
};

// Add the missing resend OTP function
export const resendOtp = async (req: Request, res: Response, next: NextFunction) => {
    console.log('=== Resend OTP ===');

    try {
        const { email, userType = "seller" } = req.body;
        
        if (!email) {
            return next(new ValidationError("Email is required"));
        }

        if (!emailRegex.test(email)) {
            return next(new ValidationError("Invalid email format"));
        }

        // Check if user exists
        const user = userType === "user" ?
            await prisma.users.findUnique({ where: { email } }) : 
            await prisma.sellers.findUnique({ where: { email } });
            
        if (!user) {
            return next(new ValidationError("User not found with this email address"));
        }

        await checkOtpRestrictions(email);
        await trackOtpRequests(email);
        await sendOtp(user.name, email, userType === "user" ? "user-activation" : "seller-activation");
        
        res.status(200).json({ 
            success: true,
            message: "New OTP sent to your email" 
        });
    } catch (error) {
        console.error('Error in resendOtp:', error instanceof Error ? error.message : String(error));
        next(error);
    }
};