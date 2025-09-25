"use client";
import Link from 'next/link';
import React, { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import GoogleButton from '../../shared/components/google';
import { Eye, EyeOff } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import axios from 'axios';
import { useRouter } from 'next/navigation';

// Define your form data type (avoid naming conflicts with built-in FormData)
type FormData = {
  name: string;  
  email: string;
  password: string;
}

const Signup = () => {
  const router = useRouter();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [canResend, setCanResend] = useState(true);
  const [showOtp, setShowOtp] = useState(false);
  const [timer, setTimer] = useState(60);
  const [otp, setOtp] = useState(["", "", "", ""]);
  const [userData, setUserData] = useState<FormData | null>(null);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);  

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>();

  const signupMutation = useMutation({
    mutationFn: async (data: FormData) => {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_SERVER_URI}/api/user-registrations`,
        data
      );
      return response.data;
    },
    onSuccess: (_, formData) => {
      setUserData(formData);
      setShowOtp(true);
      setCanResend(false);
      setTimer(60);
      startResendTimer();
    },
    onError: (error: any) => {
      setServerError(error.response?.data?.message || "An error occurred during signup");
    }
  });

  const verifyOtpMutation = useMutation({
    mutationFn: async (otpData: { userData: FormData; otp: string }) => {
      if (!otpData.userData) return;
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_SERVER_URI}/api/verify-user`,
        {
          ...otpData.userData,
          otp: otpData.otp
        }
      );
      return response.data;
    },
    onSuccess: () => {
      router.push('/login');
    },
    onError: (error: any) => {
      setServerError(error.response?.data?.message || "Invalid OTP. Please try again.");
    }
  });

  const resendOtpMutation = useMutation({
    mutationFn: async () => {
      if (!userData) throw new Error("No user data available");
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_SERVER_URI}/api/resend-otp`,
        { email: userData.email }
      );
      return response.data;
    },
    onSuccess: () => {
      setCanResend(false);
      setTimer(60);
      startResendTimer();
      setOtp(["", "", "", ""]);
      setServerError(null);
    },
    onError: (error: any) => {
      setServerError(error.response?.data?.message || "Failed to resend OTP");
    }
  });

  const startResendTimer = () => {
    const interval = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setCanResend(true);
          return 60;
        }
        return prev - 1;
      });
    }, 1000);
  };
  
  const onSubmit = (data: FormData) => {
    setServerError(null);
    signupMutation.mutate(data);
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value.length <= 1 && /^\d*$/.test(value)) {
      const newOtp = [...otp];
      newOtp[index] = value;
      setOtp(newOtp);
      
      // Auto-focus next input
      if (value && index < 3) {
        inputRefs.current[index + 1]?.focus();
      }
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleResendOtp = () => {
    resendOtpMutation.mutate();
  };

  const handleVerifyOtp = () => {
    const otpString = otp.join('');
    if (otpString.length !== 4) {
      setServerError("Please enter a valid 4-digit OTP");
      return;
    }
    
    if (!userData) {
      setServerError("User data not found. Please try signing up again.");
      return;
    }

    setServerError(null);
    verifyOtpMutation.mutate({ userData, otp: otpString });
  };

  return (
    <div className='w-full py-10 min-h-[85vh] bg-[#f1f1f1]'>
      <h1 className='text-4xl font-semibold text-black text-center'>
        Sign up
      </h1>
      <p className='text-center text-lg font-medium py-3 text-[#00000099]'>
        Home.sign up
      </p>
      <div className='w-full flex justify-center'>
        <div className='md:w-[480px] p-8 bg-white shadow rounded-lg'>
          <h3 className='text-3xl font-semibold text-center mb-2'>
            Sign up to Eshop
          </h3>
          <p className='text-center text-gray-500 mb-4'>
            Already have an account?{" "}
            <Link href="/login" className='text-blue-500'>
              Login
            </Link>
          </p>
          <GoogleButton />
          <div className='flex items-center my-5 text-gray-400 text-sm'>
            <div className='flex-1 border-t border-gray-300' />
            <span className='px-3'>or Sign in with email</span>
            <div className='flex-1 border-t border-gray-300' />
          </div>
          
          {serverError && (
            <div className='bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4'>
              {serverError}
            </div>
          )}

          {!showOtp ? (
            <form onSubmit={handleSubmit(onSubmit)}>
              <label className='block text-gray-700 mb-1'>Name</label>
              <input
                type="text"
                placeholder='Raj'
                className='w-full p-3 border border-gray-300 outline-none rounded mb-1 bg-white focus:bg-blue-100 transition-colors'
                {...register("name", { 
                  required: "Name is required",
                })}
              />
              {errors.name && (
                <p className='text-red-500 text-sm mb-3'>
                  {errors.name.message}
                </p>
              )}
              
              <label className='block text-gray-700 mb-1'>Email</label>
              <input
                type="email"
                placeholder='shubhankix@gmail.com'
                className='w-full p-3 border border-gray-300 outline-none rounded mb-1 bg-white focus:bg-blue-100 transition-colors'
                {...register("email", { 
                  required: "Email is required",
                  pattern: {
                    value: /^[a-zA-Z0-9._%-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,4}$/,
                    message: "Invalid email address",
                  },
                })}
              />
              {errors.email && (
                <p className='text-red-500 text-sm mb-3'>
                  {errors.email.message}
                </p>
              )}
              
              <label className='block text-gray-700 mb-1'>Password</label>
              <div className='relative'>
                <input
                  type={passwordVisible ? "text" : "password"}
                  placeholder="min. 6 characters"
                  className='w-full p-3 border border-gray-300 outline-none rounded mb-1 bg-white focus:bg-blue-100 transition-colors pr-10'
                  {...register("password", { 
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
              {errors.password && (
                <p className='text-red-500 text-sm mb-3'>
                  {errors.password.message}
                </p>
              )}
              <button 
                type="submit" 
                disabled={signupMutation.isPending}
                className='w-full bg-black text-white py-2 px-4 mt-4 rounded hover:bg-blue-700 transition-colors disabled:opacity-50'
              >
                {signupMutation.isPending ? "Signing up..." : "Sign up"}
              </button>
            </form>
          ) : (
            <div>
              <h3 className='text-xl font-semibold text-center mb-4'>
                Enter OTP
              </h3>
              <p className='text-center text-gray-500 mb-6'>
                We've sent a 4-digit code to your email
              </p>
              <div className='flex justify-center gap-4 mb-6'>
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => {if(el) inputRefs.current[index] = el}}
                    type="text"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    className="w-12 h-12 text-center border border-gray-300 rounded-md bg-blue-50 focus:bg-blue-100 focus:border-blue-500 focus:outline-none transition-colors"
                  />
                ))}
              </div>
              
              <button
                onClick={handleVerifyOtp}
                disabled={verifyOtpMutation.isPending || otp.join('').length !== 4}
                className="w-full bg-black text-white py-2 px-4 rounded hover:bg-blue-700 transition-colors disabled:opacity-50 mb-4"
              >
                {verifyOtpMutation.isPending ? "Verifying..." : "Verify OTP"}
              </button>

              <div className="text-center">
                {canResend ? (
                  <button
                    onClick={handleResendOtp}
                    disabled={resendOtpMutation.isPending}
                    className="text-blue-600 hover:text-blue-500 text-sm font-medium disabled:opacity-50"
                  >
                    {resendOtpMutation.isPending ? "Sending..." : "Resend OTP"}
                  </button>
                ) : (
                  <p className="text-sm text-gray-500">
                    Resend OTP in {timer} seconds
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Signup;