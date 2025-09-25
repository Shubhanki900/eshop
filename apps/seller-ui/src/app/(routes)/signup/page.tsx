"use client";
import Link from 'next/link';
import React, { useRef, useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, Upload, X } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import axios from 'axios';
import { countries } from 'apps/seller-ui/src/utils/countries';
import CreateShop from 'apps/seller-ui/src/shared/modules/auth/create-shop';
import StripeLogo from 'apps/seller-ui/src/assets/svgs/stripe-logo';
import Image from 'next/image';

interface FormData {
  name: string;
  email: string;
  phone_number: string;
  password: string;
  country: string;
}

const Signup = () => {
  const [activeStep, setActiveStep] = useState(1);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [canResend, setCanResend] = useState(true);
  const [showOtp, setShowOtp] = useState(false);
  const [timer, setTimer] = useState(60);
  const [otp, setOtp] = useState(["", "", "", ""]);
  const [sellerData, setSellerData] = useState<FormData | null>(null);
  const [sellerID, setSellerId] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>();

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      setTimer(60);
    };
  }, []);

  // Handle avatar file selection
  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        setServerError('Please select a valid image file');
        return;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setServerError('Image size should be less than 5MB');
        return;
      }

      setAvatarFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setAvatarPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
      setServerError(null);
    }
  };

  // Remove avatar
  const removeAvatar = () => {
    setAvatarFile(null);
    setAvatarPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
 const signupMutation = useMutation({
  mutationFn: async (data: FormData) => {
    console.log('Form data received:', data);
    
    // Validate required fields first
    if (!data.name || !data.email || !data.phone_number || !data.country || !data.password) {
      throw new Error('All required fields must be filled');
    }

    // Try sending as JSON first (most common server setup)
    try {
      const jsonPayload = {
        name: data.name,
        email: data.email,
        phone_number: data.phone_number,
        password: data.password,
        country: data.country
      };

      console.log('Sending JSON payload:', jsonPayload);

      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_SERVER_URI}/api/seller-registrations`,
        jsonPayload,
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
      return response.data;
    } catch (jsonError) {
      console.log('JSON request failed, trying FormData:', jsonError);

      // Fallback to FormData if JSON fails
      const formData = new FormData();
      formData.append('name', data.name);
      formData.append('email', data.email);
      formData.append('phone_number', data.phone_number);
      formData.append('password', data.password);
      formData.append('country', data.country);
      
      if (avatarFile) {
        formData.append('avatar', avatarFile);
      }

      console.log('FormData contents:');
      for (let pair of formData.entries()) {
        console.log(pair[0] + ': ' + pair[1]);
      }

      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_SERVER_URI}/api/seller-registrations`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      return response.data;
    }
  },
  onSuccess: (_, formData) => {
    setSellerData(formData);
    setShowOtp(true);
    setCanResend(false);
    setTimer(60);
    startResendTimer();
  },
  onError: (error: any) => {
    console.error('Signup error:', error);
    setServerError(error.response?.data?.message || error.message || "An error occurred during signup");
  }
});

  const verifyOtpMutation = useMutation({
    mutationFn: async (otpData: { userData: FormData; otp: string }) => {
      if (!otpData.userData) return;
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_SERVER_URI}/api/verify-seller`,
        {
          ...otpData.userData,
          otp: otpData.otp
        }
      );
      return response.data;
    },
    onSuccess: (data) => {
      console.log("OTP verification successful:", data);
      const sellerId = data?.seller?.id;
      if (sellerId) {
        setSellerId(sellerId);
        setActiveStep(2); 
        setShowOtp(false); 
      } else {
        setServerError("Invalid response from server. Please try again.");
      }
    },
    onError: (error: any) => {
      console.error("OTP verification error:", error);
      setServerError(error.response?.data?.message || "Invalid OTP. Please try again.");
    }
  });

  const resendOtpMutation = useMutation({
    mutationFn: async () => {
      if (!sellerData) throw new Error("No user data available");
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_SERVER_URI}/api/resend-otp`,
        { email: sellerData.email }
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
    
    if (!sellerData) {
      setServerError("User data not found. Please try signing up again.");
      return;
    }

    setServerError(null);
    verifyOtpMutation.mutate({ userData: sellerData, otp: otpString });
  };

  const connectStripe = async () => {
    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_SERVER_URI}/api/create-stripe-link`,
        { sellerId: sellerID }
      );

      if (response.data.url) {
        window.location.href = response.data.url;
      }
    } catch (error) {
      console.error("Stripe Connection Error:", error);
    }
  };

  return (
    <div className='w-full flex flex-col items-center pt-10 min-h-screen'>
      {/* Stepper */}
      <div className='relative flex items-start justify-between w-full max-w-md mx-auto mb-8'>
        {/* Progress line */}
        <div className='absolute top-5 left-0 w-full h-0.5 bg-gray-300 -z-10' />
        <div className={`absolute top-5 left-0 h-0.5 bg-blue-600 -z-10 transition-all duration-300 ${
          activeStep === 1 ? 'w-0' : activeStep === 2 ? 'w-1/2' : 'w-full'
        }`} />
        
        {[1, 2, 3].map((step) => (
          <div key={step} className='flex flex-col items-center relative z-10'>
            <div className={`w-10 h-10 flex items-center justify-center rounded-full text-white font-bold transition-colors ${
              step <= activeStep ? "bg-blue-600" : "bg-gray-300"
            }`}>
              {step}
            </div>
            <span className='mt-2 text-xs text-center text-gray-600 max-w-20'>
              {step === 1 ? "Create Account" : step === 2 ? "Setup Shop" : "Connect Bank"}
            </span>
          </div>
        ))}
      </div>

      {/* Step Content */}
      <div className='md:w-[480px] p-8 bg-white shadow rounded-lg'>
        {activeStep === 1 && (
          <>
            {/* Display server error if exists */}
            {serverError && (
              <div className='mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded'>
                {serverError}
              </div>
            )}

            {!showOtp ? (
              <form onSubmit={handleSubmit(onSubmit)}>
                <h3 className='text-3xl font-semibold text-center mb-4'>
                  Create Account
                </h3>
                
                {/* Avatar Upload Section */}
                <div className='flex flex-col items-center mb-6'>
                  <div className='relative'>
                    {avatarPreview ? (
                      <div className='relative'>
                        <Image
                          src={avatarPreview}
                          alt="Avatar Preview"
                          width={100}
                          height={100}
                          className='w-24 h-24 rounded-full object-cover border-4 border-gray-200'
                        />
                        <button
                          type="button"
                          onClick={removeAvatar}
                          className='absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600'
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div 
                        onClick={() => fileInputRef.current?.click()}
                        className='w-24 h-24 border-2 border-dashed border-gray-300 rounded-full flex items-center justify-center cursor-pointer hover:border-blue-400 transition-colors'
                      >
                        <Upload size={24} className='text-gray-400' />
                      </div>
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                  <p className='text-sm text-gray-500 mt-2 text-center'>
                    Profile Picture (Optional)
                    <br />
                    <span className='text-xs'>Max 5MB, JPG/PNG</span>
                  </p>
                </div>
                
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
                
                <label className='block text-gray-700 mb-1'>Country</label>
                <select
                  className='w-full p-3 border border-gray-300 outline-none rounded mb-1 bg-white focus:bg-blue-100 transition-colors'
                  {...register("country", { required: "Country is required" })}
                >
                  <option value="">Select your country</option>
                  {countries.map((country) => (
                    <option key={country.code} value={country.code}>
                      {country.name}
                    </option>
                  ))}
                </select>
                {errors.country && (
                  <p className='text-red-500 text-sm mb-3'>
                    {errors.country.message}
                  </p>
                )}

                <label className='block text-gray-700 mb-1'>Phone Number</label>
                <input 
                  type="tel"
                  placeholder='880178583****'
                  className='w-full p-3 border border-gray-300 outline-none rounded mb-1 bg-white focus:bg-blue-100 transition-colors'
                  {...register("phone_number", {
                    required: "Phone Number is required",
                    pattern: {
                      value: /^\+?[1-9]\d{1,14}$/,
                      message: "Invalid phone number format"
                    },
                    minLength: {
                      value: 10,
                      message: "Phone number must be at least 10 digits"
                    },
                    maxLength: {
                      value: 15,
                      message: "Phone number cannot exceed 15 digits"
                    }
                  })}
                />
                {errors.phone_number && (
                  <p className='text-red-500 text-sm mb-3'>
                    {errors.phone_number.message}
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
                    {passwordVisible ? <Eye size={20} /> : <EyeOff size={20} />}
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
                
                <p className='pt-3 text-center'>
                  Already have an account?{" "}
                  <Link href="/login" className='text-blue-500'>
                    Login
                  </Link>
                </p>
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
          </>
        )}
        
        {activeStep === 2 && (
          <CreateShop sellerId={sellerID} setActiveStep={setActiveStep} />
        )}
        
        {activeStep === 3 && (
          <div className="text-center">
            <h3 className='text-3xl font-semibold mb-4'>Withdraw method</h3>
            <br />
            <button className='w-full m-auto flex items-center justify-center gap-3 text-lg bg-[#334155] text-white py-2 rounded-lg'
            onClick={connectStripe}>
              Connect Stripe <StripeLogo />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Signup;