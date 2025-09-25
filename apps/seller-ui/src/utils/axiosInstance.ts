import axios, { AxiosError, AxiosResponse } from "axios";

// Define types for better error handling
interface ErrorResponse {
  message?: string;
  error?: string;
  details?: any;
}

interface ApiError extends Error {
  response?: {
    status: number;
    data?: ErrorResponse;
  };
  request?: any;
}

const axiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_SERVER_URI || 'http://localhost:8080',
  withCredentials: true,
  timeout: 30000, // 30 second timeout
  headers: {
    'Content-Type': 'application/json',
  },
});

let isRefreshing = false;
let refreshSubscribers: (() => void)[] = [];

// Handle logout and prevent infinite loops
const handleLogout = () => {
  if (typeof window !== 'undefined' && window.location.pathname !== "/login") {
    // Clear any stored tokens/data
    document.cookie.split(";").forEach((c) => {
      document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/");
    });
    window.location.href = "/login";
  }
};

// Handle adding a new access token to queued requests
const subscribeTokenRefresh = (callback: () => void) => {
  refreshSubscribers.push(callback);
};

const onRefreshSuccess = () => {
  refreshSubscribers.forEach((callback) => callback());
  refreshSubscribers = [];
};

// Enhanced request interceptor with better logging
axiosInstance.interceptors.request.use(
  (config) => {
    // Enhanced debugging
    if (process.env.NODE_ENV === 'development') {
      console.group('🚀 Axios Request');
      console.log('URL:', config.url);
      console.log('Method:', config.method?.toUpperCase());
      console.log('Data:', config.data);
      console.log('Headers:', config.headers);
      console.log('With Credentials:', config.withCredentials);
      console.groupEnd();
    }
    
    return config;
  },
  (error) => {
    console.error('❌ Request Error:', error);
    return Promise.reject(error);
  }
);

// Enhanced response interceptor with better error handling
axiosInstance.interceptors.response.use(
  (response: AxiosResponse) => {
    if (process.env.NODE_ENV === 'development') {
      console.group('✅ Axios Response');
      console.log('Status:', response.status);
      console.log('Data:', response.data);
      console.groupEnd();
    }
    return response;
  },
  async (error: AxiosError<ErrorResponse>) => {
    const originalRequest = error.config;

    // Enhanced error logging
    if (process.env.NODE_ENV === 'development') {
      console.group('❌ Axios Error');
      console.log('Status:', error.response?.status);
      console.log('Message:', error.message);
      console.log('URL:', originalRequest?.url);
      console.log('Data:', error.response?.data);
      console.log('Headers:', error.response?.headers);
      console.groupEnd();
    }

    // Handle 401 (Unauthorized) errors with token refresh
    if (
      error.response?.status === 401 && 
      originalRequest &&
      !(originalRequest as any)._retry &&
      typeof window !== 'undefined' &&
      window.location.pathname !== '/login' &&
      !originalRequest.url?.includes('/refresh-token')
    ) {
      if (isRefreshing) {
        return new Promise((resolve) => {
          subscribeTokenRefresh(() => resolve(axiosInstance(originalRequest)));
        });
      }

      (originalRequest as any)._retry = true;
      isRefreshing = true;

      try {
        await axios.post(
          `${process.env.NEXT_PUBLIC_SERVER_URI || 'http://localhost:8080'}/auth/api/refresh-token`,
          {},
          { withCredentials: true }
        );

        isRefreshing = false;
        onRefreshSuccess();

        return axiosInstance(originalRequest);
      } catch (refreshError) {
        isRefreshing = false;
        refreshSubscribers = [];
        console.error('Token refresh failed:', refreshError);
        handleLogout();
        return Promise.reject(refreshError);
      }
    }

    // Handle 500 errors with more specific error information
    if (error.response?.status === 500) {
      const errorData = error.response.data;
      const serverError = new Error(
        `Server Error (500): ${errorData?.message || errorData?.error || 'Internal server error occurred'}`
      ) as ApiError;
      serverError.response = {
        status: 500,
        data: errorData
      };
      return Promise.reject(serverError);
    }

    return Promise.reject(error);
  }
);

// Create a safe request wrapper that handles common errors
export const safeRequest = async <T = any>(
  requestFn: () => Promise<AxiosResponse<T>>
): Promise<{ data?: T; error?: string; success: boolean }> => {
  try {
    const response = await requestFn();
    return { data: response.data, success: true };
  } catch (error: unknown) {
    console.error('Request failed:', error);
    
    let errorMessage = 'An unexpected error occurred';
    
    const apiError = error as ApiError;
    
    if (apiError.response) {
      // Server responded with error status
      const status = apiError.response.status;
      const errorData = apiError.response.data;
      const serverMessage = errorData?.message || errorData?.error;
      
      switch (status) {
        case 400:
          errorMessage = serverMessage || 'Bad request - please check your input';
          break;
        case 401:
          errorMessage = 'Unauthorized - please log in again';
          break;
        case 403:
          errorMessage = 'Forbidden - you don\'t have permission to perform this action';
          break;
        case 404:
          errorMessage = 'Resource not found';
          break;
        case 422:
          errorMessage = serverMessage || 'Validation error - please check your input';
          break;
        case 500:
          errorMessage = serverMessage || 'Server error - please try again later';
          break;
        default:
          errorMessage = serverMessage || `Request failed with status ${status}`;
      }
    } else if (apiError.request) {
      // Request was made but no response received
      errorMessage = 'Network error - please check your internet connection';
    } else {
      // Something else happened
      errorMessage = apiError.message || 'Request configuration error';
    }
    
    return { error: errorMessage, success: false };
  }
};

export default axiosInstance;