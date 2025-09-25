"use client";
import React, { useEffect, useState } from "react";
import { BadgeCheck, Bell, CheckCircle, Clock, Gift, Inbox, Loader2, Lock, LogOut, MapPin, Pencil, PhoneCall, Receipt, Settings, ShoppingBag, Truck, User } from "lucide-react"; 
import useUser from "apps/user-ui/src/hooks/useUser";
import StatCard from "../../shared/components/cards/stat.card";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useSearchParams } from "next/navigation";
import axiosInstance from "apps/user-ui/src/utils/axiosInstance";
import Image from "next/image";
import QuickActionCard from "../../shared/components/cards/quick.action.card";

const Page = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { user, isLoading } = useUser();
  const queryTab = searchParams.get("active") || "Profile";
  const [activeTab, setActiveTab] = useState(queryTab);
  
  // keep URL in sync with activeTab
  useEffect(() => {
    if (activeTab !== queryTab) {
      const newParams = new URLSearchParams(searchParams);
      newParams.set("active", activeTab);
      router.replace(`/profile?${newParams.toString()}`);
    }
  }, [activeTab]);

  // logout handler
  const logOutHandler = async () => {
    try {
      await axiosInstance.get("/api/logout").then((res) => {
        queryClient.invalidateQueries({ queryKey: ["user"] });
        router.push("/login");
      });
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  return (
    <div className="bg-gray-50 p-6 pb-14">
      <div className="max-w-7xl mx-auto">
        {/* Greeting */}
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-gray-800">
            Welcome back,{" "}
            <span className="text-blue-800">
              {isLoading ? (
                <Loader2 className="inline animate-spin w-5 h-5" />
              ) : (
                `${user?.name || "User"}`
              )}
            </span>
          </h1>
        </div>

        {/* Profile Overview Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 mb-10">
          <StatCard title="Total Orders" count={10} Icon={Clock} />
          <StatCard title="Processing Orders" count={4} Icon={Truck} />
          <StatCard title="Completed Orders" count={5} Icon={CheckCircle} />
        </div>

        {/* Sidebar and content Layout */}
        <div className="flex flex-col md:flex-row gap-6">
          {/* Left Navigation */}
          <div className="bg-white p-4 rounded-md shadow-md border border-gray-100 w-full md:w-64 md:flex-shrink-0">
            <nav className="space-y-2">
              <NavItem
                label="Profile"
                Icon={User}
                active={activeTab === "Profile"}
                onClick={() => setActiveTab("Profile")}
              />
              <NavItem
                label="My Orders"
                Icon={ShoppingBag}
                active={activeTab === "My Orders"}
                onClick={() => setActiveTab("My Orders")}
              />
              <NavItem
                label="Inbox"
                Icon={Inbox}
                active={activeTab === "Inbox"}
                onClick={() => router.push("/inbox")}
              />
              <NavItem
                label="Notifications"
                Icon={Bell}
                active={activeTab === "Notifications"}
                onClick={() => setActiveTab("Notifications")}
              />
              <NavItem
                label="Shipping Address"
                Icon={MapPin}
                active={activeTab === "Shipping Address"}
                onClick={() => setActiveTab("Shipping Address")}
              />
              <NavItem
                label="Change Password"
                Icon={Lock}
                active={activeTab === "Change Password"}
                onClick={() => setActiveTab("Change Password")}
              />
              <NavItem
                label="Logout"
                Icon={LogOut}
                danger
                onClick={logOutHandler}
              />
            </nav>
          </div>
          
          {/* Main Content */}
          <div className="bg-white p-6 rounded-md shadow-md border border-gray-100 flex-1">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              {activeTab}
            </h2>

            {activeTab === "Profile" && !isLoading && user ? (
              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <Image
                      src={
                        user?.avatar ||
                        "https://ik.imagekit.io/fzoxzwtey/avatar/6_N7eMmuAvL.png?updatedAt=174226968"
                      }
                      alt="profile"
                      width={60}
                      height={60}
                      className="w-16 h-16 rounded-full border border-gray-200"
                    />
                  </div>
                  <div className="flex-1">
                    <button className="flex items-center gap-1 text-blue-500 text-xs font-medium mb-3">
                      <Pencil className="w-4 h-4" />
                      Change Photo
                    </button>
                  </div>
                </div>
                
                <div className="space-y-3 text-sm text-gray-700">
                  <p>
                    <span className="font-semibold">Name:</span> {user.name}
                  </p>
                  <p>
                    <span className="font-semibold">Email:</span> {user.email}
                  </p>
                  <p>
                    <span className="font-semibold">Joined:</span>{" "}
                    {new Date(user.createdAt).toLocaleDateString()}
                  </p>
                  <p>
                    <span className="font-semibold">Earned Points:</span>{" "}
                    {user.points || 0}
                  </p>
                </div>
              </div>
            ) : activeTab === "Profile" && isLoading ? (
              <div className="flex justify-center items-center py-8">
                <Loader2 className="animate-spin w-6 h-6 text-gray-400" />
              </div>
            ) : (
              <div className="text-gray-500 text-center py-8">
                Content for {activeTab} will be displayed here.
              </div>
            )}
          </div>
           {/* Right Quick Panel */}
      <div className="w-full md:w-1/4 space-y-4">
            <QuickActionCard
             Icon={Gift}
          title="Referral Program"
          description="Invite friends and earn rewards."
            />
             <QuickActionCard
        Icon={BadgeCheck}
        title="Your Badges"
        description="View your earned achievements."
      />
      <QuickActionCard
        Icon={Settings}
        title="Account Settings"
        description="Manage preferences and security."
      />
      <QuickActionCard
        Icon={Receipt}
        title="Billing History"
        description="Check your recent payments."
      />
      <QuickActionCard
        Icon={PhoneCall}
        title="Support Center"
        description="Need help? Contact support."
      />
      </div>
        </div>
      </div>
    </div>
  );
};

const NavItem = ({ label, Icon, active, danger, onClick }: any) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition ${
      active
        ? "bg-blue-100 text-blue-600"
        : danger
        ? "text-red-500 hover:bg-red-50"
        : "text-gray-700 hover:bg-gray-100"
    }`}
  >
    <Icon className="w-4 h-4" />
    {label}
  </button>
);

export default Page;