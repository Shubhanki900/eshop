'use client';
import Link from 'next/link';
import React, { useState, useEffect } from 'react';
import { HeartIcon, Search } from "lucide-react";
import ProfileIcon from '../../../assets/svgs/profile-icon';
import CartIcon from 'apps/user-ui/src/assets/svgs/cart-icon';
import HeaderBottom from './header-bottom';
import useUser from 'apps/user-ui/src/hooks/useUser';
import { useStore } from 'apps/user-ui/src/store';

const Header = () => {
    // Updated to match useUser hook structure: { user, isLoading, isError, refetch }
    const { user, isLoading, isError, refetch } = useUser();
    const wishlist = useStore((state: any) => state.wishlist);
    const cart = useStore((state: any) => state.cart);

    const [searchQuery, setSearchQuery] = useState("");
    const [suggestions, setSuggestions] = useState<any[]>([]);
    const [loadingSuggestions, setLoadingSuggestions] = useState(false);

    // Debug logging to see what's happening
    useEffect(() => {
        console.log('Header - User data:', user);
        console.log('Header - User structure:', JSON.stringify(user, null, 2));
        console.log('Header - Is loading:', isLoading);
        console.log('Header - Error:', isError);
    }, [user, isLoading, isError]);

    // Check for login flag and refetch if needed
    useEffect(() => {
        const justLoggedIn = sessionStorage.getItem('justLoggedIn');
        if (justLoggedIn) {
            sessionStorage.removeItem('justLoggedIn');
            // Use refetch from useUser hook
            refetch();
            // Force a small delay then reload if user data is still not available
            setTimeout(() => {
                if (!user && !isLoading) {
                    window.location.reload();
                }
            }, 1000);
        }
    }, [user, isLoading, refetch]);

    const handleSearchClick = async () => {
        if (!searchQuery.trim()) return;
        
        setLoadingSuggestions(true);
        try {
            // API call to search for products
            const response = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`);
            const data = await response.json();
            setSuggestions(data.products || []);
        } catch (error) {
            console.error('Search error:', error);
            setSuggestions([]);
        } finally {
            setLoadingSuggestions(false);
        }
    };

    const handleSearchKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleSearchClick();
        }
    };

    const handleSearchInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchQuery(e.target.value);
        if (!e.target.value.trim()) {
            setSuggestions([]);
        }
    };

    // Auto-search with debounce
    useEffect(() => {
        const debounceTimer = setTimeout(() => {
            if (searchQuery.length > 2) {
                handleSearchClick();
            }
        }, 300);

        return () => clearTimeout(debounceTimer);
    }, [searchQuery]);

    return (
        <div className='w-full bg-white'>
            <div className='w-[80%] py-5 m-auto flex items-center justify-between'>
                <div>
                    <Link href={"/"}>
                        <span className="text-3xl font-[500]">Eshop</span>
                    </Link>
                </div>
                <div className='w-[50%] relative'>
                    <input 
                        type="text" 
                        placeholder='Search for products...' 
                        value={searchQuery}
                        onChange={handleSearchInputChange}
                        onKeyPress={handleSearchKeyPress}
                        className='w-full px-4 font-poppins font-medium border-[2.5px] border-[#3489FF] outline-none h-[45px]' 
                    />
                    <div 
                        className='w-[60px] cursor-pointer flex items-center justify-center h-[45px] bg-[#3489FF] absolute top-0 right-0'
                        onClick={handleSearchClick}
                    >
                        <Search color="#fff"/>
                    </div>
                    
                    {/* Search Suggestions Dropdown */}
                    {suggestions.length > 0 && (
                        <div className='absolute top-[45px] left-0 w-full bg-white border border-gray-200 rounded-b-md shadow-lg z-50 max-h-60 overflow-y-auto'>
                            {loadingSuggestions ? (
                                <div className='p-4 text-center text-gray-500'>Loading...</div>
                            ) : (
                                suggestions.map((product: any, index: number) => (
                                    <Link 
                                        key={product.id || index}
                                        href={`/product/${product.id}`}
                                        className='block p-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0'
                                        onClick={() => setSuggestions([])}
                                    >
                                        <div className='flex items-center gap-3'>
                                            {product.image && (
                                                <img 
                                                    src={product.image} 
                                                    alt={product.name}
                                                    className='w-8 h-8 object-cover rounded'
                                                />
                                            )}
                                            <div>
                                                <div className='font-medium text-sm'>{product.name}</div>
                                                <div className='text-xs text-gray-500'>${product.price}</div>
                                            </div>
                                        </div>
                                    </Link>
                                ))
                            )}
                        </div>
                    )}
                </div>
                <div className='flex items-center gap-8'>
                     <div className="flex items-center gap-8">
        <div className="flex items-center gap-2">
          {!isLoading && user ? (
            <>
              <Link href={"/profile"}>
                <ProfileIcon />
              </Link>
              <Link href={"/profile"}>
                <span className="block font-medium">Hello,</span>
                                        <span className="font-semibold">{ user?.name?.split(" ")[0] }</span>
              </Link>
            </>
                            ): (
                                    <>
            <Link
              href={"/login"}
              className="border-2 w-[50px] h-[50px] flex items-center justify-center"
            >
              <ProfileIcon />
                                    </Link>
                                     <Link href={"/login"}>
          <span className="font-semibold">Hello,</span>
          <span className="font-semibold"> {isLoading ? "..." : "Sign In"}</span>
                                        </Link>
                                        </>
          )}
                                    
        </div>

       
      </div>
                    <div className='flex items-center gap-5'>
                        <Link href={"/wishlist"} className='relative'>
                            <HeartIcon />
                            <div className='w-6 h-6 border-2 border-white bg-red-500 rounded-full flex items-center justify-center absolute top-[-10px] right-[-10px]'>
                                <span className='text-white font-medium text-sm'>{wishlist?.length || 0}</span>
                            </div>
                        </Link>
                        <Link href={"/cart"} className='relative'>
                            <CartIcon/>
                            <div className='w-6 h-6 border-2 border-white bg-red-500 rounded-full flex items-center justify-center absolute top-[-10px] right-[-10px]'>
                                <span className='text-white font-medium text-sm'>{cart?.length || 0}</span>
                            </div>
                        </Link>
                    </div>
                </div>
            </div>
            <div className='border-b border-b-[#99999938]'/>
            <HeaderBottom/>
        </div>
    )
}

export default Header;