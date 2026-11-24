import React, { useRef, useState } from 'react';
import { CenterInfo, UserRole } from '../../types';
import { storageService, FullBackupPayload } from '../../services/storageService';
import { normalizeRole } from '../../services/securityService';

interface BackupRestoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  center: CenterInfo;
  currentUserRole: UserRole;
  onRestoreComplete: (restoredCenterName: string) => void;
}

const MAX_BACKUP_FILE_BYTES = 15 * 1024 * 1024; // 15MB safety cap

export const BackupRestoreModal: React.FC<BackupRestoreModalProps> = ({
  isOpen,
  onClose,
  center,
  currentUserRole,
  onRestoreComplete
}) => {
  const isAdmin = normalizeRole(currentUserRole) === 'admin';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [exportStatus, setExportStatus] = useState<string>('');
  const [restoreError, setRestoreError] = useState<string>('');
  const [restoreSuccess, setRestoreSuccess] = useState<string>('');
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [pendingPayload, setPendingPayload] = useState<FullBackupPayload | null>(null);
  const [pendingCounts, setPendingCounts] = useState<{
    invoices: number;
    customers: number;
    products: number;
    expenses: number;
    branches: number;
  } | null>(null);
  const [isApplying, setIsApplying] = useState(false);

  if (!isOpen) return null;

  const liveCounts = {
    invoices: storageService.getInvoices().length,
    customers: storageService.getCustomers().length,
    products: storageService.getProducts().length,
    expenses: storageService.getExpenses().length,
    branches: storageService.getBranches().length,
    salesReturns: storageService.getSalesReturns().length
  };

  const handleDownloadBackup = () => {
    if (!isAdmin) return;
    setRestoreError('');
    try {
      const payload = storageService.exportFullBackupPayload();
      const jsonStr = JSON.stringify(payload, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);

      const dateStr = new Date().toISOString().slice(0, 10);
      const safeCenter = (center.shortName || center.name || 'AlMubarazi')
        .trim()
        .replace(/[^\u0600-\u06FFa-zA-Z0-9_-]+/g, '_');
      const filename = `Backup-${safeCenter}-${dateStr}.json`;

      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setExportStatus(`✅ تم تنزيل النسخة الاحتياطية الكاملة بنجاح (${filename})`);
    } catch (err) {
      setRestoreError('تعذر إنشاء ملف النسخة الاحتياطية. يرجى المحاولة مرة أخرى.');
    }
  };

  const handleSelectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRestoreError('');
    setRestoreSuccess('');
    setPendingPayload(null);
    setPendingCounts(null);

    if (!isAdmin) {
      setRestoreError('⛔ هذه العملية مقصورة على المدير العام / المحاسب المالي فقط.');
      return;
    }

    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_BACKUP_FILE_BYTES) {
      setRestoreError('⚠️ حجم ملف النسخة الاحتياطية يتجاوز الحد الأقصى المسموح به (15 ميجابايت).');
      e.target.value = '';
      return;
    }

    if (!file.name.toLowerCase().endsWith('.json') && file.type && !file.type.includes('json')) {
      setRestoreError('⚠️ يرجى اختيار ملف بصيغة JSON فقط.');
      e.target.value = '';
      return;
    }

    setSelectedFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = typeof reader.result === 'string' ? reader.result : '';
        const parsed = JSON.parse(text);
        const validation = storageService.validateBackupPayload(parsed);
        if (!validation.valid || !validation.payload || !validation.counts) {
          setRestoreError(validation.error || 'ملف النسخة الاحتياطية غير صالح.');
          return;
        }
        setPendingPayload(validation.payload);
        setPendingCounts(validation.counts);
      } catch {
        setRestoreError('❌ فشل قراءة ملف JSON. تأكد من سلامة الملف وعدم تعديله يدوياً بشكل خاطئ.');
      }
    };
    reader.onerror = () => {
      setRestoreError('❌ تعذر قراءة الملف المختار من الجهاز.');
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleConfirmRestore = () => {
    if (!isAdmin || !pendingPayload) return;
    setIsApplying(true);
    setRestoreError('');
    try {
      const result = storageService.restoreFullBackupPayload(pendingPayload);
      if (!result.success || !result.payload) {
        setRestoreError(result.error || 'تعذر تطبيق استعادة النسخة الاحتياطية.');
        setIsApplying(false);
        return;
      }
      const restoredName = result.payload.centerInfo.name || center.name;
      setRestoreSuccess(`✅ تم استعادة كافة الإعدادات والسجلات بنجاح لـ "${restoredName}"!`);
      setPendingPayload(null);
      setPendingCounts(null);
      setSelectedFileName('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      onRestoreComplete(restoredName);
    } catch {
      setRestoreError('❌ حدث خطأ غير متوقع أثناء استعادة البيانات.');
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      dir="rtl"
    >
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl text-right flex flex-col">
        {/* Sticky Top Bar */}
        <div className="sticky top-0 z-20 flex items-center justify-between gap-2 px-4 py-3 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 rounded-t-3xl">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
          >
            <span>←</span>
            <span>رجوع</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <span className="text-lg shrink-0">💾</span>
            <h2 className="text-sm sm:text-base font-extrabold text-white truncate">
              النسخ الاحتياطي الشامل والاستعادة
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-rose-500/20 border border-slate-700 hover:border-rose-500/40 text-slate-300 hover:text-rose-300 font-black text-base transition cursor-pointer flex items-center justify-center"
          >
            ×
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {!isAdmin ? (
            <div className="p-5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-center space-y-2">
              <div className="text-3xl">🔒</div>
              <h3 className="text-sm font-black text-rose-300">صلاحية مقيدة للمدير / المحاسب فقط</h3>
              <p className="text-xs text-slate-300">
                تصدير واستعادة النسخة الاحتياطية الكاملة متاح حصرياً لحساب المدير العام / المحاسب المالي لحماية بيانات المركز.
              </p>
            </div>
          ) : (
            <>
              {/* Center Summary Card */}
              <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <span className="text-[11px] text-slate-400 block">المنشأة الحالية:</span>
                    <strong className="text-sm text-white font-black">{center.name}</strong>
                  </div>
                  <span className="px-2.5 py-1 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-300 text-[11px] font-bold">
                    {center.city || 'صنعاء'} • {center.phone}
                  </span>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center pt-1">
                  <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">الفواتير</span>
                    <strong className="text-xs font-mono text-white">{liveCounts.invoices}</strong>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">العملاء</span>
                    <strong className="text-xs font-mono text-white">{liveCounts.customers}</strong>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">الأصناف</span>
                    <strong className="text-xs font-mono text-white">{liveCounts.products}</strong>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">المصروفات</span>
                    <strong className="text-xs font-mono text-white">{liveCounts.expenses}</strong>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">المردودات</span>
                    <strong className="text-xs font-mono text-white">{liveCounts.salesReturns}</strong>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">الفروع</span>
                    <strong className="text-xs font-mono text-white">{liveCounts.branches}</strong>
                  </div>
                </div>
              </div>

              {/* Section 1: Export JSON */}
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
                <div className="flex items-start gap-2.5">
                  <span className="text-2xl">📤</span>
                  <div>
                    <h3 className="text-sm font-black text-emerald-300">
                      1. تصدير نسخة احتياطية كاملة (JSON)
                    </h3>
                    <p className="text-[11px] text-slate-300 leading-relaxed mt-0.5">
                      يحفظ ملفاً واحداً يضم إعدادات المركز، العملات، الفروع، الصناديق، الفواتير، المردودات، الموردين، المصروفات، الفحوصات، والأرشيف. يُنصح بحفظ نسخة قبل أي تحديث أو تعميم جديد.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadBackup}
                  className="w-full py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm transition cursor-pointer flex items-center justify-center gap-2 shadow-lg"
                >
                  <span>💾</span>
                  <span>تنزيل النسخة الاحتياطية الكاملة الآن (JSON)</span>
                </button>

                {exportStatus && (
                  <p className="text-xs font-bold text-emerald-300 bg-emerald-950/60 border border-emerald-500/30 rounded-xl px-3 py-2">
                    {exportStatus}
                  </p>
                )}
              </div>

              {/* Section 2: Restore JSON */}
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-3">
                <div className="flex items-start gap-2.5">
                  <span className="text-2xl">📥</span>
                  <div>
                    <h3 className="text-sm font-black text-amber-300">
                      2. استعادة البيانات من ملف نسخة احتياطية (JSON)
                    </h3>
                    <p className="text-[11px] text-slate-300 leading-relaxed mt-0.5">
                      مقصور على المدير العام فقط. يتم فحص هيكل الملف والتحقق من سلامته قبل استبدال السجلات الحالية تلقائياً.
                    </p>
                  </div>
                </div>

                <label className="block w-full py-3 px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-dashed border-amber-400/50 text-amber-200 font-bold text-xs text-center cursor-pointer transition">
                  <span>📂 {selectedFileName ? `الملف المختار: ${selectedFileName}` : 'اضغط لاختيار ملف النسخة الاحتياطية (.json)'}</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleSelectFile}
                    className="hidden"
                  />
                </label>

                {restoreError && (
                  <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs font-bold text-rose-300">
                    {restoreError}
                  </div>
                )}

                {restoreSuccess && (
                  <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs font-bold text-emerald-300">
                    {restoreSuccess}
                  </div>
                )}

                {pendingPayload && pendingCounts && (
                  <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-amber-500/40 space-y-3">
                    <div className="text-xs font-bold text-amber-200">
                      ⚠️ معاينة الملف قبل التأكيد والاستبدال:
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
                      <div>
                        <span className="text-slate-400">اسم المركز بالملف: </span>
                        <strong className="text-white">{pendingPayload.centerInfo.name}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400">تاريخ التصدير: </span>
                        <strong className="text-white font-mono">
                          {pendingPayload.exportedAt?.slice(0, 16).replace('T', ' ') || '-'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400">الفواتير / العملاء: </span>
                        <strong className="text-emerald-300 font-mono">
                          {pendingCounts.invoices} فاتورة • {pendingCounts.customers} عميل
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400">الأصناف / المصروفات: </span>
                        <strong className="text-sky-300 font-mono">
                          {pendingCounts.products} صنف • {pendingCounts.expenses} مصروف
                        </strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={isApplying}
                        onClick={handleConfirmRestore}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-60 text-white font-black text-xs transition cursor-pointer"
                      >
                        {isApplying ? '⏳ جاري الاستعادة...' : '✅ تأكيد استعادة كافة البيانات الآن'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPendingPayload(null);
                          setPendingCounts(null);
                          setSelectedFileName('');
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition cursor-pointer"
                      >
                        إلغاء
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
