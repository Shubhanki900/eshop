import { useQuery } from "@tanstack/react-query";
import axiosInstance from "../utils/axiosInstance";
import { useEffect, useState } from "react";

const fetchSeller = async () => {
  try {
    const response = await axiosInstance.get("/api/logged-in-seller");
    console.log(" [fetchSeller] API Response:", response.data);
    return response.data.seller;
  } catch (error: any) {
    console.error("[fetchSeller] Error:", error?.response?.data || error.message);
    throw error;
  }
};

const useSeller = () => {
  const [shouldFetch, setShouldFetch] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const pathname = window.location.pathname;
      const excludedPaths = [
        "/login",
        "/register",
        "/auth",
        "/signup",
        "/forgot-password",
        "/reset-password",
      ];
      const isAllowed = !excludedPaths.some((path) => pathname.startsWith(path));
      setShouldFetch(isAllowed);
    }
  }, []);

  const {
    data: seller,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["seller"],
    queryFn: fetchSeller,
    staleTime: 1000 * 60 * 5,
    retry: false,
    enabled: shouldFetch,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchOnReconnect: false,
  });

  useEffect(() => {
    console.log(" SELLER FROM HOOK:", seller);
    if (isError) {
      console.error("Seller hook error:", error);
    }
  }, [seller, isError, error]);

  return { seller, isLoading, isError, error, refetch };
};

export default useSeller;
