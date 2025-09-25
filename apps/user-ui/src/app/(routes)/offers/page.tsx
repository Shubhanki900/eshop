"use client";
import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import axiosInstance from "apps/user-ui/src/utils/axiosInstance";
import Link from "next/link";
import { Range } from "react-range";
import OfferProductCard from "../../shared/components/cards/r/product-card2";

const MIN = 0;
const MAX = 1199;

// TypeScript interfaces
interface ProductImage {
  id: string;
  url: string;
  file_id: string;
}

interface ProductShop {
  id: string;
  name: string;
  avatar: string | null;
  ratings: number | null;
}

interface Product {
  id: string;
  title: string;
  slug: string;
  sale_price: number;
  regular_price: number;
  stock: number;
  category: string;
  colors: string[];
  sizes: string[];
  discountPercent?: number;
  savings?: number;
  images: ProductImage[];
  shop: ProductShop;
}

interface FilteredOffersResponse {
  success: boolean;
  products: Product[];
  total: number;
  pagination: {
    totalPages: number;
    total: number;
    page: number;
    limit: number;
  };
}

const colors = [
  { name: 'Black',   code: '#000'    },
  { name: 'Red',     code: '#ff0000' },
  { name: 'Green',   code: '#00ff00' },
  { name: 'Blue',    code: '#0000ff' },
  { name: 'Yellow',  code: '#ffff00' },
  { name: 'Magenta', code: '#ff00ff' },
  { name: 'Cyan',    code: '#00ffff' },
];

const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

// Discount percentage options
const discountRanges = [
  { label: '10% - 25% Off', min: 10, max: 25 },
  { label: '25% - 50% Off', min: 25, max: 50 },
  { label: '50% - 75% Off', min: 50, max: 75 },
  { label: '75%+ Off', min: 75, max: 100 },
];

const OfferPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [isProductLoading, setIsProductLoading] = useState(false);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 1199]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedDiscountRanges, setSelectedDiscountRanges] = useState<string[]>([]);
  const [minDiscountPercent, setMinDiscountPercent] = useState<number>(0);
  const [page, setPage] = useState(1);
  const [products, setProducts] = useState<Product[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [tempPriceRange, setTempPriceRange] = useState<[number, number]>([0, 1199]);
  const [error, setError] = useState<string | null>(null);

  // Initialize filters from URL params on component mount
  useEffect(() => {
    const priceRangeParam = searchParams.get('priceRange');
    const categoriesParam = searchParams.get('categories');
    const colorsParam = searchParams.get('colors');
    const sizesParam = searchParams.get('sizes');
    const discountRangesParam = searchParams.get('discountRanges');
    const minDiscountParam = searchParams.get('minDiscount');
    const pageParam = searchParams.get('page');

    if (priceRangeParam) {
      const [min, max] = priceRangeParam.split(',').map(Number);
      if (!isNaN(min) && !isNaN(max)) {
        setPriceRange([min, max]);
        setTempPriceRange([min, max]);
      }
    }

    if (categoriesParam) {
      setSelectedCategories(categoriesParam.split(',').filter(Boolean));
    }

    if (colorsParam) {
      setSelectedColors(colorsParam.split(',').filter(Boolean));
    }

    if (sizesParam) {
      setSelectedSizes(sizesParam.split(',').filter(Boolean));
    }

    if (discountRangesParam) {
      setSelectedDiscountRanges(discountRangesParam.split(',').filter(Boolean));
    }

    if (minDiscountParam) {
      const discount = Number(minDiscountParam);
      if (!isNaN(discount) && discount >= 0) {
        setMinDiscountPercent(discount);
      }
    }

    if (pageParam) {
      const pageNum = Number(pageParam);
      if (!isNaN(pageNum) && pageNum > 0) {
        setPage(pageNum);
      }
    }
  }, [searchParams]);

  // Update the URL with current filters (debounced)
  const updateURL = useCallback(() => {
    const params = new URLSearchParams();
    
    params.set("priceRange", priceRange.join(","));
    
    if (selectedCategories.length > 0) {
      params.set("categories", selectedCategories.join(","));
    }
    if (selectedColors.length > 0) {
      params.set("colors", selectedColors.join(","));
    }
    if (selectedSizes.length > 0) {
      params.set("sizes", selectedSizes.join(","));
    }
    if (selectedDiscountRanges.length > 0) {
      params.set("discountRanges", selectedDiscountRanges.join(","));
    }
    if (minDiscountPercent > 0) {
      params.set("minDiscount", minDiscountPercent.toString());
    }
    
    params.set("page", page.toString());

    router.replace(`/offers?${decodeURIComponent(params.toString())}`);
  }, [priceRange, selectedCategories, selectedColors, selectedSizes, selectedDiscountRanges, minDiscountPercent, page, router]);

  // Fetch offers based on filters (with debouncing)
  const fetchFilteredOffers = useCallback(async () => {
    setIsProductLoading(true);
    setError(null);
    
    try {
      const query = new URLSearchParams();
      
      query.set("priceRange", priceRange.join(","));
      query.set("page", page.toString());
      query.set("limit", "12");
      query.set("minDiscount", minDiscountPercent.toString());
      
      if (selectedCategories.length > 0) {
        query.set("categories", selectedCategories.join(","));
      }
      if (selectedColors.length > 0) {
        query.set("colors", selectedColors.join(","));
      }
      if (selectedSizes.length > 0) {
        query.set("sizes", selectedSizes.join(","));
      }
      if (selectedDiscountRanges.length > 0) {
        query.set("discountRanges", selectedDiscountRanges.join(","));
      }

      const queryString = query.toString();
      console.log("🔍 Fetching offers with query:", queryString);

      const res = await axiosInstance.get<FilteredOffersResponse>(`/product/api/get-offers?${queryString}`);

      console.log("✅ API Response:", res.data);
      
      if (res.data && res.data.success) {
        const { products: productsData, total: totalCount, pagination } = res.data;
        
        setProducts(productsData || []);
        setTotal(totalCount || 0);
        
        const calculatedTotalPages = pagination?.totalPages || Math.ceil(totalCount / 12);
        setTotalPages(calculatedTotalPages > 0 ? calculatedTotalPages : 1);
        
        console.log(`🎁 Loaded ${productsData?.length || 0} offers, Total: ${totalCount}, Pages: ${calculatedTotalPages}`);
      } else {
        console.warn("⚠️ Unexpected response structure:", res.data);
        setProducts([]);
        setTotal(0);
        setTotalPages(1);
      }
    } catch (error: any) {
      console.error("❌ Failed to fetch offers", error);
      
      if (error.response) {
        setError(`API Error: ${error.response.status} - ${error.response.data?.message || 'Unknown error'}`);
      } else if (error.request) {
        setError("Network Error: No response from server");
      } else {
        setError(`Request Error: ${error.message}`);
      }
      
      setProducts([]);
      setTotal(0);
      setTotalPages(1);
    } finally {
      setIsProductLoading(false);
    }
  }, [priceRange, selectedCategories, selectedColors, selectedSizes, selectedDiscountRanges, minDiscountPercent, page]);

  // Debounce the fetchFilteredOffers function
  const debouncedFetchOffers = useMemo(() => {
    let timeoutId: NodeJS.Timeout;
    return () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(fetchFilteredOffers, 500); // 500ms delay
    };
  }, [fetchFilteredOffers]);

  // Fetch offers on initial mount and when filters change (debounced)
  useEffect(() => {
    debouncedFetchOffers();
  }, [debouncedFetchOffers]);

  // Update URL when filters change (debounced)
  useEffect(() => {
    const timeoutId = setTimeout(updateURL, 300);
    return () => clearTimeout(timeoutId);
  }, [updateURL]);

  // Reset page to 1 when filters change (except page itself)
  useEffect(() => {
    if (page !== 1) {
      setPage(1);
    }
  }, [priceRange, selectedCategories, selectedColors, selectedSizes, selectedDiscountRanges, minDiscountPercent]);

  // Categories query with better caching and retry logic
  const { data: categoriesData, isLoading: categoriesLoading, error: categoriesError } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      console.log("🏷️ Fetching categories...");
      try {
        const res = await axiosInstance.get("/product/api/get-categories");
        console.log("📂 Categories response:", res.data);
        return res.data;
      } catch (error: any) {
        // If rate limited, wait and retry
        if (error.response?.status === 429) {
          console.log("⏳ Rate limited, waiting before retry...");
          await new Promise(resolve => setTimeout(resolve, 2000));
          const retryRes = await axiosInstance.get("/product/api/get-categories");
          return retryRes.data;
        }
        throw error;
      }
    },
    staleTime: 1000 * 60 * 60, // 1 hour (longer cache)
    gcTime: 1000 * 60 * 60 * 24, // 24 hours
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff
  });

  const toggleCategory = (label: string) => {
    setSelectedCategories((prev) =>
      prev.includes(label)
        ? prev.filter((cat) => cat !== label)
        : [...prev, label]
    );
  };

  const toggleColor = (color: string) => {
    setSelectedColors(prev =>
      prev.includes(color) ? prev.filter(c => c !== color) : [...prev, color]
    );
  };

  const toggleSize = (size: string) => {
    setSelectedSizes(prev =>
      prev.includes(size) ? prev.filter(s => s !== size) : [...prev, size]
    );
  };

  const toggleDiscountRange = (range: string) => {
    setSelectedDiscountRanges(prev =>
      prev.includes(range) ? prev.filter(r => r !== range) : [...prev, range]
    );
  };

  // Clear all filters
  const clearAllFilters = () => {
    setPriceRange([0, 1199]);
    setTempPriceRange([0, 1199]);
    setSelectedCategories([]);
    setSelectedColors([]);
    setSelectedSizes([]);
    setSelectedDiscountRanges([]);
    setMinDiscountPercent(0);
    setPage(1);
  };

  return (
    <div className="w-full bg-[#f5f5f5] pb-10">
      <div className="w-[90%] lg:w-[80%] m-auto">
        <div className="pb-[50px]">
          <h1 className="md:pt-[40px] font-medium text-[44px] leading-1 mb-[14px] font-Jost">
            🎁 Special Offers
          </h1>
          <Link href="/" className="text-[#55585b] hover:underline">
            Home
          </Link>
          <span className="inline-block p-[1.5px] mx-1 bg-[#a8acb0] rounded-full"></span>
          <span className="text-[#55585b]">Special Offers</span>
        </div>

        <div className="w-full flex flex-col lg:flex-row gap-8">
          {/* sidebar */}
          <aside className="w-full lg:w-[270px] !rounded bg-white p-4 space-y-6 shadow">
            {/* Clear Filters Button */}
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-Poppins font-medium">Filters</h3>
              <button
                onClick={clearAllFilters}
                className="text-sm text-red-600 hover:text-red-800 underline"
              >
                Clear All
              </button>
            </div>

            {/* Minimum Discount Filter */}
            <div>
              <h3 className="text-xl font-Poppins font-medium border-b border-b-slate-300 pb-1">
                Minimum Discount
              </h3>
              <div className="mt-4 space-y-2">
                <input
                  type="range"
                  min="0"
                  max="90"
                  step="5"
                  value={minDiscountPercent}
                  onChange={(e) => setMinDiscountPercent(Number(e.target.value))}
                  className="w-full accent-red-600"
                />
                <div className="flex justify-between text-sm text-gray-600">
                  <span>0%</span>
                  <span className="font-semibold text-red-600">{minDiscountPercent}% off</span>
                  <span>90%</span>
                </div>
              </div>
            </div>

            {/* Discount Range Filter */}
            <div>
              <h3 className="text-xl font-Poppins font-medium border-b border-b-slate-300 pb-1">
                Discount Range
              </h3>
              <ul className="space-y-2 !mt-3">
                {discountRanges.map((range, index) => (
                  <li key={index} className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-700">
                      <input
                        type="checkbox"
                        checked={selectedDiscountRanges.includes(range.label)}
                        onChange={() => toggleDiscountRange(range.label)}
                        className="accent-red-600"
                      />
                      <span className="text-red-600 font-medium">{range.label}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>

            {/* Price Filter */}
            <div>
              <h3 className="text-xl font-Poppins font-medium">Price Filter</h3>
              <div className="ml-2 mt-4">
                <Range
                  step={1}
                  min={MIN}
                  max={MAX}
                  values={tempPriceRange}
                  onChange={(values) => {
                    const [min, max] = values;
                    setTempPriceRange([min, max]);
                  }}
                  renderTrack={({ props, children }) => {
                    const [min, max] = tempPriceRange;
                    const percentageLeft = ((min - MIN) / (MAX - MIN)) * 100;
                    const percentageRight = ((max - MIN) / (MAX - MIN)) * 100;

                    return (
                      <div
                        {...props}
                        className="h-[6px] bg-red-200 rounded relative"
                        style={{ ...props.style }}
                      >
                        <div
                          className="absolute h-full bg-red-600 rounded"
                          style={{
                            left: `${percentageLeft}%`,
                            width: `${percentageRight - percentageLeft}%`,
                          }}
                        />
                        {children}
                      </div>
                    );
                  }}
                  renderThumb={({ props }) => {
                    const { key, ...rest } = props;
                    return (
                      <div
                        key={key}
                        {...rest}
                        className="w-[16px] h-[16px] bg-red-600 rounded-full shadow focus:outline-none focus:ring-2 focus:ring-red-400"
                      />
                    );
                  }}
                />
              </div>

              <div className="flex justify-between items-center mt-4">
                <div className="text-sm text-gray-600">
                  ${tempPriceRange[0]} - ${tempPriceRange[1]}
                </div>
                <button
                  onClick={() => {
                    setPriceRange(tempPriceRange);
                    setPage(1);
                  }}
                  className="text-sm px-4 py-1 bg-gray-200 hover:bg-red-600 hover:text-white rounded transition-colors"
                >
                  Apply
                </button>
              </div>
            </div>

            {/* Categories */}
            <div>
              <h3 className="text-xl font-Poppins font-medium border-b border-b-slate-300 pb-1">
                Categories
              </h3>
              <ul className="space-y-2 !mt-3">
                {categoriesLoading ? (
                  <p className="text-sm text-gray-500">Loading categories...</p>
                ) : categoriesError ? (
                  <div className="text-sm text-red-500">
                    <p>Failed to load categories</p>
                    {categoriesError.message?.includes('429') && (
                      <p className="text-xs mt-1">Rate limited - please wait a moment</p>
                    )}
                  </div>
                ) : categoriesData?.categories?.length > 0 ? (
                  categoriesData.categories.map((category: any) => (
                    <li
                      key={category}
                      className="flex items-center justify-between"
                    >
                      <label className="flex items-center gap-3 text-sm text-gray-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedCategories.includes(category)}
                          onChange={() => toggleCategory(category)}
                          className="accent-red-600"
                        />
                        {category}
                      </label>
                    </li>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">No categories available</p>
                )}
              </ul>
            </div>

            {/* Colors */}
            <div>
              <h3 className="text-xl font-Poppins font-medium border-b border-b-slate-300 pb-1 mt-6">
                Filter by Color
              </h3>
              <ul className="space-y-2 !mt-3">
                {colors.map(color => (
                  <li key={color.name} className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-700">
                      <input
                        type="checkbox"
                        checked={selectedColors.includes(color.name)}
                        onChange={() => toggleColor(color.name)}
                        className="accent-red-600"
                      />
                      <span
                        className="w-[16px] h-[16px] rounded-full border border-gray-200"
                        style={{ backgroundColor: color.code }}
                      />
                      {color.name}
                    </label>
                  </li>
                ))}
              </ul>
            </div>

            {/* Sizes */}
            <div>
              <h3 className="text-xl font-Poppins font-medium border-b border-b-slate-300 pb-1 mt-6">
                Filter by Size
              </h3>
              <ul className="space-y-2 !mt-3">
                {sizes.map(size => (
                  <li key={size} className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-700">
                      <input
                        type="checkbox"
                        checked={selectedSizes.includes(size)}
                        onChange={() => toggleSize(size)}
                        className="accent-red-600"
                      />
                      {size}
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* Main content */}
          <div className="flex-1 px-2 lg:px-3">
            {/* Debug info */}
            <div className="mb-4 p-3 bg-gray-100 rounded text-xs space-y-1">
              <p><strong>Offers count:</strong> {products.length}</p>
              <p><strong>Total offers:</strong> {total}</p>
              <p><strong>Loading:</strong> {isProductLoading ? 'Yes' : 'No'}</p>
              <p><strong>Current filters:</strong> Categories({selectedCategories.length}), Colors({selectedColors.length}), Sizes({selectedSizes.length})</p>
              <p><strong>Price Range:</strong> ${priceRange[0]} - ${priceRange[1]}</p>
              <p><strong>Min Discount:</strong> {minDiscountPercent}%</p>
              <p><strong>Current Page:</strong> {page} / {totalPages}</p>
              {error && <p className="text-red-600"><strong>Error:</strong> {error}</p>}
            </div>

            {isProductLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
                {Array.from({ length: 12 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-[250px] bg-gray-300 animate-pulse rounded-xl"
                  ></div>
                ))}
              </div>
            ) : error ? (
              <div className="text-center py-8">
                <p className="text-lg text-red-600">Error loading offers</p>
                <p className="text-sm text-gray-500 mt-2">{error}</p>
                <button
                  onClick={() => debouncedFetchOffers()}
                  className="mt-4 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
                >
                  Retry
                </button>
              </div>
            ) : products.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
                {products.map((product) => (
                  <OfferProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-lg text-gray-600">No Offers found!</p>
                <p className="text-sm text-gray-500 mt-2">
                  Try adjusting your filters or check back later for new deals
                </p>
                <button
                  onClick={clearAllFilters}
                  className="mt-4 px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
                >
                  Clear All Filters
                </button>
              </div>
            )}

            {/* Pagination */}
            {!isProductLoading && products.length > 0 && totalPages > 1 && (
              <div className="flex justify-center items-center mt-8 space-x-2">
                <button
                  onClick={() => setPage(page - 1)}
                  disabled={page <= 1}
                  className="px-3 py-2 bg-gray-200 text-gray-600 rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-300"
                >
                  Previous
                </button>
                
                <span className="px-4 py-2 text-sm text-gray-600">
                  Page {page} of {totalPages}
                </span>
                
                <button
                  onClick={() => setPage(page + 1)}
                  disabled={page >= totalPages}
                  className="px-3 py-2 bg-gray-200 text-gray-600 rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-300"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OfferPage;