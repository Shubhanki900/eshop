import React from 'react';

// Since we're in a React component artifact, we'll use regular img tags instead of Next.js Image
// You can replace these with Next.js Image components in your actual implementation

interface ProductImage {
  id: string;
  url: string;
}

interface ProductShop {
  id: string;
  name: string;
  avatar?: string | null;
  ratings?: number | null;
}

interface ProductCardProps {
  product: {
    id: string;
    title: string;
    slug: string;
    sale_price: number;
    regular_price: number;
    discountPercent?: number;
    savings?: number;
    images: ProductImage[];
    shop: ProductShop;
    stock?: number;
    colors?: string[];
    sizes?: string[];
  };
}

const OfferProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const {
    title,
    slug,
    sale_price,
    regular_price,
    discountPercent,
    savings,
    images,
    shop,
    stock,
    colors,
    sizes
  } = product;

  const primaryImage = images?.[0]?.url || '/placeholder-product.jpg';
  const calculatedDiscount = discountPercent || Math.round(((regular_price - sale_price) / regular_price) * 100);
  const calculatedSavings = savings || (regular_price - sale_price);

  return (
    <div className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden group relative">
      {/* Discount Badge */}
      {calculatedDiscount > 0 && (
        <div className="absolute top-3 left-3 z-10">
          <span className="bg-gradient-to-r from-red-500 to-red-600 text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg">
            -{calculatedDiscount}% OFF
          </span>
        </div>
      )}

      {/* Stock Status */}
      {stock !== undefined && stock < 10 && stock > 0 && (
        <div className="absolute top-3 right-3 z-10">
          <span className="bg-orange-500 text-white text-xs font-medium px-2 py-1 rounded-full">
            Only {stock} left
          </span>
        </div>
      )}

      {stock === 0 && (
        <div className="absolute top-3 right-3 z-10">
          <span className="bg-gray-500 text-white text-xs font-medium px-2 py-1 rounded-full">
            Out of Stock
          </span>
        </div>
      )}

      <a href={`/product/${slug}`} className="block">
        {/* Product Image */}
        <div className="relative h-48 overflow-hidden">
          <img
            src={primaryImage}
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          
          {/* Hover Overlay */}
          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300" />
        </div>

        {/* Product Info */}
        <div className="p-4 space-y-3">
          {/* Shop Info */}
          <div className="flex items-center gap-2 text-sm text-gray-500">
            {shop.avatar && (
              <img
                src={shop.avatar}
                alt={shop.name}
                className="w-4 h-4 rounded-full"
              />
            )}
            <span className="truncate">{shop.name}</span>
            {shop.ratings && (
              <div className="flex items-center gap-1">
                <span className="text-yellow-500">★</span>
                <span className="text-xs">{shop.ratings}</span>
              </div>
            )}
          </div>

          {/* Product Title */}
          <h3 className="text-sm font-medium text-gray-800 line-clamp-2 group-hover:text-red-600 transition-colors">
            {title}
          </h3>

          {/* Colors & Sizes */}
          {(colors && colors.length > 0 || sizes && sizes.length > 0) && (
            <div className="flex flex-wrap gap-2 text-xs">
              {colors?.slice(0, 3).map((color, index) => (
                <span key={index} className="text-gray-500">
                  {color}
                </span>
              ))}
              {colors && colors.length > 3 && (
                <span className="text-gray-500">+{colors.length - 3} more</span>
              )}
              {sizes && sizes.length > 0 && (
                <span className="text-gray-500">
                  • {sizes.slice(0, 3).join(', ')}
                  {sizes.length > 3 && ` +${sizes.length - 3}`}
                </span>
              )}
            </div>
          )}

          {/* Pricing */}
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-red-600">
                ${sale_price.toFixed(2)}
              </span>
              {regular_price > sale_price && (
                <span className="text-sm text-gray-500 line-through">
                  ${regular_price.toFixed(2)}
                </span>
              )}
            </div>
            
            {calculatedSavings > 0 && (
              <p className="text-sm text-green-600 font-medium">
                You save ${calculatedSavings.toFixed(2)}
              </p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 pt-2">
            <button className="flex-1 bg-red-600 hover:bg-red-700 text-white text-sm font-medium py-2 px-4 rounded-lg transition-colors">
              Buy Now
            </button>
            <button className="px-3 py-2 border border-gray-300 hover:border-red-600 hover:text-red-600 rounded-lg transition-colors">
              <svg 
                className="w-4 h-4" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" 
                />
              </svg>
            </button>
          </div>
        </div>
      </a>
    </div>
  );
};

export default OfferProductCard;