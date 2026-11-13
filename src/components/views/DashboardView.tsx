import React, { useMemo, useState } from 'react';
import {
  DollarSign,
  TrendingUp,
  Receipt,
  Users,
  Wrench,
  Building2,
  Wallet,
  Landmark,
  Eye,
  Ear,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  FileText,
  ShieldAlert
} from 'lucide-react';
import { StatCard } from '../ui/StatCard';
import { Badge } from '../ui/Badge';
import { ExportAccountingDataModal } from '../modals/ExportAccountingDataModal';
import {
  InvoiceRecord,
  PatientExamRecord,
  MaintenanceTicket,
  CashTillItem,
  BankAccountItem,
  BranchItem,
  AuditAlert,
  BankDepositConfirmation,
  StaffAdvanceRecord,
  CustomerGroupItem,
  AppNavTab,
  UserRole,
  ExpenseItem,
  CenterInfo
} from '../../types';

interface DashboardViewProps {
  center?: CenterInfo;
  invoices: InvoiceRecord[];
  expenses?: ExpenseItem[];
  exams: PatientExamRecord[];
  tickets: MaintenanceTicket[];
  cashTills: CashTillItem[];
  bankAccounts: BankAccountItem[];
  branches: BranchItem[];
  customerGroups?: CustomerGroupItem[];
  auditAlerts?: AuditAlert[];
  bankDeposits?: BankDepositConfirmation[];
  advances?: StaffAdvanceRecord[];
  selectedBranchId: string;
  onNavigateTab: (tab: AppNavTab) => void;
  onOpenNewInvoice: () => void;
  onOpenNewCustomer: () => void;
  onOpenAuditModal?: () => void;
  onOpenEndOfDayModal?: () => void;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
  currentUserRole: UserRole;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  center,
  invoices,
  expenses = [],
  exams,
  tickets,
  cashTills,
  bankAccounts,
  branches,
  customerGroups = [],
  auditAlerts = [],
  bankDeposits = [],
  advances = [],
  selectedBranchId,
  onNavigateTab,
  onOpenNewInvoice,
  onOpenNewCustomer,
  onOpenAuditModal,
  onOpenEndOfDayModal,
  onShowToast,
  currentUserRole
}) => {
  const [showERPExportModal, setShowERPExportModal] = useState(false);
  const [expenseAllocationMode, setExpenseAllocationMode] = useState<'proportional' | 'equal'>('proportional');

  // Filter data by selected branch if specified
  const filteredInvoices = selectedBranchId === 'all'
    ? invoices
    : invoices.filter((i) => i.branchId === selectedBranchId);

  const filteredExpenses = selectedBranchId === 'all'
    ? expenses
    : expenses.filter((e) => e.branchId === selectedBranchId);

  const filteredExams = exams; // exams can also be reviewed
  const filteredTickets = tickets;

  // Financial calculations
  const totalSalesYER = filteredInvoices.reduce((acc, inv) => acc + inv.totalYER, 0);
  const totalPaidYER = filteredInvoices.reduce((acc, inv) => acc + inv.paidYER, 0);
  const totalRemainingYER = filteredInvoices.reduce((acc, inv) => acc + inv.remainingYER, 0);
  const totalExpensesYER = filteredExpenses.reduce((acc, exp) => acc + (exp.amountYER || 0), 0);

  // Profit estimation (Revenue minus cost of goods)
  const totalCostYER = filteredInvoices.reduce((acc, inv) => {
    const invCost = inv.items.reduce((s, it) => s + (it.costPriceYER || 0) * it.quantity, 0);
    return acc + invCost;
  }, 0);
  const estimatedProfitYER = Math.max(0, totalSalesYER - totalCostYER);
  const marginPercentage = totalSalesYER > 0 ? Math.round((estimatedProfitYER / totalSalesYER) * 100) : 0;

  // Net Profit per Invoice Category (Glasses vs. Audiology) = Paid Revenue - Expenses
  const categoryProfitStats = useMemo(() => {
    const AUDIOLOGY_REGEX = /سماعة|سماعات|سمع|قالب أذن|قوالب|بطاريات سماعات|أوديو/;
    const GLASSES_REGEX = /نظار|عدس|إطار|شنبر|شنابر|فحص نظر|بصر|محلول/;

    let glassesPaidYER = 0;
    let audiologyPaidYER = 0;
    let glassesTotalBilledYER = 0;
    let audiologyTotalBilledYER = 0;
    let glassesInvoiceCount = 0;
    let audiologyInvoiceCount = 0;

    filteredInvoices.forEach((inv) => {
      const items = inv.items || [];
      let glassesItemTotal = 0;
      let audiologyItemTotal = 0;

      items.forEach((it) => {
        const lineTotal = it.totalYER > 0 ? it.totalYER : (it.unitPriceYER || 0) * (it.quantity || 1);
        const isAudItem =
          it.category === 'audiology' ||
          (it.category !== 'optics' &&
            (AUDIOLOGY_REGEX.test(it.productName || '') ||
              (Boolean(inv.isAudiologyOrder) && !GLASSES_REGEX.test(it.productName || ''))));

        if (isAudItem) {
          audiologyItemTotal += lineTotal;
        } else {
          glassesItemTotal += lineTotal;
        }
      });

      const itemsSum = glassesItemTotal + audiologyItemTotal;

      if (itemsSum > 0) {
        const glassesShare = glassesItemTotal / itemsSum;
        const invGlassesPaid = Math.round((inv.paidYER || 0) * glassesShare);
        const invAudiologyPaid = (inv.paidYER || 0) - invGlassesPaid;
        const invGlassesTotal = Math.round((inv.totalYER || 0) * glassesShare);
        const invAudiologyTotal = (inv.totalYER || 0) - invGlassesTotal;

        glassesPaidYER += invGlassesPaid;
        audiologyPaidYER += invAudiologyPaid;
        glassesTotalBilledYER += invGlassesTotal;
        audiologyTotalBilledYER += invAudiologyTotal;

        if (glassesItemTotal > 0) glassesInvoiceCount += 1;
        if (audiologyItemTotal > 0) audiologyInvoiceCount += 1;
      } else {
        const isAudInvoice =
          Boolean(inv.isAudiologyOrder) ||
          (!inv.isOpticsOrder && AUDIOLOGY_REGEX.test(inv.notes || ''));
        if (isAudInvoice) {
          audiologyPaidYER += inv.paidYER || 0;
          audiologyTotalBilledYER += inv.totalYER || 0;
          audiologyInvoiceCount += 1;
        } else {
          glassesPaidYER += inv.paidYER || 0;
          glassesTotalBilledYER += inv.totalYER || 0;
          glassesInvoiceCount += 1;
        }
      }
    });

    let glassesDirectExpenseYER = 0;
    let audiologyDirectExpenseYER = 0;
    let sharedExpenseYER = 0;

    filteredExpenses.forEach((exp) => {
      const text = `${exp.category || ''} ${exp.title || ''} ${exp.notes || ''}`;
      const matchesAud = AUDIOLOGY_REGEX.test(text);
      const matchesGlasses = GLASSES_REGEX.test(text);

      if (matchesAud && !matchesGlasses) {
        audiologyDirectExpenseYER += exp.amountYER || 0;
      } else if (matchesGlasses && !matchesAud) {
        glassesDirectExpenseYER += exp.amountYER || 0;
      } else {
        sharedExpenseYER += exp.amountYER || 0;
      }
    });

    const combinedPaidYER = glassesPaidYER + audiologyPaidYER;
    const glassesRevenueShare =
      combinedPaidYER > 0 ? glassesPaidYER / combinedPaidYER : 0.5;

    const glassesSharedExpenseYER =
      expenseAllocationMode === 'equal'
        ? Math.round(sharedExpenseYER / 2)
        : Math.round(sharedExpenseYER * glassesRevenueShare);
    const audiologySharedExpenseYER = sharedExpenseYER - glassesSharedExpenseYER;

    const glassesExpensesYER = glassesDirectExpenseYER + glassesSharedExpenseYER;
    const audiologyExpensesYER = audiologyDirectExpenseYER + audiologySharedExpenseYER;

    const glassesNetProfitYER = glassesPaidYER - glassesExpensesYER;
    const audiologyNetProfitYER = audiologyPaidYER - audiologyExpensesYER;
    const totalNetProfitYER = combinedPaidYER - totalExpensesYER;

    const glassesMarginPct =
      glassesPaidYER > 0 ? Math.round((glassesNetProfitYER / glassesPaidYER) * 100) : 0;
    const audiologyMarginPct =
      audiologyPaidYER > 0 ? Math.round((audiologyNetProfitYER / audiologyPaidYER) * 100) : 0;

    const glassesRevenueSharePct =
      combinedPaidYER > 0 ? Math.round((glassesPaidYER / combinedPaidYER) * 100) : 0;
    const audiologyRevenueSharePct =
      combinedPaidYER > 0 ? 100 - glassesRevenueSharePct : 0;

    return {
      combinedPaidYER,
      totalNetProfitYER,
      sharedExpenseYER,
      glasses: {
        paidYER: glassesPaidYER,
        totalBilledYER: glassesTotalBilledYER,
        invoiceCount: glassesInvoiceCount,
        directExpenseYER: glassesDirectExpenseYER,
        sharedExpenseYER: glassesSharedExpenseYER,
        expensesYER: glassesExpensesYER,
        netProfitYER: glassesNetProfitYER,
        marginPct: glassesMarginPct,
        revenueSharePct: glassesRevenueSharePct
      },
      audiology: {
        paidYER: audiologyPaidYER,
        totalBilledYER: audiologyTotalBilledYER,
        invoiceCount: audiologyInvoiceCount,
        directExpenseYER: audiologyDirectExpenseYER,
        sharedExpenseYER: audiologySharedExpenseYER,
        expensesYER: audiologyExpensesYER,
        netProfitYER: audiologyNetProfitYER,
        marginPct: audiologyMarginPct,
        revenueSharePct: audiologyRevenueSharePct
      }
    };
  }, [filteredInvoices, filteredExpenses, totalExpensesYER, expenseAllocationMode]);

  // Liquid balances
  const totalCashDrawerBalance = cashTills
    .filter((t) => selectedBranchId === 'all' || t.branchId === selectedBranchId)
    .reduce((acc, t) => acc + t.currentBalanceYER, 0);

  const totalBankBalance = bankAccounts.reduce((acc, b) => acc + b.currentBalanceYER, 0);

  // Workshop active tickets
  const activeTicketsCount = filteredTickets.filter(
    (t) => t.status === 'قيد الفحص بالورشة' || t.status === 'بانتظار قطع الغيار'
  ).length;

  const inWorkshopInvoicesCount = filteredInvoices.filter(
    (i) => i.status === 'قيد التجهيز في الورشة'
  ).length;

  // Audit computations
  const todayStr = new Date().toISOString().slice(0, 10);
  const overdueInvoicesCount = filteredInvoices.filter(
    (i) => i.remainingYER > 0 && i.paymentTerm !== 'نقداً' && i.dueDate && i.dueDate <= todayStr
  ).length;
  const unconfirmedDepositsCount = bankDeposits.filter((d) => d.status === 'بانتظار التأكيد').length;

  return (
    <div className="space-y-6">
      {/* Top Welcome / Branch Headline */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900/95 to-slate-950 border border-slate-800 rounded-3xl p-4 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-96 h-96 bg-sky-600/5 rounded-full blur-3xl -translate-y-1/2 -translate-x-1/2 pointer-events-none" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <Badge variant="sky">
                {selectedBranchId === 'all'
                  ? `كافة فروع ${center?.shortName || center?.name || 'المركز'} المعتمدة`
                  : branches.find((b) => b.id === selectedBranchId)?.name || 'الفرع المحدد'}
              </Badge>
              <span className="text-xs text-slate-400">· تقرير العمليات المالية التراكمية</span>
            </div>
            <h3 className="text-lg sm:text-2xl font-black text-white">
              {center?.name || 'المبرزي للبصريات والسمعيات'}
            </h3>
            <p className="text-xs text-slate-400 mt-1 max-w-xl">
              إدارة احترافية متكاملة للمبيعات وفحوصات النظر الكمبيوتري وتخطيط السمع وتجهيزات الورشة.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
            <button
              type="button"
              onClick={() => onNavigateTab('staff')}
              className="py-2.5 px-3 rounded-2xl bg-emerald-950/70 hover:bg-emerald-900/80 text-emerald-300 border border-emerald-500/30 text-xs font-bold transition cursor-pointer flex items-center gap-1.5 active:scale-95"
              title="سجل الحضور والغياب اليدوي للموظفين"
            >
              <span>✍️</span>
              <span>الحضور والغياب</span>
            </button>
            <button
              type="button"
              onClick={() => setShowERPExportModal(true)}
              className="py-2.5 px-3 rounded-2xl bg-indigo-950/70 hover:bg-indigo-900/80 text-indigo-300 border border-indigo-500/30 text-xs font-bold transition cursor-pointer flex items-center gap-1.5 active:scale-95"
              title="تصدير القيود المحاسبية المعيارية للنظام المكتبي"
            >
              <span>🏛️</span>
              <span>قيود ERP</span>
            </button>
            {onOpenEndOfDayModal && (
              <button
                type="button"
                onClick={onOpenEndOfDayModal}
                className="py-2.5 px-3 rounded-2xl bg-amber-950/70 hover:bg-amber-900/80 text-amber-300 border border-amber-500/30 text-xs font-bold transition cursor-pointer flex items-center gap-1.5 active:scale-95"
                title="إغلاق وترحيل نهاية الدوام"
              >
                <span>🌙</span>
                <span>إغلاق الدوام</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigateTab('branches')}
              className="py-2.5 px-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-xs font-bold transition cursor-pointer flex items-center gap-1.5 active:scale-95"
              title="إدارة وتعديل الفروع ومجموعات العملاء والقوائم المنسدلة"
            >
              <Building2 className="w-4 h-4 text-sky-400" />
              <span>الفروع ({branches.length})</span>
            </button>
            <button
              type="button"
              onClick={onOpenNewInvoice}
              className="py-2.5 px-4 rounded-2xl bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-500 hover:to-teal-400 text-white font-bold text-xs shadow-lg shadow-sky-600/20 transition cursor-pointer flex items-center gap-2 active:scale-95"
            >
              <Receipt className="w-4 h-4" />
              <span>إصدار فاتورة</span>
            </button>
            <button
              type="button"
              onClick={onOpenNewCustomer}
              className="py-2.5 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition cursor-pointer flex items-center gap-1.5 active:scale-95"
            >
              <Users className="w-4 h-4 text-sky-400" />
              <span>+ عميل وفحص</span>
            </button>
          </div>
        </div>
      </div>

      {/* Smart Control & Audit Alert Banner */}
      {(overdueInvoicesCount > 0 || unconfirmedDepositsCount > 0 || auditAlerts.filter((a) => !a.isResolved).length > 0) && (
        <div className="bg-gradient-to-r from-amber-950/40 via-slate-900 to-rose-950/40 border border-amber-600/30 rounded-3xl p-3.5 sm:p-4 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/25 shrink-0">
              <ShieldAlert className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm flex items-center gap-2">
                <span>تنبيهات الرقابة المالية الفورية</span>
                <span className="bg-rose-500 text-white font-mono text-[10px] px-2 py-0.5 rounded-full font-bold">
                  {overdueInvoicesCount + unconfirmedDepositsCount + auditAlerts.filter((a) => !a.isResolved).length} إشعارات
                </span>
              </h4>
              <p className="text-slate-300 text-[11px] mt-0.5">
                {overdueInvoicesCount > 0 && `• ${overdueInvoicesCount} فواتير آجلة متأخرة عن موعد السداد `}
                {unconfirmedDepositsCount > 0 && `• ${unconfirmedDepositsCount} تحويلات بنكية بانتظار المطابقة `}
              </p>
            </div>
          </div>

          {onOpenAuditModal && (
            <button
              onClick={onOpenAuditModal}
              className="py-1.5 px-3.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer active:scale-95 shrink-0 self-stretch sm:self-auto justify-center"
            >
              <span>فتح مركز الرقابة الذكي</span>
              <ArrowRight className="w-3.5 h-3.5 rotate-180" />
            </button>
          )}
        </div>
      )}

      {/* KPI Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          title="إجمالي المبيعات (الفواتير)"
          value={totalSalesYER}
          unit="ر.ي"
          subtitle={`${filteredInvoices.length} فواتير مسجلة`}
          icon={<DollarSign className="w-5 h-5" />}
          color="sky"
          onClick={() => onNavigateTab('sales')}
        />

        <StatCard
          title="المبالغ الواصلة (المحصلة)"
          value={totalPaidYER}
          unit="ر.ي"
          subtitle="توريد نقدي وبنكي مؤكد"
          icon={<TrendingUp className="w-5 h-5" />}
          color="emerald"
          onClick={() => onNavigateTab('sales')}
        />

        <StatCard
          title="المبالغ المتبقية (ذمم وأقساط)"
          value={totalRemainingYER}
          unit="ر.ي"
          subtitle={totalRemainingYER > 0 ? 'مستحقات آجلة قيد التحصيل' : 'كافة الفواتير مسددة'}
          icon={<Clock className="w-5 h-5" />}
          color="amber"
          onClick={() => onNavigateTab('sales')}
        />

        <StatCard
          title="صافي الربح التقديري"
          value={estimatedProfitYER}
          unit="ر.ي"
          subtitle={`هامش ربح إجمالي ~${marginPercentage}%`}
          icon={<Receipt className="w-5 h-5" />}
          color="purple"
          onClick={() => onNavigateTab('sales')}
        />
      </div>

      {/* Category Net Profit Breakdown: Glasses vs. Audiology (Paid Revenue - Expenses) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h4 className="font-black text-white text-sm sm:text-base flex items-center gap-2">
              <span>📊</span>
              <span>صافي الربح حسب فئة الفواتير (النظارات مقابل السمعيات)</span>
            </h4>
            <p className="text-[11px] text-slate-400 mt-0.5">
              يُحتسب بطرح المصروفات التشغيلية والمباشرة من إجمالي الإيرادات المحصلة (الواصل) لكل قسم
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 self-start sm:self-center text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setExpenseAllocationMode('proportional')}
              className={`px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                expenseAllocationMode === 'proportional'
                  ? 'bg-sky-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              توزيع حسب حصة الإيراد
            </button>
            <button
              type="button"
              onClick={() => setExpenseAllocationMode('equal')}
              className={`px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                expenseAllocationMode === 'equal'
                  ? 'bg-sky-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              مناصفة المشترك 50%
            </button>
          </div>
        </div>

        {/* Summary Reconciliation Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
            <span className="text-slate-400 font-semibold">💰 إجمالي الإيرادات المحصلة</span>
            <span className="font-mono tabular-nums font-black text-emerald-400">
              {categoryProfitStats.combinedPaidYER.toLocaleString()} ر.ي
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
            <span className="text-slate-400 font-semibold">💸 إجمالي المصروفات المخصومة</span>
            <span className="font-mono tabular-nums font-black text-rose-400">
              -{totalExpensesYER.toLocaleString()} ر.ي
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
            <span className="text-slate-300 font-bold">📈 صافي الربح الإجمالي</span>
            <span
              className={`font-mono tabular-nums font-black ${
                categoryProfitStats.totalNetProfitYER >= 0 ? 'text-sky-400' : 'text-rose-400'
              }`}
            >
              {categoryProfitStats.totalNetProfitYER.toLocaleString()} ر.ي
            </span>
          </div>
        </div>

        {/* Glasses vs. Audiology Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Card 1: Glasses / Optics */}
          <div className="bg-slate-950/90 border border-sky-500/30 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-lg">
                  👓
                </span>
                <div>
                  <h5 className="font-black text-white text-sm">قسم النظارات والبصريات</h5>
                  <span className="text-[11px] text-slate-400">
                    {categoryProfitStats.glasses.invoiceCount} فواتير · حصة الإيراد {categoryProfitStats.glasses.revenueSharePct}%
                  </span>
                </div>
              </div>
              <Badge variant={categoryProfitStats.glasses.netProfitYER >= 0 ? 'emerald' : 'rose'}>
                هامش صافي {categoryProfitStats.glasses.marginPct}%
              </Badge>
            </div>

            <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300">صافي ربح النظارات</span>
              <span
                className={`text-lg font-black font-mono tabular-nums ${
                  categoryProfitStats.glasses.netProfitYER >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {categoryProfitStats.glasses.netProfitYER.toLocaleString()} ر.ي
              </span>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-slate-300">
                <span>الإيراد المحصل (الواصل)</span>
                <span className="font-mono tabular-nums font-bold text-sky-400">
                  +{categoryProfitStats.glasses.paidYER.toLocaleString()} ر.ي
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-400 text-[11px]">
                <span>إجمالي فواتير القسم (مع الآجل)</span>
                <span className="font-mono tabular-nums">
                  {categoryProfitStats.glasses.totalBilledYER.toLocaleString()} ر.ي
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-300 pt-1 border-t border-slate-800/80">
                <span>المصروفات المخصومة</span>
                <span className="font-mono tabular-nums font-bold text-rose-400">
                  -{categoryProfitStats.glasses.expensesYER.toLocaleString()} ر.ي
                </span>
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                <span>مباشرة للقسم: {categoryProfitStats.glasses.directExpenseYER.toLocaleString()}</span>
                <span>تشغيلية مشتركة: {categoryProfitStats.glasses.sharedExpenseYER.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Card 2: Audiology */}
          <div className="bg-slate-950/90 border border-teal-500/30 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-lg">
                  🦻
                </span>
                <div>
                  <h5 className="font-black text-white text-sm">قسم السمعيات والسماعات</h5>
                  <span className="text-[11px] text-slate-400">
                    {categoryProfitStats.audiology.invoiceCount} فواتير · حصة الإيراد {categoryProfitStats.audiology.revenueSharePct}%
                  </span>
                </div>
              </div>
              <Badge variant={categoryProfitStats.audiology.netProfitYER >= 0 ? 'emerald' : 'rose'}>
                هامش صافي {categoryProfitStats.audiology.marginPct}%
              </Badge>
            </div>

            <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300">صافي ربح السمعيات</span>
              <span
                className={`text-lg font-black font-mono tabular-nums ${
                  categoryProfitStats.audiology.netProfitYER >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {categoryProfitStats.audiology.netProfitYER.toLocaleString()} ر.ي
              </span>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-slate-300">
                <span>الإيراد المحصل (الواصل)</span>
                <span className="font-mono tabular-nums font-bold text-teal-400">
                  +{categoryProfitStats.audiology.paidYER.toLocaleString()} ر.ي
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-400 text-[11px]">
                <span>إجمالي فواتير القسم (مع الآجل)</span>
                <span className="font-mono tabular-nums">
                  {categoryProfitStats.audiology.totalBilledYER.toLocaleString()} ر.ي
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-300 pt-1 border-t border-slate-800/80">
                <span>المصروفات المخصومة</span>
                <span className="font-mono tabular-nums font-bold text-rose-400">
                  -{categoryProfitStats.audiology.expensesYER.toLocaleString()} ر.ي
                </span>
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                <span>مباشرة للقسم: {categoryProfitStats.audiology.directExpenseYER.toLocaleString()}</span>
                <span>تشغيلية مشتركة: {categoryProfitStats.audiology.sharedExpenseYER.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Paid Revenue Share Bar */}
        {categoryProfitStats.combinedPaidYER > 0 && (
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-400">
              <span>👓 النظارات ({categoryProfitStats.glasses.revenueSharePct}%)</span>
              <span>توزيع الإيراد المحصل بين القسمين</span>
              <span>🦻 السمعيات ({categoryProfitStats.audiology.revenueSharePct}%)</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-950 border border-slate-800 overflow-hidden flex">
              <div
                className="h-full bg-gradient-to-l from-sky-500 to-sky-400 transition-all duration-300"
                style={{ width: `${categoryProfitStats.glasses.revenueSharePct}%` }}
              />
              <div
                className="h-full bg-gradient-to-l from-teal-500 to-emerald-400 transition-all duration-300"
                style={{ width: `${categoryProfitStats.audiology.revenueSharePct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Second Row: Balances & Operations Workflow */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Liquid Cash & Bank Balances */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-teal-400" />
              <h4 className="font-bold text-white text-sm">أرصدة الصناديق والمصارف</h4>
            </div>
            <button
              onClick={() => onNavigateTab('branches')}
              className="text-xs text-sky-400 hover:text-sky-300 flex items-center gap-1 font-semibold cursor-pointer"
            >
              <span>التفاصيل</span>
              <ArrowRight className="w-3.5 h-3.5 rotate-180" />
            </button>
          </div>

          <div className="space-y-3">
            {/* Cash Drawer Total */}
            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-teal-500/10 text-teal-400 border border-teal-500/20">
                  <Wallet className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-white block">صناديق الفروع النقدية</span>
                  <span className="text-[10px] text-slate-400">سيولة الكاش لدى الأمناء</span>
                </div>
              </div>
              <div className="text-left font-mono tabular-nums">
                <span className="text-sm font-black text-emerald-400">
                  {totalCashDrawerBalance.toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-500 block">ر.ي</span>
              </div>
            </div>

            {/* Bank Accounts Total */}
            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
                  <Landmark className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-white block">الحسابات والمحافظ البنكية</span>
                  <span className="text-[10px] text-slate-400">الكريمي، التضامن، ون كاش، جيب</span>
                </div>
              </div>
              <div className="text-left font-mono tabular-nums">
                <span className="text-sm font-black text-sky-400">
                  {totalBankBalance.toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-500 block">ر.ي</span>
              </div>
            </div>
          </div>
        </div>

        {/* Workshop & Laboratory Workflow Status */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-amber-400" />
              <h4 className="font-bold text-white text-sm">حالة الورشة والتجهيز الطبي</h4>
            </div>
            <button
              onClick={() => onNavigateTab('expenses')}
              className="text-xs text-sky-400 hover:text-sky-300 flex items-center gap-1 font-semibold cursor-pointer"
            >
              <span>فتح الورشة</span>
              <ArrowRight className="w-3.5 h-3.5 rotate-180" />
            </button>
          </div>

          <div className="space-y-3">
            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-white block">طلبات فواتير قيد التجهيز</span>
                <span className="text-[10px] text-slate-400">قص وتركيب عدسات بالورشة</span>
              </div>
              <span className="text-sm font-black text-amber-400 font-mono tabular-nums">
                {inWorkshopInvoicesCount} طلبات
              </span>
            </div>

            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-white block">صيانة نظارات وسماعات نشطة</span>
                <span className="text-[10px] text-slate-400">تحت الفحص أو انتظار قطع غيار</span>
              </div>
              <span className="text-sm font-black text-purple-400 font-mono tabular-nums">
                {activeTicketsCount} أوامر
              </span>
            </div>
          </div>
        </div>

        {/* Clinical Overview: Eye & Hearing Exams */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-sky-400" />
              <h4 className="font-bold text-white text-sm">سجل الفحوصات الطبية</h4>
            </div>
            <button
              onClick={() => onNavigateTab('customers')}
              className="text-xs text-sky-400 hover:text-sky-300 flex items-center gap-1 font-semibold cursor-pointer"
            >
              <span>ملف المرضى</span>
              <ArrowRight className="w-3.5 h-3.5 rotate-180" />
            </button>
          </div>

          <div className="space-y-3">
            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-sky-400" />
                <div>
                  <span className="text-xs font-bold text-white block">فحوصات نظر كمبيوترية</span>
                  <span className="text-[10px] text-slate-400">أجهزة الأوتورفراكتور بالزبيري</span>
                </div>
              </div>
              <span className="text-sm font-black text-sky-300 font-mono tabular-nums">
                {filteredExams.filter((e) => e.examType === 'optics_computer').length}
              </span>
            </div>

            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Ear className="w-4 h-4 text-teal-400" />
                <div>
                  <span className="text-xs font-bold text-white block">مخططات سمعية عتبية</span>
                  <span className="text-[10px] text-slate-400">كابينة فحص السمع المعزولة</span>
                </div>
              </div>
              <span className="text-sm font-black text-teal-300 font-mono tabular-nums">
                {filteredExams.filter((e) => e.examType === 'audiometry_hearing').length}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Master Data & Dropdowns Manager Hub */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-3 gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">إدارة القوائم المنسدلة والعناصر الأساسية للنظام</h4>
              <p className="text-[11px] text-slate-400">
                التحكم المرن في الفروع، الصناديق النقدية، وتصنيفات ومجموعات العملاء مع التحديث الفوري للتخزين المحلي
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigateTab('branches')}
            className="py-1.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer self-start sm:self-auto shadow-md active:scale-95"
          >
            <span>فتح لوحة إدارة القوائم المنسدلة</span>
            <ArrowRight className="w-3.5 h-3.5 rotate-180" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
          {/* Active Branches */}
          <div className="bg-slate-950/60 p-3.5 rounded-2xl border border-slate-800/80 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-sky-400" />
                <span>الفروع المعتمدة والنشطة حالياً ({branches.length})</span>
              </span>
              <button
                onClick={() => onNavigateTab('branches')}
                className="text-[11px] text-sky-400 hover:text-sky-300 font-semibold cursor-pointer"
              >
                + إضافة / تعديل / حذف
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {branches.map((b) => (
                <span
                  key={b.id}
                  className="px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-[11px] font-medium flex items-center gap-1.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  <span>{b.name}</span>
                  {b.isMain && <span className="text-[9px] text-sky-400 font-bold">(رئيسي)</span>}
                </span>
              ))}
            </div>
          </div>

          {/* Customer Groups */}
          <div className="bg-slate-950/60 p-3.5 rounded-2xl border border-slate-800/80 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white flex items-center gap-1.5">
                <Users className="w-4 h-4 text-indigo-400" />
                <span>مجموعات وتصنيفات العملاء وسياسات الخصم ({customerGroups.length})</span>
              </span>
              <button
                onClick={() => onNavigateTab('branches')}
                className="text-[11px] text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer"
              >
                + إضافة / تعديل / حذف
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {customerGroups.map((g) => (
                <span
                  key={g.id}
                  className="px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-[11px] font-medium flex items-center gap-1.5"
                >
                  <span>{g.name}</span>
                  <span className="text-[10px] text-emerald-400 font-mono font-bold">({g.discountPercentage || 0}%)</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Invoices Table / Feed */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-sky-400" />
            <h4 className="font-bold text-white text-sm">أحدث فواتير المبيعات الصادرة</h4>
          </div>
          <button
            onClick={() => onNavigateTab('sales')}
            className="text-xs text-sky-400 hover:text-sky-300 flex items-center gap-1 font-semibold cursor-pointer"
          >
            <span>استعراض كافة الفواتير</span>
            <ArrowRight className="w-3.5 h-3.5 rotate-180" />
          </button>
        </div>

        {filteredInvoices.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-xs">
            لا توجد فواتير صادرة لهذا الفرع حتى الآن.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-slate-800 pb-2">
                  <th className="py-2.5 px-3 font-semibold">رقم الفاتورة</th>
                  <th className="py-2.5 px-3 font-semibold">العميل</th>
                  <th className="py-2.5 px-3 font-semibold">الفرع</th>
                  <th className="py-2.5 px-3 font-semibold">طبيعة السداد</th>
                  <th className="py-2.5 px-3 font-semibold">المبلغ الكلي</th>
                  <th className="py-2.5 px-3 font-semibold">المبلغ الواصل</th>
                  <th className="py-2.5 px-3 font-semibold">المتبقي</th>
                  <th className="py-2.5 px-3 font-semibold">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono tabular-nums text-slate-300">
                {filteredInvoices.slice(0, 5).map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 px-3 font-bold text-white">{inv.invoiceNumber}</td>
                    <td className="py-3 px-3 font-sans font-semibold text-slate-200">
                      {inv.customerName}
                    </td>
                    <td className="py-3 px-3 font-sans text-slate-400 text-[11px]">
                      {inv.branchName?.split('-')[0] || inv.branchName}
                    </td>
                    <td className="py-3 px-3 font-sans">
                      <span className="text-[11px] text-slate-300">
                        {inv.paymentTerm}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-bold text-white">
                      {inv.totalYER.toLocaleString()} ر.ي
                    </td>
                    <td className="py-3 px-3 text-emerald-400 font-bold">
                      {inv.paidYER.toLocaleString()} ر.ي
                    </td>
                    <td className="py-3 px-3">
                      {inv.remainingYER > 0 ? (
                        <span className="text-amber-400 font-bold">
                          {inv.remainingYER.toLocaleString()} ر.ي
                        </span>
                      ) : (
                        <span className="text-slate-500 font-sans text-[11px]">مسدد</span>
                      )}
                    </td>
                    <td className="py-3 px-3 font-sans">
                      <Badge
                        variant={
                          inv.status === 'جاهز للتسليم'
                            ? 'emerald'
                            : inv.status === 'تم الاستلام بالكامل'
                            ? 'blue'
                            : 'amber'
                        }
                      >
                        {inv.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Export Accounting Data & Desktop ERP Journal */}
      <ExportAccountingDataModal
        isOpen={showERPExportModal}
        onClose={() => setShowERPExportModal(false)}
        invoices={invoices}
        expenses={expenses}
        branches={branches}
        currentBranchId={selectedBranchId}
        currentUserRole={currentUserRole}
        initialExportType="erp_journal"
        onShowToast={(msg, type) => onShowToast?.(msg, type)}
      />
    </div>
  );
};
