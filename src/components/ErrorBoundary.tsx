import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  componentStack: string;
  isClearingCache: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    componentStack: '',
    isClearingCache: false
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught component error in Al-Mubarazi App:', error, errorInfo);
    if (typeof window !== 'undefined' && typeof (window as any).__SADA_MARK_BOOTED__ === 'function') {
      (window as any).__SADA_MARK_BOOTED__();
    }
    this.setState({
      componentStack: errorInfo?.componentStack || ''
    });
  }

  public handleReload = () => {
    this.setState({ hasError: false, error: null, componentStack: '' });
    window.location.reload();
  };

  public handleClearCache = async () => {
    this.setState({ isClearingCache: true });
    try {
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations().catch(() => []);
        await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
      }
      if (typeof window !== 'undefined' && 'caches' in window) {
        const keys = await window.caches.keys().catch(() => []);
        await Promise.all(keys.map((k) => window.caches.delete(k).catch(() => false)));
      }
    } catch {}
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('_cb', String(Date.now()));
      window.location.replace(url.toString());
    }
  };

  public render() {
    if (this.state.hasError) {
      const errorTitle = this.state.error?.name ? `${this.state.error.name}: ` : '';
      const errorMessage = this.state.error?.message || 'Unknown runtime error';
      const errorStack = this.state.error?.stack || '';
      const fullErrorText = [
        `${errorTitle}${errorMessage}`,
        errorStack && errorStack !== errorMessage ? `\n${errorStack}` : '',
        this.state.componentStack ? `\nComponent Stack:${this.state.componentStack}` : ''
      ]
        .filter(Boolean)
        .join('\n');

      return (
        <div
          dir="rtl"
          className="min-h-screen bg-slate-950 flex items-center justify-center p-4 text-right"
          style={{
            minHeight: '100vh',
            backgroundColor: '#020617',
            color: '#f8fafc',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            direction: 'rtl'
          }}
        >
          <div
            className="max-w-lg w-full bg-slate-900 border border-red-500/40 rounded-3xl p-6 text-center shadow-2xl"
            style={{
              maxWidth: '520px',
              width: '100%',
              backgroundColor: '#0f172a',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              borderRadius: '24px',
              padding: '24px'
            }}
          >
            <div className="text-4xl mb-3">⚠️</div>
            <h2 className="text-xl font-bold text-white mb-2" style={{ color: '#ffffff', fontWeight: 800 }}>
              حدث خطأ أثناء عرض الواجهة
            </h2>
            <p className="text-sm text-slate-300 mb-4 leading-relaxed" style={{ color: '#cbd5e1' }}>
              تم تفعيل الحماية التلقائية لمنع الشاشة البيضاء والحفاظ على البيانات المحاسبية المحلية. تفاصيل الخطأ:
            </p>
            <pre
              dir="ltr"
              className="bg-slate-950 p-3 rounded-xl border border-red-500/30 text-xs font-mono text-red-300 mb-5 text-left overflow-auto max-h-56 whitespace-pre-wrap break-words"
              style={{
                backgroundColor: '#020617',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                borderRadius: '12px',
                padding: '12px',
                color: '#fca5a5',
                fontSize: '12px',
                textAlign: 'left',
                direction: 'ltr',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                maxHeight: '220px',
                overflowY: 'auto',
                marginBottom: '18px'
              }}
            >
              {fullErrorText}
            </pre>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full py-3 px-4 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-2xl transition flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  backgroundColor: '#0284c7',
                  color: '#ffffff',
                  fontWeight: 700,
                  borderRadius: '14px',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                <span>🔄</span>
                <span>إعادة المحاولة / تحميل النظام</span>
              </button>
              <button
                type="button"
                onClick={this.handleClearCache}
                disabled={this.state.isClearingCache}
                className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-700 border border-amber-500/35 text-amber-300 font-bold rounded-2xl transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                style={{
                  width: '100%',
                  padding: '10px 16px',
                  backgroundColor: '#1e293b',
                  color: '#fcd34d',
                  fontWeight: 700,
                  borderRadius: '14px',
                  border: '1px solid rgba(245, 158, 11, 0.35)',
                  cursor: 'pointer',
                  marginTop: '8px'
                }}
              >
                <span>🧹</span>
                <span>{this.state.isClearingCache ? 'جاري تفريغ الكاش...' : 'تفريغ الكاش وإعادة التشغيل'}</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
