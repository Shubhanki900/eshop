'use client';
import styled from "styled-components";

// Define proper types for props
interface SidebarWrapperProps {
  $collapsed?: boolean; // Use transient prop with $ prefix
}

// SidebarWrapper component with proper typing and transient props
export const SidebarWrapper = styled.div<SidebarWrapperProps>`
  background-color: var(--background);
  transition: transform 0.2s ease;
  height: 100%;
  position: fixed;
  transform: translateX(${props => props.$collapsed ? '0' : '-100%'});
  width: 16rem;
  flex-shrink: 0;
  z-index: 202;
  overflow-y: auto;
  border-right: 1px solid var(--border);
  flex-direction: column;
  padding-top: var(--space-10);
  padding-bottom: var(--space-10);
  padding-left: var(--space-6);
  padding-right: var(--space-6);
  display: ${props => props.$collapsed ? 'inherit' : 'block'};
  margin-left: 0;

  ::-webkit-scrollbar {
    display: none;
  }

  /* Hide scrollbar for Firefox */
  scrollbar-width: none;
`;

// Overlay component with proper typing
interface OverlayProps {
  $visible?: boolean;
}

export const Overlay = styled.div<OverlayProps>`
  background-color: rgba(15, 23, 42, 0.3);
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 201;
  display: ${props => props.$visible ? 'block' : 'none'};
`;

// Header component
export const Header = styled.div`
  display: flex;
  gap: var(--space-8);
  align-items: center;
  padding-left: var(--space-10);
  padding-right: var(--space-10);
`;

// Body component
export const Body = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--space-10);
  margin-top: var(--space-13);
  padding-left: var(--space-4);
  padding-right: var(--space-4);
`;

// Footer component
export const Footer = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-12);
  padding-top: var(--space-18);
  padding-bottom: var(--space-8);
  padding-left: var(--space-8);
  padding-right: var(--space-8);

  @media (min-width: 768px) {
    padding-top: 0;
    padding-bottom: 0;
  }
`;

// Export Sidebar with subcomponents
export const Sidebar = {
  Wrapper: SidebarWrapper,
  Header,
  Body,
  Overlay,
  Footer,
};

// Alternative: If you prefer the old API, you can create a wrapper component
interface SidebarComponentProps {
  collapsed?: boolean;
  children?: React.ReactNode;
  className?: string;
}

export const SidebarComponent: React.FC<SidebarComponentProps> = ({ 
  collapsed = false, 
  children, 
  ...props 
}) => {
  return (
    <SidebarWrapper $collapsed={collapsed} {...props}>
      {children}
    </SidebarWrapper>
  );
};