import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { isNetworkOrTimeoutError, notifyNetworkIssue } from './services/networkResilienceService';
import './index.css';

declare global {
  interface Window {
    __SADA_BOOTED__?: boolean;
    __SADA_BOOT_STAGE__?: string;
    __SADA_LAST_ERROR__?: string | null;
    __SADA_MARK_BOOTED__?: () => void;
    __SADA_CLEAR_CACHE_AND_RELOAD__?: () => Promise<void>;
    __SADA_SHOW_BOOT_ERROR__?: (title: string, reasonText: string, errorDetail?: string) => void;
    __SADA_REPORT_ENTRY_ERROR__?: (src?: string) => void;
  }
}

// Track entry module execution without blocking React mount with redundant SW/cache sweeps
if (typeof window !== 'undefined') {
  window.__SADA_BOOT_STAGE__ = 'main-executing';

  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    notifyNetworkIssue({
      source: 'chunk',
      title: 'تعذر تحميل ملف فرعي من الشبكة',
      message: 'حدث انقطاع مؤقت أثناء تحميل جزء من الواجهة. يمكنك إعادة المحاولة أو تفريغ الكاش دون فقدان بياناتك.'
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    if (window.__SADA_BOOTED__ && isNetworkOrTimeoutError(event.reason)) {
      event.preventDefault();
      notifyNetworkIssue({
        source: 'network',
        title: 'بطء أو تعذر في الاتصال بالشبكة',
        message: 'النظام يعمل بالبيانات المحلية المحفوظة بأمان. يمكنك إعادة المحاولة عند استقرار الإنترنت.'
      });
    }
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener(
      'load',
      () => {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => Promise.all(regs.map((r) => r.unregister())))
          .catch(() => {});
        if ('caches' in window) {
          window.caches
            .keys()
            .then((keys) => Promise.all(keys.map((k) => window.caches.delete(k))))
            .catch(() => {});
        }
      },
      { once: true }
    );
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  if (typeof window !== 'undefined' && typeof window.__SADA_SHOW_BOOT_ERROR__ === 'function') {
    window.__SADA_SHOW_BOOT_ERROR__(
      'تعذر العثور على حاوية التطبيق',
      'العنصر الجذري (#root) غير موجود في الصفحة.',
      'Missing #root container in document'
    );
  }
} else {
  try {
    if (typeof window !== 'undefined') {
      window.__SADA_BOOT_STAGE__ = 'root-rendering';
    }
    createRoot(rootElement).render(
      <React.StrictMode>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </React.StrictMode>
    );
    if (typeof window !== 'undefined') {
      window.__SADA_BOOT_STAGE__ = 'render-scheduled';
    }
  } catch (err: any) {
    const detail = err?.stack || err?.message || String(err);
    if (typeof window !== 'undefined' && typeof window.__SADA_SHOW_BOOT_ERROR__ === 'function') {
      window.__SADA_SHOW_BOOT_ERROR__(
        'تعذر تهيئة واجهة النظام',
        'حدث خطأ أثناء تشغيل التطبيق. النص البرمجي للخطأ:',
        detail
      );
    } else {
      rootElement.textContent = '';
      const outer = document.createElement('div');
      outer.dir = 'rtl';
      outer.style.cssText = 'min-height:100vh;background:#020617;color:#f8fafc;padding:24px;font-family:sans-serif;';
      const card = document.createElement('div');
      card.style.cssText = 'max-width:520px;margin:40px auto;background:#0f172a;border:1px solid #ef4444;border-radius:16px;padding:20px;';
      const heading = document.createElement('h2');
      heading.style.cssText = 'margin:0 0 8px;';
      heading.textContent = '⚠️ خطأ في تشغيل النظام';
      const pre = document.createElement('pre');
      pre.style.cssText = 'white-space:pre-wrap;direction:ltr;text-align:left;color:#fca5a5;font-size:12px;';
      pre.textContent = String(detail);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.style.cssText = 'margin-top:12px;padding:10px 16px;background:#0284c7;color:#fff;border:none;border-radius:10px;font-weight:bold;cursor:pointer;';
      btn.textContent = 'إعادة المحاولة';
      btn.addEventListener('click', () => window.location.reload());
      card.append(heading, pre, btn);
      outer.appendChild(card);
      rootElement.appendChild(outer);
    }
  }
}
