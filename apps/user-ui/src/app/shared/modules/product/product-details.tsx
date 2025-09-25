'use client';
import React, { useState, useRef, useEffect } from "react";
import { ChevronLeft, ChevronRight, Heart, MapPin, MessageSquareText, Package, WalletMinimal } from "lucide-react";
import Ratings from "../../components/ratings";
import Link from "next/link";
import { useStore } from "apps/user-ui/src/store";
import CartIcon from "apps/user-ui/src/assets/svgs/cart-icon";
import useUser from "apps/user-ui/src/hooks/useUser";
import useLocationTracking from "apps/user-ui/src/hooks/useLocatoinTracking";
import useDeviceTracking from "apps/user-ui/src/hooks/useDeviceTracking";
import axiosInstance from "apps/user-ui/src/utils/axiosInstance";

const ProductDetails = ({ productDetails }: { productDetails: any }) => {
  const [currentImage, setCurrentImage] = useState(
    productDetails?.images?.[0]?.url
  );
  const user = useUser();
  const location = useLocationTracking();
  const deviceInfo = useDeviceTracking();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomPosition, setZoomPosition] = useState({ x: 0, y: 0 });
  const imageRef = useRef<HTMLImageElement>(null);

  const defaultImage = "https://ik.imagekit.io/fzoxzwtey/products/product-174120778253-0";

  // Navigate to Previous Image
  const prevImage = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setCurrentImage(productDetails?.images[currentIndex - 1]);
    }
  };

  // Navigate to Next Image
  const nextImage = () => {
    if (currentIndex < productDetails?.images.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setCurrentImage(productDetails?.images[currentIndex + 1]);
    }
  };

  // Image configuration object
  const imageConfig = {
    smallImage: {
      src: currentImage || defaultImage
    },
    largeImage: {
      src: currentImage || defaultImage,
      width: 1200,
      height: 1200,
    },
    enlargedImageContainerDimensions: {
      width: "100%",
      height: "400px",
    },
    enlargedImageStyle: {
      border: "1px solid #e5e5e5",
      boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
    },
  };

  const handleMouseEnter = () => {
    setIsZoomed(true);
  };

  const handleMouseLeave = () => {
    setIsZoomed(false);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!imageRef.current) return;

    const rect = imageRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const xPercent = x / rect.width;
    const yPercent = y / rect.height;

    const zoomX = xPercent * imageConfig.largeImage.width;
    const zoomY = yPercent * imageConfig.largeImage.height;

    setZoomPosition({ x: zoomX, y: zoomY });
  };
  
  // Calculate discount percentage
  const discountPercentage = Math.round(
    ((productDetails?.regular_price - productDetails?.sale_price) /
      productDetails?.regular_price) *
      100
  );

  const [isSelected, setIsSelected] = useState(
    productDetails?.colors?.[0] || ""
  );
  const [isSizeSelected, setIsSizeSelected] = useState(
    productDetails?.sizes?.[0] || ""
  );
  const [quantity, setQuantity] = useState(1);
  const [recommendedProducts, setRecommendedProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch top 10 products for recommendations
  const fetchRecommendedProducts = async () => {
    try {
      setLoading(true);
      
      console.log('Fetching top 10 products for recommendations...');

      // Fetch top 10 products using your existing getAllProducts endpoint
      const res = await axiosInstance.get(
        `/product/api/get-all-products?type=top&skip=0&limit=10`
      );
      
      console.log('API Response:', res.data);
      
      if (res.data && (res.data.products || res.data.top10Products)) {
        // Use top10Products if available, otherwise use products
        const products = res.data.top10Products || res.data.products || [];
        
        // Filter out current product from recommendations
        const filteredProducts = products.filter(
          (product: any) => product.id !== productDetails?.id
        );
        
        // Take only first 6 for display
        setRecommendedProducts(filteredProducts.slice(0, 6));
        
        console.log(`Loaded ${filteredProducts.length} recommended products`);
      } else {
        console.warn('No products in response:', res.data);
        setRecommendedProducts([]);
      }
    } catch (error) {
      console.error("Failed to fetch recommended products:", error);
      
      // Fallback: try to get any products if top products fail
      try {
        console.log('Trying fallback to get any products...');
        const fallbackRes = await axiosInstance.get(
          `/product/api/get-all-products?skip=0&limit=10`
        );
        
        if (fallbackRes.data && fallbackRes.data.products) {
          const filteredProducts = fallbackRes.data.products.filter(
            (product: any) => product.id !== productDetails?.id
          );
          setRecommendedProducts(filteredProducts.slice(0, 6));
        } else {
          setRecommendedProducts([]);
        }
      } catch (fallbackError) {
        console.error("Fallback also failed:", fallbackError);
        setRecommendedProducts([]);
      }
    } finally {
      setLoading(false);
    }
  };

  // Fetch recommended products when component mounts or productDetails changes
  useEffect(() => {
    if (productDetails?.id) {
      fetchRecommendedProducts();
    }
  }, [productDetails?.id]);

  const addToCart = useStore((state: any) => state.addToCart);
  const cart = useStore((state: any) => state.cart);
  const isInCart = cart.some((item: any) => item.id === productDetails.id);

  const addToWishlist = useStore((state: any) => state.addToWishlist);
  const removeFromWishlist = useStore(
    (state: any) => state.removeFromWishlist
  );
  const wishlist = useStore((state: any) => state.wishlist);
  const isWishlisted = wishlist.some(
    (item: any) => item.id === productDetails.id
  );

  return (
    <div className="w-full bg-[#f5f5f5] py-5">
      <div className="w-[95%] lg:w-[90%] mx-auto bg-white">
        {/* Main Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
          
          {/* Left Column - Main Product Image */}
          <div className="lg:col-span-1">
            <div className="relative">
              {/* Main Image with Zoom */}
              <div
                className="relative overflow-hidden cursor-crosshair bg-gray-50 border border-gray-200 rounded-lg"
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
                onMouseMove={handleMouseMove}
              >
                <img
                  ref={imageRef}
                  src={imageConfig.smallImage.src}
                  alt="Product"
                  className="w-full h-[400px] lg:h-[500px] object-cover"
                />
              </div>

              {/* Thumbnail Images */}
              <div className="flex gap-2 overflow-x-auto mt-4 pb-2">
                {productDetails?.images?.map((img: any, index: number) => (
                  <img
                    key={index}
                    src={img?.url || defaultImage}
                    alt="Thumbnail"
                    className={`flex-shrink-0 w-16 h-16 cursor-pointer border-2 rounded-lg object-cover transition-all ${
                      currentImage === img?.url ? "border-blue-500" : "border-gray-300"
                    }`}
                    onClick={() => {
                      setCurrentIndex(index);
                      setCurrentImage(img?.url);
                    }}
                  />
                ))}
              </div>

              {/* Navigation Arrows for thumbnails */}
              {productDetails?.images?.length > 4 && (
                <div className="flex justify-between mt-2">
                  <button
                    className="p-1 bg-white rounded-full shadow-md border hover:bg-gray-50"
                    onClick={prevImage}
                    disabled={currentIndex === 0}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    className="p-1 bg-white rounded-full shadow-md border hover:bg-gray-50"
                    onClick={nextImage}
                    disabled={currentIndex === productDetails?.images?.length - 1}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Middle Column - Zoomed Image Display */}
          <div className="lg:col-span-1 order-3 lg:order-2">
            <div 
              className="relative w-full h-[400px] lg:h-[500px] overflow-hidden bg-gray-100 rounded-lg" 
              style={imageConfig.enlargedImageStyle}
            >
              {isZoomed ? (
                <div
                  className="absolute inset-0 w-full h-full"
                  style={{
                    backgroundImage: `url(${imageConfig.largeImage.src})`,
                    backgroundSize: `${imageConfig.largeImage.width}px ${imageConfig.largeImage.height}px`,
                    backgroundPosition: `-${zoomPosition.x - 200}px -${zoomPosition.y - 200}px`,
                    backgroundRepeat: 'no-repeat',
                  }}
                />
              ) : (
                <div className="flex items-center justify-center h-full text-gray-500">
                  <img
                    src={imageConfig.smallImage.src}
                    alt="Product Preview"
                    className="w-full h-full object-cover opacity-50"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <p className="text-center px-4">
                      Hover over the main image to see zoomed view
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Product Details */}
          <div className="lg:col-span-1 order-2 lg:order-3">
            <div className="space-y-4">
              {/* Product Title */}
              <h1 className="text-xl lg:text-2xl font-medium text-gray-800">
                {productDetails?.title}
              </h1>

              {/* Rating and Reviews */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Ratings rating={productDetails?.rating} />
                  <Link href="#reviews" className="text-blue-500 hover:underline text-sm">
                    {productDetails?.reviewsCount || 0} Reviews
                  </Link>
                </div>
                <Heart
                  size={24}
                  fill={isWishlisted ? "red" : "transparent"}
                  className="cursor-pointer transition-all hover:scale-110"
                  color={isWishlisted ? "red" : "#777"}
                  onClick={() =>
                    isWishlisted
                      ? removeFromWishlist(productDetails.id, user, location, deviceInfo)
                      : addToWishlist(
                          {
                            ...productDetails,
                            quantity: 1,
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
                />
              </div>

              {/* Brand */}
              <div className="py-2 border-b border-gray-200">
                <span className="text-gray-600 text-sm">
                  Brand:{" "}
                  <span className="text-blue-600 font-medium">
                    {productDetails?.brand || "No Brand"}
                  </span>
                </span>
              </div>
              
              {/* Price */}
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <span className="text-2xl lg:text-3xl text-orange-600 font-bold">
                    ${productDetails?.sale_price || productDetails?.price || "N/A"}
                  </span>
                  {discountPercentage > 0 && (
                    <span className="bg-red-100 text-red-600 px-2 py-1 rounded text-sm font-medium">
                      {discountPercentage}% OFF
                    </span>
                  )}
                </div>
                {productDetails?.regular_price && productDetails?.regular_price !== productDetails?.sale_price && (
                  <span className="text-gray-500 line-through text-lg">
                    ${productDetails?.regular_price}
                  </span>
                )}
              </div>

              {/* Color Options */}
              {productDetails?.colors?.length > 0 && (
                <div className="space-y-2">
                  <strong className="text-gray-700">Color:</strong>
                  <div className="flex gap-2">
                    {productDetails?.colors?.map((color: string, index: number) => (
                      <button
                        key={index}
                        className={`w-8 h-8 cursor-pointer rounded-full border-2 transition ${
                          isSelected === color ? "border-black scale-110" : "border-gray-300"
                        }`}
                        style={{ backgroundColor: color }}
                        onClick={() => setIsSelected(color)}
                      />
                    ))}
                  </div>
                </div>
              )}
              
              {/* Size Options */}
              {productDetails?.sizes?.length > 0 && (
                <div className="space-y-2">
                  <strong className="text-gray-700">Size:</strong>
                  <div className="flex gap-2 flex-wrap">
                    {productDetails.sizes.map((size: string, index: number) => (
                      <button
                        key={index}
                        className={`px-4 py-2 cursor-pointer rounded-md transition border ${
                          isSizeSelected === size
                            ? "bg-gray-800 text-white border-gray-800"
                            : "bg-gray-100 text-gray-700 border-gray-300 hover:bg-gray-200"
                        }`}
                        onClick={() => setIsSizeSelected(size)}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Quantity and Stock */}
              <div className="space-y-3">
                <div className="flex items-center gap-4">
                  <div className="flex items-center border border-gray-300 rounded-md">
                    <button
                      className="px-3 py-2 hover:bg-gray-100 text-gray-600"
                      onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                    >
                      -
                    </button>
                    <span className="px-4 py-2 bg-gray-50 min-w-[50px] text-center">
                      {quantity}
                    </span>
                    <button
                      className="px-3 py-2 hover:bg-gray-100 text-gray-600"
                      onClick={() => setQuantity((prev) => prev + 1)}
                    >
                      +
                    </button>
                  </div>
                  
                  <div>
                    {productDetails?.stock > 0 ? (
                      <span className="text-green-600 font-medium">
                        In Stock{" "}
                        <span className="text-gray-500 text-sm">
                          ({productDetails?.stock} available)
                        </span>
                      </span>
                    ) : (
                      <span className="text-red-600 font-medium">
                        Out of Stock
                      </span>
                    )}
                  </div>
                </div>
                
                <button
                  className={`w-full flex items-center justify-center gap-2 px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white font-medium rounded-lg transition ${
                    isInCart || productDetails?.stock === 0 ? "cursor-not-allowed opacity-50" : "cursor-pointer"
                  }`}
                  disabled={isInCart || productDetails?.stock === 0}
                  onClick={() =>
                    addToCart({
                      ...productDetails,
                      quantity,
                      selectedOptions: {
                        color: isSelected,
                        size: isSizeSelected,
                      },
                      user,
                      location,
                      deviceInfo,
                    })
                  }
                >
                  <CartIcon size={20} />
                  {isInCart ? "Added to Cart" : "Add to Cart"}
                </button>
              </div>

              {/* Delivery and Service Info */}
              <div className="space-y-3 border-t border-gray-200 pt-4">
                {/* Delivery Option */}
                <div className="flex items-center gap-2 text-gray-600">
                  <MapPin size={16} />
                  <div>
                    <p className="text-sm text-gray-500">Delivery to</p>
                    <p className="font-medium">
                      {location?.city}, {location?.country}
                    </p>
                  </div>
                </div>

                {/* Return Policy */}
                <div className="flex items-center gap-2 text-gray-600">
                  <Package size={16} />
                  <span className="text-sm">7 Days Return Policy</span>
                </div>

                {/* Warranty */}
                <div className="flex items-center gap-2 text-gray-600">
                  <WalletMinimal size={16} />
                  <span className="text-sm">Warranty not available</span>
                </div>
              </div>

              {/* Seller Information */}
              <div className="border-t border-gray-200 pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Sold by</p>
                    <p className="font-medium text-lg">
                      {productDetails?.Shop?.name || "Unknown Shop"}
                    </p>
                  </div>
                  <Link 
                    href="#"
                    className="flex items-center gap-1 text-blue-500 text-sm hover:underline"
                  >
                    <MessageSquareText size={16} />
                    Chat Now
                  </Link>
                </div>

                {/* Seller Stats */}
                <div className="grid grid-cols-3 gap-4 text-center py-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="text-xs text-gray-500">Positive Ratings</p>
                    <p className="font-semibold text-green-600">88%</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Ship on Time</p>
                    <p className="font-semibold text-green-600">100%</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Chat Response</p>
                    <p className="font-semibold text-green-600">100%</p>
                  </div>
                </div>

                <div className="text-center">
                  <Link
                    href={`/shop/${productDetails?.shop?.id}`}
                    className="text-blue-500 font-medium text-sm hover:underline"
                  >
                    GO TO STORE
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Product Details Section Below */}
        <div className="w-[90%] lg:w-[80%] mx-auto mt-5">
          <div className="bg-white min-h-[60vh] h-full p-5">
            <h3 className="text-lg font-semibold">
              Product details of {productDetails?.title}
            </h3>
            <div 
              className="prose prose-sm text-black-200 max-w-none"
              dangerouslySetInnerHTML={{
                __html: productDetails?.detailed_description || "No detailed product description available.",
              }}
            />
          </div>
        </div>

        {/* Ratings & Reviews Section */}
        <div className="w-[90%] lg:w-[80%] mx-auto">
          <div className="bg-white min-h-[50vh] h-full mt-5 p-5">
            <h3 className="text-lg font-semibold">
              Ratings & Reviews of {productDetails?.title}
            </h3>
            <p className="text-center pt-14">No Reviews available yet!</p>
          </div>
        </div>

        {/* You May Also Like Section - FIXED */}
        <div className="w-[90%] lg:w-[80%] mx-auto">
          <div className="w-full h-full my-5 p-5">
            <h3 className="text-xl font-semibold mb-4">You may also like</h3>
            
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {[...Array(6)].map((_, index) => (
                  <div key={index} className="border rounded-lg p-3 animate-pulse">
                    <div className="w-full h-40 bg-gray-200 rounded mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded mb-1"></div>
                    <div className="h-3 bg-gray-200 rounded mb-1 w-1/2"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                  </div>
                ))}
              </div>
            ) : recommendedProducts && recommendedProducts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {recommendedProducts.map((product: any) => (
                  <div key={product.id} className="border rounded-lg p-3 hover:shadow-lg transition-shadow">
                    <Link href={`/product/${product.slug || product.id}`}>
                      <img 
                        src={product.images?.[0]?.url || defaultImage} 
                        alt={product.title}
                        className="w-full h-40 object-cover rounded mb-2"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = defaultImage;
                        }}
                      />
                      <h4 className="text-sm font-medium mb-1 truncate" title={product.title}>
                        {product.title}
                      </h4>
                      <div className="flex items-center gap-1 mb-1">
                        <Ratings rating={product.rating || 0} />
                        <span className="text-xs text-gray-500">({product.reviewsCount || 0})</span>
                      </div>
                      <p className="text-lg font-semibold text-orange-600">
                        ${product.sale_price || product.price}
                      </p>
                      {product.regular_price && product.regular_price !== product.sale_price && (
                        <p className="text-sm text-gray-500 line-through">
                          ${product.regular_price}
                        </p>
                      )}
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center text-gray-500 py-12">
                <div className="mb-4">
                  <Package size={48} className="mx-auto text-gray-400" />
                </div>
                <h4 className="text-lg font-medium mb-2">No Recommendations Yet</h4>
                <p className="text-sm">
                  We're working on finding similar products for you.
                </p>
                <button 
                  onClick={fetchRecommendedProducts}
                  className="mt-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition"
                >
                  Retry Loading Products
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetails;