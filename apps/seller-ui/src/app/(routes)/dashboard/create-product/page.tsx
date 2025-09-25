'use client';

import { Controller, useForm } from 'react-hook-form';
import { ChevronRight, Wand, X } from 'lucide-react';
import React, { useMemo, useState, useEffect } from 'react';
import ImagePlaceHolder from 'apps/seller-ui/src/shared/components/image-placeholder';
import Input from 'packages/components/input';
import ColorSelector from 'packages/components/color-selector';
import CustomSpecifications from 'packages/components/custom-specifications';
import CustomProperties from 'packages/components/custom-properties';
import { useQuery } from '@tanstack/react-query';
import axiosInstance from 'apps/seller-ui/src/utils/axiosInstance';
import RichTextEditor from 'packages/components/rich-text-editor';
import SizeSelector from 'packages/components/size-selector';
import Image from 'next/image';
import { enhancements } from 'apps/seller-ui/src/utils/AI.enhancements';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';

interface UploadedImage {
  fileId: string;
  file_url: string;
}

interface Color {
  id?: string;
  name: string;
  value: string;
}

interface Size {
  id?: string;
  name: string;
  value: string;
}

interface Specification {
  id?: string;
  key: string;
  value: string;
}

interface Property {
  id?: string;
  key: string;
  value: string;
}

interface FormData {
  title: string;
  short_description: string;
  detailed_description: string;
  tags: string;
  warranty: string;
  slug: string;
  brand?: string;
  category: string;
  subCategory: string;
  regular_price: number;
  sale_price: number;
  stock: number;
  cash_on_delivery: string;
  video_url?: string;
  images?: (UploadedImage | null)[];
  colors?: Color[];
  sizes?: Size[];
  specifications?: Specification[];
  properties?: Property[];
  discountCodes?: string[];
}

const Page = () => {
  const {
    register,
    control,
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
    getValues,
  } = useForm<FormData>({
    defaultValues: {
      cash_on_delivery: 'yes',
      colors: [],
      sizes: [],
      specifications: [],
      properties: [],
      discountCodes: [],
      brand: '',
      video_url: '',
    }
  });

  const [openImageModal, setOpenImageModal] = useState(false);
  const [isChanged, setIsChanged] = useState(false);
  const [selectedImage, setSelectedImage] = useState('');
  const [originalImage, setOriginalImage] = useState('');
  const [activeEffect, setActiveEffect] = useState<string | null>(null);
  const [pictureUplaodingLoader, setPictureUplaodingLoader] = useState(false);
  const [images, setImages] = useState<(UploadedImage | null)[]>([null]);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [transformationError, setTransformationError] = useState<string | null>(null);
  const router = useRouter();

  // Fetch categories
  const { data, isLoading } = useQuery({
  queryKey: ["categories"],
  queryFn: async () => {
    const res = await axiosInstance.get("/product/api/get-categories");
    return res.data;
  },
  staleTime: 1000 * 60 * 5,
  retry: 2,
});

  // Fetch discount codes
  const { data: discountCodes = [], isLoading: discountLoading } = useQuery({
    queryKey: ["shop-discounts"],
    queryFn: async () => {
      const res = await axiosInstance.get("/product/api/get-discount-codes");
      return res?.data?.discount_codes || [];
    },
  });

  const categories = data?.categories || [];
  const subCategoriesData = data?.subCategories || {};
  const selectedCategory = watch("category");
  const regularPrice = watch("regular_price");

  const subcategories = useMemo(() => {
    return selectedCategory ? subCategoriesData[selectedCategory] || [] : [];
  }, [selectedCategory, subCategoriesData]);

  const convertFileToBase64 = (file: File) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = (error) => reject(error);
    });
  };

  const handleImageChange = async (file: File | null, index: number) => {
    if (!file) return;
    
    setPictureUplaodingLoader(true);
    
    try {
      const fileName = await convertFileToBase64(file);
      const response = await axiosInstance.post(
        "/product/api/upload-product-image",
        { fileName }
      );
      
      if (!response.data?.fileId || !response.data?.file_url) {
        throw new Error('Invalid response from image upload');
      }
      
      const uploadedImage: UploadedImage = {
        fileId: response.data.fileId,
        file_url: response.data.file_url,
      };
      
      const updatedImages = [...images];
      updatedImages[index] = uploadedImage;

      if (index === images.length - 1 && updatedImages.length < 8) {
        updatedImages.push(null);
      }

      setImages(updatedImages);
      setValue("images", updatedImages as any);
      
    } catch (error: any) {
      console.error('Image upload error:', error);
      toast.error(`Failed to upload image: ${error.message || 'Please try again.'}`);
    } finally {
      setPictureUplaodingLoader(false);
    }
  };

  const handleRemoveImage = async (index: number) => {
    try {
      const updatedImages = [...images];
      const imageToDelete = updatedImages[index];

      if (imageToDelete && typeof imageToDelete === "object") {
        await axiosInstance.delete("/product/api/delete-product-image", {
          data: { fileId: imageToDelete.fileId! },
        });
      }

      updatedImages.splice(index, 1);

      if (!updatedImages.includes(null) && updatedImages.length < 8) {
        updatedImages.push(null);
      }

      setImages(updatedImages);
      setValue("images", updatedImages as any);
    } catch (error) {
      toast.error('Failed to delete image. Please try again.');
    }
  };

  const applyTransformation = async (transformation: string) => {
    if (!selectedImage || processing) return;

    setProcessing(true);
    setActiveEffect(transformation);
    setTransformationError(null);

    try {
      let baseUrl = selectedImage;
      
      if (baseUrl.includes('?tr=')) {
        baseUrl = baseUrl.split('?tr=')[0];
      }
      
      if (baseUrl.includes('/tr:')) {
        const parts = baseUrl.split('/tr:');
        if (parts.length > 1) {
          const pathParts = parts[0].split('/');
          const imageParts = parts[1].split('/');
          const imageName = imageParts[imageParts.length - 1];
          baseUrl = pathParts.join('/') + '/' + imageName;
        }
      }

      const transformedUrl = `${baseUrl}?tr=${transformation}`;
      
      // Simple image load test
      await new Promise((resolve, reject) => {
        const img = new window.Image();
        const timeout = setTimeout(() => reject(new Error('Timeout')), 15000);
        img.onload = () => { clearTimeout(timeout); resolve(transformedUrl); };
        img.onerror = () => { clearTimeout(timeout); reject(new Error('Load failed')); };
        img.src = transformedUrl;
      });

      setSelectedImage(transformedUrl);
      
    } catch (error) {
      setTransformationError('Failed to apply enhancement. Please try again.');
    } finally {
      setProcessing(false);
      setActiveEffect(null);
    }
  };

  const resetToOriginal = () => {
    if (originalImage) {
      setSelectedImage(originalImage);
      setActiveEffect(null);
      setTransformationError(null);
    }
  };

  const handleOpenImageModal = (imageUrl: string) => {
    setSelectedImage(imageUrl);
    setOriginalImage(imageUrl);
    setOpenImageModal(true);
    setTransformationError(null);
  };

  const handleCloseImageModal = () => {
    setOpenImageModal(false);
    setProcessing(false);
    setActiveEffect(null);
    setTransformationError(null);
  };

  useEffect(() => {
    const subscription = watch(() => setIsChanged(true));
    return () => subscription.unsubscribe();
  }, [watch]);

 const onSubmit = async (data: FormData) => {
  try {
    setLoading(true);
    
    const validImages = images.filter(img => img !== null && img?.fileId && img?.file_url);
    
    if (validImages.length === 0) {
      toast.error('At least one product image is required');
      return;
    }

    const formValues = getValues();
    
    // Enhanced form data preparation with proper field mapping
    const formData = {
      title: data.title?.trim() || '',
      short_description: data.short_description?.trim() || '',
      detailed_description: data.detailed_description || '',
      tags: data.tags?.trim() || '',
      warranty: data.warranty?.trim() || '',
      slug: data.slug?.trim() || '',
      brand: data.brand?.trim() || '',
      category: data.category || '',
      subCategory: data.subCategory || '',
      regular_price: Number(data.regular_price) || 0,
      sale_price: Number(data.sale_price) || 0,
      stock: Number(data.stock) || 0,
      // Convert to string format expected by backend
      cash_on_delivery: data.cash_on_delivery === 'yes' ? 'yes' : 'no',
      video_url: data.video_url?.trim() || '',
      images: validImages,
      colors: Array.isArray(formValues.colors) ? formValues.colors : [],
      sizes: Array.isArray(formValues.sizes) ? formValues.sizes : [],
      specifications: Array.isArray(formValues.specifications) ? formValues.specifications : [],
      properties: Array.isArray(formValues.properties) ? formValues.properties : [],
      discountCodes: Array.isArray(formValues.discountCodes) ? formValues.discountCodes : []
    };
    
    // Enhanced validation with detailed error messages
    const validationErrors: string[] = [];
    
    if (!formData.title) validationErrors.push('Product title is required');
    if (!formData.short_description) validationErrors.push('Short description is required');
    if (!formData.detailed_description) validationErrors.push('Detailed description is required');
    if (!formData.category) validationErrors.push('Category is required');
    if (!formData.subCategory) validationErrors.push('Subcategory is required');
    if (!formData.warranty) validationErrors.push('Warranty is required');
    if (!formData.tags) validationErrors.push('Tags are required');
    if (!formData.slug) validationErrors.push('Slug is required');
    
    if (formData.regular_price <= 0) validationErrors.push('Regular price must be greater than 0');
    if (formData.sale_price <= 0) validationErrors.push('Sale price must be greater than 0');
    if (formData.stock <= 0) validationErrors.push('Stock must be greater than 0');
    if (formData.sale_price >= formData.regular_price) validationErrors.push('Sale price must be less than regular price');
    
    // Validate short description word count
    const shortDescWords = formData.short_description.trim().split(/\s+/).length;
    if (shortDescWords > 150) {
      validationErrors.push(`Short description exceeds 150 words (current: ${shortDescWords})`);
    }
    
    // Validate detailed description word count
    const detailedDescWords = formData.detailed_description.trim().split(/\s+/).filter(w => w).length;
    if (detailedDescWords < 100) {
      validationErrors.push(`Detailed description must have at least 100 words (current: ${detailedDescWords})`);
    }
    
    // Validate slug format
    const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
    if (!slugPattern.test(formData.slug)) {
      validationErrors.push('Slug must contain only lowercase letters, numbers, and hyphens');
    }
    
    // Validate video URL format if provided
    if (formData.video_url) {
      const videoUrlPattern = /^https:\/\/(www\.)?youtube\.com\/embed\/[a-zA-Z0-9_-]+$/;
      if (!videoUrlPattern.test(formData.video_url)) {
        validationErrors.push('Video URL must be a valid YouTube embed URL');
      }
    }
    
    if (validationErrors.length > 0) {
      toast.error(validationErrors[0]);
      return;
    }
    
    console.log('Submitting form data:', formData);
    
    // For creating a product, the call should be:
const response = await axiosInstance.post("/product/api/create-product", formData);
    
    if (response.data && response.data.success) {
      toast.success('Product created successfully!');
      router.push("/dashboard/all-products");
    } else {
      throw new Error(response.data?.message || 'Failed to create product');
    }
    
  } catch (error: any) {
    console.error('Error creating product:', error);
    
    if (error.response) {
      const status = error.response.status;
      const errorData = error.response.data;
      
      let errorMessage = 'Failed to create product';
      
      // Handle different error response formats
      if (typeof errorData === 'string') {
        errorMessage = errorData;
      } else if (errorData?.message) {
        errorMessage = errorData.message;
      } else if (errorData?.error) {
        errorMessage = errorData.error;
      }
      
      // Handle specific status codes
      switch (status) {
        case 400:
          toast.error(`Validation Error: ${errorMessage}`);
          break;
        case 401:
          toast.error('Authentication required. Please login again.');
          router.push('/login');
          break;
        case 403:
          toast.error('Access denied. You need proper permissions.');
          break;
        case 409:
          toast.error('Conflict: Product with this slug already exists');
          break;
        case 500:
          toast.error('Server error. Please try again later.');
          break;
        default:
          toast.error(`Error ${status}: ${errorMessage}`);
      }
      
    } else if (error.message) {
      toast.error(error.message);
    } else {
      toast.error('Network error. Please check your connection and try again.');
    }
    
  } finally {
    setLoading(false);
  }
};
  const handleSaveDraft = async () => {
    try {
      const currentData = watch();
      const validImages = images.filter(img => img !== null && img?.fileId && img?.file_url);
      
      const draftData = {
        ...currentData,
        images: validImages,
        colors: currentData.colors || [],
        sizes: currentData.sizes || [],
        specifications: currentData.specifications || [],
        properties: currentData.properties || [],
        discountCodes: currentData.discountCodes || [],
        isDraft: true
      };
      
      // Store in memory for now (replace with API call when ready)
      console.log('Draft saved:', draftData);
      toast.success('Draft saved successfully!');
      setIsChanged(false);
      
    } catch (error: any) {
      console.error('Draft save error:', error);
      toast.error('Failed to save draft');
    }
  };
  return (
    <form
      className="w-full mx-auto p-8 shadow-md rounded-lg text-white"
      onSubmit={handleSubmit(onSubmit)}
    >
      {/* Header */}
      <h2 className="text-2xl py-2 font-semibold font-Poppins text-white">
        Create Product
      </h2>
      <div className="flex items-center">
        <span className="text-[#80Deea] cursor-pointer">Dashboard</span>
        <ChevronRight size={20} className="opacity-[.8]" />
        <span>Create Product</span>
      </div>

      {/* Content Layout */}
      <div className="py-4 w-full flex gap-6">
        {/* Left side - Images */}
        <div className="md:w-[35%]">
          {Array.isArray(images) && images.length > 0 && (
            <ImagePlaceHolder
              size="765 x 850"
              small={false}
              pictureUplaodingLoader={pictureUplaodingLoader}
              index={0}
              images={images}
              onImageChange={handleImageChange}
              setOpenImageModal={setOpenImageModal}
              setSelectedImage={handleOpenImageModal}
              onRemove={handleRemoveImage}
            />
          )}
          <div className="grid grid-cols-2 gap-3 mt-4">
            {images.slice(1).map((_, index) => (
              <ImagePlaceHolder
                key={index}
                pictureUplaodingLoader={pictureUplaodingLoader}
                setOpenImageModal={setOpenImageModal}
                size="765 x 850"
                small
                index={index + 1}
                images={images}
                onImageChange={handleImageChange}
                setSelectedImage={handleOpenImageModal}
                onRemove={handleRemoveImage}
              />
            ))}
          </div>
        </div>

        {/* Right side - Form */}
        <div className="md:w-[65%]">
          <div className="w-full flex gap-6">
            {/* Left Column */}
            <div className="w-2/4 space-y-4">
              {/* Product Title */}
              <div>
                <Input
                  label="Product Title *"
                  placeholder="Enter product title"
                  {...register("title", { required: "Title is required" })}
                />
                {errors.title && (
                  <p className="text-red-500 text-xs mt-1">{errors.title.message}</p>
                )}
              </div>

              {/* Short Description */}
              <div>
                <Input
                  type="textarea"
                  rows={4}
                  label="Short Description * (Max 150 words)"
                  placeholder="Enter brief description"
                  {...register("short_description", {
                    required: "Description is required",
                    validate: (value) => {
                      const wordCount = value?.trim().split(/\s+/).length || 0;
                      return wordCount <= 150 || `Max 150 words (Current: ${wordCount})`;
                    },
                  })}
                />
                {errors.short_description && (
                  <p className="text-red-500 text-xs mt-1">{errors.short_description.message}</p>
                )}
              </div>

              {/* Tags */}
              <div>
                <Input
                  label="Tags *"
                  placeholder="apple,flagship,premium"
                  {...register("tags", { required: "Tags are required" })}
                />
                {errors.tags && (
                  <p className="text-red-500 text-xs mt-1">{errors.tags.message}</p>
                )}
              </div>

              {/* Warranty */}
              <div>
                <Input
                  label="Warranty *"
                  placeholder="1 Year / No Warranty"
                  {...register("warranty", { required: "Warranty is required" })}
                />
                {errors.warranty && (
                  <p className="text-red-500 text-xs mt-1">{errors.warranty.message}</p>
                )}
              </div>

              {/* Slug */}
              <div>
                <Input
                  label="Slug *"
                  placeholder="product-slug"
                  {...register("slug", {
                    required: "Slug is required",
                    pattern: {
                      value: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
                      message: "Use only lowercase, numbers, and hyphens",
                    },
                  })}
                />
                {errors.slug && (
                  <p className="text-red-500 text-xs mt-1">{errors.slug.message}</p>
                )}
              </div>

              {/* Brand */}
              <div>
                <Input
                  label="Brand"
                  placeholder="Apple"
                  {...register("brand")}
                />
              </div>

              {/* Components */}
              <ColorSelector control={control} errors={errors} />
              <CustomSpecifications control={control} errors={errors} />
              <CustomProperties control={control} errors={errors} />

              {/* Cash on Delivery */}
              <div>
                <label className="block font-semibold text-gray-300 mb-1">
                  Cash On Delivery *
                </label>
                <select
                  {...register("cash_on_delivery", { required: "Required" })}
                  className="w-full border border-gray-700 bg-transparent p-2 rounded outline-none"
                >
                  <option value="yes" className="bg-black">Yes</option>
                  <option value="no" className="bg-black">No</option>
                </select>
                {errors.cash_on_delivery && (
                  <p className="text-red-500 text-xs mt-1">{errors.cash_on_delivery.message}</p>
                )}
              </div>
            </div>

            {/* Right Column */}
            <div className="w-2/4 space-y-4">
              {/* Category */}
              <div>
                <label className="block font-semibold text-gray-300 mb-1">Category *</label>
                {isLoading ? (
                  <p className="text-gray-400">Loading...</p>
                ) : (
                  <Controller
                    name="category"
                    control={control}
                    rules={{ required: "Category is required" }}
                    render={({ field }) => (
                      <select
                        {...field}
                        className="w-full border border-gray-700 bg-transparent p-2 rounded outline-none"
                      >
                        <option value="" className="bg-black">Select Category</option>
                        {categories?.map((category: string) => (
                          <option key={category} value={category} className="bg-black">
                            {category}
                          </option>
                        ))}
                      </select>
                    )}
                  />
                )}
                {errors.category && (
                  <p className="text-red-500 text-xs mt-1">{errors.category.message}</p>
                )}
              </div>

              {/* Subcategory */}
              <div>
                <label className="block font-semibold text-gray-300 mb-1">Subcategory *</label>
                <Controller
                  name="subCategory"
                  control={control}
                  rules={{ required: "Subcategory is required" }}
                  render={({ field }) => (
                    <select
                      {...field}
                      className="w-full border border-gray-700 bg-transparent p-2 rounded outline-none"
                    >
                      <option value="" className="bg-black">Select Subcategory</option>
                      {subcategories?.map((sub: string) => (
                        <option key={sub} value={sub} className="bg-black">{sub}</option>
                      ))}
                    </select>
                  )}
                />
                {errors.subCategory && (
                  <p className="text-red-500 text-xs mt-1">{errors.subCategory.message}</p>
                )}
              </div>

              {/* Detailed Description */}
              <div>
                <label className="block font-semibold text-gray-300 mb-1">
                  Detailed Description * (Min 100 words)
                </label>
                <Controller
                  name="detailed_description"
                  control={control}
                  rules={{
                    required: "Detailed description is required",
                    validate: (value) => {
                      const wordCount = value?.split(" ").filter(w => w).length || 0;
                      return wordCount >= 100 || "Minimum 100 words required";
                    },
                  }}
                  render={({ field }) => (
                    <RichTextEditor value={field.value} onChange={field.onChange} />
                  )}
                />
                {errors.detailed_description && (
                  <p className="text-red-500 text-xs mt-1">{errors.detailed_description.message}</p>
                )}
              </div>

              {/* Video URL */}
              <div>
                <Input
                  label="Video URL"
                  placeholder="https://www.youtube.com/embed/xyz123"
                  {...register("video_url", {
                    pattern: {
                      value: /https:\/\/(www\.)?youtube\.com\/embed\/[a-zA-Z0-9_-]+$/,
                      message: "Invalid YouTube embed URL format",
                    },
                  })}
                />
                {errors.video_url && (
                  <p className="text-red-500 text-xs mt-1">{errors.video_url.message}</p>
                )}
              </div>

              {/* Prices and Stock */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Input
                    label="Regular Price *"
                    placeholder="100"
                    type="number"
                    {...register("regular_price", {
                      required: "Required",
                      valueAsNumber: true,
                      min: { value: 1, message: "Min 1" },
                    })}
                  />
                  {errors.regular_price && (
                    <p className="text-red-500 text-xs mt-1">{errors.regular_price.message}</p>
                  )}
                </div>

                <div>
                  <Input
                    label="Sale Price *"
                    placeholder="80"
                    type="number"
                    {...register("sale_price", {
                      required: "Required",
                      valueAsNumber: true,
                      min: { value: 1, message: "Min 1" },
                      validate: (value) => {
                        if (regularPrice && value >= regularPrice) {
                          return "Must be less than regular price";
                        }
                        return true;
                      },
                    })}
                  />
                  {errors.sale_price && (
                    <p className="text-red-500 text-xs mt-1">{errors.sale_price.message}</p>
                  )}
                </div>
              </div>

              <div>
                <Input
                  label="Stock *"
                  placeholder="50"
                  type="number"
                  {...register("stock", {
                    required: "Required",
                    valueAsNumber: true,
                    min: { value: 1, message: "Min 1" },
                    max: { value: 1000, message: "Max 1000" },
                  })}
                />
                {errors.stock && (
                  <p className="text-red-500 text-xs mt-1">{errors.stock.message}</p>
                )}
              </div>

              <SizeSelector control={control} errors={errors} />

              {/* Discount Codes */}
              <div>
                <label className="block font-semibold text-gray-300 mb-1">
                  Discount Codes (optional)
                </label>
                {discountLoading ? (
                  <p className="text-gray-400">Loading...</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {discountCodes?.map((code: any) => (
                      <button
                        key={code.id}
                        type="button"
                        className={`px-3 py-1 rounded text-sm transition-colors ${
                          watch("discountCodes")?.includes(code.id)
                            ? "bg-blue-600 text-white"
                            : "bg-gray-700 text-gray-300 hover:bg-gray-600"
                        }`}
                        onClick={() => {
                          const current = watch("discountCodes") || [];
                          const updated = current.includes(code.id)
                            ? current.filter((id: string) => id !== code.id)
                            : [...current, code.id];
                          setValue("discountCodes", updated);
                        }}
                      >
                        {code?.public_name} ({code.discountValue}
                        {code.discountType === "percentage" ? "%" : "$"})
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Image Enhancement Modal */}
          {openImageModal && (
            <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50">
              <div className="bg-gray-800 p-6 rounded-lg w-[500px] max-w-[90vw] max-h-[90vh] overflow-y-auto text-white">
                <div className="flex justify-between items-center mb-4 pb-3 border-b border-gray-700">
                  <h2 className="text-lg font-semibold">Enhance Image</h2>
                  <X
                    size={20}
                    className="cursor-pointer hover:text-gray-300"
                    onClick={handleCloseImageModal}
                  />
                </div>

                <div className="relative w-full h-[300px] mb-4 border border-gray-600 rounded overflow-hidden">
                  {processing && (
                    <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-10">
                      <div className="text-white text-sm flex items-center gap-2">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                        Processing...
                      </div>
                    </div>
                  )}
                  <Image
                    src={selectedImage}
                    alt="Product"
                    layout="fill"
                    objectFit="contain"
                  />
                </div>

                {transformationError && (
                  <div className="bg-red-900 border border-red-600 text-red-100 px-4 py-3 rounded mb-4 text-sm">
                    {transformationError}
                  </div>
                )}

                {selectedImage && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold">AI Enhancements</h3>
                    <div className="grid grid-cols-2 gap-3">
                      {enhancements?.map(({ label, effect }) => (
                        <button
                          key={effect}
                          className={`p-3 rounded flex items-center gap-2 text-sm transition-all ${
                            activeEffect === effect
                              ? "bg-blue-600 text-white"
                              : processing
                              ? "bg-gray-600 text-gray-400 cursor-not-allowed"
                              : "bg-gray-700 hover:bg-gray-600 text-white"
                          }`}
                          onClick={() => applyTransformation(effect)}
                          disabled={processing}
                        >
                          <Wand size={16} />
                          {label}
                        </button>
                      ))}
                    </div>

                    <div className="flex gap-3 pt-4 border-t border-gray-700">
                      <button
                        type="button"
                        className="flex-1 p-2 bg-gray-600 hover:bg-gray-500 text-white rounded text-sm"
                        onClick={resetToOriginal}
                        disabled={processing}
                      >
                        Reset
                      </button>
                      <button
                        type="button"
                        className="flex-1 p-2 bg-blue-600 hover:bg-blue-500 text-white rounded text-sm"
                        onClick={handleCloseImageModal}
                      >
                        Done
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-6 flex justify-end gap-3">
            {isChanged && (
              <button
                type="button"
                onClick={handleSaveDraft}
                className="px-4 py-2 bg-gray-700 text-white rounded hover:bg-gray-600"
              >
                Save Draft
              </button>
            )}
            <button
              type="submit"
              disabled={loading}
              className={`px-4 py-2 rounded transition-colors ${
                loading 
                  ? "bg-gray-600 text-gray-400 cursor-not-allowed" 
                  : "bg-blue-600 text-white hover:bg-blue-700"
              }`}
            >
              {loading ? "Creating..." : "Create Product"}

            </button>
          </div>
        </div>
      </div>
    </form>
  );
};

export default Page;