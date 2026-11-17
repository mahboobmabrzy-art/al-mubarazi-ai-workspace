import React from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

// Register VitePWA Service Worker (supports offline caching & auto-updates)
registerSW({
  immediate: true,
  onOfflineReady() {
    console.log('Sada Optics PWA ready for offline use.');
  },
  onNeedRefresh() {
    console.log('New Sada Optics PWA version available, updating automatically.');
  }
});

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <React.StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </React.StrictMode>
  );
}
