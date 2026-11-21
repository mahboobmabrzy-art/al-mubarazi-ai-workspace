import React, { useState, useMemo } from 'react';
import { NumericInput } from '../ui/NumericInput';
import {
  InvoiceRecord,
  ReceiptVoucher,
  ExpenseItem,
  SupplyInvoice,
  BranchItem,
  AuthUserSession,
  EndOfDayReport
} from '../../types';
import { storageService } from '../../services/storageService';
import { syncQueueService } from '../../services/syncQueueService';
import { exportImmediateToGoogleSheets } from '../../services/googleSheetsService';
import { syncRelationalDoc } from '../../services/firestoreSyncService';

interface EndOfDayReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSession: AuthUserSession;
  invoices: InvoiceRecord[];
  receipts: ReceiptVoucher[];
  expenses: ExpenseItem[];
  supplyInvoices: SupplyInvoice[];
  branches: BranchItem[];
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const EndOfDayReportModal: React.FC<EndOfDayReportModalProps> = ({
  isOpen,
  onClose,
  currentSession,
  invoices,
  receipts,
  expenses,
  supplyInvoices,
  branches,
  onShowToast
}) => {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [reportDate, setReportDate] = useState<string>(todayStr);

  // Cash drawer opening balance and actual physical count
  const [openingBalanceYER, setOpeningBalanceYER] = useState<number>(50000);
  const [actualCountedCashYER, setActualCountedCashYER] = useState<number>(0);
  const [cashierNotes, setCashierNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [savedReport, setSavedReport] = useState<EndOfDayReport | null>(null);

  // Restrict to cashier's branch if role is 'sales'
  const isBranchRestricted = currentSession.role === 'sales';
  const defaultBranchId = isBranchRestricted ? currentSession.branchId : 'all';
  const [selectedBranchId, setSelectedBranchId] = useState<string>(defaultBranchId);

  // Filter entities by date and branch
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const invDate = (inv.createdAt || '').slice(0, 10);
      const matchDate = !reportDate || invDate === reportDate;
      const matchBranch = selectedBranchId === 'all' || inv.branchId === selectedBranchId;
      return matchDate && matchBranch;
    });
  }, [invoices, reportDate, selectedBranchId]);

  const filteredReceipts = useMemo(() => {
    return receipts.filter((rec) => {
      const recDate = (rec.date || '').slice(0, 10);
      const matchDate = !reportDate || recDate === reportDate;
      const matchBranch = selectedBranchId === 'all' || rec.branchName === branches.find(b => b.id === selectedBranchId)?.name;
      return matchDate && matchBranch;
    });
  }, [receipts, reportDate, selectedBranchId, branches]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((exp) => {
      const expDate = (exp.date || '').slice(0, 10);
      const matchDate = !reportDate || expDate === reportDate;
      const matchBranch = selectedBranchId === 'all' || exp.branchId === selectedBranchId;
      return matchDate && matchBranch;
    });
  }, [expenses, reportDate, selectedBranchId]);

  const filteredSupplies = useMemo(() => {
    return supplyInvoices.filter((sup) => {
      const supDate = (sup.date || '').slice(0, 10);
      const matchDate = !reportDate || supDate === reportDate;
      const matchBranch = selectedBranchId === 'all' || sup.branchName === branches.find(b => b.id === selectedBranchId)?.name;
      return matchDate && matchBranch;
    });
  }, [supplyInvoices, reportDate, selectedBranchId, branches]);

  // 1. Sales Calculations
  const totalSalesYER = useMemo(() => {
    return filteredInvoices.reduce((sum, inv) => sum + (inv.totalYER || 0), 0);
  }, [filteredInvoices]);

  const cashSalesYER = useMemo(() => {
    return filteredInvoices
      .filter((inv) => inv.paymentTerm === 'نقداً' || (!inv.paymentTerm && inv.paidYER >= inv.totalYER))
      .reduce((sum, inv) => sum + (inv.paidYER || 0), 0);
  }, [filteredInvoices]);

  const creditSalesYER = useMemo(() => {
    return filteredInvoices
      .filter((inv) => inv.paymentTerm === 'أجل' || inv.paymentTerm === 'آجل' || inv.remainingYER > 0)
      .reduce((sum, inv) => sum + (inv.remainingYER || 0), 0);
  }, [filteredInvoices]);

  const insuranceSalesYER = useMemo(() => {
    return filteredInvoices
      .filter((inv) => inv.isInsuranceOrder)
      .reduce((sum, inv) => sum + (inv.totalYER || 0), 0);
  }, [filteredInvoices]);

  const installmentsSalesYER = useMemo(() => {
    return filteredInvoices
      .filter((inv) => inv.paymentTerm === 'أقساط / دفعات')
      .reduce((sum, inv) => sum + (inv.totalYER || 0), 0);
  }, [filteredInvoices]);

  // 2. Receipts & Expenses Calculations
  const receiptsCollectedYER = useMemo(() => {
    return filteredReceipts.reduce((sum, r) => sum + (r.amountYER || 0), 0);
  }, [filteredReceipts]);

  const expensesPaidYER = useMemo(() => {
    return filteredExpenses.reduce((sum, e) => sum + (e.amountYER || 0), 0);
  }, [filteredExpenses]);

  // 3. Purchases & Supplier Obligations
  const supplyPurchasesYER = useMemo(() => {
    return filteredSupplies.reduce((sum, s) => sum + (s.totalAmountYER || 0), 0);
  }, [filteredSupplies]);

  const supplyPaidYER = useMemo(() => {
    return filteredSupplies.reduce((sum, s) => sum + (s.paidAmountYER || 0), 0);
  }, [filteredSupplies]);

  const supplyRemainingDueYER = useMemo(() => {
    return filteredSupplies.reduce((sum, s) => sum + (s.remainingAmountYER || 0), 0);
  }, [filteredSupplies]);

  // Net Cash Inflow/Outflow for the Drawer today
  // Inflows: Cash from invoices + Receipts collected
  // Outflows: Operational expenses paid from cash + Supply purchases paid in cash
  const netCashFlowYER = (cashSalesYER + receiptsCollectedYER) - expensesPaidYER;

  // Expected Cash Drawer Balance = Opening + Net Cash Flow
  const expectedDrawerCashYER = openingBalanceYER + netCashFlowYER;

  // Actual Counted Cash vs Expected (Variance)
  const cashVarianceYER = (actualCountedCashYER || expectedDrawerCashYER) - expectedDrawerCashYER;
  const varianceStatus: 'مطابق تماماً' | 'عجز نقدي' | 'فائض نقدي' =
    cashVarianceYER === 0 ? 'مطابق تماماً' : cashVarianceYER < 0 ? 'عجز نقدي' : 'فائض نقدي';

  const branchNameDisplay = useMemo(() => {
    if (selectedBranchId === 'all') return 'كافة فروع صنعاء';
    const b = branches.find((item) => item.id === selectedBranchId);
    return b ? b.name : currentSession.branchName;
  }, [selectedBranchId, branches, currentSession]);

  if (!isOpen) return null;

  // Handle Save and Sync End of Day
  const handleSaveAndSync = async () => {
    setIsSubmitting(true);
    const reportNum = `EOD-${reportDate.replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`;
    const effectiveActualCash = actualCountedCashYER > 0 ? actualCountedCashYER : expectedDrawerCashYER;

    const report: EndOfDayReport = {
      id: `eod-${Date.now()}`,
      reportNumber: reportNum,
      date: reportDate,
      branchId: selectedBranchId,
      branchName: branchNameDisplay,
      cashierName: currentSession.name,
      cashierEmail: currentSession.email,
      totalSalesYER,
      cashSalesYER,
      creditSalesYER,
      insuranceSalesYER,
      installmentsSalesYER,
      invoicesCount: filteredInvoices.length,
      receiptsCollectedYER,
      receiptsCount: filteredReceipts.length,
      expensesPaidYER,
      expensesCount: filteredExpenses.length,
      netCashFlowYER,
      supplyPurchasesYER,
      supplyPaidYER,
      supplyRemainingDueYER,
      openingBalanceYER,
      expectedDrawerCashYER,
      actualCountedCashYER: effectiveActualCash,
      cashVarianceYER: effectiveActualCash - expectedDrawerCashYER,
      varianceStatus: effectiveActualCash === expectedDrawerCashYER ? 'مطابق تماماً' : (effectiveActualCash < expectedDrawerCashYER ? 'عجز نقدي' : 'فائض نقدي'),
      notes: cashierNotes.trim() || undefined,
      syncedToGoogleSheets: false,
      createdAt: new Date().toLocaleString('ar-YE')
    };

    // Save locally to storage
    storageService.addEndOfDayReport(report);

    // Sync to Cloud Firestore relational database
    syncRelationalDoc('eodReports', report).catch(() => {});

    // Queue for Google Sheets Sync
    syncQueueService.enqueue('eod_report', 'create', report);

    // Immediate attempt to export to Google Sheets
    try {
      const res = await exportImmediateToGoogleSheets('eod_report', report);
      report.syncedToGoogleSheets = true;
      report.syncedAt = new Date().toISOString();
      storageService.addEndOfDayReport(report);
      onShowToast(`تم ترحيل إغلاق نهاية الدوام (${report.reportNumber}) إلى Google Sheets بنجاح!`, 'success');
    } catch {
      onShowToast(`تم حفظ تقرير الإغلاق (${report.reportNumber}) محلياً وجدولته للمزامنة التلقائية مع Google Sheets`, 'info');
    }

    setSavedReport(report);
    setIsSubmitting(false);
  };

  // WhatsApp Share Handler
  const handleShareWhatsApp = () => {
    const liveCenter = storageService.getCenterInfo();
    const waTarget = (liveCenter.whatsapp || liveCenter.phone || '').replace(/\D/g, '');
    if (!waTarget) {
      onShowToast('يرجى إدخال رقم الواتساب أو الهاتف في الإعدادات المركزية أولاً', 'error');
      return;
    }
    const fullWaTarget = waTarget.startsWith('967') ? waTarget : `967${waTarget}`;
    const effectiveActualCash = actualCountedCashYER > 0 ? actualCountedCashYER : expectedDrawerCashYER;
    const msg = `🌙 *تقرير إغلاق وترحيل نهاية الدوام - ${liveCenter.name}*
📅 *التاريخ:* ${reportDate}
📍 *الفرع:* ${branchNameDisplay}
👤 *الكاشير/المسؤول:* ${currentSession.name} (${currentSession.email})

━━━━━━━━━━━━━━━━━
🧾 *حركة المبيعات والفواتير:*
• إجمالي المبيعات: ${totalSalesYER.toLocaleString()} ر.ي (${filteredInvoices.length} فاتورة)
• المبيعات نقداً: ${cashSalesYER.toLocaleString()} ر.ي
• المبيعات الآجلة والذمم: ${creditSalesYER.toLocaleString()} ر.ي
• مبيعات التأمين الطبي: ${insuranceSalesYER.toLocaleString()} ر.ي
• مبيعات الأقساط: ${installmentsSalesYER.toLocaleString()} ر.ي

━━━━━━━━━━━━━━━━━
💰 *المقبوضات والمصروفات:*
• سندات القبض المحصلة: ${receiptsCollectedYER.toLocaleString()} ر.ي (${filteredReceipts.length} سند)
• المصروفات التشغيلية: ${expensesPaidYER.toLocaleString()} ر.ي (${filteredExpenses.length} سند)
• صافي التدفق النقدي اليومي: ${netCashFlowYER.toLocaleString()} ر.ي

━━━━━━━━━━━━━━━━━
🚚 *المشتريات والتزامات الموردين:*
• إجمالي فواتير التوريد: ${supplyPurchasesYER.toLocaleString()} ر.ي
• المسدد للموردين: ${supplyPaidYER.toLocaleString()} ر.ي
• المتبقي والالتزامات: ${supplyRemainingDueYER.toLocaleString()} ر.ي

━━━━━━━━━━━━━━━━━
🏦 *مطابقة وجرد الصندوق:*
• الرصيد الافتتاحي للدرج: ${openingBalanceYER.toLocaleString()} ر.ي
• النقدية المتوقعة دفترياً: ${expectedDrawerCashYER.toLocaleString()} ر.ي
• النقدية الفعلية بعد الجرد: ${effectiveActualCash.toLocaleString()} ر.ي
• الفارق / الحالة: ${varianceStatus} (${cashVarianceYER.toLocaleString()} ر.ي)
${cashierNotes ? `\n📝 ملاحظات الكاشير: ${cashierNotes}` : ''}

_تم الاعتماد والترحيل بنجاح_`;

    const encoded = encodeURIComponent(msg);
    window.open(`https://wa.me/${fullWaTarget}?text=${encoded}`, '_blank');
  };

  // Print Summary Slip
  const handlePrintSlip = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/85 backdrop-blur-md animate-fadeIn"
      style={{ touchAction: 'pan-y' }}
      dir="rtl"
    >
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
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
            <span className="text-base">🌙</span>
            <h3 className="text-sm font-black text-white">إغلاق وترحيل نهاية الدوام اليومي</h3>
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
          {/* Header Controls: Date & Branch Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 bg-slate-950/70 rounded-2xl border border-slate-800">
            <div>
              <label className="block text-slate-400 font-bold mb-1">تاريخ نهاية الوردية / اليوم:</label>
              <input
                type="date"
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-slate-400 font-bold mb-1">الفرع المعتمد:</label>
              <select
                value={selectedBranchId}
                disabled={isBranchRestricted}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                className={`w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-white text-xs font-bold focus:outline-none focus:border-sky-500 ${
                  isBranchRestricted ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'
                }`}
              >
                {!isBranchRestricted && <option value="all">كافة الفروع والإدارات</option>}
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Section 1: Sales Breakdown */}
          <div className="p-3.5 bg-slate-950/50 rounded-2xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
              <span className="font-bold text-sky-400 flex items-center gap-1.5 text-xs">
                <span>🧾</span>
                <span>1. ملخص المبيعات والفواتير:</span>
              </span>
              <span className="text-[10px] font-mono text-slate-400 font-bold">
                {filteredInvoices.length} فاتورة مسجلة
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-center">
              <div className="p-2 bg-slate-900 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">إجمالي المبيعات</span>
                <span className="text-xs font-mono font-black text-sky-300">
                  {totalSalesYER.toLocaleString()} ر.ي
                </span>
              </div>

              <div className="p-2 bg-slate-900 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">المحصل نقداً</span>
                <span className="text-xs font-mono font-black text-emerald-400">
                  {cashSalesYER.toLocaleString()} ر.ي
                </span>
              </div>

              <div className="p-2 bg-slate-900 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">المتبقي آجل وذمم</span>
                <span className="text-xs font-mono font-black text-amber-400">
                  {creditSalesYER.toLocaleString()} ر.ي
                </span>
              </div>

              <div className="p-2 bg-slate-900 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">مطالبات التأمين الطبي</span>
                <span className="text-xs font-mono font-black text-teal-400">
                  {insuranceSalesYER.toLocaleString()} ر.ي
                </span>
              </div>

              <div className="p-2 bg-slate-900 rounded-xl border border-slate-800 col-span-2 sm:col-span-2">
                <span className="text-[10px] text-slate-400 block">مبيعات الأقساط والدفعات</span>
                <span className="text-xs font-mono font-black text-indigo-300">
                  {installmentsSalesYER.toLocaleString()} ر.ي
                </span>
              </div>
            </div>
          </div>

          {/* Section 2: Receipts, Expenses & Net Cash Flow */}
          <div className="p-3.5 bg-slate-950/50 rounded-2xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
              <span className="font-bold text-emerald-400 flex items-center gap-1.5 text-xs">
                <span>💰</span>
                <span>2. المقبوضات والمصروفات وصافي التدفق:</span>
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                سندات قبض: {filteredReceipts.length} • سندات صرف: {filteredExpenses.length}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-center">
              <div className="p-2 bg-slate-900 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">سندات القبض المحصلة</span>
                <span className="text-xs font-mono font-black text-emerald-400">
                  {receiptsCollectedYER.toLocaleString()} ر.ي
                </span>
              </div>

              <div className="p-2 bg-slate-900 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">المصروفات التشغيلية</span>
                <span className="text-xs font-mono font-black text-rose-400">
                  {expensesPaidYER.toLocaleString()} ر.ي
                </span>
              </div>

              <div className="p-2 bg-slate-900 rounded-xl border border-slate-800 col-span-2 sm:col-span-1">
                <span className="text-[10px] text-slate-400 block">صافي التدفق اليومي</span>
                <span className={`text-xs font-mono font-black ${netCashFlowYER >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {netCashFlowYER.toLocaleString()} ر.ي
                </span>
              </div>
            </div>
          </div>

          {/* Section 3: Purchases & Supplier Obligations */}
          <div className="p-3.5 bg-slate-950/50 rounded-2xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
              <span className="font-bold text-amber-400 flex items-center gap-1.5 text-xs">
                <span>🚚</span>
                <span>3. المشتريات والتزامات الموردين:</span>
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                {filteredSupplies.length} فواتير توريد
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 bg-slate-900 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">إجمالي التوريدات</span>
                <span className="text-xs font-mono font-bold text-slate-200">
                  {supplyPurchasesYER.toLocaleString()} ر.ي
                </span>
              </div>

              <div className="p-2 bg-slate-900 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">المسدد للموردين</span>
                <span className="text-xs font-mono font-bold text-emerald-400">
                  {supplyPaidYER.toLocaleString()} ر.ي
                </span>
              </div>

              <div className="p-2 bg-slate-900 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">الالتزامات الآجلة</span>
                <span className="text-xs font-mono font-bold text-amber-400">
                  {supplyRemainingDueYER.toLocaleString()} ر.ي
                </span>
              </div>
            </div>
          </div>

          {/* Section 4: Drawer Reconciliation & Cash Count */}
          <div className="p-3.5 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 rounded-2xl border border-sky-500/40 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
              <span className="font-bold text-white flex items-center gap-1.5 text-xs">
                <span>🏦</span>
                <span>4. جرد ومطابقة صندوق ونقدية الدرج:</span>
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                  varianceStatus === 'مطابق تماماً'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : varianceStatus === 'عجز نقدي'
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                }`}
              >
                {varianceStatus} ({cashVarianceYER.toLocaleString()} ر.ي)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">الرصيد الافتتاحي (ر.ي):</label>
                <NumericInput
                  min={0}
                  value={openingBalanceYER}
                  onValueChange={setOpeningBalanceYER}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">النقدية المتوقعة دفترياً:</label>
                <input
                  type="text"
                  readOnly
                  value={`${expectedDrawerCashYER.toLocaleString()} ر.ي`}
                  className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-2.5 py-1.5 text-sky-400 font-mono font-bold text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] text-emerald-400 font-bold mb-1">النقدية الفعلية بعد الجرد *:</label>
                <NumericInput
                  min={0}
                  placeholder={expectedDrawerCashYER.toString()}
                  value={actualCountedCashYER}
                  onValueChange={setActualCountedCashYER}
                  className="w-full bg-slate-900 border border-emerald-500/50 rounded-xl px-2.5 py-1.5 text-emerald-300 font-mono font-bold text-xs focus:outline-none focus:border-emerald-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">ملاحظات الكاشير / سبب الفارق:</label>
              <input
                type="text"
                value={cashierNotes}
                onChange={(e) => setCashierNotes(e.target.value)}
                placeholder="مثال: تم إيداع الصباح كامل، المطابقة تامة مع شيت المبيعات..."
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-white text-xs focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          {/* Success Banner if Saved */}
          {savedReport && (
            <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-2xl space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-300">
                <span>✅ تم اعتماد وترحيل التقرير رقم: {savedReport.reportNumber}</span>
                <span className="font-mono text-[10px]">{savedReport.createdAt}</span>
              </div>
              <p className="text-[11px] text-slate-300">
                تم حفظ التقرير في قاعدة البيانات المحلية وجدولته للمزامنة مع Google Sheets ورقة [إغلاق_نهاية_الدوام].
              </p>
              <div className="flex items-center gap-2 pt-1">
                {currentSession.role !== 'sales' && (
                  <button
                    type="button"
                    onClick={handleShareWhatsApp}
                    className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5 active:scale-95"
                  >
                    <span>💬</span>
                    <span>إرسال تقرير الإغلاق إلى واتساب الإدارة</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handlePrintSlip}
                  className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl font-bold text-xs transition cursor-pointer"
                >
                  <span>🖨️ طباعة</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Sticky Footer */}
        <div className="p-3 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-2">
          {!savedReport ? (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSaveAndSync}
              className="flex-1 py-3 px-4 bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 hover:from-emerald-500 hover:to-sky-500 text-white font-black rounded-2xl shadow-xl transition cursor-pointer text-xs sm:text-sm flex items-center justify-center gap-2 active:scale-98 disabled:opacity-50"
            >
              <span>🌙</span>
              <span>{isSubmitting ? 'جاري الترحيل...' : 'إغلاق وترحيل نهاية الدوام ومزامنة Google Sheets'}</span>
            </button>
          ) : currentSession.role !== 'sales' ? (
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-2xl shadow-xl transition cursor-pointer text-xs flex items-center justify-center gap-2"
            >
              <span>💬</span>
              <span>مشاركة ملخص الإغلاق عبر واتساب</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePrintSlip}
              className="flex-1 py-3 px-4 bg-sky-600 hover:bg-sky-500 text-white font-black rounded-2xl shadow-xl transition cursor-pointer text-xs flex items-center justify-center gap-2"
            >
              <span>🖨️</span>
              <span>طباعة ملخص إغلاق الدوام</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-2xl text-xs transition cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
