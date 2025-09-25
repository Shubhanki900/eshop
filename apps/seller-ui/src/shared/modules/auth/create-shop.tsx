import { useMutation } from '@tanstack/react-query';
import { shopCategories } from 'apps/seller-ui/src/utils/categories';
import axios from 'axios';
import React from 'react';
import { useForm } from 'react-hook-form';

interface CreateShopProps {
  sellerId: string;
  setActiveStep: (step: number) => void;
}

interface ShopFormData {
  name: string;
  bio: string;
  address: string;
  opening_hours: string;
  website?: string;
  category: string;
}

const CreateShop: React.FC<CreateShopProps> = ({ sellerId, setActiveStep }) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ShopFormData>();

  const shopCreateMutation = useMutation({
    mutationFn: async (data: ShopFormData & { sellerId: string }) => {
      // Add debugging to see what data is being sent
      console.log('Sending shop data:', data);
      
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_SERVER_URI}/api/create-shop`, // ← FIXED: Added /api prefix
        data,
        {
          headers: {
            'Content-Type': 'application/json',
          },
          withCredentials: true,
        }
      );
      return response.data;
    },
    onSuccess: (data) => {
      console.log('Shop created successfully:', data);
      reset(); // Reset form after successful creation
      setActiveStep(3);
    },
    onError: (error: any) => {
      console.error('Error creating shop:', error);
      
      // Enhanced error logging for debugging
      if (error.response) {
        console.error('Error response data:', error.response.data);
        console.error('Error response status:', error.response.status);
        console.error('Error response headers:', error.response.headers);
      } else if (error.request) {
        console.error('Error request:', error.request);
      } else {
        console.error('Error message:', error.message);
      }
    },
  });

  const onSubmit = async (data: ShopFormData) => {
    if (!sellerId) {
      console.error('No seller ID provided');
      return;
    }

    // Log the seller ID for debugging
    console.log('Using seller ID:', sellerId);
    
    const shopData = { ...data, sellerId };
    shopCreateMutation.mutate(shopData);
  };

  const countWords = (text: string): number => {
    if (!text || text.trim() === '') return 0;
    return text.trim().split(/\s+/).length;
  };

  return (
    <div className="max-w-md mx-auto p-6 bg-white rounded-lg shadow-md">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <h3 className="text-3xl font-semibold text-center mb-6 text-gray-800">
          Setup a new shop
        </h3>

        {/* Name Field */}
        <div>
          <label className="block text-gray-700 mb-1 font-medium">Name *</label>
          <input
            type="text"
            placeholder="Shop name"
            className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            {...register("name", {
              required: "Name is required",
              minLength: {
                value: 2,
                message: "Name must be at least 2 characters long",
              },
              maxLength: {
                value: 100,
                message: "Name cannot exceed 100 characters",
              },
            })}
          />
          {errors.name && (
            <p className="text-red-500 text-sm mt-1">{errors.name.message}</p>
          )}
        </div>

        {/* Bio Field */}
        <div>
          <label className="block text-gray-700 mb-1 font-medium">
            Bio (Max. 100 words) *
          </label>
          <textarea
            placeholder="Tell us about your shop..."
            rows={3}
            className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-vertical"
            {...register("bio", {
              required: "Bio is required",
              validate: (value) =>
                countWords(value) <= 100 || "Bio can't exceed 100 words",
            })}
          />
          {errors.bio && (
            <p className="text-red-500 text-sm mt-1">{errors.bio.message}</p>
          )}
        </div>

        {/* Address Field */}
        <div>
          <label className="block text-gray-700 mb-1 font-medium">Address *</label>
          <input
            type="text"
            placeholder="Shop location"
            className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            {...register("address", {
              required: "Address is required",
              minLength: {
                value: 5,
                message: "Address must be at least 5 characters long",
              },
            })}
          />
          {errors.address && (
            <p className="text-red-500 text-sm mt-1">{errors.address.message}</p>
          )}
        </div>

        {/* Opening Hours Field */}
        <div>
          <label className="block text-gray-700 mb-1 font-medium">
            Opening Hours *
          </label>
          <input
            type="text"
            placeholder="e.g. Mon-Fri 9AM-6PM"
            className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            {...register("opening_hours", {
              required: "Opening hours is required",
            })}
          />
          {errors.opening_hours && (
            <p className="text-red-500 text-sm mt-1">
              {errors.opening_hours.message}
            </p>
          )}
        </div>

        {/* Website Field */}
        <div>
          <label className="block text-gray-700 mb-1 font-medium">Website</label>
          <input
            type="url"
            placeholder="https://example.com"
            className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            {...register("website", {
              pattern: {
                value: /^(https?:\/\/)?([\w\d-]+\.)+\w{2,}(\/.*)?$/,
                message: "Enter a valid URL",
              },
            })}
          />
          {errors.website && (
            <p className="text-red-500 text-sm mt-1">{errors.website.message}</p>
          )}
        </div>

        {/* Category Field */}
        <div>
          <label className="block text-gray-700 mb-1 font-medium">Category *</label>
          <select
            className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            {...register("category", { required: "Category is required" })}
          >
            <option value="">Select a category</option>
            {shopCategories.map((category) => (
              <option key={category.value} value={category.value}>
                {category.label}
              </option>
            ))}
          </select>
          {errors.category && (
            <p className="text-red-500 text-sm mt-1">{errors.category.message}</p>
          )}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={shopCreateMutation.isPending}
          className="w-full bg-blue-600 text-white py-3 px-4 rounded-md mt-6 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors duration-200 font-medium"
        >
          {shopCreateMutation.isPending ? 'Creating...' : 'Create Shop'}
        </button>

        {/* Enhanced Error Display */}
        {shopCreateMutation.isError && (
          <div className="mt-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-md">
            <p className="text-sm font-medium">
              Failed to create shop. Please try again.
            </p>
            {process.env.NODE_ENV === 'development' && (
              <details className="mt-2">
                <summary className="cursor-pointer text-xs opacity-75">
                  Show error details (Development only)
                </summary>
                <pre className="mt-1 text-xs opacity-60 whitespace-pre-wrap">
                  Check browser console for full error details
                </pre>
              </details>
            )}
          </div>
        )}
      </form>
    </div>
  );
};

export default CreateShop;