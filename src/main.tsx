import './index.css';
import 'leaflet/dist/leaflet.css';
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary.tsx';

declare global {
  interface Window {
    __APP_MOUNTED__?: boolean;
    __CLEAR_BOOT_TIMER__?: () => void;
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  window.__APP_MOUNTED__ = true;
  if (typeof window.__CLEAR_BOOT_TIMER__ === 'function') {
    window.__CLEAR_BOOT_TIMER__();
  }
  createRoot(rootEl).render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>,
  );
}
