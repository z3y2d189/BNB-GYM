import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import logo from '../assets/bnb-gym-logo.png';
import useSettings from '../hooks/useSettings';
import useAuth from '../hooks/useAuth';
import { NAV_PATHS } from '../data/content';
import TrainingChatWidget from './TrainingChatWidget';

export default function Navbar() {
  const { t, isAr, setLang, theme, setTheme } = useSettings();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const dashboardPath = user?.role === 'trainer' ? '/trainer/dashboard' : user?.role === 'admin' ? '/admin/dashboard' : '/dashboard';

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <Link className="brand" to="/" aria-label="BNB GYM home">
        <img src={logo} alt="BNB GYM logo" />
        <span>BNB <b>GYM</b></span>
      </Link>
      <nav className={`nav-links ${menuOpen ? 'open' : ''}`} aria-label="Main navigation" onClick={() => setMenuOpen(false)}>
        {t.nav.map((label, i) => (
          <NavLink key={NAV_PATHS[i]} to={NAV_PATHS[i]} end={NAV_PATHS[i] === '/'}>{label}</NavLink>
        ))}
        <NavLink to="/store">{t.storeNav}</NavLink>
        {user ? (
          <>
            <NavLink className="mobile-nav-entry" to={dashboardPath}>{isAr ? 'لوحة التحكم' : 'Dashboard'} · {user.name}</NavLink>
            <button type="button" className="mobile-nav-entry mobile-nav-logout" onClick={handleLogout}>{t.logoutNav}</button>
          </>
        ) : (
          <>
            <NavLink className="mobile-nav-entry" to="/login">{t.login}</NavLink>
            <NavLink className="mobile-nav-entry" to="/register">{t.join}</NavLink>
          </>
        )}
      </nav>
      <div className="nav-actions">
        <button className="icon-btn" onClick={() => setLang(isAr ? 'en' : 'ar')} aria-label="Change language">{isAr ? 'EN' : 'عربي'}</button>
        <button className="icon-btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Toggle color theme">{theme === 'dark' ? '☼' : '☾'}</button>
        {user ? (
          <>
            <Link
              className="btn btn-small btn-outline nav-dashboard-link"
              to={dashboardPath}
            >
              {user.name}
            </Link>
            <button type="button" className="btn btn-small btn-primary nav-join" onClick={handleLogout}>{t.logoutNav}</button>
          </>
        ) : (
          <>
            <Link className="btn btn-small btn-outline" to="/login">{t.login}</Link>
            <Link className="btn btn-small btn-primary nav-join" to="/register">{t.join}</Link>
          </>
        )}
        {user && <TrainingChatWidget />}
        <button className="icon-btn menu-btn" aria-label="Menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? '✕' : '☰'}</button>
      </div>
    </header>
  );
}
