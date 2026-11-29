import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './i18n';
import './index.css';
import { AuthProvider } from './context/AuthContext';
import { BandwidthProvider } from './context/BandwidthContext';
import App from './App';

// Register the offline app shell in production builds only (dev caching causes
// stale code). Health data is never cached by the service worker.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // PWA support is optional; the app works normally without it.
    });
  });
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <BandwidthProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BandwidthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
