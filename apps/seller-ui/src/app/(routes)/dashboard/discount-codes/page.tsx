'use client'
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import DeleteDiscountCodeModal from "apps/seller-ui/src/shared/components/modals/delete.discount-codes";
import axiosInstance from "apps/seller-ui/src/utils/axiosInstance";
import { AxiosError } from "axios";
import { ChevronRight, Plus, Trash, X } from "lucide-react";
import Link from "next/link";
import Input from "packages/components/input";
import React, { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import toast from "react-hot-toast";

interface DiscountFormData {
  public_name: string;
  discountType: "percentage" | "flat";
  discountValue: string;
  discountCode: string;
}

interface DiscountCode {
  id: string;
  public_name: string;
  discountType: "percentage" | "flat";
  discountValue: string;
  discountCode: string;
}

const Page = () => {
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedDiscount, setSelectedDiscount] = useState<DiscountCode | null>(null);
  const queryClient = useQueryClient();

  const {
    data: discountCodes = [],
    isLoading,
    error: fetchError,
  } = useQuery({
    queryKey: ["shop-discounts"],
    queryFn: async () => {
      try {
        const res = await axiosInstance.get("/product/api/get-discount-codes");
        return res?.data?.discount_codes || [];
      } catch (error) {
        console.error("Error fetching discount codes:", error);
        throw error;
      }
    },
  });

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
    watch,
  } = useForm<DiscountFormData>({
    defaultValues: {
      public_name: "",
      discountType: "percentage",
      discountValue: "",
      discountCode: "",
    },
  });

  // Watch discount type to provide better validation
  const discountType = watch("discountType");

  const createDiscountCodeMutation = useMutation({
    mutationFn: async (data: DiscountFormData) => {
      console.log("Sending discount code data:", data);
      
      // Transform data to ensure proper types
      const payload = {
        ...data,
        discountValue: parseFloat(data.discountValue), // Ensure it's a number
      };
      
      const response = await axiosInstance.post("/product/api/create-discount-code", payload);
      return response.data;
    },
    onSuccess: (data) => {
      console.log("Discount code created successfully:", data);
      queryClient.invalidateQueries({ queryKey: ["shop-discounts"] });
      reset();
      setShowModal(false);
      toast.success("Discount code created successfully!");
    },
    onError: (error: AxiosError<{ message: string }>) => {
      console.error("Error creating discount code:", error);
      const errorMessage = error.response?.data?.message || "Failed to create discount code";
      toast.error(errorMessage);
    },
  });

  const deleteDiscountCodeMutation = useMutation({
    mutationFn: async (discountId: string) => {
      console.log("Deleting discount code:", discountId);
      const response = await axiosInstance.delete(
        `/product/api/delete-discount-code/${discountId}`
      );
      return response.data;
    },
    onSuccess: () => {
      console.log("Discount code deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["shop-discounts"] });
      setShowDeleteModal(false);
      toast.success("Discount code deleted successfully!");
    },
    onError: (error: AxiosError<{ message: string }>) => {
      console.error("Error deleting discount code:", error);
      const errorMessage = error.response?.data?.message || "Failed to delete discount code";
      toast.error(errorMessage);
    },
  });

  const handleDeleteClick = (discount: DiscountCode) => {
    setSelectedDiscount(discount);
    setShowDeleteModal(true);
  };

  const onSubmit = (data: DiscountFormData) => {
    console.log("Form submitted with data:", data);
    
    if (discountCodes.length >= 8) {
      toast.error("You can create up to 8 discount codes");
      return;
    }

    // Additional validation
    const discountValue = parseFloat(data.discountValue);
    if (isNaN(discountValue) || discountValue <= 0) {
      toast.error("Please enter a valid discount value");
      return;
    }

    if (data.discountType === "percentage" && discountValue > 100) {
      toast.error("Percentage discount cannot exceed 100%");
      return;
    }

    createDiscountCodeMutation.mutate(data);
  };

  // Show loading error if fetch fails
  if (fetchError) {
    console.error("Fetch error:", fetchError);
  }

  return (
    <div className="w-full min-h-screen p-8">
      <div className="flex justify-between items-center mb-1">
        <h2 className="text-2xl text-white font-semibold">Discount Codes</h2>
        <button 
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
          onClick={() => setShowModal(true)}
        >
          <Plus size={18} />
          Create Discount
        </button>
      </div>
      
      {/* Breadcrumbs */}
      <div className="flex items-center text-white">
        <Link href="/dashboard" className="text-[#80Deea] cursor-pointer">
          Dashboard
        </Link>
        <ChevronRight size={20} className="opacity-[.8]" />
        <span>Discount Codes</span>
      </div>

      {/* Discount Code Section */}
      <div className="mt-8 bg-gray-900 p-6 rounded-lg shadow-lg">
        <h3 className="text-lg font-semibold text-white mb-4">
          Your Discount Codes ({discountCodes.length}/8)
        </h3>
        
        {fetchError && (
          <div className="bg-red-900/20 border border-red-500 text-red-400 p-3 rounded mb-4">
            Failed to load discount codes. Please try refreshing the page.
          </div>
        )}
        
        {isLoading ? (
          <p className="text-gray-400 text-center">Loading discounts...</p>
        ) : (
          <table className="w-full text-white">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="p-3 text-left">Title</th>
                <th className="p-3 text-left">Type</th>
                <th className="p-3 text-left">Value</th>
                <th className="p-3 text-left">Code</th>
                <th className="p-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {discountCodes?.map((discount: DiscountCode) => (
                <tr
                  key={discount?.id}
                  className="border-b border-gray-800 hover:bg-gray-800 transition"
                >
                  <td className="p-3">{discount?.public_name}</td>
                  <td className="p-3 capitalize">
                    {discount.discountType === "percentage"
                      ? "Percentage (%)"
                      : "Flat ($)"}
                  </td>
                  <td className="p-3">
                    {discount.discountType === "percentage"
                      ? `${discount.discountValue}%`
                      : `$${discount.discountValue}`}
                  </td>
                  <td className="p-3 font-mono bg-gray-800 px-2 py-1 rounded text-sm">
                    {discount.discountCode}
                  </td>
                  <td className="p-3">
                    <button
                      onClick={() => handleDeleteClick(discount)}
                      className="text-red-400 hover:text-red-300 transition"
                      disabled={deleteDiscountCodeMutation.isPending}
                    >
                      <Trash size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        
        {!isLoading && discountCodes?.length === 0 && !fetchError && (
          <p className="text-gray-400 w-full pt-4 block text-center">
            No Discount Codes Available!
          </p>
        )}
      </div>

      {/* Create Modal */}
      {showModal && (
        <div className="fixed top-0 left-0 w-full h-full bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gray-800 p-6 rounded-lg w-[450px] shadow-lg max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-gray-700 pb-3">
              <h3 className="text-xl text-white">Create Discount Code</h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-white"
                disabled={createDiscountCodeMutation.isPending}
              >
                <X size={22} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit(onSubmit)} className="mt-4">
              {/* Title */}
              <div className="mb-4">
                <Input
                  label="Title (Public Name)"
                  {...register("public_name", { 
                    required: "Title is required",
                    minLength: { value: 2, message: "Title must be at least 2 characters" }
                  })}
                />
                {errors.public_name && (
                  <p className="text-red-500 text-xs mt-1">
                    {errors.public_name.message}
                  </p>
                )}
              </div>

              {/* Discount Type */}
              <div className="mb-4">
                <label className="block font-semibold text-gray-300 mb-1">
                  Discount Type
                </label>
                <Controller
                  control={control}
                  name="discountType"
                  render={({ field }) => (
                    <select
                      {...field}
                      className="w-full border outline-none border-gray-700 bg-gray-700 text-white p-2 rounded"
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="flat">Flat Amount ($)</option>
                    </select>
                  )}
                />
              </div>

              {/* Discount Value */}
              <div className="mb-4">
                <Input
                  label={`Discount Value ${discountType === "percentage" ? "(%)" : "($)"}`}
                  type="number"
                  min={discountType === "percentage" ? "1" : "0.01"}
                  max={discountType === "percentage" ? "100" : undefined}
                  step={discountType === "percentage" ? "1" : "0.01"}
                  {...register("discountValue", {
                    required: "Discount value is required",
                    min: { value: discountType === "percentage" ? 1 : 0.01, message: "Value must be greater than 0" },
                    max: discountType === "percentage" ? { value: 100, message: "Percentage cannot exceed 100%" } : undefined,
                  })}
                />
                {errors.discountValue && (
                  <p className="text-red-500 text-xs mt-1">
                    {errors.discountValue.message}
                  </p>
                )}
              </div>

              {/* Discount Code */}
              <div className="mb-4">
                <Input
                  label="Discount Code"
                  {...register("discountCode", {
                    required: "Discount code is required",
                    minLength: { value: 3, message: "Code must be at least 3 characters" },
                    pattern: { 
                      value: /^[A-Z0-9_-]+$/i, 
                      message: "Code can only contain letters, numbers, hyphens, and underscores" 
                    }
                  })}
                  placeholder="e.g., SAVE20, WELCOME10"
                />
                {errors.discountCode && (
                  <p className="text-red-500 text-xs mt-1">
                    {errors.discountCode.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={createDiscountCodeMutation.isPending}
                className="mt-4 w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed text-white py-2 rounded-md font-semibold flex items-center justify-center gap-2"
              >
                <Plus size={18} />
                {createDiscountCodeMutation?.isPending ? "Creating..." : "Create Discount Code"}
              </button>

              {createDiscountCodeMutation.isError && (
                <p className="text-red-500 text-sm mt-2">
                  {(createDiscountCodeMutation.error as AxiosError<{ message: string }>)?.response?.data?.message || "Something went wrong"}
                </p>
              )}
            </form>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {showDeleteModal && selectedDiscount && (
        <DeleteDiscountCodeModal
          discount={selectedDiscount}
          onClose={() => setShowDeleteModal(false)}
          onConfirm={() => {
            if (selectedDiscount?.id) {
              deleteDiscountCodeMutation.mutate(selectedDiscount.id);
            }
          }}
        />
      )}
    </div>
  );
};

export default Page;