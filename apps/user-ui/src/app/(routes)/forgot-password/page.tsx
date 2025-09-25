"use client";
import Link from 'next/link';
import React, { useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { Eye, EyeOff } from 'lucide-react';

// Form data types for different steps
type EmailFormData = {
  email: string;
}

type ResetFormData = {
  password: string;
  confirmPassword: string;
}

const ForgotPassword = () => {
  const [step, setStep] = useState<"email" | "otp" | "reset">("email");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [otp, setOtp] = useState<string[]>(["", "", "", ""]);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [canResend, setCanResend] = useState(false);
  const [timer, setTimer] = useState(60);
  const [serverError, setServerError] = useState<string | null>(null);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const router = useRouter();
  
  // Form hooks for different steps
  const emailForm = useForm<EmailFormData>();
  const resetForm = useForm<ResetFormData>();
  
  // Request OTP mutation - Updated to match backend route
  const requestOtpMutation = useMutation({
    mutationFn: async (data: EmailFormData) => {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_SERVER_URI}/api/forgot-password-user`,
        data,
        { withCredentials: true }
      );
      return response.data;
    },
    onSuccess: (data, { email }) => {
      setUserEmail(email);
      setStep("otp");
      setServerError(null);
      setCanResend(false);
      startResendTimer();
    },
    onError: (error: any) => {
      setServerError(error.response?.data?.message || "Failed to send OTP. Please try again.");
    }
  });
  
  // Verify OTP mutation - Updated to match backend route
  const verifyOtpMutation = useMutation({
    mutationFn: async () => {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_SERVER_URI}/api/verify-forgot-password-user`,
        { email: userEmail, otp: otp.join("") },
        { withCredentials: true }
      );
      return response.data;
    },
    onSuccess: () => {
      setStep("reset");
      setServerError(null);
    },
    onError: (error: any) => {
      setServerError(error.response?.data?.message || "Invalid OTP. Please try again.");
    }
  });
  
  // Reset password mutation - Updated to match backend route
  const resetPasswordMutation = useMutation({
    mutationFn: async (data: { password: string }) => {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_SERVER_URI}/api/reset-password-user`,
        { email: userEmail, newPassword: data.password },
        { withCredentials: true }
      );
      return response.data;
    },
    onSuccess: () => {
      setStep("email");
      // You might want to show a success toast here
      alert("Password reset successfully! Please login with your new password.");
      setServerError(null);
      router.push("/login");
    },
    onError: (error: any) => {
      setServerError(error.response?.data?.message || "Failed to reset password. Please try again.");
    }
  });
  
  // Timer for resend OTP
  const startResendTimer = () => {
    setTimer(60);
    const interval = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          setCanResend(true);
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };
  
  // Handle OTP input change
  const handleOtpChange = (index: number, value: string) => {
    if (value.length <= 1) {
      const newOtp = [...otp];
      newOtp[index] = value;
      setOtp(newOtp);
      
      // Auto-focus next input
      if (value && index < inputRefs.current.length - 1) {
        inputRefs.current[index + 1]?.focus();
      }
    }
  };
  
  // Handle OTP key down for backspace
  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };
  
  // Form submission handlers
  const onSubmitEmail = (data: EmailFormData) => {
    requestOtpMutation.mutate(data);
  };
  
  const onSubmitOtp = () => {
    if (otp.every(digit => digit !== "")) {
      verifyOtpMutation.mutate();
    }
  };
  
  const onSubmitReset = (data: ResetFormData) => {
    if (data.password !== data.confirmPassword) {
      setServerError("Passwords do not match");
      return;
    }
    resetPasswordMutation.mutate({ password: data.password });
  };

  return (
    <div className='w-full py-10 min-h-[85vh] bg-[#f1f1f1]'>
      <h1 className='text-4xl font-semibold text-black text-center'>
        Forgot Password
      </h1>
      <p className='text-center text-lg font-medium py-3 text-[#00000099]'>
        Home.ForgotPassword
      </p>
      <div className='w-full flex justify-center'>
        <div className='md:w-[480px] p-8 bg-white shadow rounded-lg'>
          {step === "email" && (
            <>
              <h3 className='text-3xl font-semibold text-center mb-2'>
                Reset Your Password
              </h3>
              <p className='text-center text-gray-500 mb-6'>
                Enter your email address and we'll send you an OTP to reset your password.
              </p>
              
              {serverError && (
                <div className='bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4'>
                  {serverError}
                </div>
              )}
              
              <form onSubmit={emailForm.handleSubmit(onSubmitEmail)}>
                <label className='block text-gray-700 mb-1'>Email</label>
                <input
                  type="email"
                  placeholder='Enter your email address'
                  className='w-full p-3 border border-gray-300 outline-none rounded mb-1 bg-blue-50 focus:bg-blue-100 transition-colors'
                  {...emailForm.register("email", { 
                    required: "Email is required",
                    pattern: {
                      value: /^[a-zA-Z0-9._%-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,4}$/,
                      message: "Invalid email address",
                    },
                  })}
                />
                {emailForm.formState.errors.email && (
                  <p className='text-red-500 text-sm mb-3'>
                    {emailForm.formState.errors.email.message}
                  </p>
                )}
                
                <button 
                  type="submit" 
                  disabled={requestOtpMutation.isPending}
                  className='w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed mb-4'
                >
                  {requestOtpMutation.isPending ? "Sending OTP..." : "Send OTP"}
                </button>
              </form>
              
              <div className='text-center'>
                <Link href="/login" className='text-blue-500 text-sm'>
                  Back to Login
                </Link>
              </div>
            </>
          )}
          
          {step === "otp" && (
            <>
              <h3 className='text-3xl font-semibold text-center mb-2'>
                Enter OTP
              </h3>
              <p className='text-center text-gray-500 mb-6'>
                We've sent a 4-digit code to {userEmail}
              </p>
              
              {serverError && (
                <div className='bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4'>
                  {serverError}
                </div>
              )}
              
              <div className='flex justify-center space-x-3 mb-6'>
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => { inputRefs.current[index] = el; }}
                    type="text"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                    className='w-12 h-12 text-center border border-gray-300 rounded-lg text-xl font-semibold focus:border-blue-500 focus:outline-none'
                  />
                ))}
              </div>
              
              <button 
                onClick={onSubmitOtp}
                disabled={verifyOtpMutation.isPending || otp.some(digit => digit === "")}
                className='w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed mb-4'
              >
                {verifyOtpMutation.isPending ? "Verifying..." : "Verify OTP"}
              </button>
              
              <div className='text-center'>
                {canResend ? (
                  <button
                    onClick={() => userEmail && requestOtpMutation.mutate({ email: userEmail })}
                    className='text-blue-500 text-sm hover:underline'
                  >
                    Resend OTP
                  </button>
                ) : (
                  <p className='text-gray-500 text-sm'>
                    Resend OTP in {timer}s
                  </p>
                )}
              </div>
            </>
          )}
          
          {step === "reset" && (
            <>
              <h3 className='text-3xl font-semibold text-center mb-2'>
                Reset Password
              </h3>
              <p className='text-center text-gray-500 mb-6'>
                Enter your new password
              </p>
              
              {serverError && (
                <div className='bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4'>
                  {serverError}
                </div>
              )}
              
              <form onSubmit={resetForm.handleSubmit(onSubmitReset)}>
                <label className='block text-gray-700 mb-1'>New Password</label>
                <div className='relative'>
                  <input
                    type={passwordVisible ? "text" : "password"}
                    placeholder="min. 6 characters"
                    className='w-full p-3 border border-gray-300 outline-none rounded mb-1 bg-blue-50 focus:bg-blue-100 transition-colors pr-10'
                    {...resetForm.register("password", { 
                      required: "Password is required",
                      minLength: {
                        value: 6,
                        message: "Password must be at least 6 characters",
                      },
                    })}
                  />
                  <button 
                    type='button' 
                    onClick={() => setPasswordVisible(!passwordVisible)}
                    className='absolute inset-y-0 right-3 flex items-center text-gray-400'
                  >
                    {passwordVisible ? <Eye /> : <EyeOff />}
                  </button>
                </div>
                {resetForm.formState.errors.password && (
                  <p className='text-red-500 text-sm mb-3'>
                    {resetForm.formState.errors.password.message}
                  </p>
                )}
                
                <label className='block text-gray-700 mb-1'>Confirm Password</label>
                <div className='relative'>
                  <input
                    type={confirmPasswordVisible ? "text" : "password"}
                    placeholder="Confirm your password"
                    className='w-full p-3 border border-gray-300 outline-none rounded mb-1 bg-blue-50 focus:bg-blue-100 transition-colors pr-10'
                    {...resetForm.register("confirmPassword", { 
                      required: "Please confirm your password",
                    })}
                  />
                  <button 
                    type='button' 
                    onClick={() => setConfirmPasswordVisible(!confirmPasswordVisible)}
                    className='absolute inset-y-0 right-3 flex items-center text-gray-400'
                  >
                    {confirmPasswordVisible ? <Eye /> : <EyeOff />}
                  </button>
                </div>
                {resetForm.formState.errors.confirmPassword && (
                  <p className='text-red-500 text-sm mb-3'>
                    {resetForm.formState.errors.confirmPassword.message}
                  </p>
                )}
                
                <button 
                  type="submit" 
                  disabled={resetPasswordMutation.isPending}
                  className='w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed mb-4'
                >
                  {resetPasswordMutation.isPending ? "Resetting..." : "Reset Password"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;