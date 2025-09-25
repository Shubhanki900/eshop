'use client';
import React, { useEffect, useState } from 'react';
import { AlignLeft, ChevronDown, Heart, ShoppingCart, User } from 'lucide-react';
import { navItems } from 'apps/user-ui/src/configs/constants';
import Link from 'next/link';
import ProfileIcon from 'apps/user-ui/src/assets/svgs/profile-icon';
import useUser from 'apps/user-ui/src/hooks/useUser';

const categories = [
  "Electronics",
  "Fashion & Clothing", 
  "Home & Garden",
  "Sports & Outdoors",
  "Books & Media",
  "Health & Beauty",
  "Toys & Games",
  "Automotive",
  "Jewelry & Watches",
  "Food & Beverages",
  "Pet Supplies",
  "Office Supplies"
];

const HeaderBottom = () => {
  const [show, setShow] = useState(false);
  const [isSticky, setIsSticky] = useState(false);
  const { user, isLoading } = useUser();

  // Track scroll position
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 100) {
        setIsSticky(true);
      } else {
        setIsSticky(false);
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className={`w-full bg-white transition-all duration-300 ${
      isSticky ? "fixed top-0 left-0 z-[100] shadow-lg" : "relative"
    } border-t border-gray-200`}>
      <div className="w-[90%] m-auto flex items-center justify-between py-3">
        {/* All Departments Dropdown */}
        <div className="relative">
          <button 
            className="bg-blue-500 text-white px-6 py-3 rounded-full flex items-center gap-2 hover:bg-blue-600 transition-colors"
            onClick={() => setShow(!show)}
          >
            <AlignLeft size={20} />
            <span className="font-medium">All Departments</span>
            <ChevronDown size={20} />
          </button>

          {/* Dropdown menu */}
          {show && (
            <div className="absolute top-full left-0 mt-1 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
              <div className="py-2">
                {categories.map((category, index) => (
                  <Link 
                    key={index}
                    href={`/category/${category.toLowerCase().replace(/\s+/g, '-')}`}
                    className="block px-4 py-2 text-gray-700 hover:bg-gray-100 hover:text-blue-600 transition-colors"
                  >
                    {category}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Navigation Links */}
        <div className="flex items-center justify-between gap-8">
          {navItems.map((item, index) => (
            <Link
              key={index}
              href={item.href}
              className="text-gray-900 font-medium hover:text-blue-600 transition-colors"
            >
              {item.tittle}
            </Link>
          ))}
        </div>

        {/* User Profile and Actions - Only show when sticky */}
        {isSticky && (
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              {!isLoading && user ? (
                <Link href="/profile" className="flex items-center gap-2">
                  <User size={20} className="text-gray-800" />
                  <div className="text-right">
                    <div className="text-sm text-gray-800">Hello,</div>
                    <div className="font-semibold text-gray-800">{user?.name?.split(" ")[0]}</div>
                  </div>
                </Link>
              ) : (
                <Link href="/login" className="flex items-center gap-2">
                  <User size={20} className="text-gray-800" />
                  <div className="text-right">
                    <div className="text-semibold text-gray-800">Hello,</div>
                    <div className="font-semibold text-gray-800">{isLoading ? "..." : "Sign In"}</div>
                  </div>
                </Link>
              )}
            </div>

            <Link href="/wishlist" className="relative">
              <Heart size={24} className="text-gray-700" />
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">1</span>
            </Link>

            <Link href="/cart" className="relative">
              <ShoppingCart size={24} className="text-gray-700" />
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">2</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default HeaderBottom;