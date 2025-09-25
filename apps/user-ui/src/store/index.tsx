import { create } from "zustand";
import { persist } from "zustand/middleware";

type Product = {
  id: string;
  title: string;
  price: number;
  image: string;
  quantity?: number;
  shopId: string;
}

type Store = {
  cart: Product[];
  wishlist: Product[];
  addToCart: (
    product: Product,
    user?: any,
    location?: string,
    deviceInfo?: string,
  ) => void;
  removeFromCart: (
    id: string,
    user?: any,
    location?: string,
    deviceInfo?: string,
  ) => void;
  addToWishlist: (
    product: Product,
    user?: any,
    location?: string,
    deviceInfo?: string
  ) => void;
  removeFromWishlist: (
    id: string,
    user?: any,
    location?: string,
    deviceInfo?: string
  ) => void;
};

// Mock function - replace with your actual Kafka implementation
const sendKafkaEvent = (eventData: any) => {
  console.log("Kafka event:", eventData);
  // Your actual Kafka event sending logic here
};

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      cart: [],
      wishlist: [],
      
      addToCart: (product, user, location, deviceInfo) => {
        set((state) => {
          const existing = state.cart.find((item) => item.id === product.id);
          if (existing) {
            return {
              cart: state.cart.map((item) =>
                item.id === product.id
                  ? { ...item, quantity: (item.quantity ?? 1) + 1 }
                  : item
              ),
            };
          }
          return { cart: [...state.cart, { ...product, quantity: product?.quantity }] };
        });

        // Send kafka event after state update
        if (user?.id && location && deviceInfo) {
          sendKafkaEvent({
            userId: user.id,
            productId: product.id,
            shopId: product.shopId,
            action: "add_to_cart",
            country: (location as any)?.country || "Unknown",
            city: (location as any)?.city || "Unknown",
            device: (deviceInfo as any)?.device || "Unknown",
          });
        }
      },

      removeFromCart: (id, user, location, deviceInfo) => {
        // Get the product being removed for Kafka event
        const { cart } = get();
        const removeProduct = cart.find((item) => item.id === id);
        
        set((state) => ({
          cart: state.cart.filter((item) => item.id !== id),
        }));

        // Send kafka event for remove action
        if (user?.id && location && deviceInfo && removeProduct) {
          sendKafkaEvent({
            userId: user.id,
            productId: removeProduct.id,
            shopId: removeProduct.shopId,
            action: "remove_from_cart",
            country: (location as any)?.country || "Unknown",
            city: (location as any)?.city || "Unknown",
            device: (deviceInfo as any)?.device || "Unknown",
          });
        }
      },

      addToWishlist: (product, user, location, deviceInfo) => {
        set((state) => {
          if (state.wishlist.find((item) => item.id === product.id))
            return state;
          return { wishlist: [...state.wishlist, product] };
        });

        // Send kafka event for wishlist add
        if (user?.id && location && deviceInfo) {
          sendKafkaEvent({
            userId: user.id,
            productId: product.id,
            shopId: product.shopId,
            action: "add_to_wishlist",
            country: (location as any)?.country || "Unknown",
            city: (location as any)?.city || "Unknown",
            device: (deviceInfo as any)?.device || "Unknown",
          });
        }
      },

      removeFromWishlist: (id, user, location, deviceInfo) => {
        // Get the product being removed for Kafka event
        const { wishlist } = get();
        const removeProduct = wishlist.find((item) => item.id === id);
        
        set((state) => ({
          wishlist: state.wishlist.filter((item) => item.id !== id),
        }));

        // Send kafka event for wishlist remove
        if (user?.id && location && deviceInfo && removeProduct) {
          sendKafkaEvent({
            userId: user.id,
            productId: removeProduct.id,
            shopId: removeProduct.shopId,
            action: "remove_from_wishlist",
            country: (location as any)?.country || "Unknown",
            city: (location as any)?.city || "Unknown",
            device: (deviceInfo as any)?.device || "Unknown",
          });
        }
      },
    }),
    { name: "store-storage" }
  )
);