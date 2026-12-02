import React, { useMemo, useState } from 'react';
import {
  InvoiceRecord,
  ReceiptVoucher,
  ExpenseItem,
  BranchItem,
  CashTillItem,
  BankAccountItem,
  SupplyInvoice,
  StaffAdvanceRecord,
  StaffAttendanceRecord,
  BankDepositConfirmation,
  EndOfDayReport,
  CenterInfo,
  UserRole
} from '../../types';
import {
  buildDailyBranchDataset,
  exportDailyBranchToExcel,
  exportDailyBranchToGoogleSheets
} from '../../services/dailyBranchExportService';
import { whatsappTemplates, openWhatsAppSafe } from '../../services/whatsappService';
import { hasValidAccessToken, googleSignIn } from '../../services/googleSheetsService';
import { CloudSyncState, auth } from '../../services/firestoreSyncService';
import { PhoneContactInput } from '../ui/PhoneContactInput';

interface DailyExportHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  center: CenterInfo;
  branches: BranchItem[];
  selectedBranchId: string;
  currentUserRole: UserRole;
  invoices: InvoiceRecord[];
  receipts: ReceiptVoucher[];
  expenses: ExpenseItem[];
  supplyInvoices: SupplyInvoice[];
  advances: StaffAdvanceRecord[];
  attendance: StaffAttendanceRecord[];
  bankDeposits?: BankDepositConfirmation[];
  eodReports?: EndOfDayReport[];
  cashTills: CashTillItem[];
  bankAccounts: BankAccountItem[];
  alertsSummary: {
    totalAlerts: number;
    overdueDebts: number;
    pendingDeposits: number;
    overdueLabOrders: number;
    pendingClaims: number;
  };
  cloudSyncState: CloudSyncState;
  onSyncAllToCloud: () => Promise<void>;
  onOpenGoogleSheetsModal: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const DailyExportHubModal: React.FC<DailyExportHubModalProps> = ({
  isOpen,
  onClose,
  center,
  branches,
  selectedBranchId,
  currentUserRole,
  invoices,
  receipts,
  expenses,
  supplyInvoices,
  advances,
  attendance,
  bankDeposits = [],
  eodReports = [],
  cashTills,
  bankAccounts,
  alertsSummary,
  cloudSyncState,
  onSyncAllToCloud,
  onOpenGoogleSheetsModal,
  onShowToast
}) => {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [targetDate, setTargetDate] = useState<string>(todayStr);
  const [branchFilter, setBranchFilter] = useState<string>(selectedBranchId || 'all');
  const [waPhone, setWaPhone] = useState<string>(center.whatsapp || center.phone || '770375650');
  const [isExportingSheets, setIsExportingSheets] = useState(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);

  const effectiveBranchId =
    currentUserRole !== 'admin' && selectedBranchId !== 'all' ? selectedBranchId : branchFilter;

  const hideBankBalances = currentUserRole !== 'admin';

  const dataset = useMemo(
    () =>
      buildDailyBranchDataset({
        date: targetDate,
        branchId: effectiveBranchId,
        branches,
        invoices,
        receipts,
        expenses,
        supplyInvoices,
        advances,
        attendance,
        bankDeposits,
        eodReports,
        cashTills,
        bankAccounts,
        hideBankBalances
      }),
    [
      targetDate,
      effectiveBranchId,
      branches,
      invoices,
      receipts,
      expenses,
      supplyInvoices,
      advances,
      attendance,
      bankDeposits,
      eodReports,
      cashTills,
      bankAccounts,
      hideBankBalances
    ]
  );

  if (!isOpen) return null;

  const handleExportExcel = () => {
    try {
      const filename = exportDailyBranchToExcel(dataset, center);
      onShowToast(`تم تنزيل ملف Excel الشامل لحركة الفرع (${filename}) بنجاح`, 'success');
    } catch (err: any) {
      onShowToast(err?.message || 'تعذر إنشاء ملف Excel', 'error');
    }
  };

  const handleExportGoogleSheets = async () => {
    setIsExportingSheets(true);
    try {
      if (!hasValidAccessToken()) {
        const res = await googleSignIn(false);
        if (!res) {
          onShowToast('تم إلغاء ربط Google — يمكنك التصدير إلى Excel محلياً في أي وقت', 'info');
          setIsExportingSheets(false);
          return;
        }
      }
      const res = await exportDailyBranchToGoogleSheets(dataset, center);
      onShowToast(res.message, 'success');
    } catch (err: any) {
      onShowToast(err?.message || 'تعذر التصدير إلى Google Sheets', 'error');
    } finally {
      setIsExportingSheets(false);
    }
  };

  const handleShareDailyWhatsApp = () => {
    const msg = whatsappTemplates.dailyBranchReportShare({
      branchName: dataset.branchName,
      date: dataset.date,
      center,
      totalSalesYER: dataset.summary.totalSalesYER,
      cashSalesYER: dataset.summary.cashSalesYER,
      creditRemainingYER: dataset.summary.creditRemainingYER,
      receiptsInYER: dataset.summary.receiptsInYER,
      expensesYER: dataset.summary.expensesYER,
      vouchersOutYER: dataset.summary.vouchersOutYER,
      netCashFlowYER: dataset.summary.netCashFlowYER,
      tillsBalanceYER: dataset.summary.totalTillsBalanceYER,
      banksBalanceYER: hideBankBalances ? undefined : dataset.summary.totalBanksBalanceYER,
      invoicesCount: dataset.invoices.length
    });
    openWhatsAppSafe(waPhone, msg);
    onShowToast('تم فتح واتساب لمشاركة تقرير حركة اليوم للفرع', 'success');
  };

  const handleShareAlertsWhatsApp = () => {
    const msg = whatsappTemplates.adminAlertsDigest({
      center,
      branchName: dataset.branchName,
      ...alertsSummary
    });
    openWhatsAppSafe(waPhone, msg);
    onShowToast('تم تجهيز وإرسال ملخص التنبيهات عبر واتساب', 'success');
  };

  const handleCopyReport = async () => {
    const msg = whatsappTemplates.dailyBranchReportShare({
      branchName: dataset.branchName,
      date: dataset.date,
      center,
      totalSalesYER: dataset.summary.totalSalesYER,
      cashSalesYER: dataset.summary.cashSalesYER,
      creditRemainingYER: dataset.summary.creditRemainingYER,
      receiptsInYER: dataset.summary.receiptsInYER,
      expensesYER: dataset.summary.expensesYER,
      vouchersOutYER: dataset.summary.vouchersOutYER,
      netCashFlowYER: dataset.summary.netCashFlowYER,
      tillsBalanceYER: dataset.summary.totalTillsBalanceYER,
      banksBalanceYER: hideBankBalances ? undefined : dataset.summary.totalBanksBalanceYER,
      invoicesCount: dataset.invoices.length
    });
    try {
      await navigator.clipboard.writeText(msg);
      onShowToast('تم نسخ تقرير حركة اليوم إلى الحافظة بنجاح', 'success');
    } catch {
      onShowToast('تعذر النسخ التلقائي — يمكنك استخدام زر واتساب مباشرة', 'info');
    }
  };

  const handleCloudSyncClick = async () => {
    setIsSyncingCloud(true);
    try {
      await onSyncAllToCloud();
    } finally {
      setIsSyncingCloud(false);
    }
  };

  const fbUser = auth.currentUser;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md"
      style={{ touchAction: 'auto' }}
      dir="rtl"
    >
      <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Sticky Top Navigation Bar */}
        <div className="sticky top-0 z-20 flex items-center justify-between px-4 py-3 bg-slate-900/95 backdrop-blur border-b border-slate-800 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer active:scale-95"
          >
            <span>← رجوع</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <span className="text-lg">📤</span>
            <h3 className="text-sm font-black text-white truncate">
              مركز تصدير حركة اليوم والربط السحابي
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-800 hover:bg-rose-900/50 text-slate-300 hover:text-rose-300 font-bold transition text-sm cursor-pointer active:scale-95"
            aria-label="إغلاق"
          >
            ×
          </button>
        </div>

        <div className="overflow-auto p-4 sm:p-6 space-y-5" style={{ touchAction: 'auto', WebkitOverflowScrolling: 'touch' }}>
          {/* Filters Row: Date & Branch */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-950/70 border border-slate-800 rounded-2xl p-3.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                📅 نطاق التاريخ
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={targetDate === 'all' ? '' : targetDate}
                  onChange={(e) => setTargetDate(e.target.value || 'all')}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                />
                <button
                  type="button"
                  onClick={() => setTargetDate(targetDate === 'all' ? todayStr : 'all')}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                    targetDate === 'all'
                      ? 'bg-sky-600 text-white border-sky-500'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  {targetDate === 'all' ? 'اليوم فقط' : 'كل الفترات'}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                🏢 الفرع المطلوب تصدير حركته
              </label>
              <select
                value={effectiveBranchId}
                disabled={currentUserRole !== 'admin' && selectedBranchId !== 'all'}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-bold focus:outline-none focus:border-sky-500"
              >
                <option value="all">جميع فروع صنعاء (تقرير موحد)</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Live Daily Snapshot Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="bg-slate-950/80 border border-sky-500/25 rounded-2xl p-3">
              <div className="text-[11px] text-slate-400">🧾 المبيعات ({dataset.invoices.length})</div>
              <div className="text-sm sm:text-base font-black text-sky-300 font-mono mt-1">
                {dataset.summary.totalSalesYER.toLocaleString()} ر.ي
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                محصل: {dataset.summary.cashSalesYER.toLocaleString()}
              </div>
            </div>

            <div className="bg-slate-950/80 border border-emerald-500/25 rounded-2xl p-3">
              <div className="text-[11px] text-slate-400">💵 الإيرادات والقبض</div>
              <div className="text-sm sm:text-base font-black text-emerald-300 font-mono mt-1">
                {dataset.summary.totalInflowsYER.toLocaleString()} ر.ي
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                سندات قبض: {dataset.summary.receiptsInYER.toLocaleString()}
              </div>
            </div>

            <div className="bg-slate-950/80 border border-rose-500/25 rounded-2xl p-3">
              <div className="text-[11px] text-slate-400">💸 المصروفات والصرف</div>
              <div className="text-sm sm:text-base font-black text-rose-300 font-mono mt-1">
                {dataset.summary.totalOutflowsYER.toLocaleString()} ر.ي
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                مصروفات: {dataset.summary.expensesYER.toLocaleString()}
              </div>
            </div>

            <div className="bg-slate-950/80 border border-teal-500/25 rounded-2xl p-3">
              <div className="text-[11px] text-slate-400">🏦 صافي الحركة النقدية</div>
              <div className="text-sm sm:text-base font-black text-teal-300 font-mono mt-1">
                {dataset.summary.netCashFlowYER.toLocaleString()} ر.ي
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                حركات: {dataset.unifiedMovements.length} قيد
              </div>
            </div>
          </div>

          {/* Section 1: 1-Click Excel & Google Sheets Export */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs sm:text-sm font-black text-white flex items-center gap-2">
                <span>📊</span>
                <span>التصدير المباشر لحركة اليوم الكاملة (Excel & Google Sheets)</span>
              </h4>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">
                7 أوراق عمل تفصيلية
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleExportExcel}
                className="py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer active:scale-95 transition"
              >
                <span>📥</span>
                <span>تصدير Excel الكامل (.xlsx) بضغطة زر</span>
              </button>

              <button
                type="button"
                disabled={isExportingSheets}
                onClick={handleExportGoogleSheets}
                className="py-3 px-4 rounded-2xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 disabled:opacity-60 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer active:scale-95 transition"
              >
                <span>📑</span>
                <span>
                  {isExportingSheets ? 'جاري الترحيل إلى الورقة الشهرية...' : 'ترحيل إلى Google Sheets (ورقة الفرع الشهرية)'}
                </span>
              </button>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenGoogleSheetsModal();
                }}
                className="text-[11px] text-sky-400 hover:text-sky-300 underline cursor-pointer"
              >
                ⚙️ إدارة رابط Google Sheet وحالة الطابور ←
              </button>
            </div>
          </div>

          {/* Section 2: WhatsApp Administrative Sharing */}
          <div className="bg-slate-950/60 border border-emerald-500/25 rounded-2xl p-4 space-y-3">
            <h4 className="text-xs sm:text-sm font-black text-white flex items-center gap-2">
              <span>📲</span>
              <span>المشاركة المباشرة عبر الواتساب (تقارير وإشعارات الإدارة)</span>
            </h4>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1 min-w-0">
                <PhoneContactInput
                  value={waPhone}
                  onChange={setWaPhone}
                  placeholder="رقم الواتساب (مثال: 770375650)"
                  className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>
              <button
                type="button"
                onClick={handleShareDailyWhatsApp}
                className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 whitespace-nowrap"
              >
                <span>📲</span>
                <span>مشاركة تقرير اليوم واتساب</span>
              </button>
              <button
                type="button"
                onClick={handleShareAlertsWhatsApp}
                className="py-2.5 px-4 rounded-xl bg-amber-600/25 hover:bg-amber-600/40 text-amber-200 border border-amber-500/40 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 whitespace-nowrap"
              >
                <span>🔔</span>
                <span>إرسال التنبيهات ({alertsSummary.totalAlerts})</span>
              </button>
              <button
                type="button"
                onClick={handleCopyReport}
                className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer active:scale-95 whitespace-nowrap"
              >
                <span>📋</span>
                <span>نسخ</span>
              </button>
            </div>
          </div>

          {/* Section 3: Centralized Firestore Cloud Database Sync */}
          <div className="bg-slate-950/60 border border-sky-500/25 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-base">🗄️</span>
                <div>
                  <h4 className="text-xs sm:text-sm font-black text-white">
                    قاعدة البيانات المركزية المترابطة (Cloud Firestore Sync)
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    {fbUser?.email
                      ? `متصل بحساب: ${fbUser.email}`
                      : 'يعمل حالياً بالتخزين المحلي — سجّل الدخول بحساب Google للمزامنة الفورية بين الفروع'}
                  </p>
                </div>
              </div>

              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                  cloudSyncState === 'synced'
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : cloudSyncState === 'syncing' || cloudSyncState === 'connecting'
                    ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                    : cloudSyncState === 'error'
                    ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                }`}
              >
                {cloudSyncState === 'synced'
                  ? '☁️ متزامن لحظياً'
                  : cloudSyncState === 'syncing' || cloudSyncState === 'connecting'
                  ? '🔄 جاري المزامنة'
                  : cloudSyncState === 'error'
                  ? '⚠️ خطأ اتصال'
                  : '💾 وضع محلي'}
              </span>
            </div>

            <button
              type="button"
              disabled={isSyncingCloud}
              onClick={handleCloudSyncClick}
              className="w-full py-2.5 px-4 rounded-xl bg-sky-600/25 hover:bg-sky-600/40 text-sky-200 border border-sky-500/40 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition"
            >
              <span>☁️</span>
              <span>
                {isSyncingCloud
                  ? 'جاري مزامنة كافة السجلات مع قاعدة البيانات المركزية...'
                  : fbUser
                  ? 'مزامنة وتحديث كافة الفروع والعمليات مع قاعدة البيانات الآن'
                  : 'تسجيل الدخول بحساب Google وتفعيل المزامنة السحابية للفروع'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
