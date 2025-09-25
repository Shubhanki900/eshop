'use client';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Plus, X } from 'lucide-react';
import { countries } from 'apps/user-ui/src/configs/countries';

// Define the form data type
interface AddressFormData {
  label: string;
  name: string;
  street: string;
  city: string;
  zip: string;
  country: string;
  isDefault: string;
}

const ShippingAddressSection = () => {
  const [showModal, setShowModal] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddressFormData>({
    defaultValues: {
      label: 'Home',
      name: '',
      street: '',
      city: '',
      zip: '',
      country: 'bd', // Changed to use value instead of country name
      isDefault: 'false',
    },
  });

  // Handle form submission with proper typing
  const onSubmit = (data: AddressFormData) => {
    console.log('Form data:', data);
    // Handle form submission logic here
    setShowModal(false);
    reset();
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold text-gray-800">Saved Address</h2>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1 text-sm text-blue-600 font-medium hover:underline"
        >
          <Plus className="w-4 h-4" /> Add New Address
        </button>
      </div>

      {/* Address List */}
      <div>
        {/* Address items will be rendered here */}
      </div>
      
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex justify-center items-center z-50">
          <div className="bg-white w-full max-w-md p-6 rounded-md shadow-md relative">
            {/* Close Button */}
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-3 right-3 text-gray-500 hover:text-gray-700"
            >
              <X className="w-5 h-5" />
            </button>
            
            {/* Modal Content */}
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Add New Address
            </h3>
            
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
              {/* Label */}
              <select {...register("label")} className="form-input">
                <option value="Home">Home</option>
                <option value="Work">Work</option>
                <option value="Other">Other</option>
              </select>
              
              {/* Name */}
              <input
                placeholder="Name"
                {...register("name", { required: "Name is required" })}
                className="form-input"
              />
              {errors.name && (
                <p className="text-red-500 text-xs">{errors.name.message}</p>
              )}
              
              {/* Street */}
              <div>
                <input
                  placeholder="Street Address"
                  {...register("street", { required: "Street is required" })}
                  className="form-input w-full"
                />
                {errors.street && (
                  <p className="text-red-500 text-xs">{errors.street.message}</p>
                )}
              </div>

              {/* City */}
              <div>
                <input
                  placeholder="City"
                  {...register("city", { required: "City is required" })}
                  className="form-input w-full"
                />
                {errors.city && (
                  <p className="text-red-500 text-xs">{errors.city.message}</p>
                )}
              </div>

              {/* Zip */}
              <div>
                <input
                  placeholder="ZIP Code"
                  {...register("zip", { required: "ZIP is required" })}
                  className="form-input w-full"
                />
                {errors.zip && (
                  <p className="text-red-500 text-xs">{errors.zip.message}</p>
                )}
              </div>
              
              {/* Country - FIXED */}
              <div>
                <select
                  {...register("country", { required: "Country is required" })}
                  className="form-input w-full"
                >
                  {countries.map((country) => (
                    <option key={country.value} value={country.value}>
                      {country.label}
                    </option>
                  ))}
                </select>
                {errors.country && (
                  <p className="text-red-500 text-xs">{errors.country.message}</p>
                )}
              </div>
              
              {/* Is Default */}
              <div>
                <select
                  {...register("isDefault")}
                  className="form-input w-full"
                >
                  <option value="true">Set as Default</option>
                  <option value="false">Not Default</option>
                </select>
              </div>
              
              {/* Submit */}
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-md w-full"
              >
                Save Address
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShippingAddressSection;