'use client';
import React, { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Heart, X, MapPin } from 'lucide-react';
import { useStore } from 'apps/user-ui/src/store';
import useUser from 'apps/user-ui/src/hooks/useUser';
import useLocationTracking from 'apps/user-ui/src/hooks/useLocatoinTracking';
import useDeviceTracking from 'apps/user-ui/src/hooks/useDeviceTracking';

const ProductDetailsCard = ({ data, setOpen }: any) => {
  const [activeImage, setActiveImage] = useState(0);
  const [isSelected, setIsSelected] = useState(data?.colors?.[0] || '');
  const [isSizeSelected, setIsSizeSelected] = useState(data?.sizes?.[0] || '');
  const [quantity, setQuantity] = useState(1);
  const addToCart = useStore((state: any) => state.addToCart);
  const cart = useStore((state: any) => state.cart);
  const isInCart = cart.some((item: any) => item.id === data.id);
  const addToWishlist = useStore((state: any) => state.addToWishlist);
  const removeFromWishlist = useStore((state: any) => state.removeFromWishlist);
  const wishlist = useStore((state: any) => state.wishlist);
  const isWishlisted = wishlist.some((item: any) => item.id === data.id);
  const user = useUser();
  const location = useLocationTracking();
  const deviceInfo = useDeviceTracking();

  const estimatedDelivery = new Date();
  estimatedDelivery.setDate(estimatedDelivery.getDate() + 7);
  const router = useRouter();

  // Helper function to get avatar URL
  const getAvatarUrl = () => {
    if (data?.shop?.avatar?.url) return data.shop.avatar.url;
    if (data?.shop?.images?.[0]?.url) return data.shop.images[0].url;
    if (data?.Shop?.avatar?.url) return data.Shop.avatar.url;
    if (data?.Shop?.images?.[0]?.url) return data.Shop.images[0].url;
    return "/default-avatar.png";
  };

  // Helper function to get shop/seller name
  const getSellerName = () => {
    return data?.shop?.name || data?.Shop?.name || data?.seller?.name || "Seller Name";
  };

  return (
    <div
      className="fixed flex items-center justify-center top-0 left-0 h-screen w-full bg-[#0000004d] z-50"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-[95%] md:w-[85%] lg:w-[75%] xl:w-[65%] max-w-6xl h-[90vh] overflow-hidden bg-white shadow-2xl rounded-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          className="absolute top-4 right-4 z-10 w-8 h-8 bg-white rounded-full shadow-md flex items-center justify-center hover:bg-gray-100 transition-colors"
          onClick={() => setOpen(false)}
        >
          <X size={20} className="text-gray-600" />
        </button>

        <div className="h-full overflow-y-auto">
          <div className="flex flex-col lg:flex-row h-full">
            {/* Left Side - Product Images */}
            <div className="w-full lg:w-[55%] p-6">
              {/* Main Product Image */}
              <div className="relative bg-gray-50 rounded-xl overflow-hidden mb-4">
                <Image
                  src={data?.images[activeImage]?.url || "/placeholder-product.jpg"}
                  alt=""
                  width={500}
                  height={500}
                  className="w-full h-[400px] object-contain"
                />
              </div>

              {/* Thumbnail Images */}
              <div className="flex gap-3 overflow-x-auto pb-2">
                {data?.images?.map((img: any, index: number) => (
                  <div
                    key={index}
                    onClick={() => setActiveImage(index)}
                    className={`cursor-pointer border-2 rounded-lg overflow-hidden flex-shrink-0 ${
                      activeImage === index
                        ? 'border-blue-500'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Image
                      src={img?.url || "/placeholder-product.jpg"}
                      alt={`Thumbnail ${index}`}
                      width={80}
                      height={80}
                      className="w-20 h-20 object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Right Side - Product Details */}
            <div className="w-full lg:w-[45%] p-6 bg-gray-50">
              {/* Seller Info Section */}
              <div className="bg-white rounded-xl p-4 mb-6 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <Image
                        src={getAvatarUrl()}
                        alt="Shop Logo"
                        width={50}
                        height={50}
                        className="rounded-full w-[50px] h-[50px] object-cover"
                      />
                      <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 rounded-full border-2 border-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg text-gray-800">{getSellerName()}</h3>
                      <div className="flex items-center gap-1 text-sm text-gray-600">
                        <MapPin size={14} />
                        <span>{data?.shop?.address || data?.Shop?.address || "Online Store"}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Ratings */}
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex text-yellow-400">
                    {[...Array(5)].map((_, i) => (
                      <span key={i}>★</span>
                    ))}
                  </div>
                  <span className="text-sm text-gray-600">
                    ({data?.shop?.ratings || data?.Shop?.ratings || 0} reviews)
                  </span>
                </div>

                {/* Chat with Seller Button */}
                <button
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors font-medium"
                  onClick={() => router.push(`/inbox?shopId=${data?.Shop?._id}`)}
                >
                  💬 Chat with Seller
                </button>
              </div>

              {/* Product Information */}
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <h2 className="text-2xl font-bold text-gray-800 mb-3">
                  {data?.title || data?.name}
                </h2>

                <p className="text-gray-600 mb-4 leading-relaxed">
                  {data?.short_description}
                </p>

                {/* Brand */}
                {data?.brand && (
                  <div className="mb-4">
                    <span className="font-semibold text-gray-700">Brand: </span>
                    <span className="text-gray-600">{data.brand}</span>
                  </div>
                )}

                {/* Color & Size Selection */}
                <div className="space-y-4 mb-6">
                  {/* Color Options */}
                  {data?.colors?.length > 0 && (
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2">Color:</h4>
                      <div className="flex gap-2">
                        {data.colors.map((color: string, index: number) => (
                          <button
                            key={index}
                            className={`w-10 h-10 cursor-pointer rounded-full border-4 transition-all ${
                              isSelected === color
                                ? 'border-gray-400 scale-110 shadow-lg'
                                : 'border-gray-200 hover:border-gray-300'
                            }`}
                            onClick={() => setIsSelected(color)}
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Size Options */}
                  {data?.sizes?.length > 0 && (
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2">Size:</h4>
                      <div className="flex gap-2">
                        {data.sizes.map((size: string, index: number) => (
                          <button
                            key={index}
                            className={`px-4 py-2 cursor-pointer rounded-lg border-2 font-medium transition-all ${
                              isSizeSelected === size
                                ? 'bg-gray-800 text-white border-gray-800'
                                : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400'
                            }`}
                            onClick={() => setIsSizeSelected(size)}
                          >
                            {size}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Price Display */}
                <div className="mb-6">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-3xl font-bold text-blue-600">
                      ${data?.sale_price || data?.discountPrice || data?.price}
                    </span>
                    {data?.regular_price && data?.sale_price !== data?.regular_price && (
                      <span className="text-xl text-gray-500 line-through">
                        ${data?.regular_price}
                      </span>
                    )}
                  </div>
                </div>

                {/* Quantity Controls */}
                <div className="flex items-center gap-4 mb-6">
                  <span className="font-semibold text-gray-700">Quantity:</span>
                  <div className="flex items-center border-2 border-gray-300 rounded-lg overflow-hidden">
                    <button
                      className="px-4 py-2 bg-gray-100 hover:bg-gray-200 transition-colors font-medium"
                      onClick={() => setQuantity((prev: number) => Math.max(1, prev - 1))}
                    >
                      -
                    </button>
                    <span className="px-6 py-2 bg-white font-medium min-w-[60px] text-center">
                      {quantity}
                    </span>
                    <button
                      className="px-4 py-2 bg-gray-100 hover:bg-gray-200 transition-colors font-medium"
                      onClick={() => setQuantity((prev: number) => prev + 1)}
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Stock Status */}
                <div className="mb-6">
                  {data.stock > 0 ? (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                      ✓ In Stock
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800">
                      ✗ Out of Stock
                    </span>
                  )}
                </div>

                {/* Estimated Delivery */}
                <div className="mb-6 p-3 bg-blue-50 rounded-lg">
                  <span className="text-sm text-gray-700">
                    <strong>Estimated Delivery:</strong> {estimatedDelivery.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 mb-4">
                  <button 
                    disabled={isInCart}
                    onClick={() =>
                      addToCart(
                        {
                          ...data,
                          quantity,
                          selectedOptions: {
                            color: isSelected,
                            size: isSizeSelected,
                          },
                        },
                        user,
                        location,
                        deviceInfo
                      )
                    }
                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-[#ff5722] text-white rounded-lg hover:bg-[#e64a19] transition-colors font-medium ${
                      isInCart ? "cursor-not-allowed opacity-50" : "cursor-pointer"
                    }`}
                  >
                    Add to Cart
                  </button>

                  <button 
                    className="flex-1 bg-gray-800 text-white py-3 px-6 rounded-lg hover:bg-gray-900 transition-colors font-medium"
                    disabled={data.stock <= 0}
                  >
                    Buy Now
                  </button>

                  <button 
                    className="p-3 border-2 border-gray-300 rounded-lg hover:border-red-300 hover:bg-red-50 transition-colors"
                    onClick={() =>
                      isWishlisted
                        ? removeFromWishlist(data.id, user, location, deviceInfo)
                        : addToWishlist(
                            {
                              ...data,
                              quantity,
                              selectedOptions: {
                                color: isSelected,
                                size: isSizeSelected,
                              },
                            },
                            user,
                            location,
                            deviceInfo
                          )
                    }
                  >
                    <Heart
                      size={24}
                      fill={isWishlisted ? "red" : "transparent"}
                      color={isWishlisted ? "transparent" : "black"}
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Suggested Products Section */}
          {data?.suggestedProducts?.length > 0 && (
            <div className="p-6 bg-white border-t">
              <h3 className="text-xl font-bold mb-4 text-gray-800">Suggested Products</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {data?.suggestedProducts?.map((product: any, index: number) => (
                  <div key={index} className="border-2 border-gray-200 rounded-lg p-3 hover:shadow-lg hover:border-gray-300 transition-all cursor-pointer">
                    <div className="relative mb-3">
                      <Image
                        src={product?.images?.[0]?.url || product?.image || "/placeholder-product.jpg"}
                        alt={product?.title || product?.name}
                        width={150}
                        height={150}
                        className="w-full h-32 object-cover rounded-md"
                      />
                      <div className="absolute top-2 right-2">
                        <Image
                          src={product?.shop?.avatar?.url || "/default-avatar.png"}
                          alt="Seller"
                          width={24}
                          height={24}
                          className="rounded-full w-[24px] h-[24px] object-cover border-2 border-white shadow-sm"
                        />
                      </div>
                    </div>
                    <h4 className="font-medium text-sm mb-2 text-gray-800 line-clamp-2">
                      {product?.title || product?.name}
                    </h4>
                    <p className="text-blue-600 font-bold">
                      ${product?.sale_price || product?.price}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductDetailsCard;