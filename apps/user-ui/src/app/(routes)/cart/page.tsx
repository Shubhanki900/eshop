'use client';
import useDeviceTracking from 'apps/user-ui/src/hooks/useDeviceTracking';
import useLocationTracking from 'apps/user-ui/src/hooks/useLocatoinTracking';
import useUser from 'apps/user-ui/src/hooks/useUser';
import { useRouter } from 'next/navigation';
import Link from 'next/link'
import React, { useState } from 'react';
import { useStore } from 'apps/user-ui/src/store';
import Image from 'next/image';
import { Loader2 } from 'lucide-react';

const CartPage = () => {
  const router = useRouter();
  const { user } = useUser();
  const location = useLocationTracking();
  const deviceInfo = useDeviceTracking();
  const cart = useStore( ( state: any ) => state.cart );
  const [discountedProductId, setDiscountedProductId] = useState("");  
  const removeFromCart = useStore((state: any) => state.removeFromCart);
  const [ loading, setLoading ] = useState( false );
  const [discountAmount, setDiscountAmount] = useState(0);
  const [ discountPercent, setDiscountPercent ] = useState( 0 );
  const [couponCode, setCouponCode] = useState("");  
  const [ selectedAddress, setSelectedAddress] = useState( "" );
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("online");
    
   const decreaseQuantity = (id: string) => {
    useStore.setState((state: any) => ({
      cart: state.cart.map((item: any) =>
        item.id === id && item.quantity > 1
          ? { ...item, quantity: item.quantity - 1 }
          : item
      ),
    }));
  };

  const increaseQuantity = (id: string) => {
    useStore.setState((state: any) => ({
      cart: state.cart.map((item: any) =>
        item.id === id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ),
    }));
    };
    const removeItem = (id: string) => {
    removeFromCart(id, user, location, deviceInfo);
  };

  const subtotal = cart.reduce(
    (total: number, item: any) => total + item.quantity * item.sale_price,
    0
  );

  return (
    <div className="w-full bg-white">
      <div className="md:w-[80%] w-[95%] mx-auto min-h-screen">
        <div className="pb-[50px]">
          <h1 className="md:pt-[50px] font-medium text-[44px] leading-[1] mb-[16px] font-Jost">
            Shopping Cart
                  </h1>
                   <Link href="/" className="text-[#55585b] hover:underline">
            Home
          </Link>
          <span className="inline-block p-[1.5px] mx-1 bg-[#a8acb0] rounded-full"></span>
          <span className="text-[#55585b]">Cart</span>
              </div>
               {cart.length === 0 ? (
          <div className="text-center text-gray-600 text-lg">
            Your cart is empty! Start adding products.
          </div>
        ) : (
          <div className="lg:flex items-start gap-10">
            <table className="w-full lg:w-[70%] border-collapse">
              <thead className="bg-[#f1f3f4] rounded">
                <tr>
                  <th className="py-3 text-left pl-6 align-middle">Product</th>
                  <th className="py-3 text-center align-middle">Price</th>
                  <th className="py-3 text-center align-middle">Quantity</th>
                  <th className="py-3 text-center align-middle"></th>
                </tr>
                              </thead>
                               <tbody>
          {cart?.map((item: any) => (
            <tr
              key={item.id}
              className="border-b border-b-[#00000000]"
            >
              <td className="flex items-center gap-4 p-4">
                <Image
                  src={item?.images[0]?.url}
                  alt={item.title}
                  width={80}
                  height={80}
                  className="rounded"
                      />
                       <div className="flex flex-col">
                          <span className="font-medium">{ item.title }</span>
                               {item?.selectedOptions && (
                    <div className="text-sm text-gray-500">
                      {item?.selectedOptions?.color && (
                        <span>
                          Color:
                        </span>
                      )}
                      <span
                        style={{
                          backgroundColor:
                            item?.selectedOptions?.color,
                          width: "12px",
                          height: "12px",
                          borderRadius: "100",
                          display: "inline-block",
                        }}
                      ></span>
                    </div>
                  )}
                  {item?.selectedOptions?.size && (
                    <span className="ml-2">
                      Size: {item?.selectedOptions?.size}
                    </span>
                  )}
                </div>
                  </td>
                  <td className="px-6 text-lg text-center">
              {item?.id === discountedProductId ? (
                <div className="flex flex-col items-center">
                  <span className="line-through text-gray-500 text-sm">
                    ${item.sale_price.toFixed(2)}
                  </span>
                  <span className="text-xs text-green-700 bg-green-100 px-2 py-1 rounded">
                    Discount Applied
                  </span>
                </div>
              ) : (
                <div> <span>${item.sale_price.toFixed(2)}</span></div>
              )}
                  </td>
                   <td>
                    <div className="flex justify-center items-center">
                      <button
                        className="text-[#000] cursor-pointer text-xl"
                        onClick={() => decreaseQuantity(item.id)}
                      >
                        -
                      </button>
                      <span className="px-4">{item.quantity}</span>
                      <button
                        className="text-[#000] cursor-pointer text-xl"
                        onClick={() => increaseQuantity(item.id)}
                      >
                        +
                      </button>
                    </div>
                  </td>
                   <td className="text-center">
                <button
                  className="text-[#818487] cursor-pointer hover:text-[#ff1826] transition duration-200"
                  onClick={() => removeItem(item?.id)}
                >
                  × Remove
                </button>
              </td>
            </tr>
          ))}
        </tbody>
                          </table>
               <div className="p-6 shadow-md w-full lg:w-[30%] bg-[#f9f9f9]">
      {discountAmount > 0 && (
        <div className="flex justify-between items-center text-sm">
          <span className="font-jost">
            Discount ({discountPercent}%)
          </span>
          <span className="text-green-600">
            - ${discountAmount.toFixed(2)}
          </span>
        </div>
                              ) }
                               
    <div className="flex justify-between items-center text-[#010f1c] text-[20px] font-[550] pb-3">
      <span className="font-jost">Subtotal</span>
      <span>${(subtotal - discountAmount).toFixed(2)}</span>
    </div>
    
    <hr className="my-4 text-slate-200" />
    <div className="mb-4">
                <h4 className="mb-[7px] font-[500] text-[15px]">
                  Have a Coupon?
                </h4>
                <div className="flex">
                  <input 
                    type="text" 
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Enter coupon code"
                    className="flex-1 border border-gray-300 rounded-l-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button className="bg-blue-600 text-white px-4 py-2 rounded-r-lg hover:bg-blue-700 transition-colors">
                    Apply
                  </button>
                </div>
              </div>
      
       <div className="bg-white rounded-lg shadow-sm p-6 mb-4">
              <h3 className="font-semibold mb-3">Select Shipping Address</h3>
              <select
                value={selectedAddress}
                onChange={(e) => setSelectedAddress(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Choose an address</option>
                <option value="Home - New York - USA">Home - New York - USA</option>
                <option value="Work - California - USA">Work - California - USA</option>
                <option value="Other - Texas - USA">Other - Texas - USA</option>
              </select>
            </div>

            {/* Payment Method Section */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="font-semibold mb-3">Select Payment Method</h3>
              <select
                value={selectedPaymentMethod}
                onChange={(e) => setSelectedPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Choose payment method</option>
                <option value="online">Online Payment</option>
                <option value="cod">Cash on Delivery</option>
              </select>
                </div>
                <hr className="my-4 text-slate-200" />
              
              <div className="flex justify-between items-center text-[#010f1c] text-[20px] font-[550] pb-3">
                <span className="font-jost">Total</span>
                <span>${(subtotal - discountAmount).toFixed(2)}</span>
                </div>
                  <button
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 cursor-pointer mt-4 py-3 bg-[#010f1c] text-white hover:bg-[#0989FF] transition-colors"
              >
                {loading && <Loader2 className="animate-spin w-5 h-5" />}
                {loading ? "Redirecting..." : "Proceed to Checkout"}
              </button>
              </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default CartPage;