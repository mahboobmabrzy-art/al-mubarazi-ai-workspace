/**
 * Network Resilience, Timeout & Safe Cache Recovery Service
 * ضمان الإقلاع السريع ومعالجة أخطاء الشبكة وتفريغ الكاش دون المساس بالبيانات المحاسبية
 */

export type NetworkIssueSource = 'network' | 'cloud' | 'chunk' | 'timeout';

export interface NetworkIssueState {
  id: string;
  title: string;
  message: string;
  source: NetworkIssueSource;
  timestamp: string;
}

type IssueListener = (issue: NetworkIssueState | null) => void;

const listeners = new Set<IssueListener>();
let currentIssue: NetworkIssueState | null = null;

export function subscribeNetworkIssues(listener: IssueListener): () => void {
  listeners.add(listener);
  listener(currentIssue);
  return () => {
    listeners.delete(listener);
  };
}

export function getCurrentNetworkIssue(): NetworkIssueState | null {
  return currentIssue;
}

export function clearNetworkIssue(): void {
  currentIssue = null;
  listeners.forEach((cb) => cb(null));
}

export function notifyNetworkIssue(issue: Omit<NetworkIssueState, 'id' | 'timestamp'>): void {
  currentIssue = {
    ...issue,
    id: `net-${Date.now()}`,
    timestamp: new Date().toISOString()
  };
  listeners.forEach((cb) => cb(currentIssue));
}

export function isNetworkOrTimeoutError(err: unknown): boolean {
  const msg = String(err instanceof Error ? err.message : err || '').toLowerCase();
  return (
    msg.includes('timeout') ||
    msg.includes('network') ||
    msg.includes('failed to fetch') ||
    msg.includes('load failed') ||
    msg.includes('dynamically imported module') ||
    msg.includes('chunkloaderror') ||
    msg.includes('unavailable') ||
    msg.includes('deadline-exceeded') ||
    msg.includes('client is offline') ||
    msg.includes('aborted')
  );
}

/**
 * Promise timeout guard so slow/blocked external calls settle safely instead of hanging startup.
 */
export function withPromiseTimeout<T>(
  promise: Promise<T>,
  timeoutMs = 4500,
  timeoutMessage = 'انتهت مهلة الاتصال بالشبكة'
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error(timeoutMessage));
    }, timeoutMs);

    promise
      .then((val) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(err);
      });
  });
}

/**
 * Fetch wrapper with strict AbortController timeout and friendly Arabic network errors.
 */
export async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit = {},
  timeoutMs = 7000
): Promise<Response> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('الجهاز غير متصل بالإنترنت حالياً — تم تأجيل الطلب للعمل المحلي');
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  if (controller) {
    timer = setTimeout(() => {
      try {
        controller.abort();
      } catch {}
    }, timeoutMs);
  }

  try {
    const response = await fetch(input, {
      ...init,
      signal: init.signal || controller?.signal
    });
    return response;
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new Error('انتهت مهلة الاتصال بالشبكة — يرجى المحاولة مجدداً أو العمل بالوضع المحلي');
    }
    throw new Error('تعذر الاتصال بالشبكة — يرجى التحقق من جودة الإنترنت');
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Safely unregisters Service Workers and clears CacheStorage caches WITHOUT deleting
 * accounting records in localStorage or IndexedDB.
 */
export async function clearAppCachesAndReload(): Promise<void> {
  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const activeReg = await navigator.serviceWorker.getRegistration().catch(() => null);
      if (activeReg?.active) {
        try {
          activeReg.active.postMessage({ type: 'CLEAR_ALL_CACHES' });
        } catch {}
      }
      const regs = await navigator.serviceWorker.getRegistrations().catch(() => []);
      await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
    }

    if (typeof window !== 'undefined' && 'caches' in window) {
      const keys = await window.caches.keys().catch(() => []);
      await Promise.all(keys.map((key) => window.caches.delete(key).catch(() => false)));
    }
  } catch (err) {
    console.warn('Cache cleanup encountered a non-fatal warning:', err);
  }

  if (typeof window !== 'undefined') {
    const url = new URL(window.location.href);
    url.searchParams.set('_cache_cleared', String(Date.now()));
    window.location.replace(url.toString());
  }
}
