import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import useSettings from '../hooks/useSettings';

// Wraps every page with the navbar and footer, and returns to the top when the page changes.
export default function Layout() {
  const { theme, isAr } = useSettings();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className={`site ${theme}`} dir={isAr ? 'rtl' : 'ltr'}>
      <Navbar />
      <Outlet />
      <Footer />
    </div>
  );
}
