import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom'
import App from './App.jsx';
import SettingsProvider from './context/SettingsProvider.jsx';
import CartProvider from './context/CartProvider.jsx';
import AuthProvider from './context/AuthProvider.jsx';
import './styles/global.css';
import './styles/home.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HashRouter>
      <SettingsProvider>
        <AuthProvider>
          <CartProvider>
            <App />
          </CartProvider>
        </AuthProvider>
      </SettingsProvider>
    </HashRouter>
  </React.StrictMode>
);
