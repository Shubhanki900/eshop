import React, { useEffect, useState } from 'react';
import Ratings from '../../ratings';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import ProductDetailsCard from '../product-details.cards';
import { useStore } from 'apps/user-ui/src/store';
import useUser from 'apps/user-ui/src/hooks/useUser';
import useLocationTracking from 'apps/user-ui/src/hooks/useLocatoinTracking';
import useDeviceTracking from 'apps/user-ui/src/hooks/useDeviceTracking';

const ProductCard = ({
  product,
  isEvent,
}: {
  product: any;
  isEvent?: boolean;
  } ) =>
{
  const [ timeLeft, setTimeLeft ] = useState( '' );
  const [ open, setOpen ] = useState( false );
  const {user} = useUser();
  const location = useLocationTracking();
  const deviceInfo = useDeviceTracking();
  const addToCart = useStore((state: any) => state.addToCart);
  const addToWishlist = useStore((state: any) => state.addToWishlist);
  const removeFromWishlist = useStore((state: any) => state.removeFromWishlist);
  const wishlist = useStore((state: any) => state.wishlist);
  const isWishlisted = wishlist.some((item: any) => item.id === product.id);
  const cart = useStore((state: any) => state.cart);
  const isInCart = cart.some((item: any) => item.id === product.id);

  // If no product data, show loading state
  if (!product) {
    return (
      <div className="w-full min-h-[350px] h-max bg-gray-100 rounded-lg shadow-sm border animate-pulse">
        <div className="w-full h-[200px] bg-gray-200 rounded-t-lg"></div>
        <div className="p-3 space-y-2">
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          <div className="h-4 bg-gray-200 rounded w-3/4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/4"></div>
        </div>
      </div>
    );
  }
  const getImageUrl = (product: any) => {
    // Try different possible image paths
    const possiblePaths = [
      product?.images?.[0]?.url,
      product?.images?.[0],
      product?.image,
      product?.thumbnail,
      product?.photo,
      product?.picture
    ];
    
    // Find the first valid URL
    for (const path of possiblePaths) {
      if (path && typeof path === 'string' && path.trim() !== '') {
        console.log('Using image path:', path);
        return path;
      }
    }
    
    console.log('No valid image found, using placeholder');
    return 'https://via.placeholder.com/300x200/f3f4f6/9ca3af?text=No+Image';
  };

  useEffect(() => {
    if (isEvent && product?.ending_date) {
      const endTime = new Date(product.ending_date).getTime();

      const interval = setInterval(() => {
        const now = Date.now();
        const diff = endTime - now;

        if (diff <= 0) {
          setTimeLeft('Expired');
          clearInterval(interval);
          return;
        }

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((diff / (1000 * 60)) % 60);

        setTimeLeft(`${days}d ${hours}h ${minutes}m left with this price`);
      }, 60000); // update every 1 minute

      return () => clearInterval(interval);
    }
  }, [isEvent, product]);

  return (
    <div className="w-full min-h-[350px] h-max bg-white rounded-lg relative shadow-sm border">
      {/* OFFER badge */}
      {isEvent && (
        <div className="absolute top-2 left-2 bg-red-600 text-white text-[10px] font-semibold px-2 py-1 rounded-sm shadow-md z-10">
          OFFER
        </div>
      )}

      {/* Limited Stock badge */}
      {product?.stock <= 5 && (
        <div className="absolute top-2 right-2 bg-yellow-400 text-slate-700 text-[10px] font-semibold px-2 py-1 rounded-sm shadow-md z-10">
          Limited Stock
        </div>
      )}

      {/* Product Image Container */}
      <div className="relative">
        <a href={`/product/${product?.slug}`}>
          <img
            src={getImageUrl(product)}
            alt={product?.title || 'Product image'}
            width={300}
            height={200}
            className="w-full h-[200px] object-cover mx-auto rounded-t-lg"
            onError={(e) => {
              console.log('Image failed to load, using fallback');
              const target = e.target as HTMLImageElement;
              target.src = 'https://via.placeholder.com/300x200/e5e7eb/6b7280?text=Image+Not+Found';
            }}
            onLoad={() => console.log('Image loaded successfully')}
          />
        </a>
        
        {/* Action buttons positioned over image */}
        <div className="absolute z-10 flex flex-col gap-2 right-3 top-3">
          <div className="bg-white rounded-full p-2 shadow-md hover:shadow-lg transition-shadow">
             <Heart
        className="cursor-pointer hover:scale-110 transition"
        size={22}
        fill={isWishlisted ? "red" : "transparent"}
        onClick={() =>
          isWishlisted
            ? removeFromWishlist(product.id, user, location, deviceInfo)
            : addToWishlist(
                { ...product, quantity: 1 },
                user,
                location,
                deviceInfo
              )
        }
        stroke={isWishlisted ? "red" : "#4B5563"}
      />
          </div>
          <div className="bg-white rounded-full p-2 shadow-md hover:shadow-lg transition-shadow">
            <Eye
              className="cursor-pointer hover:scale-110 transition-transform"
              size={18}
              onClick={() => setOpen(!open)}
            />
          </div>
          <div className="bg-white rounded-full p-2 shadow-md hover:shadow-lg transition-shadow">
            <ShoppingBag
        size={22}
        onClick={() =>
          !isInCart &&
          addToCart({ ...product, quantity: 1 }, user, location, deviceInfo)
        }
      />
          </div>
        </div>
      </div>

      {/* Product Details Container */}
      <div className="p-3 space-y-2">
        {/* Shop link */}
        <a
          href={`/shop/${product?.Shop?.id}`}
          className="block text-blue-500 text-sm font-medium hover:underline"
        >
          {product?.Shop?.name}
        </a>

        {/* Product title */}
        <a href={`/product/${product?.slug}`}>
          <h3 className="text-base font-semibold text-gray-800 line-clamp-2 hover:text-blue-600 transition-colors">
            {product?.title}
          </h3>
        </a>

        {/* Ratings */}
        <div className="mt-2">
          <Ratings rating={product?.ratings} />
        </div>

        {/* Price and Sales Info */}
        <div className="flex justify-between items-center mt-3">
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold text-gray-900">
              ${product?.sale_price}
            </span>
            {product?.regular_price && product?.regular_price !== product?.sale_price && (
              <span className="text-sm line-through text-gray-400">
                ${product?.regular_price}
              </span>
            )}
          </div>
          <span className="text-green-500 text-sm font-medium">
            {product.totalSales} sold
          </span>
        </div>

        {/* Time Left for Event */}
        {isEvent && timeLeft && (
          <div className="mt-2">
            <span className="inline-block text-xs bg-orange-100 text-orange-600 px-2 py-1 rounded">
              {timeLeft}
            </span>
          </div>
        )}
      </div>

      {/* Product Details Modal */}
      {open && (
        <ProductDetailsCard data={product} setOpen={setOpen} />
      )}
    </div>
  );
};

export default ProductCard;