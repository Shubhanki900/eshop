'use client';

import React, { useEffect } from 'react';
import styled from 'styled-components';
import useSeller from 'apps/seller-ui/src/hooks/useSeller';
import useSidebar from 'apps/seller-ui/src/hooks/useSidebar';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import Box from 'apps/seller-ui/src/shared/components/box';
import { Sidebar } from './sidebar.styles';
import Logo from 'apps/seller-ui/src/assets/svgs/logo';
import SidebarItem from './sidebar.items';
import SidebarMenu from './sidebar.menu';
import Home from 'apps/seller-ui/src/assets/icons/home';
import Payment from 'apps/seller-ui/src/assets/icons/payment';

import {
  BellPlus,
  BellRing,
  CalendarPlus,
  ListOrdered,
  LogOut,
  Mail,
  PackageSearch,
  Settings,
  SquarePlus,
  TicketPercent,
} from 'lucide-react';

// Styled Box Container instead of using `css` prop
const SidebarContainer = styled(Box)`
  height: 100vh;
  z-index: 202;
  position: sticky;
  top: 0;
  overflow-y: scroll;
  padding: 8px;

  scrollbar-width: none;
  &::-webkit-scrollbar {
    display: none;
  }
`;

const SidebarBarWrapper = () => {
  const { activeSidebar, setActiveSidebar } = useSidebar();
  const pathName = usePathname();
  const { seller } = useSeller();

  useEffect(() => {
    setActiveSidebar(pathName);
  }, [pathName, setActiveSidebar]);

  const getIconColor = (route: string) =>
    activeSidebar === route ? '#0085ff' : '#969696';

  console.log('SELLER FROM HOOK:', seller);

  return (
    <SidebarContainer className="sidebar-wrapper">
      <Sidebar.Header>
        <Box>
          <Link href="/" className="flex justify-center text-center gap-2">
            <Logo />
            <Box>
              <h3 className="text-xl font-medium text-[#ecedee]">
                {seller?.shop?.name || seller?.name || 'My Shop'}
              </h3>
              <h5 className="text-xs text-white">
                {seller?.shop?.address ?? 'No address available'}
              </h5>
            </Box>
          </Link>
        </Box>
      </Sidebar.Header>

      <div className="block my-3 h-full">
        <Sidebar.Body className="body_sidebar">
          <SidebarItem
            title="Dashboard"
            icon={<Home fill={getIconColor('/dashboard')} />}
            isActive={activeSidebar === '/dashboard'}
            href="/dashboard"
          />

          <div className="mt-2 block">
            <SidebarMenu title="Main Menu">
              <SidebarItem
                isActive={activeSidebar === '/dashboard/orders'}
                title="Orders"
                href="/dashboard/orders"
                icon={
                  <ListOrdered
                    size={26}
                    color={getIconColor('/dashboard/accounts')}
                  />
                }
              />
              <SidebarItem
                isActive={activeSidebar === '/payments'}
                title="Payments"
                href="/dashboard/payments"
                icon={<Payment fill={getIconColor('/dashboard/payments')} />}
              />
            </SidebarMenu>

            <SidebarMenu title="Products">
              <SidebarItem
                isActive={activeSidebar === '/dashboard/create-product'}
                title="Create Product"
                href="/dashboard/create-product"
                icon={
                  <SquarePlus
                    size={24}
                    color={getIconColor('/dashboard/create-product')}
                  />
                }
              />
              <SidebarItem
                isActive={activeSidebar === '/dashboard/all-products'}
                title="All Products"
                href="/dashboard/all-products"
                icon={
                  <PackageSearch
                    size={22}
                    color={getIconColor('/dashboard/all-products')}
                  />
                }
              />
            </SidebarMenu>

            <SidebarMenu title="Events">
              <SidebarItem
                isActive={activeSidebar === '/dashboard/create-event'}
                title="Create Event"
                href="/dashboard/create-event"
                icon={
                  <CalendarPlus
                    size={24}
                    color={getIconColor('/dashboard/create-event')}
                  />
                }
              />
              <SidebarItem
                isActive={activeSidebar === '/dashboard/all-events'}
                title="All Events"
                href="/dashboard/all-events"
                icon={
                  <BellPlus
                    size={24}
                    color={getIconColor('/dashboard/all-events')}
                  />
                }
              />
            </SidebarMenu>

            <SidebarMenu title="Controllers">
              <SidebarItem
                isActive={activeSidebar === '/dashboard/inbox'}
                title="Inbox"
                href="/dashboard/inbox"
                icon={<Mail size={20} color={getIconColor('/dashboard/inbox')} />}
              />
              <SidebarItem
                isActive={activeSidebar === '/dashboard/settings'}
                title="Settings"
                href="/dashboard/settings"
                icon={
                  <Settings
                    size={22}
                    color={getIconColor('/dashboard/settings')}
                  />
                }
              />
              <SidebarItem
                isActive={activeSidebar === '/dashboard/notifications'}
                title="Notifications"
                href="/dashboard/notifications"
                icon={
                  <BellRing
                    size={24}
                    color={getIconColor('/dashboard/notifications')}
                  />
                }
              />
            </SidebarMenu>

            <SidebarMenu title="Extras">
              <SidebarItem
                isActive={activeSidebar === '/dashboard/discount-codes'}
                title="Discount Codes"
                href="/dashboard/discount-codes"
                icon={
                  <TicketPercent
                    size={22}
                    color={getIconColor('/dashboard/discount-codes')}
                  />
                }
              />
              <SidebarItem
                isActive={activeSidebar === '/logout'}
                title="Logout"
                href="/"
                icon={<LogOut size={20} color={getIconColor('/logout')} />}
              />
            </SidebarMenu>
          </div>
        </Sidebar.Body>
      </div>
    </SidebarContainer>
  );
};

export default SidebarBarWrapper;
