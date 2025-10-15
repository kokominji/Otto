import React from 'react';
import ottoLogo from '../assets/otto-logo.svg';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  React.useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'icon';
    link.href = ottoLogo;
    document.head.appendChild(link);

    return () => {
      document.head.removeChild(link);
    };
  }, []);

  return <>{children}</>;
};

export default Layout;
