"use client";
import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import axiosInstance from "apps/user-ui/src/utils/axiosInstance";
import Link from "next/link";
import { category } from "apps/user-ui/src/configs/categories";
import { countries } from "apps/user-ui/src/configs/countries";
import ShopCard from "../../shared/components/cards/shop-card";

type Shop = {
  id: string;
  name: string;
  bio?: string;
  avatar?: {
    url: string;
    file_id?: string;
  };
  coverBanner?: string;
  address?: string;
  followers: number;
  ratings: number;
  category?: string;
  totalSales?: number;
  _count?: {
    products?: number;
    orders?: number;
  };
};

type FilteredShopsResponse = {
  success: boolean;
  shops?: Shop[];
  products?: Shop[];
  data?: Shop[] | {
    shops?: Shop[];
    products?: Shop[];
  };
  total: number;
  pagination: {
    totalPages: number;
    total: number;
    page: number;
    limit: number;
  };
};

const ShopsPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [isShopLoading, setIsShopLoading] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [shops, setShops] = useState<Shop[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState<string | null>(null);
  
  const [categoriesData, setCategoriesData] = useState<{ categories: { value: string; label: string }[] } | null>(null);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  
  const [countriesData, setCountriesData] = useState<{ countries: { value: string; label: string }[] } | null>(null);
  const [isLoadingCountries, setIsLoadingCountries] = useState(true);

  // Initialize filters from URL params
  useEffect(() => {
    const categoriesParam = searchParams.get('categories');
    const countriesParam = searchParams.get('countries');
    const pageParam = searchParams.get('page');
    
    if (categoriesParam) {
      setSelectedCategories(categoriesParam.split(',').filter(Boolean));
    }
    
    if (countriesParam) {
      setSelectedCountries(countriesParam.split(',').filter(Boolean));
    }

    if (pageParam) {
      const pageNum = Number(pageParam);
      if (!isNaN(pageNum) && pageNum > 0) {
        setPage(pageNum);
      }
    }
  }, [searchParams]);

  // Load categories
  useEffect(() => {
    const loadCategories = async () => {
      try {
        setIsLoadingCategories(true);
        
        if (category && Array.isArray(category)) {
          setCategoriesData({ categories: category });
        } else {
          try {
            const res = await axiosInstance.get('/product/api/get-categories');
            setCategoriesData(res.data);
          } catch (apiError) {
            console.warn('Could not fetch categories from API, using fallback');
            setCategoriesData({ 
              categories: [
                { value: "electronics", label: "Electronics" },
                { value: "fashion", label: "Fashion" },
                { value: "home", label: "Home & Garden" },
                { value: "books", label: "Books" },
                { value: "sports", label: "Sports" }
              ] 
            });
          }
        }
      } catch (error) {
        console.error('Failed to load categories:', error);
        setCategoriesData({ categories: [] });
      } finally {
        setIsLoadingCategories(false);
      }
    };

    loadCategories();
  }, []);

  // Load countries
  useEffect(() => {
    const loadCountries = async () => {
      try {
        setIsLoadingCountries(true);
        
        if (countries && Array.isArray(countries)) {
          setCountriesData({ countries: countries });
        } else {
          setCountriesData({ 
            countries: [
              { value: "us", label: "United States" },
              { value: "uk", label: "United Kingdom" },
              { value: "ca", label: "Canada" },
              { value: "de", label: "Germany" },
              { value: "fr", label: "France" }
            ] 
          });
        }
      } catch (error) {
        console.error('Failed to load countries:', error);
        setCountriesData({ countries: [] });
      } finally {
        setIsLoadingCountries(false);
      }
    };

    loadCountries();
  }, []);

  // Update URL with current filters
  const updateURL = useCallback(() => {
    const params = new URLSearchParams();
    
    if (selectedCategories.length > 0) {
      params.set("categories", selectedCategories.join(","));
    }
    if (selectedCountries.length > 0) {
      params.set("countries", selectedCountries.join(","));
    }
    params.set("page", page.toString());

    router.replace(`/shops?${decodeURIComponent(params.toString())}`);
  }, [selectedCategories, selectedCountries, page, router]);

  // Fetch shops based on filters
  const fetchFilteredShops = useCallback(async () => {
    setIsShopLoading(true);
    setError(null);
    
    try {
      const query = new URLSearchParams();
      query.set("page", page.toString());
      query.set("limit", "12");
      
      if (selectedCategories.length > 0) {
        query.set("categories", selectedCategories.join(","));
      }
      if (selectedCountries.length > 0) {
        query.set("countries", selectedCountries.join(","));
      }

      const queryString = query.toString();
      console.log("🔍 Fetching shops with query:", queryString);

      // Try multiple endpoints with better error handling
      const endpoints = [
        `/product/api/get-filtered-shops?${queryString}`,
        `/product/api/get-all-shops?${queryString}`,
        `/product/api/top-shops?limit=12`,
      ];

      let res: any = null;
      let lastError: any = null;

      for (let i = 0; i < endpoints.length; i++) {
        try {
          console.log(`📡 Trying endpoint ${i + 1}/${endpoints.length}: ${endpoints[i]}`);
          res = await axiosInstance.get<FilteredShopsResponse>(endpoints[i]);
          console.log(`✅ Endpoint ${i + 1} succeeded:`, res.data);
          break;
        } catch (endpointError: any) {
          lastError = endpointError;
          console.log(`❌ Endpoint ${i + 1} failed:`, endpointError.response?.status, endpointError.response?.data || endpointError.message);
          if (i === endpoints.length - 1) {
            throw lastError;
          }
        }
      }

      if (!res) {
        throw new Error("All endpoints failed");
      }
      
      if (res.data) {
        // Extract shops data from various response formats
        let shopsData: Shop[] = [];
        
        if (res.data.success && res.data.shops) {
          shopsData = res.data.shops;
        } else if (res.data.shops && Array.isArray(res.data.shops)) {
          shopsData = res.data.shops;
        } else if (Array.isArray(res.data)) {
          shopsData = res.data;
        } else if (res.data.data) {
          if (Array.isArray(res.data.data)) {
            shopsData = res.data.data;
          } else if (res.data.data.shops) {
            shopsData = res.data.data.shops;
          }
        }
        
        const totalCount = res.data.total || shopsData.length;
        const pagination = res.data.pagination;
        
        console.log("📦 Extracted shop data:", {
          shopsDataLength: shopsData.length,
          totalCount,
          pagination,
          sampleShop: shopsData[0]
        });
        
        setShops(shopsData);
        
        const calculatedTotalPages = pagination?.totalPages || Math.ceil(totalCount / 12);
        setTotalPages(calculatedTotalPages > 0 ? calculatedTotalPages : 1);
        
        console.log(`📦 Loaded ${shopsData.length} shops, Total: ${totalCount}, Pages: ${calculatedTotalPages}`);
      } else {
        console.warn("No data in response");
        setShops([]);
        setTotalPages(1);
      }
    } catch (error: any) {
      console.error("❌ Failed to fetch shops", error);
      
      let errorMessage = "Unknown error occurred";
      
      if (error.response) {
        const status = error.response.status;
        const message = error.response.data?.message || 'Unknown error';
        
        if (status === 404) {
          errorMessage = "Shop endpoints not found. Please check your API configuration.";
        } else if (status === 429) {
          errorMessage = "Too many requests. Please wait a moment and try again.";
        } else if (status === 500) {
          errorMessage = "Server error. Please try again later.";
        } else {
          errorMessage = `API Error: ${status} - ${message}`;
        }
        
        console.error("Response error details:", {
          status,
          statusText: error.response.statusText,
          data: error.response.data,
          headers: error.response.headers,
        });
      } else if (error.request) {
        errorMessage = "Network Error: No response from server. Check your connection and API URL.";
        console.error("Request error details:", error.request);
      } else {
        errorMessage = `Request Error: ${error.message}`;
        console.error("General error details:", error);
      }
      
      setError(errorMessage);
      setShops([]);
      setTotalPages(1);
    } finally {
      setIsShopLoading(false);
    }
  }, [selectedCategories, selectedCountries, page]);

  // Debounce shop fetching
  const debouncedFetchShops = useMemo(() => {
    let timeoutId: NodeJS.Timeout;
    return () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(fetchFilteredShops, 500);
    };
  }, [fetchFilteredShops]);

  // Fetch shops when filters change
  useEffect(() => {
    debouncedFetchShops();
  }, [debouncedFetchShops]);

  // Update URL when filters change
  useEffect(() => {
    const timeoutId = setTimeout(updateURL, 300);
    return () => clearTimeout(timeoutId);
  }, [updateURL]);

  // Reset page when filters change
  useEffect(() => {
    if (page !== 1) {
      setPage(1);
    }
  }, [selectedCategories, selectedCountries]);
  
  const toggleCategory = (value: string) => {
    setSelectedCategories((prev) =>
      prev.includes(value)
        ? prev.filter((cat) => cat !== value)
        : [...prev, value]
    );
  };

  const toggleCountry = (value: string) => {
    setSelectedCountries((prev) =>
      prev.includes(value)
        ? prev.filter((cou) => cou !== value)
        : [...prev, value]
    );
  };

  const clearAllFilters = () => {
    setSelectedCategories([]);
    setSelectedCountries([]);
    setPage(1);
  };

  return (
    <div className="w-full bg-[#f5fff5] pb-10">
      <div className="w-[90%] lg:w-[80%] m-auto">
        <div className="pb-[50px]">
          <h1 className="md:pt-[40px] font-medium text-[44px] leading-1 mb-[14px] font-Jost">
            All Shops
          </h1>
          <Link href="/" className="text-[#55585b] hover:underline">
            Home
          </Link>
          <span className="inline-block p-[1.5px] mx-1 bg-[#a8acb0] rounded-full"></span>
          <span className="text-[#55585b]">All Shops</span>
        </div>

        <div className="w-full flex flex-col lg:flex-row gap-8">
          {/* Sidebar */}
          <aside className="w-full lg:w-[270px] !rounded bg-white p-4 space-y-6 shadow">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-Poppins font-medium">Filters</h3>
              <button
                onClick={clearAllFilters}
                className="text-sm text-red-600 hover:text-red-800 underline"
              >
                Clear All
              </button>
            </div>

            {/* Categories */}
            <div>
              <h3 className="text-xl font-Poppins font-medium border-b border-b-slate-300 pb-1">
                Categories
              </h3>
              <ul className="space-y-2 !mt-3">
                {isLoadingCategories ? (
                  <div className="text-sm text-gray-500">Loading categories...</div>
                ) : categoriesData?.categories && categoriesData.categories.length > 0 ? (
                  categoriesData.categories.map((categoryItem) => (
                    <li key={categoryItem.value} className="flex items-center justify-between">
                      <label className="flex items-center gap-3 text-sm text-gray-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedCategories.includes(categoryItem.value)}
                          onChange={() => toggleCategory(categoryItem.value)}
                          className="accent-blue-600"
                        />
                        {categoryItem.label}
                      </label>
                    </li>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">No categories available</p>
                )}
              </ul>
            </div>

            {/* Countries */}
            <div>
              <h3 className="text-xl font-Poppins font-medium border-b border-b-slate-300 pb-1">
                Countries
              </h3>
              <ul className="space-y-2 !mt-3">
                {isLoadingCountries ? (
                  <div className="text-sm text-gray-500">Loading countries...</div>
                ) : countriesData?.countries && countriesData.countries.length > 0 ? (
                  countriesData.countries.map((countryItem) => (
                    <li key={countryItem.value} className="flex items-center justify-between">
                      <label className="flex items-center gap-3 text-sm text-gray-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedCountries.includes(countryItem.value)}
                          onChange={() => toggleCountry(countryItem.value)}
                          className="accent-blue-600"
                        />
                        {countryItem.label}
                      </label>
                    </li>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">No countries available</p>
                )}
              </ul>
            </div>
          </aside>

          {/* Main content */}
          <div className="flex-1 px-2 lg:px-3">
            {/* Loading State */}
            {isShopLoading ? (
              <div>
                <div className="mb-4 text-center">
                  <p className="text-lg text-blue-600">🔄 Loading shops...</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
                  {Array.from({ length: 12 }).map((_, index) => (
                    <div
                      key={index}
                      className="h-[250px] bg-gray-300 animate-pulse rounded-xl"
                    ></div>
                  ))}
                </div>
              </div>
            ) : error ? (
              /* Error State */
              <div className="text-center py-8">
                <div className="mb-4">
                  <p className="text-lg text-red-600">❌ Error loading shops</p>
                  <p className="text-sm text-gray-500 mt-2 max-w-2xl mx-auto">{error}</p>
                </div>
                <div className="space-y-2">
                  <button
                    onClick={() => debouncedFetchShops()}
                    className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors mr-2"
                  >
                    🔄 Retry
                  </button>
                  <button
                    onClick={clearAllFilters}
                    className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
                  >
                    🗑️ Clear Filters
                  </button>
                </div>
              </div>
            ) : shops.length > 0 ? (
              /* Success State */
              <div>
                <div className="mb-4 text-sm text-gray-600">
                  📊 Found {shops.length} shops {selectedCategories.length > 0 || selectedCountries.length > 0 ? 'matching your filters' : 'total'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
                  {shops.map((shop) => (
                    <ShopCard key={shop.id} shop={shop} />
                  ))}
                </div>
              </div>
            ) : (
              /* Empty State */
              <div className="text-center py-8">
                <div className="mb-4">
                  <p className="text-lg text-gray-600">🏪 No Shops found!</p>
                  <p className="text-sm text-gray-500 mt-2">
                    {selectedCategories.length > 0 || selectedCountries.length > 0 
                      ? 'Try adjusting your filters to see more results'
                      : 'No shops are available in the database'
                    }
                  </p>
                </div>
                <div className="space-y-2">
                  <button
                    onClick={clearAllFilters}
                    className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors mr-2"
                  >
                    🗑️ Clear All Filters
                  </button>
                  <button
                    onClick={() => debouncedFetchShops()}
                    className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                  >
                    🔄 Refresh
                  </button>
                </div>
              </div>
            )}

            {/* Pagination */}
            {!isShopLoading && shops.length > 0 && totalPages > 1 && (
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

export default ShopsPage;