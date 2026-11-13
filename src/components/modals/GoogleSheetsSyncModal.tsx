import React, { useState, useEffect } from 'react';
import {
  ExternalLink,
  RefreshCw,
  FileSpreadsheet,
  Cloud,
  CloudOff,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Send,
  LogOut,
  Download,
  Database
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import {
  getSpreadsheetId,
  setSpreadsheetId,
  getSpreadsheetUrl,
  DEFAULT_SPREADSHEET_ID,
  extractSpreadsheetId,
  googleSignIn,
  logoutGoogle,
  initAuth,
  syncQueueItem,
  exportAllDataToGoogleSheets,
  getPersistedGoogleSessionInfo
} from '../../services/googleSheetsService';
import { syncQueueService, SyncQueueItem } from '../../services/syncQueueService';
import { InvoiceRecord, ReceiptVoucher, BranchItem, ExpenseItem } from '../../types';

interface GoogleSheetsSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoices: InvoiceRecord[];
  receipts: ReceiptVoucher[];
  branches: BranchItem[];
  expenses: ExpenseItem[];
  isOnline: boolean;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const GoogleSheetsSyncModal: React.FC<GoogleSheetsSyncModalProps> = ({
  isOpen,
  onClose,
  invoices,
  receipts,
  branches,
  expenses,
  isOnline,
  onShowToast
}) => {
  const initialSession = getPersistedGoogleSessionInfo();
  const [currentUser, setCurrentUser] = useState<{ email: string; displayName?: string; uid?: string } | null>(
    initialSession.hasValidToken && initialSession.email
      ? { email: initialSession.email, displayName: initialSession.displayName || undefined, uid: initialSession.uid || undefined }
      : null
  );
  const [rememberedEmail, setRememberedEmail] = useState<string | null>(initialSession.email);
  const [remainingMinutes, setRemainingMinutes] = useState<number>(initialSession.remainingMinutes);
  const [accessToken, setAccessToken] = useState<string | null>(initialSession.accessToken);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [queue, setQueue] = useState<SyncQueueItem[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Spreadsheet ID configuration state
  const [activeSpreadsheetId, setActiveSpreadsheetId] = useState<string>(getSpreadsheetId());
  const [spreadsheetInput, setSpreadsheetInput] = useState<string>(getSpreadsheetId());

  useEffect(() => {
    // Subscribe to Sync Queue changes
    const unsub = syncQueueService.subscribe((q) => {
      setQueue([...q]);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    // Sync persisted session snapshot whenever modal opens
    const snapshot = getPersistedGoogleSessionInfo();
    setRememberedEmail(snapshot.email);
    setRemainingMinutes(snapshot.remainingMinutes);
    if (snapshot.hasValidToken && snapshot.accessToken && snapshot.email) {
      setCurrentUser({
        email: snapshot.email,
        displayName: snapshot.displayName || undefined,
        uid: snapshot.uid || undefined
      });
      setAccessToken(snapshot.accessToken);
    }

    // Listen to Firebase Auth state
    const unsubAuth = initAuth(
      (user, token) => {
        setCurrentUser(user);
        setAccessToken(token);
        const info = getPersistedGoogleSessionInfo();
        setRememberedEmail(info.email || user.email);
        setRemainingMinutes(info.remainingMinutes);
      },
      () => {
        const info = getPersistedGoogleSessionInfo();
        if (!info.hasValidToken) {
          setCurrentUser(null);
          setAccessToken(null);
          setRememberedEmail(info.email);
          setRemainingMinutes(0);
        }
      }
    );
    return () => {
      if (typeof unsubAuth === 'function') unsubAuth();
    };
  }, [isOpen]);

  const handleSignIn = async (forceSelect = false) => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    try {
      const res = await googleSignIn(forceSelect);
      if (res) {
        setCurrentUser({
          email: res.user.email || '',
          displayName: res.user.displayName || undefined,
          uid: res.user.uid
        });
        setAccessToken(res.accessToken);
        const info = getPersistedGoogleSessionInfo();
        setRememberedEmail(info.email || res.user.email);
        setRemainingMinutes(info.remainingMinutes || 55);
        onShowToast(`تم ربط وحفظ جلسة Google (${res.user.email}) في المتصفح بنجاح`, 'success');

        // Auto-process any queued offline operations in background once authenticated
        if (isOnline && syncQueueService.getPendingCount() > 0) {
          const syncedCount = await syncQueueService.processQueue();
          if (syncedCount > 0) {
            onShowToast(`تمت مزامنة ${syncedCount} عملية معلقة تلقائياً مع جدول Google`, 'success');
          }
        }
      } else {
        onShowToast('تم إغلاق نافذة تسجيل الدخول بـ Google — يمكنك المتابعة بالوضع المحلي', 'info');
      }
    } catch (err: any) {
      onShowToast(err?.message || 'تعذر تسجيل الدخول بحساب Google حالياً', 'error');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutGoogle();
      setCurrentUser(null);
      setAccessToken(null);
      setRememberedEmail(null);
      setRemainingMinutes(0);
      onShowToast('تم فصل حساب Google ومسح الجلسة المحفوظة بنجاح', 'info');
    } catch {
      onShowToast('حدث خطأ أثناء تسجيل الخروج', 'error');
    }
  };

  // Sync pending items in queue
  const handleSyncPendingQueue = async () => {
    if (!isOnline) {
      onShowToast('الجهاز حالياً غير متصل بالإنترنت. سيتم الحفظ محلياً لحين توفر الاتصال.', 'info');
      return;
    }
    if (!accessToken) {
      onShowToast('يرجى ربط أو تجديد جلسة Google أولاً لمزامنة الجدول', 'error');
      return;
    }

    const pending = queue.filter((i) => i.status === 'pending' || i.status === 'failed');
    if (pending.length === 0) {
      onShowToast('طابور المزامنة فارغ ولا توجد عمليات معلقة', 'info');
      return;
    }

    setIsSyncing(true);
    let successCount = 0;
    let failCount = 0;

    for (const item of pending) {
      syncQueueService.updateStatus(item.id, 'syncing');
      try {
        await syncQueueItem(item);
        syncQueueService.updateStatus(item.id, 'synced');
        successCount++;
      } catch (err: any) {
        console.error('Item sync failed:', err);
        syncQueueService.updateStatus(item.id, 'failed', err.message);
        failCount++;
      }
    }

    setIsSyncing(false);
    if (successCount > 0) {
      onShowToast(`تمت مزامنة ${successCount} عملية بنجاح مع جدول Google Sheets`, 'success');
    }
    if (failCount > 0) {
      onShowToast(`فشلت مزامنة ${failCount} عملية — تحقق من صلاحية الجلسة أو معرف الجدول`, 'error');
    }
  };

  // Full Export to Google Sheets
  const handleExportAll = async () => {
    if (!isOnline) {
      onShowToast('الجهاز غير متصل بالإنترنت', 'error');
      return;
    }
    if (!accessToken) {
      onShowToast('يرجى ربط أو تجديد جلسة Google أولاً للتصدير', 'error');
      return;
    }

    setIsExporting(true);
    try {
      const res = await exportAllDataToGoogleSheets(invoices, receipts, branches, expenses);
      onShowToast(res.message, 'success');
    } catch (err: any) {
      console.error(err);
      onShowToast(err.message || 'حدث خطأ أثناء التصدير الشامل', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const pendingCount = queue.filter((i) => i.status === 'pending' || i.status === 'failed').length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="مزامنة جدول بيانات جوجل المركزي (Google Sheets & Offline-First)"
      size="xl"
    >
      <div className="space-y-5 text-right font-sans" dir="rtl">
        {/* Spreadsheet Link Banner & Active Sheet Info */}
        <div className="bg-gradient-to-r from-emerald-950/60 to-slate-900 border border-emerald-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <span>جدول بيانات جوجل المركزي المعتمد</span>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full font-mono">
                  Sheets API v4
                </span>
              </h4>
              <p className="text-xs text-slate-300 font-mono truncate" dir="ltr">
                ID: {activeSpreadsheetId}
              </p>
            </div>
          </div>
          <a
            href={getSpreadsheetUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-1.5 shrink-0 shadow-md shadow-emerald-600/20"
          >
            <span>فتح الجدول في Google</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Spreadsheet ID Configuration Card (إدخال وتعديل معرف الجدول وتخزينه محلياً) */}
        <div className="bg-slate-900/90 border border-sky-500/30 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h5 className="text-xs font-bold text-sky-400 flex items-center gap-1.5">
              <Database className="w-4 h-4 text-sky-400" />
              <span>تهيئة وتخصيص معرف جدول جوجل (Spreadsheet ID):</span>
            </h5>
            <span className="text-[10px] text-slate-400 font-mono">حفظ دائم محلياً</span>
          </div>

          <p className="text-xs text-slate-400">
            يمكنك إدخال معرف الجدول الخاص بك (Spreadsheet ID) أو لصق رابط الجدول بالكامل من شريط المتصفح ليتم استخراجه وحفظه تلقائياً.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="flex-1 relative">
              <input
                type="text"
                value={spreadsheetInput}
                onChange={(e) => setSpreadsheetInput(e.target.value)}
                placeholder="أدخل معرف الجدول (ID) أو الرابط الكامل https://docs.google.com/spreadsheets/d/..."
                className="w-full min-h-[44px] bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-white font-mono text-xs focus:outline-none focus:border-sky-500"
                dir="ltr"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const cleaned = extractSpreadsheetId(spreadsheetInput.trim());
                  setSpreadsheetId(cleaned);
                  setActiveSpreadsheetId(cleaned);
                  setSpreadsheetInput(cleaned);
                  onShowToast('تم حفظ معرف جدول Google في التخزين المحلي بنجاح', 'success');
                }}
                className="min-h-[44px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition shadow-md shadow-sky-600/20"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>حفظ المعرف</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSpreadsheetId(DEFAULT_SPREADSHEET_ID);
                  setActiveSpreadsheetId(DEFAULT_SPREADSHEET_ID);
                  setSpreadsheetInput(DEFAULT_SPREADSHEET_ID);
                  onShowToast('تم استعادة معرف الجدول الافتراضي المعتمد للمركز', 'info');
                }}
                className="min-h-[44px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs flex items-center justify-center cursor-pointer active:scale-95 transition"
              >
                <span>الافتراضي</span>
              </button>
            </div>
          </div>
        </div>

        {/* Authentication & Persistent Connection Section */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h5 className="text-xs font-bold text-slate-200 flex items-center gap-1.5 flex-wrap">
                <span>حالة الترخيص والربط الدائم مع Google</span>
                {currentUser && accessToken ? (
                  <Badge variant="emerald">متصل ومفوض تلقائياً (جلسة محفوظة)</Badge>
                ) : rememberedEmail ? (
                  <Badge variant="amber">يتطلب تجديد الرمز ({rememberedEmail})</Badge>
                ) : (
                  <Badge variant="amber">غير مقترن</Badge>
                )}
              </h5>
              <p className="text-xs text-slate-400">
                {currentUser && accessToken ? (
                  <span>
                    متصل كـ <strong className="text-white">{currentUser.email}</strong> — الجلسة محفوظة بالمتصفح (صالحة لـ ~{remainingMinutes || 55} دقيقة) ويتم الترحيل في الخلفية دون إزعاج.
                  </span>
                ) : rememberedEmail ? (
                  <span>
                    تم تذكر حساب <strong className="text-white">{rememberedEmail}</strong> — اضغط "تجديد الجلسة" لتفعيل المزامنة المباشرة فوراً.
                  </span>
                ) : (
                  <span>اربط حساب Google مرة واحدة وسيتم حفظ الجلسة تلقائياً للعمل المستمر دون طلب تسجيل متكرر.</span>
                )}
              </p>
            </div>

            {currentUser && accessToken ? (
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleSignIn(true)}
                  disabled={isSigningIn}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 text-xs font-bold transition cursor-pointer"
                >
                  تبديل الحساب
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-950/40 text-slate-300 hover:text-rose-300 border border-slate-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>فصل الحساب</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleSignIn(false)}
                  disabled={isSigningIn}
                  className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold transition flex items-center gap-2.5 shadow-md cursor-pointer shrink-0 disabled:opacity-50"
                >
                  <svg className="w-4 h-4" viewBox="0 0 48 48">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                  </svg>
                  <span>
                    {isSigningIn
                      ? 'جاري الاتصال...'
                      : rememberedEmail
                      ? 'تجديد الجلسة بنقرة واحدة'
                      : 'ربط حساب Google الآن'}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Offline-First & Sync Queue Status Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-slate-400 block font-semibold">حالة الاتصال</span>
              <span className={`text-sm font-bold flex items-center gap-1.5 ${isOnline ? 'text-emerald-400' : 'text-amber-400'}`}>
                {isOnline ? 'متصل بالإنترنت' : 'يعمل بدون إنترنت (أوفلاين)'}
              </span>
            </div>
            {isOnline ? (
              <Cloud className="w-6 h-6 text-emerald-400 shrink-0" />
            ) : (
              <CloudOff className="w-6 h-6 text-amber-400 shrink-0" />
            )}
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-slate-400 block font-semibold">العمليات المعلقة في الطابور</span>
              <span className="text-sm font-bold text-sky-400 font-mono">
                {pendingCount} عملية
              </span>
            </div>
            <Database className="w-6 h-6 text-sky-400 shrink-0" />
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-slate-400 block font-semibold">التخزين المحلي</span>
              <span className="text-xs font-bold text-slate-200">
                LocalStorage + IndexedDB
              </span>
            </div>
            <CheckCircle2 className="w-6 h-6 text-indigo-400 shrink-0" />
          </div>
        </div>

        {/* Sync Controls Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleSyncPendingQueue}
            disabled={isSyncing || pendingCount === 0 || !isOnline}
            className="px-4 py-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-md shadow-sky-600/20 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'جاري المزامنة...' : `مزامنة العمليات المعلقة (${pendingCount})`}</span>
          </button>

          <button
            type="button"
            onClick={handleExportAll}
            disabled={isExporting || !isOnline}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-md cursor-pointer"
          >
            <Send className={`w-3.5 h-3.5 ${isExporting ? 'animate-pulse' : ''}`} />
            <span>{isExporting ? 'جاري التصدير...' : 'تصدير شامل للجدول (فواتير وسندات وفروع)'}</span>
          </button>

          {queue.some((i) => i.status === 'synced') && (
            <button
              type="button"
              onClick={() => {
                syncQueueService.clearSynced();
                onShowToast('تم تنظيف العمليات المزامنة من الطابور', 'info');
              }}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer mr-auto"
            >
              <Trash2 className="w-3.5 h-3.5 text-slate-400" />
              <span>تنظيف المكتمل</span>
            </button>
          )}
        </div>

        {/* Sync Queue Table */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h5 className="text-xs font-bold text-slate-200">
              طابور المزامنة الحية (Sync Queue) - {queue.length} عنصر
            </h5>
            <span className="text-[10px] text-slate-400">
              يتم الحفظ والترحيل فور توفر الإنترنت
            </span>
          </div>

          {queue.length === 0 ? (
            <div className="text-center py-6 text-slate-500 text-xs">
              <CheckCircle2 className="w-8 h-8 mx-auto text-slate-600 mb-2 opacity-60" />
              <span>كافة العمليات محدثة ومطابقة محلياً وفي السحابة، لا توجد مهام معلقة.</span>
            </div>
          ) : (
            <div className="max-h-60 overflow-y-auto space-y-1.5 pr-0.5">
              {queue.map((item) => (
                <div
                  key={item.id}
                  className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        item.status === 'synced'
                          ? 'bg-emerald-400'
                          : item.status === 'syncing'
                          ? 'bg-sky-400 animate-ping'
                          : item.status === 'failed'
                          ? 'bg-rose-400'
                          : 'bg-amber-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-200">
                          {item.entity === 'invoice'
                            ? 'فاتورة مبيعات'
                            : item.entity === 'receipt'
                            ? 'سند قبض'
                            : item.entity === 'branch'
                            ? 'بيانات فرع'
                            : item.entity === 'expense'
                            ? 'سجل مصروف'
                            : item.entity}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 font-mono">
                          {item.action === 'create' ? 'إضافة' : item.action === 'update' ? 'تعديل' : 'حذف'}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 truncate">
                        {item.payload?.invoiceNumber || item.payload?.voucherNumber || item.payload?.name || item.payload?.title || item.id}
                        {' • '}
                        {new Date(item.timestamp).toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        item.status === 'synced'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : item.status === 'syncing'
                          ? 'bg-sky-500/20 text-sky-300'
                          : item.status === 'failed'
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {item.status === 'synced'
                        ? 'تمت المزامنة'
                        : item.status === 'syncing'
                        ? 'جاري الإرسال...'
                        : item.status === 'failed'
                        ? 'فشل'
                        : 'معلق (أوفلاين)'}
                    </span>
                    <button
                      type="button"
                      onClick={() => syncQueueService.remove(item.id)}
                      className="p-1 text-slate-500 hover:text-rose-400 transition"
                      title="حذف من الطابور"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
