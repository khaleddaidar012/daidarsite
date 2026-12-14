import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider>
      <LanguageProvider>
        <React.Suspense fallback={<div className="grid min-h-[60vh] place-items-center text-sm" role="status">جارٍ التحميل… / Loading…</div>}>
        <App />
      </React.Suspense>
      </LanguageProvider>
    </ThemeProvider>
  </React.StrictMode>
);
