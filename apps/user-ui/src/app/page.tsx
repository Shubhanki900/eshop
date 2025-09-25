"use client";
import React from "react";
import Hero from "../shared/modules/hero";
import SectionTitle from "./shared/components/section/section-tittle";
import axiosInstance from "../utils/axiosInstance";
import { useQuery } from "@tanstack/react-query";
import ProductCard from "./shared/components/cards/r/product-cards";
import ShopCard from "./shared/components/cards/shop-card";
import { Facebook, Twitter, Linkedin, MapPin, Phone, Mail } from "lucide-react";

const Page = () => {
  // Fetch all products
  const {
    data: products,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      const res = await axiosInstance.get(
        '/product/api/get-all-products?page=1&limit=10'
      );
      return res.data.products;
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  // Fetch latest products
  const {
    data: latestProducts,
  } = useQuery({
    queryKey: ['latest-products'],
    queryFn: async () => {
      const res = await axiosInstance.get(
        '/product/api/get-all-products?page=1&limit=10&type=latest'
      );
      return res.data.products;
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  // Fetch offers
  const {
    data: offers,
    isLoading: offersLoading,
    isError: offersError,
  } = useQuery({
    queryKey: ['offers'],
    queryFn: async () => {
      console.log("🎁 Fetching offers for homepage...");
      
      const query = new URLSearchParams();
      query.set("priceRange", "0,1199");
      query.set("page", "1");
      query.set("limit", "10");
      query.set("minDiscount", "0");

      const queryString = query.toString();
      console.log("🔍 Fetching offers with query:", queryString);

      const res = await axiosInstance.get(`/product/api/get-offers?${queryString}`);
      
      console.log("✅ Offers API Response:", res.data);
      
      if (res.data && res.data.success) {
        const { products } = res.data;
        console.log(`🎁 Loaded ${products?.length || 0} offers for homepage`);
        return products || [];
      } else {
        console.warn("⚠️ Unexpected offers response structure:", res.data);
        return [];
      }
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  // Fetch shops
  const {
    data: shops,
    isLoading: shopLoading,
    isError: shopError,
  } = useQuery({
    queryKey: ['shops'],
    queryFn: async () => {
      console.log("🔍 Fetching top shops for homepage...");
      
      // Try multiple endpoints like in the shops page
      const endpoints = [
        "/product/api/get-filtered-shops?limit=5",
        "/product/api/get-all-shops?limit=5", 
        "/product/api/top-shops?limit=5",
      ];

      let res: any = null;
      let lastError: any = null;

      for (let i = 0; i < endpoints.length; i++) {
        try {
          console.log(`📡 Trying endpoint ${i + 1}/${endpoints.length}: ${endpoints[i]}`);
          res = await axiosInstance.get(endpoints[i]);
          console.log(`✅ Endpoint ${i + 1} succeeded:`, res.data);
          break;
        } catch (endpointError: any) {
          lastError = endpointError;
          console.log(`❌ Endpoint ${i + 1} failed:`, endpointError.response?.status, endpointError.message);
          if (i === endpoints.length - 1) {
            throw lastError;
          }
        }
      }

      if (!res) {
        throw new Error("All shop endpoints failed");
      }

      // Extract shops data from various response formats (same logic as shops page)
      let shopsData: any[] = [];
      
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

      console.log("📦 Extracted shop data for homepage:", {
        shopsDataLength: shopsData.length,
        sampleShop: shopsData[0]
      });

      return shopsData;
    },
    staleTime: 1000 * 60 * 2,
  });

  return (
    <div className="bg-[#f5f5f5] min-h-screen">
      <Hero />
      
      <div className="md:w-[80%] w-[90%] my-10 m-auto">
        <div className="mb-8">
          <SectionTitle title="Suggested Products" />
        </div>
        
        {/* Loading State */}
        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-4">
            {Array.from({ length: 10 }).map((_, index) => (
              <div
                key={index}
                className="h-[350px] bg-gray-300 animate-pulse rounded-lg"
              />
            ))}
          </div>
        )}

        {/* Error State */}
        {isError && (
          <div className="text-center py-10">
            <p className="text-red-500 text-lg">Failed to load products</p>
            <button 
              onClick={() => window.location.reload()}
              className="mt-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
            >
              Retry
            </button>
          </div>
        )}

        {/* Products Grid */}
        {!isLoading && !isError && products && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-4">
            {products.map((product: any) => (
              <ProductCard key={product.id || product._id} product={product} />
            ))}
          </div>
        )}

        {/* No Products State */}
        {!isLoading && !isError && products && products.length === 0 && (
          <div className="text-center py-10">
            <p className="text-gray-500 text-lg">No products found</p>
          </div>
        )}
      </div>

      {/* Latest Products Section */}
      {latestProducts && latestProducts.length > 0 && (
        <div className="md:w-[80%] w-[90%] my-10 m-auto">
          <div className="mb-8">
            <SectionTitle title="Latest Products" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-4">
            {latestProducts.map((product: any) => (
              <ProductCard 
                key={`latest-${product.id || product._id}`} 
                product={product}
                isEvent={true}
              />
            ))}
          </div>
        </div>
      )}

      {/* Top Offers Section */}
      <div className="md:w-[80%] w-[90%] my-10 m-auto">
        <div className="mb-8">
          <SectionTitle title="Top Offers" />
        </div>

        {/* Offers Loading State */}
        {offersLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-4">
            {Array.from({ length: 10 }).map((_, index) => (
              <div
                key={index}
                className="h-[350px] bg-gray-300 animate-pulse rounded-lg"
              />
            ))}
          </div>
        )}

        {/* Offers Error State */}
        {offersError && (
          <div className="text-center py-10">
            <p className="text-red-500 text-lg">Failed to load offers</p>
          </div>
        )}

        {/* Offers Grid */}
        {!offersLoading && !offersError && offers && offers.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-4">
            {offers.map((offer: any) => (
              <ProductCard 
                key={`offer-${offer.id || offer._id}`} 
                product={offer}
                isEvent={true}
              />
            ))}
          </div>
        )}

        {/* No Offers State */}
        {!offersLoading && !offersError && (!offers || offers.length === 0) && (
          <div className="text-center py-10">
            <p className="text-gray-500 text-lg">No offers available yet!</p>
          </div>
        )}
      </div>

      {/* Top Shops Section */}
      <div className="md:w-[80%] w-[90%] my-10 m-auto">
        <div className="mb-8">
          <SectionTitle title="Top Shops" />
        </div>

        {/* Shops Loading State */}
        {shopLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 2xl:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="h-[200px] bg-gray-300 animate-pulse rounded-lg"
              />
            ))}
          </div>
        )}

        {/* Shops Error State */}
        {shopError && (
          <div className="text-center py-10">
            <p className="text-red-500 text-lg">Failed to load shops</p>
          </div>
        )}

        {/* Shops Grid */}
        {!shopLoading && !shopError && shops && shops.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 2xl:grid-cols-5 gap-4">
            {shops.map((shop: any) => (
              <ShopCard key={shop.id} shop={shop} />
            ))}
          </div>
        )}

        {/* No Shops State */}
        {!shopLoading && !shopError && (!shops || shops.length === 0) && (
          <div className="text-center py-10">
            <p className="text-gray-500 text-lg">No shops available yet!</p>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="bg-gray-100 py-12 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* Company Info Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800">About Us</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Perfect ecommerce platform to start your business from scratch
              </p>
              <div className="flex space-x-4">
                <a href="#" className="text-gray-400 hover:text-blue-600 transition-colors">
                  <Facebook size={20} />
                </a>
                <a href="#" className="text-gray-400 hover:text-blue-400 transition-colors">
                  <Twitter size={20} />
                </a>
                <a href="#" className="text-gray-400 hover:text-blue-700 transition-colors">
                  <Linkedin size={20} />
                </a>
              </div>
            </div>

            {/* My Account Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800">My Account</h3>
              <ul className="space-y-2">
                <li>
                  <a href="#" className="text-gray-600 hover:text-gray-800 text-sm transition-colors">
                    Track Orders
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-600 hover:text-gray-800 text-sm transition-colors">
                    Shipping
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-600 hover:text-gray-800 text-sm transition-colors">
                    Wishlist
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-600 hover:text-gray-800 text-sm transition-colors">
                    My Account
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-600 hover:text-gray-800 text-sm transition-colors">
                    Order History
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-600 hover:text-gray-800 text-sm transition-colors">
                    Returns
                  </a>
                </li>
              </ul>
            </div>

            {/* Information Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800">Information</h3>
              <ul className="space-y-2">
                <li>
                  <a href="#" className="text-gray-600 hover:text-gray-800 text-sm transition-colors">
                    Our Story
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-600 hover:text-gray-800 text-sm transition-colors">
                    Careers
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-600 hover:text-gray-800 text-sm transition-colors">
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-600 hover:text-gray-800 text-sm transition-colors">
                    Terms & Conditions
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-600 hover:text-gray-800 text-sm transition-colors">
                    Latest News
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-600 hover:text-gray-800 text-sm transition-colors">
                    Contact Us
                  </a>
                </li>
              </ul>
            </div>

            {/* Talk To Us Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800">Talk To Us</h3>
              <p className="text-gray-600 text-sm">
                Got Questions? Call us
              </p>
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Phone size={16} className="text-gray-500" />
                  <a href="tel:+918769913548" className="text-gray-800 font-semibold hover:text-blue-600 transition-colors">
                    +91 8769913548
                  </a>
                </div>
                <div className="flex items-center space-x-2">
                  <Mail size={16} className="text-gray-500" />
                  <a href="mailto:22bec095@nith.ac.in" className="text-gray-600 hover:text-gray-800 text-sm transition-colors">
                    22bec095@nith.ac.in
                  </a>
                </div>
                <div className="flex items-start space-x-2">
                  <MapPin size={16} className="text-gray-500 mt-0.5" />
                  <div className="text-gray-600 text-sm">
                    <p>79 Sleepy Hollow St.</p>
                    <p>Jamaica, New York 11432</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Section */}
          <div className="mt-12 pt-8 border-t border-gray-200">
            <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
              <p className="text-gray-600 text-sm">
                © 2025 All Rights Reserved | Becodemy Private Ltd
              </p>
              <div className="flex space-x-6 text-sm text-gray-600">
                <a href="#" className="hover:text-gray-800 transition-colors">Privacy Policy</a>
                <a href="#" className="hover:text-gray-800 transition-colors">Terms of Service</a>
                <a href="#" className="hover:text-gray-800 transition-colors">Support</a>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Page;