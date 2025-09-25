import React, { useState } from "react";
import Image from "next/image";

interface ShopCardProps {
  shop: {
    id: string;
    name?: string;
    bio?: string;
    avatar?: {
      id?: string;
      url?: string;
      file_id?: string;
    } | string | null;
    coverBanner?: string;
    address?: string;
    followers?: number;
    ratings?: number;
    category?: string;
    totalSales?: number;
    opening_hours?: string;
    website?: string;
    socialLinks?: any[];
    _count?: {
      products?: number;
      orders?: number;
    };
    orders?: Array<{ total: number }>;
    createdAt?: string;
    updatedAt?: string;
  };
}

const ShopCard: React.FC<ShopCardProps> = ({ shop }) => {
  const [avatarError, setAvatarError] = useState(false);
  const [coverError, setCoverError] = useState(false);

  if (!shop) {
    return (
      <div className="w-full max-w-sm mx-auto bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
        <div className="p-6 text-center">
          <div className="text-gray-400 text-4xl mb-2">🏪</div>
          <p className="text-gray-500">Shop not found</p>
        </div>
      </div>
    );
  }

  const shopName = shop.name?.trim() || 'Unknown Shop';
  const shopBio = shop.bio?.trim() || '';
  const shopCategory = shop.category?.trim() || '';
  const shopAddress = shop.address?.trim() || '';
  const followers = typeof shop.followers === 'number' ? shop.followers : 0;
  const ratings = typeof shop.ratings === 'number' ? shop.ratings : 0;

  const calculateTotalSales = (): number => {
    if (shop.orders && Array.isArray(shop.orders)) {
      return shop.orders.reduce((sum, order) => sum + (order.total || 0), 0);
    }
    return typeof shop.totalSales === 'number' ? shop.totalSales : 0;
  };

  const totalSales = calculateTotalSales();

  const getAvatarUrl = (): string | null => {
    if (!shop.avatar) return null;
    
    if (typeof shop.avatar === 'string' && shop.avatar.trim()) {
      return shop.avatar.trim();
    }
    
    if (typeof shop.avatar === 'object' && shop.avatar !== null) {
      if (shop.avatar.url && shop.avatar.url.trim()) {
        return shop.avatar.url.trim();
      }
      if (shop.avatar.file_id) {
        return `/api/files/${shop.avatar.file_id}`;
      }
      if (shop.avatar.id) {
        return `/api/files/${shop.avatar.id}`;
      }
    }
    
    return null;
  };

  const avatarUrl = getAvatarUrl();
  const coverBannerUrl = shop.coverBanner?.trim() || null;

  const getFirstLetter = (text: string): string => {
    if (!text || typeof text !== 'string' || text.length === 0) {
      return '?';
    }
    return text.charAt(0).toUpperCase();
  };

  const firstLetter = getFirstLetter(shopName);

  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  const getRatingDisplay = (): string => {
    if (!ratings || ratings === 0) return 'N/A';
    return ratings.toFixed(1);
  };

  const handleVisitShop = () => {
    if (typeof window !== 'undefined') {
      window.location.href = `/shop/${shop.id}`;
    }
  };

  return (
    <div className="w-full max-w-sm mx-auto bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
      {/* Cover Banner */}
      <div className="h-32 w-full relative bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-600">
        {!coverError && coverBannerUrl ? (
          <Image
            src={coverBannerUrl}
            alt={`${shopName} Cover`}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            onError={() => setCoverError(true)}
            priority={false}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-600 flex items-center justify-center">
            <span className="text-white text-3xl font-bold drop-shadow-lg">
              {firstLetter}
            </span>
          </div>
        )}
      </div>

      {/* Shop Content */}
      <div className="p-5 relative">
        {/* Avatar - Overlapping the cover */}
        <div className="absolute -top-8 left-5">
          {!avatarError && avatarUrl ? (
            <div className="w-16 h-16 rounded-full border-4 border-white shadow-xl overflow-hidden bg-white">
              <Image
                src={avatarUrl}
                alt={`${shopName} Avatar`}
                width={64}
                height={64}
                className="w-full h-full object-cover"
                onError={() => setAvatarError(true)}
                priority={false}
              />
            </div>
          ) : (
            <div className="w-16 h-16 rounded-full border-4 border-white shadow-xl bg-gradient-to-br from-green-400 via-blue-500 to-purple-600 flex items-center justify-center">
              <span className="text-white text-xl font-bold">
                {firstLetter}
              </span>
            </div>
          )}
        </div>

        {/* Content with top margin for avatar */}
        <div className="mt-10">
          {/* Shop Name and Category */}
          <div className="mb-3">
            <h3 className="text-xl font-bold text-gray-900 leading-tight truncate">
              {shopName}
            </h3>
            {shopCategory && (
              <p className="text-sm text-blue-600 font-medium capitalize">
                {shopCategory}
              </p>
            )}
          </div>

          {/* Bio */}
          {shopBio && (
            <p className="text-sm text-gray-600 mb-4 leading-relaxed line-clamp-3">
              {shopBio}
            </p>
          )}

          {/* Address */}
          {shopAddress && (
            <div className="flex items-center text-sm text-gray-500 mb-4">
              <span className="mr-2 flex-shrink-0">📍</span>
              <span className="truncate">{shopAddress}</span>
            </div>
          )}

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="text-center">
              <div className="flex items-center justify-center text-yellow-500 mb-1">
                <span className="mr-1">⭐</span>
                <span className="font-bold text-gray-900 text-sm">
                  {getRatingDisplay()}
                </span>
              </div>
              <p className="text-xs text-gray-500">Rating</p>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center text-blue-500 mb-1">
                <span className="mr-1">👥</span>
                <span className="font-bold text-gray-900 text-sm">
                  {formatNumber(followers)}
                </span>
              </div>
              <p className="text-xs text-gray-500">Followers</p>
            </div>
          </div>

          {/* Additional Stats Row */}
          {(shop._count?.products || totalSales > 0) && (
            <div className="grid grid-cols-2 gap-4 mb-4">
              {shop._count?.products && (
                <div className="text-center">
                  <div className="flex items-center justify-center text-purple-500 mb-1">
                    <span className="mr-1">📦</span>
                    <span className="font-bold text-gray-900 text-sm">
                      {formatNumber(shop._count.products)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">Products</p>
                </div>
              )}
              {totalSales > 0 && (
                <div className="text-center">
                  <div className="flex items-center justify-center text-green-500 mb-1">
                    <span className="mr-1">💰</span>
                    <span className="font-bold text-gray-900 text-sm">
                      ${formatNumber(totalSales)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">Sales</p>
                </div>
              )}
            </div>
          )}

          {/* Total Sales Banner (if significant) */}
          {totalSales > 1000 && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
              <div className="flex items-center justify-center">
                <span className="text-green-600 font-semibold text-sm">
                  🏆 Top Seller - ${formatNumber(totalSales)} in sales
                </span>
              </div>
            </div>
          )}

          {/* Action Button */}
          <button 
            className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-medium py-2.5 px-4 rounded-lg transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            onClick={handleVisitShop}
            aria-label={`Visit ${shopName}`}
          >
            Visit Shop
          </button>
        </div>
      </div>
    </div>
  );
};

export default ShopCard;