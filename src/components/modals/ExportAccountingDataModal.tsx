import React, { useState, useMemo } from 'react';
import {
  InvoiceRecord,
  ExpenseItem,
  BranchItem,
  UserRole
} from '../../types';
import {
  filterInvoicesForExport,
  filterExpensesForExport,
  generateInvoicesCSV,
  generateExpensesCSV,
  generateCombinedFinancialCSV,
  generateDesktopERPJournalCSV,
  downloadCSV
} from '../../services/csvExportService';
import { storageService } from '../../services/storageService';

interface ExportAccountingDataModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoices: InvoiceRecord[];
  expenses: ExpenseItem[];
  branches: BranchItem[];
  currentBranchId: string;
  currentUserRole: UserRole;
  initialExportType?: 'invoices' | 'expenses' | 'combined' | 'erp_journal';
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const ExportAccountingDataModal: React.FC<ExportAccountingDataModalProps> = ({
  isOpen,
  onClose,
  invoices,
  expenses,
  branches,
  currentBranchId,
  currentUserRole,
  initialExportType = 'invoices',
  onShowToast
}) => {
  const isAdmin = currentUserRole === 'admin';
  const isBranchRestricted = !isAdmin;

  // Selected Branch (locked if non-admin)
  const [selectedBranch, setSelectedBranch] = useState<string>(() => {
    if (isBranchRestricted) {
      return currentBranchId !== 'all' ? currentBranchId : (branches[0]?.id || 'all');
    }
    return currentBranchId || 'all';
  });

  // Export Type
  const [exportType, setExportType] = useState<'invoices' | 'expenses' | 'combined' | 'both_files' | 'erp_journal'>(initialExportType);

  // Date Range state
  const todayStr = new Date().toISOString().slice(0, 10);
  const [datePreset, setDatePreset] = useState<'today' | 'week' | 'month' | 'quarter' | 'year' | 'all'>('month');

  // Calculate start and end date based on preset
  const getDatesForPreset = (preset: typeof datePreset) => {
    const now = new Date();
    const end = now.toISOString().slice(0, 10);
    let start = '';

    if (preset === 'today') {
      start = end;
    } else if (preset === 'week') {
      const d = new Date();
      d.setDate(d.getDate() - 7);
      start = d.toISOString().slice(0, 10);
    } else if (preset === 'month') {
      const d = new Date(now.getFullYear(), now.getMonth(), 1);
      start = d.toISOString().slice(0, 10);
    } else if (preset === 'quarter') {
      const d = new Date();
      d.setMonth(d.getMonth() - 3);
      start = d.toISOString().slice(0, 10);
    } else if (preset === 'year') {
      start = `${now.getFullYear()}-01-01`;
    } else {
      // all
      start = '';
    }
    return { start, end: preset === 'all' ? '' : end };
  };

  const [startDate, setStartDate] = useState<string>(() => getDatesForPreset('month').start);
  const [endDate, setEndDate] = useState<string>(() => getDatesForPreset('month').end);

  const applyPreset = (preset: typeof datePreset) => {
    setDatePreset(preset);
    const range = getDatesForPreset(preset);
    setStartDate(range.start);
    setEndDate(range.end);
  };

  // Filtered data counts and amounts preview
  const filteredInvoices = useMemo(() => {
    return filterInvoicesForExport(invoices, selectedBranch, startDate, endDate);
  }, [invoices, selectedBranch, startDate, endDate]);

  const filteredExpenses = useMemo(() => {
    return filterExpensesForExport(expenses, selectedBranch, startDate, endDate);
  }, [expenses, selectedBranch, startDate, endDate]);

  const totalSalesYER = useMemo(() => {
    return filteredInvoices.reduce((acc, inv) => acc + inv.totalYER, 0);
  }, [filteredInvoices]);

  const totalPaidSalesYER = useMemo(() => {
    return filteredInvoices.reduce((acc, inv) => acc + inv.paidYER, 0);
  }, [filteredInvoices]);

  const totalCreditDebtYER = useMemo(() => {
    return filteredInvoices.reduce((acc, inv) => acc + inv.remainingYER, 0);
  }, [filteredInvoices]);

  const totalExpensesYER = useMemo(() => {
    return filteredExpenses.reduce((acc, exp) => acc + exp.amountYER, 0);
  }, [filteredExpenses]);

  const netCashFlowYER = totalPaidSalesYER - totalExpensesYER;
  const netAccountingProfitYER = totalSalesYER - totalExpensesYER;

  // Selected Branch Name
  const branchNameDisplay = useMemo(() => {
    if (selectedBranch === 'all') return 'كافة الفروع';
    const found = branches.find((b) => b.id === selectedBranch);
    return found ? found.name : 'فرع محدد';
  }, [branches, selectedBranch]);

  // Execute CSV Export and Download
  const handleExport = () => {
    const liveCenter = storageService.getCenterInfo();
    const systemTag = (liveCenter.shortName || liveCenter.name || 'المركز').trim().replace(/\s+/g, '_');
    const timestamp = new Date().toISOString().slice(0, 10);
    const branchTag = selectedBranch === 'all' ? 'كافة_الفروع' : (branches.find((b) => b.id === selectedBranch)?.code || 'فرع');
    const dateRangeLabel = startDate && endDate ? `${startDate}_إلى_${endDate}` : startDate ? `من_${startDate}` : 'كافة_الفترات';

    try {
      if (exportType === 'invoices') {
        if (filteredInvoices.length === 0) {
          onShowToast('لا توجد فواتير مطابقة للفرع والنطاق الزمني المحدد', 'info');
          return;
        }
        const csv = generateInvoicesCSV(filteredInvoices, branchNameDisplay, dateRangeLabel);
        downloadCSV(`فواتير_المبيعات_${systemTag}_${branchTag}_${timestamp}.csv`, csv);
        onShowToast(`تم تصدير ${filteredInvoices.length} فاتورة بنجاح إلى ملف Excel (CSV)`, 'success');
      } else if (exportType === 'expenses') {
        if (filteredExpenses.length === 0) {
          onShowToast('لا توجد مصروفات مطابقة للفرع والنطاق الزمني المحدد', 'info');
          return;
        }
        const csv = generateExpensesCSV(filteredExpenses, branchNameDisplay, dateRangeLabel);
        downloadCSV(`المصروفات_التشغيلية_${systemTag}_${branchTag}_${timestamp}.csv`, csv);
        onShowToast(`تم تصدير ${filteredExpenses.length} سند صرف بنجاح إلى ملف Excel (CSV)`, 'success');
      } else if (exportType === 'combined') {
        const csv = generateCombinedFinancialCSV(filteredInvoices, filteredExpenses, branchNameDisplay, dateRangeLabel, liveCenter.name);
        downloadCSV(`التقرير_المالي_المحاسبي_الشامل_${systemTag}_${branchTag}_${timestamp}.csv`, csv);
        onShowToast(`تم تصدير التقرير المالي المجمع بنجاح إلى ملف Excel (CSV)`, 'success');
      } else if (exportType === 'erp_journal') {
        const csv = generateDesktopERPJournalCSV(filteredInvoices, filteredExpenses, branchNameDisplay);
        downloadCSV(`قيود_محاسبية_معيارية_ERP_${systemTag}_${branchTag}_${timestamp}.csv`, csv);
        onShowToast(`تم تصدير القيود المحاسبية المعيارية (${filteredInvoices.length + filteredExpenses.length} حركة) بنجاح بتنسيق [رقم الحساب | مدين | دائن | البيان]`, 'success');
      } else if (exportType === 'both_files') {
        // Download both files sequentially
        if (filteredInvoices.length > 0) {
          const invCsv = generateInvoicesCSV(filteredInvoices, branchNameDisplay, dateRangeLabel);
          downloadCSV(`فواتير_المبيعات_${systemTag}_${branchTag}_${timestamp}.csv`, invCsv);
        }
        setTimeout(() => {
          if (filteredExpenses.length > 0) {
            const expCsv = generateExpensesCSV(filteredExpenses, branchNameDisplay, dateRangeLabel);
            downloadCSV(`المصروفات_التشغيلية_${systemTag}_${branchTag}_${timestamp}.csv`, expCsv);
          }
        }, 300);
        onShowToast(`تم تصدير ملفات الفواتير والمصروفات بنجاح إلى Excel (CSV)`, 'success');
      }

      onClose();
    } catch (err: any) {
      console.error('Export error:', err);
      onShowToast(`حدث خطأ أثناء تصدير البيانات: ${err?.message || 'غير معروف'}`, 'error');
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/85 backdrop-blur-md animate-fadeIn"
      style={{ touchAction: 'pan-y' }}
      dir="rtl"
    >
      <div className="relative w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Sticky Top Navigation Bar with Back & Close Buttons */}
        <div className="sticky top-0 z-20 flex items-center justify-between px-4 py-3 bg-slate-900/95 backdrop-blur border-b border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700 px-3 py-1.5 rounded-xl text-xs font-bold transition active:scale-95 cursor-pointer"
          >
            <span>← رجوع</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="text-base">📊</span>
            <h3 className="text-sm font-black text-white">تصدير البيانات إلى Excel (CSV)</h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-800/80 hover:bg-rose-900/40 text-slate-400 hover:text-rose-400 font-bold transition text-sm cursor-pointer"
            title="إغلاق"
          >
            ×
          </button>
        </div>

        {/* Scrollable Body */}
        <div
          className="flex-1 overflow-y-auto p-4 space-y-4 text-xs"
          style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}
        >
          {/* Section 1: Export Type */}
          <div className="space-y-2">
            <label className="text-slate-300 font-bold block">1. اختر نوع البيانات المراد تصديرها:</label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <button
                type="button"
                onClick={() => setExportType('invoices')}
                className={`py-2.5 px-2 rounded-2xl border font-bold text-center transition flex flex-col items-center justify-center gap-1 cursor-pointer active:scale-95 ${
                  exportType === 'invoices'
                    ? 'bg-sky-600/30 border-sky-400 text-sky-200 ring-1 ring-sky-400'
                    : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <span className="text-lg">🧾</span>
                <span>فواتير المبيعات</span>
                <span className="text-[10px] text-slate-400 font-mono">({invoices.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setExportType('expenses')}
                className={`py-2.5 px-2 rounded-2xl border font-bold text-center transition flex flex-col items-center justify-center gap-1 cursor-pointer active:scale-95 ${
                  exportType === 'expenses'
                    ? 'bg-amber-600/30 border-amber-400 text-amber-200 ring-1 ring-amber-400'
                    : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <span className="text-lg">💸</span>
                <span>المصروفات</span>
                <span className="text-[10px] text-slate-400 font-mono">({expenses.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setExportType('combined')}
                className={`py-2.5 px-2 rounded-2xl border font-bold text-center transition flex flex-col items-center justify-center gap-1 cursor-pointer active:scale-95 ${
                  exportType === 'combined'
                    ? 'bg-emerald-600/30 border-emerald-400 text-emerald-200 ring-1 ring-emerald-400'
                    : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <span className="text-lg">📑</span>
                <span>تقرير مالي مجمع</span>
                <span className="text-[10px] text-slate-400 font-mono">ميزان ومطابقة</span>
              </button>

              <button
                type="button"
                onClick={() => setExportType('both_files')}
                className={`py-2.5 px-2 rounded-2xl border font-bold text-center transition flex flex-col items-center justify-center gap-1 cursor-pointer active:scale-95 ${
                  exportType === 'both_files'
                    ? 'bg-teal-600/30 border-teal-400 text-teal-200 ring-1 ring-teal-400'
                    : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <span className="text-lg">📦</span>
                <span>حزمة الملفين</span>
                <span className="text-[10px] text-slate-400 font-mono">مبيعات + مصروفات</span>
              </button>

              <button
                type="button"
                onClick={() => setExportType('erp_journal')}
                className={`py-2.5 px-2 rounded-2xl border font-bold text-center transition flex flex-col items-center justify-center gap-1 cursor-pointer active:scale-95 col-span-2 sm:col-span-1 ${
                  exportType === 'erp_journal'
                    ? 'bg-indigo-600/30 border-indigo-400 text-indigo-200 ring-1 ring-indigo-400'
                    : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <span className="text-lg">🏛️</span>
                <span>قيود معيارية (ERP)</span>
                <span className="text-[10px] text-indigo-300 font-mono">OnyxPro / يمن سوفت</span>
              </button>
            </div>
          </div>

          {/* Section 2: Branch Selection */}
          <div className="space-y-1.5 p-3 bg-slate-950/60 rounded-2xl border border-slate-800">
            <div className="flex items-center justify-between">
              <label className="text-slate-300 font-bold">2. الفرع المستهدف:</label>
              {isBranchRestricted && (
                <span className="text-[10px] text-amber-400 font-bold bg-amber-500/10 px-2 py-0.5 rounded-full">
                  🔒 مقيد بفرع العمل
                </span>
              )}
            </div>

            <select
              value={selectedBranch}
              disabled={isBranchRestricted}
              onChange={(e) => setSelectedBranch(e.target.value)}
              className={`w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs font-bold focus:outline-none focus:border-sky-500 ${
                isBranchRestricted ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'
              }`}
            >
              {isAdmin && <option value="all">🌐 كافة الفروع (المركز الرئيسي + الفروع)</option>}
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  📍 {b.name} ({b.code})
                </option>
              ))}
            </select>
          </div>

          {/* Section 3: Date Range & Quick Presets */}
          <div className="space-y-2.5 p-3.5 bg-slate-950/60 rounded-2xl border border-slate-800">
            <div className="flex items-center justify-between">
              <label className="text-slate-300 font-bold">3. النطاق الزمني والتاريخ:</label>
              <span className="text-[10px] text-sky-400 font-mono">تصفية محاسبية</span>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'today', label: 'اليوم' },
                { key: 'week', label: 'هذا الأسبوع' },
                { key: 'month', label: 'هذا الشهر' },
                { key: 'quarter', label: 'آخر 3 أشهر' },
                { key: 'year', label: 'السنة الحالية' },
                { key: 'all', label: 'كافة الفترات' }
              ].map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => applyPreset(p.key as any)}
                  className={`py-1 px-2.5 rounded-xl text-xs font-bold transition cursor-pointer active:scale-95 ${
                    datePreset === p.key
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Custom Dates */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">من تاريخ:</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setDatePreset('all');
                  }}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">إلى تاريخ:</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setDatePreset('all');
                  }}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>
          </div>

          {/* Section 4: Live Data Preview Card */}
          <div className="p-3.5 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 rounded-2xl border border-sky-500/30 space-y-2.5 shadow-md">
            <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
              <span className="font-bold text-sky-300 flex items-center gap-1.5">
                <span>📈</span>
                <span>ملخص الأرقام المشمولة بالتصدير:</span>
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                {branchNameDisplay}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-center">
              <div className="p-2 bg-slate-900/90 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">فواتير المبيعات</span>
                <span className="text-xs font-mono font-black text-sky-400">
                  {filteredInvoices.length} فاتورة
                </span>
                <span className="text-[10px] font-mono text-slate-300 block">
                  {totalSalesYER.toLocaleString()} ر.ي
                </span>
              </div>

              <div className="p-2 bg-slate-900/90 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">المحصل نقداً وبنكاً</span>
                <span className="text-xs font-mono font-black text-emerald-400">
                  {totalPaidSalesYER.toLocaleString()} ر.ي
                </span>
                <span className="text-[9px] text-amber-400 font-mono block">
                  متبقي آجل: {totalCreditDebtYER.toLocaleString()}
                </span>
              </div>

              <div className="p-2 bg-slate-900/90 rounded-xl border border-slate-800 col-span-2 sm:col-span-1">
                <span className="text-[10px] text-slate-400 block">المصروفات التشغيلية</span>
                <span className="text-xs font-mono font-black text-rose-400">
                  {filteredExpenses.length} سند صرف
                </span>
                <span className="text-[10px] font-mono text-slate-300 block">
                  {totalExpensesYER.toLocaleString()} ر.ي
                </span>
              </div>
            </div>

            <div className="p-2 bg-emerald-950/40 rounded-xl border border-emerald-500/30 flex items-center justify-between px-3">
              <span className="text-emerald-300 font-bold">صافي التدفق النقدي التشغيلي:</span>
              <span className="font-mono font-black text-emerald-400 text-xs">
                {netCashFlowYER.toLocaleString()} ريال يمني
              </span>
            </div>
          </div>

          {/* Special Preview & Clipboard for Desktop ERP Journal Entries */}
          {exportType === 'erp_journal' && (
            <div className="p-3.5 bg-indigo-950/40 rounded-2xl border border-indigo-500/40 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-indigo-300 flex items-center gap-1.5 text-xs">
                  <span>🏛️</span>
                  <span>معاينة تنسيق القيود المحاسبية [رقم الحساب | مدين | دائن | البيان]:</span>
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    const csv = generateDesktopERPJournalCSV(filteredInvoices, filteredExpenses, branchNameDisplay);
                    try {
                      await navigator.clipboard.writeText(csv);
                      onShowToast('تم نسخ القيود المحاسبية المعيارية إلى الحافظة (Clipboard) بنجاح!', 'success');
                    } catch {
                      onShowToast('تم إنشاء القيود المحاسبية وجاهزة للتصدير كملف CSV', 'info');
                    }
                  }}
                  className="py-1 px-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-[11px] transition cursor-pointer flex items-center gap-1 active:scale-95 shadow-sm"
                >
                  <span>📋</span>
                  <span>نسخ القيود للحافظة</span>
                </button>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/90 max-h-44">
                <table className="w-full text-right text-[11px]">
                  <thead className="bg-slate-900 text-slate-400 font-bold border-b border-slate-800 sticky top-0">
                    <tr>
                      <th className="p-2">رقم الحساب</th>
                      <th className="p-2">مدين</th>
                      <th className="p-2">دائن</th>
                      <th className="p-2">البيان</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono text-slate-200">
                    <tr className="hover:bg-slate-800/30">
                      <td className="p-2 font-bold text-sky-400">1111</td>
                      <td className="p-2 text-emerald-400 font-bold">15,000</td>
                      <td className="p-2 text-slate-500">0</td>
                      <td className="p-2 font-sans text-xs">مبيعات نقداً فاتورة رقم INV-2026-001 - العميل: سالم الوادعي</td>
                    </tr>
                    <tr className="hover:bg-slate-800/30">
                      <td className="p-2 font-bold text-sky-400">4111</td>
                      <td className="p-2 text-slate-500">0</td>
                      <td className="p-2 text-emerald-400 font-bold">15,000</td>
                      <td className="p-2 font-sans text-xs">إيرادات مبيعات النظارات والعدسات الطبية</td>
                    </tr>
                    <tr className="hover:bg-slate-800/30">
                      <td className="p-2 font-bold text-sky-400">5111</td>
                      <td className="p-2 text-rose-400 font-bold">8,500</td>
                      <td className="p-2 text-slate-500">0</td>
                      <td className="p-2 font-sans text-xs">مصروفات تشغيلية: نثريات وضيافة المركز</td>
                    </tr>
                    <tr className="hover:bg-slate-800/30">
                      <td className="p-2 font-bold text-sky-400">1111</td>
                      <td className="p-2 text-slate-500">0</td>
                      <td className="p-2 text-rose-400 font-bold">8,500</td>
                      <td className="p-2 font-sans text-xs">الصندوق الرئيسي وصناديق الفروع</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-[10px] text-slate-400">
                جاهزة تماماً للاستيراد الآلي المباشر بأنظمة: أونكس برو (OnyxPro ERP)، يمن سوفت (YemenSoft)، ونظام المتكامل.
              </p>
            </div>
          )}

          <div className="text-[11px] text-slate-400 space-y-1 bg-slate-950/40 p-2.5 rounded-xl border border-slate-800/80">
            <p>💡 <strong className="text-slate-300">توافق تام مع برنامج Excel و Google Sheets والأنظمة المحاسبية:</strong></p>
            <p>يتم تضمين كود ترميز اللغة العربية المعتمد (UTF-8 BOM) تلقائياً لمنع أي تشوه في النصوص العربية وأسماء الحسابات والعملاء والموردين.</p>
          </div>
        </div>

        {/* Modal Sticky Footer */}
        <div className="p-3 bg-slate-900 border-t border-slate-800 flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="flex-1 py-3 px-4 bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 hover:from-emerald-500 hover:to-sky-500 text-white font-black rounded-2xl shadow-xl transition cursor-pointer text-xs sm:text-sm flex items-center justify-center gap-2 active:scale-98 border border-emerald-400/30"
          >
            <span>📥</span>
            <span>تصدير وتحميل ملف Excel (CSV) الآن</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-2xl text-xs transition cursor-pointer"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
};
