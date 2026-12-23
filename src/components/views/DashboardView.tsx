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
import { NumericInput } from '../ui/NumericInput';
import { ExportAccountingDataModal } from '../modals/ExportAccountingDataModal';
import brandLogoUrl from '../../assets/brandLogo';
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
  CenterInfo,
  ReceiptVoucher,
  StaffMember,
  ExternalLabOrder,
  LabOrderStatus,
  InsuranceClaimRecord,
  SupplierItem,
  CurrencyConfig,
  CurrencyCode
} from '../../types';
import { generateCombinedFinancialCSV, downloadCSV } from '../../services/csvExportService';
import { normalizeRole } from '../../services/securityService';

interface DashboardViewProps {
  center?: CenterInfo;
  invoices: InvoiceRecord[];
  expenses?: ExpenseItem[];
  receipts?: ReceiptVoucher[];
  exams: PatientExamRecord[];
  tickets: MaintenanceTicket[];
  cashTills: CashTillItem[];
  bankAccounts: BankAccountItem[];
  branches: BranchItem[];
  customerGroups?: CustomerGroupItem[];
  staff?: StaffMember[];
  labOrders?: ExternalLabOrder[];
  suppliers?: SupplierItem[];
  currencies?: CurrencyConfig[];
  insuranceClaims?: InsuranceClaimRecord[];
  auditAlerts?: AuditAlert[];
  bankDeposits?: BankDepositConfirmation[];
  advances?: StaffAdvanceRecord[];
  selectedBranchId: string;
  onNavigateTab: (tab: AppNavTab) => void;
  onOpenNewInvoice: () => void;
  onOpenNewCustomer: () => void;
  onOpenAuditModal?: (initialFilter?: 'all' | 'resolved') => void;
  onOpenEndOfDayModal?: () => void;
  onOpenStaffChat?: () => void;
  onOpenLabOrdersModal?: () => void;
  onSaveLabOrder?: (order: ExternalLabOrder, options?: { silentToast?: boolean }) => void;
  onUpdateLabOrderStatus?: (orderId: string, newStatus: LabOrderStatus) => void;
  onOpenDailyExportHub?: () => void;
  onOpenStaffPerformance?: () => void;
  onResolveAlert?: (id: string) => void;
  onConfirmDeposit?: (id: string) => void;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
  currentUserRole: UserRole;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  center,
  invoices,
  expenses = [],
  receipts = [],
  exams,
  tickets,
  cashTills,
  bankAccounts,
  branches,
  customerGroups = [],
  staff = [],
  labOrders = [],
  suppliers = [],
  currencies = [],
  insuranceClaims = [],
  auditAlerts = [],
  bankDeposits = [],
  advances = [],
  selectedBranchId,
  onNavigateTab,
  onOpenNewInvoice,
  onOpenNewCustomer,
  onOpenAuditModal,
  onOpenEndOfDayModal,
  onOpenStaffChat,
  onOpenLabOrdersModal,
  onSaveLabOrder,
  onUpdateLabOrderStatus,
  onOpenDailyExportHub,
  onOpenStaffPerformance,
  onResolveAlert,
  onConfirmDeposit,
  onShowToast,
  currentUserRole
}) => {
  const [showERPExportModal, setShowERPExportModal] = useState(false);
  const [expenseAllocationMode, setExpenseAllocationMode] = useState<'proportional' | 'equal'>('proportional');
  const [branchOpsPeriod, setBranchOpsPeriod] = useState<'today' | 'month' | 'all'>('today');
  const [notifFilter, setNotifFilter] = useState<'all' | 'financial' | 'workshop' | 'insurance'>('all');
  const [reportBranchScope, setReportBranchScope] = useState<string>('selected');
  const [auditUserFilter, setAuditUserFilter] = useState<string>('all');
  const [auditCategoryFilter, setAuditCategoryFilter] = useState<'all' | 'price_change' | 'invoice_delete' | 'other'>('all');
  const [showAllAuditLogs, setShowAllAuditLogs] = useState(false);

  // Branch-to-Dashboard Orders Control Center States
  const [branchOrderStatusFilter, setBranchOrderStatusFilter] = useState<
    'all' | 'بانتظار الاعتماد' | 'معتمدة للمورد' | 'قيد التجهيز' | 'واصلة للفرع'
  >('all');
  const [orderDrafts, setOrderDrafts] = useState<
    Record<
      string,
      {
        supplierId: string;
        labName: string;
        price: number;
        currency: CurrencyCode;
        status: LabOrderStatus;
      }
    >
  >({});
  const [viewingOrderImage, setViewingOrderImage] = useState<{ url: string; title: string } | null>(null);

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

  // Audit & Centralized Notifications computations (Branch-aware)
  const todayStr = new Date().toISOString().slice(0, 10);
  const currentMonthPrefix = todayStr.slice(0, 7);

  const selectedBranchObj = branches.find((b) => b.id === selectedBranchId);
  const activeBranchName = selectedBranchObj ? selectedBranchObj.name : 'كافة فروع صنعاء';

  const branchReceipts = useMemo(() => {
    if (selectedBranchId === 'all' || !selectedBranchObj) return receipts;
    return receipts.filter(
      (r) =>
        !r.branchName ||
        r.branchName === selectedBranchObj.name ||
        r.branchName.includes(selectedBranchObj.name.split(' - ')[0])
    );
  }, [receipts, selectedBranchId, selectedBranchObj]);

  const branchBankDeposits = useMemo(() => {
    if (selectedBranchId === 'all' || !selectedBranchObj) return bankDeposits;
    const branchInvNums = new Set(filteredInvoices.map((i) => i.invoiceNumber));
    return bankDeposits.filter(
      (d) =>
        d.branchId === selectedBranchId ||
        (d.invoiceNumber && branchInvNums.has(d.invoiceNumber))
    );
  }, [bankDeposits, filteredInvoices, selectedBranchId, selectedBranchObj]);

  // Period-filtered Branch Financial & Daily Operations Summary
  const branchPeriodSummary = useMemo(() => {
    const matchDate = (d?: string) => {
      if (!d) return branchOpsPeriod === 'all';
      if (branchOpsPeriod === 'today') return d.startsWith(todayStr);
      if (branchOpsPeriod === 'month') return d.startsWith(currentMonthPrefix);
      return true;
    };

    const pInvoices = filteredInvoices.filter((i) => matchDate(i.createdAt));
    const pExpenses = filteredExpenses.filter((e) => matchDate(e.date));
    const pReceipts = branchReceipts.filter((r) => r.type === 'قبض' && matchDate(r.date));
    const pDeposits = branchBankDeposits.filter((d) => matchDate(d.date));
    const pExams = filteredExams.filter((ex) => matchDate(ex.date));
    const pTickets = filteredTickets.filter((t) => matchDate(t.createdAt));

    const billedTotalYER = pInvoices.reduce((s, i) => s + (i.totalYER || 0), 0);
    // Received amounts = invoice payments + non-duplicate standalone receipts
    const invoicePaidYER = pInvoices.reduce((s, i) => s + (i.paidYER || 0), 0);
    const invoiceNumbersSet = new Set(pInvoices.map((i) => i.invoiceNumber));
    const standaloneReceiptsYER = pReceipts
      .filter((r) => !r.referenceInvoiceId || !invoiceNumbersSet.has(r.referenceInvoiceId))
      .reduce((s, r) => s + (r.amountYER || 0), 0);
    const totalReceivedYER = invoicePaidYER + standaloneReceiptsYER;

    const totalPeriodExpensesYER = pExpenses.reduce((s, e) => s + (e.amountYER || 0), 0);

    // Transferred / Deposited into Bank Accounts
    const bankInvoicesYER = pInvoices
      .filter((i) => i.paymentChannelType === 'حساب_مصرفي')
      .reduce((s, i) => s + (i.paidYER || 0), 0);
    const bankReceiptsYER = pReceipts
      .filter(
        (r) =>
          (!r.referenceInvoiceId || !invoiceNumbersSet.has(r.referenceInvoiceId)) &&
          bankAccounts.some((b) => r.channelDestination?.includes(b.bankName) || r.channelDestination === b.id)
      )
      .reduce((s, r) => s + (r.amountYER || 0), 0);
    const recordedDepositsYER = pDeposits.reduce((s, d) => s + (d.amountYER || 0), 0);
    const totalTransferredToBankYER = Math.max(bankInvoicesYER + bankReceiptsYER, recordedDepositsYER) +
      (bankInvoicesYER > 0 && recordedDepositsYER > 0 ? Math.min(bankInvoicesYER, recordedDepositsYER) * 0 : 0);

    return {
      invoicesCount: pInvoices.length,
      examsCount: pExams.length,
      ticketsCount: pTickets.length,
      totalWorkCount: pInvoices.length + pExams.length + pTickets.length,
      billedTotalYER,
      totalReceivedYER,
      totalPeriodExpensesYER,
      totalTransferredToBankYER,
      bankInvoicesYER,
      recordedDepositsYER
    };
  }, [
    filteredInvoices,
    filteredExpenses,
    branchReceipts,
    branchBankDeposits,
    filteredExams,
    filteredTickets,
    bankAccounts,
    branchOpsPeriod,
    todayStr,
    currentMonthPrefix
  ]);

  // Per-Branch Detailed Financial & Administrative Reports
  const perBranchReports = useMemo(() => {
    const targetBranches =
      reportBranchScope === 'all'
        ? branches
        : selectedBranchId === 'all'
        ? branches
        : branches.filter((b) => b.id === selectedBranchId);

    return targetBranches.map((branch) => {
      const bInvoices = invoices.filter((i) => i.branchId === branch.id);
      const bTodayInvoices = bInvoices.filter((i) => i.createdAt?.startsWith(todayStr));
      const bExpenses = expenses.filter((e) => e.branchId === branch.id);
      const bTills = cashTills.filter((t) => t.branchId === branch.id);
      const bStaff = staff.filter((s) => s.branchId === branch.id);
      const bStaffIds = new Set(bStaff.map((s) => s.id));
      const bAdvances = advances.filter((a) => bStaffIds.has(a.staffId) && a.repaymentStatus === 'قيد الخصم');
      const bGroups = customerGroups.filter((g) => g.branchId === branch.id || g.branchId === 'all');
      const bInsuranceGroups = bGroups.filter((g) => g.isInsuranceGroup || g.name.includes('تأمين'));
      const bManager =
        staff.find((s) => s.id === branch.managerStaffId) ||
        staff.find((s) => s.branchId === branch.id && s.name === branch.managerName);

      const totalBilledYER = bInvoices.reduce((s, i) => s + (i.totalYER || 0), 0);
      const totalReceivedYER = bInvoices.reduce((s, i) => s + (i.paidYER || 0), 0);
      const totalRemainingYER = bInvoices.reduce((s, i) => s + (i.remainingYER || 0), 0);
      const totalExpensesBranchYER = bExpenses.reduce((s, e) => s + (e.amountYER || 0), 0);
      const cashTillBalanceYER = bTills.reduce((s, t) => s + (t.currentBalanceYER || 0), 0);

      const branchInvNums = new Set(bInvoices.map((i) => i.invoiceNumber));
      const bBankPaidYER = bInvoices
        .filter((i) => i.paymentChannelType === 'حساب_مصرفي')
        .reduce((s, i) => s + (i.paidYER || 0), 0);
      const bDepositsYER = bankDeposits
        .filter((d) => d.branchId === branch.id || (d.invoiceNumber && branchInvNums.has(d.invoiceNumber)))
        .reduce((s, d) => s + (d.amountYER || 0), 0);
      const transferredToBankYER = Math.max(bBankPaidYER, bDepositsYER);

      const activeAdvancesYER = bAdvances.reduce(
        (s, a) => s + Math.max(0, (a.amountYER || 0) - (a.totalDeductedYER || 0)),
        0
      );

      return {
        branch,
        managerName: branch.managerName || bManager?.name || 'غير معين',
        staffCount: bStaff.length,
        todayCount: bTodayInvoices.length,
        todayTotalYER: bTodayInvoices.reduce((s, i) => s + (i.totalYER || 0), 0),
        totalInvoicesCount: bInvoices.length,
        totalBilledYER,
        totalReceivedYER,
        totalRemainingYER,
        totalExpensesBranchYER,
        transferredToBankYER,
        cashTillBalanceYER,
        netCashFlowYER: totalReceivedYER - totalExpensesBranchYER,
        activeAdvancesYER,
        insuranceGroupsCount: bInsuranceGroups.length,
        workshopCount: bInvoices.filter((i) => i.status === 'قيد التجهيز في الورشة').length,
        bInvoices,
        bExpenses
      };
    });
  }, [branches, invoices, expenses, cashTills, staff, advances, customerGroups, bankDeposits, reportBranchScope, selectedBranchId, todayStr]);

  // Centralized Notifications List
  const overdueInvoicesList = filteredInvoices.filter(
    (i) => i.remainingYER > 0 && i.paymentTerm !== 'نقداً' && i.dueDate && i.dueDate <= todayStr
  );
  const overdueInvoicesCount = overdueInvoicesList.length;
  const unconfirmedDepositsList = branchBankDeposits.filter((d) => d.status === 'بانتظار التأكيد');
  const unconfirmedDepositsCount = unconfirmedDepositsList.length;
  const unresolvedAuditList = auditAlerts.filter((a) => !a.isResolved);
  const resolvedAuditList = auditAlerts.filter((a) => a.isResolved);
  const overdueLabsList = labOrders.filter(
    (o) =>
      (selectedBranchId === 'all' ||
        !selectedBranchObj ||
        o.branchId === selectedBranchId ||
        o.branchName === selectedBranchObj.name) &&
      o.status !== 'تم التسليم للعميل' &&
      o.status !== 'واصلة للفرع' &&
      o.status !== 'ملغاة' &&
      Boolean(o.expectedDeliveryDate) &&
      o.expectedDeliveryDate <= todayStr
  );

  // Branch-to-Dashboard Orders (sorted newest first, scoped by active branch filter)
  const sarRateValue = useMemo(
    () => currencies.find((c) => c.code === 'SAR')?.rateToYER || 140,
    [currencies]
  );

  const branchScopedOrders = useMemo(() => {
    return labOrders
      .filter((o) => {
        if (selectedBranchId === 'all') return true;
        return (
          o.branchId === selectedBranchId ||
          (selectedBranchObj ? o.branchName === selectedBranchObj.name : false)
        );
      })
      .sort((a, b) => {
        const tA = a.createdAt || a.orderDate || '';
        const tB = b.createdAt || b.orderDate || '';
        return tB > tA ? 1 : tB < tA ? -1 : 0;
      });
  }, [labOrders, selectedBranchId, selectedBranchObj]);

  const filteredDashboardOrders = useMemo(() => {
    if (branchOrderStatusFilter === 'all') return branchScopedOrders;
    return branchScopedOrders.filter((o) => o.status === branchOrderStatusFilter);
  }, [branchScopedOrders, branchOrderStatusFilter]);

  const pendingOrdersCount = branchScopedOrders.filter(
    (o) => o.status === 'بانتظار الاعتماد' || !o.isApproved
  ).length;

  const getOrderDraft = (order: ExternalLabOrder) => {
    const existing = orderDrafts[order.id];
    if (existing) return existing;
    const matchedSup = suppliers.find(
      (s) => s.id === order.supplierId || (order.labName && s.name === order.labName)
    );
    const defaultCurrency: CurrencyCode =
      order.orderCurrency || (order.priceSAR && order.priceSAR > 0 && !order.costYER ? 'SAR' : 'YER');
    const defaultPrice =
      defaultCurrency === 'SAR'
        ? Number(order.priceSAR || 0)
        : Number(order.costYER || 0);
    return {
      supplierId: matchedSup?.id || order.supplierId || '',
      labName: matchedSup?.name || order.labName || '',
      price: defaultPrice,
      currency: defaultCurrency,
      status: order.status
    };
  };

  const updateOrderDraft = (
    order: ExternalLabOrder,
    patch: Partial<{
      supplierId: string;
      labName: string;
      price: number;
      currency: CurrencyCode;
      status: LabOrderStatus;
    }>
  ) => {
    setOrderDrafts((prev) => {
      const current = prev[order.id] || getOrderDraft(order);
      return {
        ...prev,
        [order.id]: {
          ...current,
          ...patch
        }
      };
    });
  };

  const handleSaveOrderFromDashboard = (order: ExternalLabOrder, approveNow: boolean = false) => {
    const draft = getOrderDraft(order);
    const chosenSup = suppliers.find((s) => s.id === draft.supplierId);
    const resolvedLabName = (chosenSup?.name || draft.labName || '').trim();

    if (approveNow && !resolvedLabName) {
      onShowToast?.('يرجى تحديد المورد أولاً قبل اعتماد الطلبية', 'error');
      return;
    }

    const numericPrice = Math.max(0, Number(draft.price) || 0);
    const computedCostYER =
      draft.currency === 'SAR'
        ? Math.round(numericPrice * sarRateValue)
        : Math.round(numericPrice);
    const computedPriceSAR =
      draft.currency === 'SAR'
        ? Number(numericPrice.toFixed(2))
        : Number((computedCostYER / (sarRateValue || 140)).toFixed(2));

    const nextStatus: LabOrderStatus =
      approveNow && draft.status === 'بانتظار الاعتماد'
        ? 'معتمدة للمورد'
        : approveNow && draft.status !== 'واصلة للفرع' && draft.status !== 'قيد التجهيز'
        ? 'معتمدة للمورد'
        : draft.status;

    const updatedOrder: ExternalLabOrder = {
      ...order,
      supplierId: chosenSup?.id || draft.supplierId || order.supplierId,
      supplierPhone: chosenSup?.phone || order.supplierPhone,
      labName: resolvedLabName,
      costYER: computedCostYER,
      priceSAR: computedPriceSAR,
      orderCurrency: draft.currency,
      status: nextStatus,
      isApproved: nextStatus !== 'بانتظار الاعتماد' || approveNow || Boolean(order.isApproved),
      approvedBy:
        nextStatus !== 'بانتظار الاعتماد' || approveNow
          ? 'المدير / المحاسب'
          : order.approvedBy || 'بانتظار اعتماد الإدارة',
      approvedAt:
        approveNow || !order.approvedAt
          ? new Date().toISOString().slice(0, 16).replace('T', ' ')
          : order.approvedAt
    };

    if (onSaveLabOrder) {
      onSaveLabOrder(updatedOrder);
    } else if (onUpdateLabOrderStatus) {
      onUpdateLabOrderStatus(order.id, nextStatus);
    }

    setOrderDrafts((prev) => {
      const next = { ...prev };
      delete next[order.id];
      return next;
    });
  };
  const pendingClaimsList = insuranceClaims.filter(
    (c) =>
      (selectedBranchId === 'all' || c.branchId === selectedBranchId) &&
      c.claimStatus === 'جديدة - بانتظار الرفع'
  );
  const totalCentralNotifsCount =
    overdueInvoicesCount +
    unconfirmedDepositsCount +
    unresolvedAuditList.length +
    overdueLabsList.length +
    pendingClaimsList.length;

  // Recent Operations Transparency Log (Price Changes, Invoice Deletions, User Filtering)
  const activityLogs = useMemo(() => {
    const getRoleLabel = (role?: UserRole) => {
      if (!role) return 'النظام';
      const eff = normalizeRole(role);
      if (eff === 'admin') return 'مدير عام / محاسب';
      if (eff === 'branch_manager') return 'مدير الفرع';
      return 'موظف مبيعات';
    };

    const inferCategory = (a: AuditAlert): 'price_change' | 'invoice_delete' | 'other' => {
      if (a.actionCategory === 'price_change' || a.actionCategory === 'exchange_rate') {
        return 'price_change';
      }
      if (a.actionCategory === 'invoice_delete' || (a.type === 'record_deleted' && a.title.includes('فاتورة'))) {
        return 'invoice_delete';
      }
      if (a.title.includes('سعر') || a.title.includes('خصم') || a.title.includes('صرف')) {
        return 'price_change';
      }
      if (a.title.includes('حذف فاتورة')) {
        return 'invoice_delete';
      }
      return 'other';
    };

    return auditAlerts
      .map((a) => {
        const actor = a.actorName?.trim() || (a.type === 'security_event' || a.type === 'record_deleted' ? 'المدير العام / المستخدم' : 'النظام الآلي');
        const categoryGroup = inferCategory(a);
        const sortTime = a.timestamp || a.date || '';
        return {
          ...a,
          resolvedActor: actor,
          resolvedRoleLabel: getRoleLabel(a.actorRole),
          categoryGroup,
          sortTime
        };
      })
      .sort((a, b) => (b.sortTime > a.sortTime ? 1 : b.sortTime < a.sortTime ? -1 : 0));
  }, [auditAlerts]);

  const auditUserOptions = useMemo(() => {
    const counts = new Map<string, number>();
    activityLogs.forEach((item) => {
      counts.set(item.resolvedActor, (counts.get(item.resolvedActor) || 0) + 1);
    });
    staff.forEach((s) => {
      if (s.name && !counts.has(s.name)) {
        counts.set(s.name, 0);
      }
    });
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [activityLogs, staff]);

  const filteredActivityLogs = useMemo(() => {
    return activityLogs.filter((item) => {
      const matchUser = auditUserFilter === 'all' || item.resolvedActor === auditUserFilter;
      const matchCat = auditCategoryFilter === 'all' || item.categoryGroup === auditCategoryFilter;
      return matchUser && matchCat;
    });
  }, [activityLogs, auditUserFilter, auditCategoryFilter]);

  const visibleActivityLogs = showAllAuditLogs
    ? filteredActivityLogs
    : filteredActivityLogs.slice(0, 8);

  const priceChangesCount = activityLogs.filter((i) => i.categoryGroup === 'price_change').length;
  const invoiceDeletesCount = activityLogs.filter((i) => i.categoryGroup === 'invoice_delete').length;

  return (
    <div className="space-y-6 pb-32 sm:pb-14 overflow-visible" style={{ touchAction: 'auto' }}>
      {/* Top Welcome / Branch Headline with Official Logo Box */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900/95 to-slate-950 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-96 h-96 bg-sky-600/5 rounded-full blur-3xl -translate-y-1/2 -translate-x-1/2 pointer-events-none" />
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-tr from-sky-500 via-teal-400 to-emerald-400 p-0.5 shrink-0 shadow-lg shadow-sky-900/30 overflow-hidden">
              <img
                src={brandLogoUrl}
                alt={center?.name || 'المبرزي للبصريات والسمعيات'}
                className="w-full h-full object-cover rounded-[14px] bg-slate-950"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <Badge variant="sky">
                  {selectedBranchId === 'all'
                    ? `كافة فروع ${center?.shortName || center?.name || 'المبرزي للبصريات'} المعتمدة`
                    : activeBranchName}
                </Badge>
                <span className="text-xs text-slate-400">· لوحة الإدارة والرقابة المالية للفرع</span>
              </div>
              <h3 className="text-lg sm:text-2xl font-black text-white truncate">
                {center?.name || 'المبرزي للبصريات والسمعيات'}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5 max-w-xl">
                متابعة عمل اليوم، التحصيلات، المصروفات، التوريد البنكي، والتقارير الإدارية والمالية لكل فرع.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto">
            {onOpenStaffChat && (
              <button
                type="button"
                onClick={onOpenStaffChat}
                className="min-h-[44px] py-2 px-3 rounded-2xl bg-sky-950/80 hover:bg-sky-900 text-sky-200 border border-sky-500/40 text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 active:scale-95"
                title={`فتح دردشة الفريق واستفسار الإطارات بالصور وبوت ${center?.shortName || 'المركز'}`}
              >
                <span>💬</span>
                <span className="truncate">الدردشة والـ Bot</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigateTab('staff')}
              className="min-h-[44px] py-2 px-3 rounded-2xl bg-emerald-950/70 hover:bg-emerald-900/80 text-emerald-300 border border-emerald-500/30 text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 active:scale-95"
              title="سجل الحضور والغياب اليدوي للموظفين"
            >
              <span>✍️</span>
              <span className="truncate">الحضور والغياب</span>
            </button>
            {onOpenDailyExportHub && (
              <button
                type="button"
                onClick={onOpenDailyExportHub}
                className="min-h-[44px] py-2 px-3 rounded-2xl bg-emerald-950/80 hover:bg-emerald-900 text-emerald-200 border border-emerald-500/40 text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 active:scale-95"
                title="تصدير حركة اليوم الكاملة للفرع إلى Excel أو Google Sheets أو مشاركة واتساب"
              >
                <span>📤</span>
                <span className="hidden sm:inline">تصدير اليوم (Excel / واتساب)</span>
                <span className="sm:hidden">تصدير اليوم</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowERPExportModal(true)}
              className="min-h-[44px] py-2 px-3 rounded-2xl bg-indigo-950/70 hover:bg-indigo-900/80 text-indigo-300 border border-indigo-500/30 text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 active:scale-95"
              title="تصدير القيود المحاسبية المعيارية للنظام المكتبي"
            >
              <span>🏛️</span>
              <span className="truncate">قيود ERP</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('settings')}
              className="min-h-[44px] py-2 px-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 active:scale-95"
              title="إدارة الفروع والقوائم المنسدلة حصرياً من الإعدادات"
            >
              <span>⚙️</span>
              <span className="truncate">الإعدادات ({branches.length})</span>
            </button>
            <button
              type="button"
              onClick={onOpenNewCustomer}
              className="min-h-[44px] py-2 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 active:scale-95"
            >
              <span>👤</span>
              <span className="truncate">+ عميل وفحص</span>
            </button>
            <button
              type="button"
              onClick={onOpenNewInvoice}
              className="col-span-2 sm:col-span-1 min-h-[44px] py-2 px-4 rounded-2xl bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-500 hover:to-teal-400 text-white font-bold text-xs shadow-lg shadow-sky-600/20 transition cursor-pointer flex items-center justify-center gap-1.5 active:scale-95"
            >
              <span>🧾</span>
              <span>إصدار فاتورة</span>
            </button>
          </div>
        </div>
      </div>

      {/* Branch-to-Dashboard Orders Control Center (متابعة واعتماد طلبيات الفروع) */}
      <div className="bg-slate-900/95 border border-cyan-500/40 rounded-3xl p-4 sm:p-5 space-y-4 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h4 className="font-black text-white text-sm sm:text-base flex items-center gap-2 flex-wrap">
              <span>🧪</span>
              <span>طلبيات الفروع (الاعتماد والمورد والتسعير)</span>
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 font-mono text-[11px] font-bold">
                {branchScopedOrders.length} طلبية
              </span>
              {pendingOrdersCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono text-[11px] font-bold">
                  ⏳ {pendingOrdersCount} بانتظار الاعتماد
                </span>
              )}
            </h4>
            <p className="text-[11px] text-slate-400 mt-0.5">
              تصل جميع طلبيات الفروع هنا مباشرة من فاتورة المبيعات — اعتمد الطلبية وحدد المورد وسعر الطلبية ومرحلة التنفيذ من نفس البطاقة دون تكرار الفواتير.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
            {(
              [
                { id: 'all', label: `الكل (${branchScopedOrders.length})` },
                { id: 'بانتظار الاعتماد', label: '⏳ بانتظار الاعتماد' },
                { id: 'معتمدة للمورد', label: '✅ معتمدة للمورد' },
                { id: 'قيد التجهيز', label: '⚙️ قيد التجهيز' },
                { id: 'واصلة للفرع', label: '📦 واصلة للفرع' }
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setBranchOrderStatusFilter(f.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl border transition cursor-pointer ${
                  branchOrderStatusFilter === f.id
                    ? 'bg-cyan-600 text-white border-cyan-400 shadow'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-cyan-500/40'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredDashboardOrders.length === 0 ? (
          <div className="p-6 rounded-2xl bg-slate-950/70 border border-slate-800 text-center text-xs text-slate-400">
            لا توجد طلبيات فروع مطابقة للتصفية الحالية. أي طلبية تُنشأ من واجهة المبيعات ستظهر هنا فوراً.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5">
            {filteredDashboardOrders.map((order) => {
              const draft = getOrderDraft(order);
              const linkedInv = invoices.find(
                (inv) =>
                  (order.linkedInvoiceId && inv.id === order.linkedInvoiceId) ||
                  (order.linkedInvoiceNumber && inv.invoiceNumber === order.linkedInvoiceNumber) ||
                  inv.invoiceNumber === order.orderNumber
              );
              const invoicePhotoUrl = order.invoiceAttachmentUrl || linkedInv?.invoiceImageUrl;
              const invoiceRefNumber = order.linkedInvoiceNumber || order.orderNumber;
              const orderDateStr = order.orderDate || order.createdAt?.slice(0, 10) || '—';
              const rx = order.refractionDetails || linkedInv?.opticalOrderDetails?.rx && {
                rightEyeSphere: linkedInv.opticalOrderDetails.rx.odSph,
                rightEyeCylinder: linkedInv.opticalOrderDetails.rx.odCyl,
                rightEyeAxis: linkedInv.opticalOrderDetails.rx.odAxis,
                rightEyeAdd: linkedInv.opticalOrderDetails.rx.odAdd,
                leftEyeSphere: linkedInv.opticalOrderDetails.rx.osSph,
                leftEyeCylinder: linkedInv.opticalOrderDetails.rx.osCyl,
                leftEyeAxis: linkedInv.opticalOrderDetails.rx.osAxis,
                leftEyeAdd: linkedInv.opticalOrderDetails.rx.osAdd,
                pd: linkedInv.opticalOrderDetails.rx.ipd
              };
              const isApprovedStage = order.isApproved || order.status !== 'بانتظار الاعتماد';
              const isDirty = Boolean(orderDrafts[order.id]);

              return (
                <div
                  key={order.id}
                  className="bg-slate-950/90 border border-slate-800 hover:border-cyan-500/40 rounded-2xl p-3.5 sm:p-4 space-y-3 transition"
                >
                  {/* Row 1: Core Order Identity (رقم الفاتورة، الفرع، التاريخ، الحالة، وصورة الفاتورة) */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-800/80 pb-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-300 border border-sky-500/35 font-mono font-black">
                        🧾 {invoiceRefNumber}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-slate-200 border border-slate-700 font-bold">
                        🏢 {order.branchName}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-slate-300 border border-slate-800 font-mono">
                        📅 {orderDateStr}
                      </span>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-black border ${
                          order.status === 'واصلة للفرع' || order.status === 'تم التسليم للعميل'
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : order.status === 'معتمدة للمورد' || order.status === 'قيد التجهيز'
                            ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/40'
                            : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>

                    {invoicePhotoUrl ? (
                      <button
                        type="button"
                        onClick={() =>
                          setViewingOrderImage({
                            url: invoicePhotoUrl,
                            title: `صورة الفاتورة رقم ${invoiceRefNumber} — ${order.patientName}`
                          })
                        }
                        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-teal-600/25 hover:bg-teal-600/40 text-teal-200 border border-teal-500/40 text-xs font-bold flex items-center gap-2 self-start sm:self-auto cursor-pointer active:scale-95"
                      >
                        <img
                          src={invoicePhotoUrl}
                          alt="فاتورة"
                          className="w-6 h-6 rounded object-cover border border-teal-400/50"
                        />
                        <span>🖼️ عرض صورة الفاتورة</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-500 font-semibold self-start sm:self-auto">
                        📷 لا توجد صورة فاتورة مرفقة
                      </span>
                    )}
                  </div>

                  {/* Row 2: Customer Data + Spec + LTR OD/OS/IPD Measurements Table */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
                    <div className="lg:col-span-5 space-y-1.5 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-black text-white">👤 {order.patientName}</span>
                        {order.patientPhone && (
                          <span className="font-mono text-sky-300 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                            {order.patientPhone}
                          </span>
                        )}
                      </div>
                      <div className="text-teal-300 font-bold">
                        👓 {order.lensType || 'طلبية عدسات / نظارة طبية'}
                      </div>
                      {order.notes && (
                        <div className="text-[11px] text-slate-400 bg-slate-900/70 px-2.5 py-1.5 rounded-lg border border-slate-800/80">
                          📝 {order.notes}
                        </div>
                      )}
                    </div>

                    <div className="lg:col-span-7 overflow-x-auto bg-slate-900/80 border border-slate-800 rounded-xl p-2" dir="ltr">
                      <table className="w-full text-center font-mono text-xs border-collapse" dir="ltr">
                        <thead>
                          <tr className="text-slate-400 border-b border-slate-800">
                            <th className="py-1 px-1.5 text-left">Eye</th>
                            <th className="py-1 px-1.5">SPH</th>
                            <th className="py-1 px-1.5">CYL</th>
                            <th className="py-1 px-1.5">AXIS</th>
                            <th className="py-1 px-1.5">ADD</th>
                            <th className="py-1 px-1.5 text-amber-300">IPD</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-b border-slate-800/60 text-white font-bold">
                            <td className="py-1.5 px-1.5 text-left text-sky-400">OD (R)</td>
                            <td className="py-1.5 px-1.5">{rx?.rightEyeSphere || '—'}</td>
                            <td className="py-1.5 px-1.5">{rx?.rightEyeCylinder || '—'}</td>
                            <td className="py-1.5 px-1.5">{rx?.rightEyeAxis || '—'}</td>
                            <td className="py-1.5 px-1.5">{rx?.rightEyeAdd || '—'}</td>
                            <td className="py-1.5 px-1.5 text-amber-300" rowSpan={2}>
                              {rx?.pd || '—'}
                            </td>
                          </tr>
                          <tr className="text-white font-bold">
                            <td className="py-1.5 px-1.5 text-left text-teal-400">OS (L)</td>
                            <td className="py-1.5 px-1.5">{rx?.leftEyeSphere || '—'}</td>
                            <td className="py-1.5 px-1.5">{rx?.leftEyeCylinder || '—'}</td>
                            <td className="py-1.5 px-1.5">{rx?.leftEyeAxis || '—'}</td>
                            <td className="py-1.5 px-1.5">{rx?.leftEyeAdd || '—'}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Row 3: Direct Admin Assignment & Execution Controls inside the same record */}
                  {currentUserRole === 'admin' && (
                    <div className="pt-2.5 border-t border-slate-800/80 space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-300 mb-1">
                            🏭 المورد / المعمل المنفذ:
                          </label>
                          <select
                            value={draft.supplierId}
                            onChange={(e) => {
                              const supId = e.target.value;
                              const sup = suppliers.find((s) => s.id === supId);
                              updateOrderDraft(order, {
                                supplierId: supId,
                                labName: sup ? sup.name : ''
                              });
                            }}
                            className="w-full min-h-[42px] bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white text-xs font-bold cursor-pointer focus:border-cyan-400"
                          >
                            <option value="">-- اختر المورد --</option>
                            {suppliers.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.name}
                              </option>
                            ))}
                            {!draft.supplierId && draft.labName && (
                              <option value="">{draft.labName}</option>
                            )}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-300 mb-1">
                            💰 سعر الطلبية (للمورد):
                          </label>
                          <div className="flex items-center gap-1.5">
                            <NumericInput
                              value={draft.price}
                              onValueChange={(val) => updateOrderDraft(order, { price: val })}
                              placeholder="0"
                              className="w-full min-h-[42px] bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-emerald-300 font-mono font-bold text-sm focus:border-cyan-400"
                            />
                            <select
                              value={draft.currency}
                              onChange={(e) =>
                                updateOrderDraft(order, { currency: e.target.value as CurrencyCode })
                              }
                              className="min-h-[42px] bg-slate-900 border border-slate-700 rounded-xl px-2 py-2 text-amber-300 font-bold text-xs cursor-pointer"
                            >
                              <option value="YER">ر.ي</option>
                              <option value="SAR">ر.س</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-300 mb-1">
                            🔄 مرحلة التنفيذ والمتابعة:
                          </label>
                          <select
                            value={draft.status}
                            onChange={(e) =>
                              updateOrderDraft(order, { status: e.target.value as LabOrderStatus })
                            }
                            className="w-full min-h-[42px] bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-cyan-200 text-xs font-bold cursor-pointer focus:border-cyan-400"
                          >
                            <option value="بانتظار الاعتماد">⏳ بانتظار الاعتماد</option>
                            <option value="معتمدة للمورد">✅ معتمدة للمورد</option>
                            <option value="قيد التجهيز">⚙️ قيد التجهيز</option>
                            <option value="واصلة للفرع">📦 واصلة للفرع</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-[11px] text-slate-400 font-mono">
                          {order.costYER > 0
                            ? `التكلفة المعتمدة: ${order.costYER.toLocaleString()} ر.ي${
                                order.priceSAR ? ` (${order.priceSAR} ر.س)` : ''
                              }`
                            : 'بانتظار تحديد سعر الطلبية من الإدارة'}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {!isApprovedStage && (
                            <button
                              type="button"
                              onClick={() => handleSaveOrderFromDashboard(order, true)}
                              className="min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 text-white font-black text-xs shadow cursor-pointer active:scale-95"
                            >
                              ✅ اعتماد الطلبية للمورد
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleSaveOrderFromDashboard(order, false)}
                            className={`min-h-[40px] px-4 py-2 rounded-xl font-bold text-xs cursor-pointer active:scale-95 transition ${
                              isDirty || isApprovedStage
                                ? 'bg-cyan-600 hover:bg-cyan-500 text-white shadow'
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                            }`}
                          >
                            💾 حفظ التعديلات
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Selected Branch Today & Period Operations Card (عمل اليوم / المستلم / المصروفات / المورد للحسابات) */}
      <div className="bg-slate-900/95 border border-sky-500/30 rounded-3xl p-4 sm:p-5 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h4 className="font-black text-white text-sm sm:text-base flex items-center gap-2">
              <span>🏢</span>
              <span>ملخص النشاط المالي لـ: {activeBranchName}</span>
            </h4>
            <p className="text-[11px] text-slate-400 mt-0.5">
              يتحدث تلقائياً حسب الفرع المختار من الشريط العلوي (عمل اليوم، المستلمات، المصروفات، والمورّد للبنوك)
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 self-start sm:self-center text-[11px] font-bold">
            {[
              { id: 'today', label: '📅 عمل اليوم' },
              { id: 'month', label: '🗓️ هذا الشهر' },
              { id: 'all', label: '📊 الكل' }
            ].map((period) => (
              <button
                key={period.id}
                type="button"
                onClick={() => setBranchOpsPeriod(period.id as 'today' | 'month' | 'all')}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  branchOpsPeriod === period.id
                    ? 'bg-sky-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {period.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-sky-500/30 space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-bold">⚡ عمل اليوم / النشاط</span>
              <span className="font-mono text-[10px] text-sky-400">{branchPeriodSummary.totalWorkCount} عمليات</span>
            </div>
            <div className="text-lg font-black text-white font-mono tabular-nums">
              {branchPeriodSummary.billedTotalYER.toLocaleString()} <span className="text-xs text-sky-400">ر.ي</span>
            </div>
            <p className="text-[10px] text-slate-400">
              {branchPeriodSummary.invoicesCount} فواتير · {branchPeriodSummary.examsCount} فحوصات · {branchPeriodSummary.ticketsCount} ورشة
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-emerald-500/30 space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-bold">💵 إجمالي المبالغ المستلمة</span>
              <span className="text-[10px] text-emerald-400 font-bold">نقداً + بنكي</span>
            </div>
            <div className="text-lg font-black text-emerald-400 font-mono tabular-nums">
              {branchPeriodSummary.totalReceivedYER.toLocaleString()} <span className="text-xs">ر.ي</span>
            </div>
            <p className="text-[10px] text-slate-400">
              التحصيلات المؤكدة للفترة المحددة
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-rose-500/30 space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-bold">💸 إجمالي المصروفات</span>
              <span className="text-[10px] text-rose-400 font-bold">تشغيلية</span>
            </div>
            <div className="text-lg font-black text-rose-400 font-mono tabular-nums">
              {branchPeriodSummary.totalPeriodExpensesYER.toLocaleString()} <span className="text-xs">ر.ي</span>
            </div>
            <p className="text-[10px] text-slate-400">
              مصروفات ونثريات ورواتب الفرع
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-purple-500/30 space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-bold">🏦 المورّد للحسابات المصرفية</span>
              <span className="text-[10px] text-purple-300 font-bold">بنوك ومحافظ</span>
            </div>
            <div className="text-lg font-black text-purple-300 font-mono tabular-nums">
              {branchPeriodSummary.totalTransferredToBankYER.toLocaleString()} <span className="text-xs">ر.ي</span>
            </div>
            <p className="text-[10px] text-slate-400">
              مبيعات بنكية ({branchPeriodSummary.bankInvoicesYER.toLocaleString()}) · إيداعات ({branchPeriodSummary.recordedDepositsYER.toLocaleString()})
            </p>
          </div>
        </div>
      </div>

      {/* Centralized Notifications Organizer inside Dashboard */}
      <div className="bg-slate-900/95 border border-amber-500/30 rounded-3xl p-4 sm:p-5 space-y-3.5 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-amber-500/15 text-amber-400 border border-amber-500/30 shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-black text-white text-sm sm:text-base flex items-center gap-2">
                <span>🔔 مركز تنظيم وإدارة الإشعارات المركزية</span>
                <span className="bg-rose-500 text-white font-mono text-[10px] px-2 py-0.5 rounded-full font-bold">
                  {totalCentralNotifsCount} نشط
                </span>
              </h4>
              <p className="text-[11px] text-slate-400">
                متابعة مركزية منظمة للتنبيهات المالية، التحويلات البنكية، مواعيد المعامل، ومطالبات التأمين لـ ({activeBranchName})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
            {[
              { id: 'all', label: `الكل (${totalCentralNotifsCount})` },
              { id: 'financial', label: `مالية وذمم (${unresolvedAuditList.length + overdueInvoicesCount})` },
              { id: 'workshop', label: `المعامل (${overdueLabsList.length})` },
              { id: 'insurance', label: `بنوك وتأمين (${unconfirmedDepositsCount + pendingClaimsList.length})` }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setNotifFilter(tab.id as 'all' | 'financial' | 'workshop' | 'insurance')}
                className={`px-2.5 py-1.5 rounded-xl border transition cursor-pointer ${
                  notifFilter === tab.id
                    ? 'bg-amber-600 text-white border-amber-500'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
            {onOpenAuditModal && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenAuditModal('resolved')}
                  className="px-2.5 py-1.5 rounded-xl border bg-emerald-950/30 hover:bg-emerald-900/40 text-emerald-300 border-emerald-500/35 transition cursor-pointer"
                  title="استعراض الأرشيف الكامل للتنبيهات والتسويات المحاسبية السابقة"
                >
                  ✅ المسوّاة ({resolvedAuditList.length})
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuditModal('all')}
                  className="px-3 py-1.5 bg-gradient-to-r from-sky-600 to-teal-500 text-white rounded-xl cursor-pointer active:scale-95"
                >
                  فتح مركز الرقابة الكامل ←
                </button>
              </>
            )}
          </div>
        </div>

        {totalCentralNotifsCount === 0 ? (
          <div className="p-4 rounded-2xl bg-emerald-950/20 border border-emerald-500/25 text-xs text-emerald-300 font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>ممتاز! لا توجد أي إشعارات متأخرة أو تحويلات معلقة في ({activeBranchName}).</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
            {(notifFilter === 'all' || notifFilter === 'financial') &&
              unresolvedAuditList.slice(0, 4).map((alert) => (
                <div
                  key={alert.id}
                  className="p-3 rounded-2xl bg-slate-950/90 border border-rose-500/30 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-rose-300 block truncate">🚨 {alert.title}</span>
                    <span className="text-[11px] text-slate-400 line-clamp-1">{alert.description}</span>
                  </div>
                  {onResolveAlert && (
                    <button
                      type="button"
                      onClick={() => onResolveAlert(alert.id)}
                      className="px-2.5 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] shrink-0 cursor-pointer"
                    >
                      ✓ تسوية
                    </button>
                  )}
                </div>
              ))}

            {(notifFilter === 'all' || notifFilter === 'financial') &&
              overdueInvoicesList.slice(0, 4).map((inv) => (
                <div
                  key={inv.id}
                  className="p-3 rounded-2xl bg-slate-950/90 border border-amber-500/30 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-amber-300 block truncate">
                      ⏳ فاتورة آجلة مستحقة: {inv.invoiceNumber} ({inv.customerName})
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      المتبقي: {inv.remainingYER.toLocaleString()} ر.ي · الاستحقاق: {inv.dueDate}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('sales')}
                    className="px-2.5 py-1 rounded-xl bg-amber-600/25 hover:bg-amber-600/40 text-amber-200 border border-amber-500/40 font-bold text-[11px] shrink-0 cursor-pointer"
                  >
                    تحصيل
                  </button>
                </div>
              ))}

            {(notifFilter === 'all' || notifFilter === 'insurance') &&
              unconfirmedDepositsList.slice(0, 4).map((dep) => (
                <div
                  key={dep.id}
                  className="p-3 rounded-2xl bg-slate-950/90 border border-purple-500/30 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-purple-300 block truncate">
                      🏦 إيداع بنكي بانتظار المطابقة: {dep.depositorName}
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {dep.amountYER.toLocaleString()} ر.ي · {dep.bankName} ({dep.referenceNumber})
                    </span>
                  </div>
                  {onConfirmDeposit && (
                    <button
                      type="button"
                      onClick={() => onConfirmDeposit(dep.id)}
                      className="px-2.5 py-1 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-[11px] shrink-0 cursor-pointer"
                    >
                      ✓ تأكيد
                    </button>
                  )}
                </div>
              ))}

            {(notifFilter === 'all' || notifFilter === 'workshop') &&
              overdueLabsList.slice(0, 4).map((lab) => (
                <div
                  key={lab.id}
                  className="p-3 rounded-2xl bg-slate-950/90 border border-sky-500/30 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-sky-300 block truncate">
                      🔬 طلب معمل ({lab.orderNumber}): {lab.patientName}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      المعمل: {lab.labName} · التسليم المتوقع: {lab.expectedDeliveryDate}
                    </span>
                  </div>
                  {onOpenLabOrdersModal && (
                    <button
                      type="button"
                      onClick={onOpenLabOrdersModal}
                      className="px-2.5 py-1 rounded-xl bg-sky-600/25 hover:bg-sky-600/40 text-sky-200 border border-sky-500/40 font-bold text-[11px] shrink-0 cursor-pointer"
                    >
                      متابعة
                    </button>
                  )}
                </div>
              ))}

            {(notifFilter === 'all' || notifFilter === 'insurance') &&
              pendingClaimsList.slice(0, 4).map((clm) => (
                <div
                  key={clm.id}
                  className="p-3 rounded-2xl bg-slate-950/90 border border-teal-500/30 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-teal-300 block truncate">
                      🛡️ مطالبة تأمين جديدة: {clm.patientName} ({clm.insuranceCompanyName})
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      صافي المطالبة: {clm.insuranceNetClaimYER.toLocaleString()} ر.ي
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('sales')}
                    className="px-2.5 py-1 rounded-xl bg-teal-600/25 hover:bg-teal-600/40 text-teal-200 border border-teal-500/40 font-bold text-[11px] shrink-0 cursor-pointer"
                  >
                    عرض
                  </button>
                </div>
              ))}
          </div>
        )}
      </div>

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
                  <span className="text-[10px] text-slate-400">
                    {currentUserRole === 'admin' ? 'الأرصدة المجمعة للحسابات المصرفية' : 'الأرصدة متاحة للإدارة فقط'}
                  </span>
                </div>
              </div>
              <div className="text-left font-mono tabular-nums">
                {currentUserRole === 'admin' ? (
                  <>
                    <span className="text-sm font-black text-sky-400">
                      {totalBankBalance.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-slate-500 block">ر.ي</span>
                  </>
                ) : (
                  <span className="text-xs font-bold text-slate-500">🔒 مخفي</span>
                )}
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

      {/* Detailed Financial & Administrative Report per Branch */}
      <div className="bg-slate-900/95 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-3 gap-3">
          <div>
            <h4 className="font-black text-white text-sm sm:text-base flex items-center gap-2">
              <span>📑</span>
              <span>التقرير المالي والإداري المفصل لكل فرع على حدة</span>
            </h4>
            <p className="text-[11px] text-slate-400 mt-0.5">
              بيان متكامل بالأداء المالي، التوريدات البنكية، رصيد الصندوق، الطاقم الإداري، وحجم الورشة لكل فرع
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setReportBranchScope('selected')}
                className={`px-2.5 py-1 rounded-lg cursor-pointer transition ${
                  reportBranchScope === 'selected' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                الفرع المختار
              </button>
              <button
                type="button"
                onClick={() => setReportBranchScope('all')}
                className={`px-2.5 py-1 rounded-lg cursor-pointer transition ${
                  reportBranchScope === 'all' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                مقارنة جميع الفروع ({branches.length})
              </button>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
            >
              🖨️ طباعة
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {perBranchReports.map((rep) => (
            <div
              key={rep.branch.id}
              className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 hover:border-sky-500/40 transition space-y-3"
            >
              {/* Administrative Header */}
              <div className="flex items-start justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                <div>
                  <h5 className="font-black text-white text-sm flex items-center gap-1.5">
                    <span>🏢</span>
                    <span>{rep.branch.name}</span>
                    {rep.branch.isMain && <Badge variant="sky">رئيسي</Badge>}
                  </h5>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    👔 المدير: <span className="text-amber-300 font-bold">{rep.managerName}</span> · الكادر: <span className="font-mono text-white">{rep.staffCount} موظفين</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const csv = generateCombinedFinancialCSV(
                      rep.bInvoices,
                      rep.bExpenses,
                      rep.branch.name,
                      'كافة الفترات',
                      center?.name || 'المبرزي للبصريات والسمعيات'
                    );
                    downloadCSV(`تقرير_فرع_${rep.branch.code}_${todayStr}.csv`, csv);
                    onShowToast?.(`تم تصدير التقرير المالي لفرع (${rep.branch.name}) بنجاح`, 'success');
                  }}
                  className="px-2.5 py-1 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold cursor-pointer shrink-0"
                >
                  📥 تصدير CSV
                </button>
              </div>

              {/* Financial KPIs Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">عمل اليوم</span>
                  <span className="font-mono font-black text-sky-400">{rep.todayTotalYER.toLocaleString()} ر.ي</span>
                  <span className="text-[10px] text-slate-500 block font-mono">{rep.todayCount} فواتير</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">المبالغ المستلمة</span>
                  <span className="font-mono font-black text-emerald-400">{rep.totalReceivedYER.toLocaleString()} ر.ي</span>
                  <span className="text-[10px] text-slate-500 block font-mono">من {rep.totalInvoicesCount} فواتير</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">إجمالي المصروفات</span>
                  <span className="font-mono font-black text-rose-400">{rep.totalExpensesBranchYER.toLocaleString()} ر.ي</span>
                  <span className="text-[10px] text-slate-500 block font-mono">صافي: {rep.netCashFlowYER.toLocaleString()}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">المورّد للحسابات البنكية</span>
                  <span className="font-mono font-black text-purple-300">{rep.transferredToBankYER.toLocaleString()} ر.ي</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">رصيد الصندوق النقدي</span>
                  <span className="font-mono font-black text-teal-300">{rep.cashTillBalanceYER.toLocaleString()} ر.ي</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">ذمم آجلة وسلف نشطة</span>
                  <span className="font-mono font-black text-amber-300">{rep.totalRemainingYER.toLocaleString()} ر.ي</span>
                  <span className="text-[10px] text-slate-500 block font-mono">سلف: {rep.activeAdvancesYER.toLocaleString()}</span>
                </div>
              </div>

              {/* Administrative Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 pt-1 border-t border-slate-800/70">
                <span>🔧 ورشة قيد التجهيز: <strong className="text-white font-mono">{rep.workshopCount}</strong></span>
                <span>🛡️ فئات التأمين بالفرع: <strong className="text-teal-300 font-mono">{rep.insuranceGroupsCount}</strong></span>
                <span className="font-mono text-slate-500">{rep.branch.phone}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Master Data & Dropdowns Manager Hub (Strictly Routed to Centralized Settings) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-3 gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">إدارة القوائم المنسدلة والعناصر الأساسية للنظام</h4>
              <p className="text-[11px] text-slate-400">
                تدار كافة الفروع والصناديق ومجموعات العملاء والتأمين حصرياً من لوحة (الإعدادات) لضمان وحدة البيانات
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigateTab('settings')}
            className="py-1.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer self-start sm:self-auto shadow-md active:scale-95"
          >
            <span>⚙️ فتح الإعدادات المركزية للقوائم</span>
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
                onClick={() => onNavigateTab('settings')}
                className="text-[11px] text-sky-400 hover:text-sky-300 font-semibold cursor-pointer"
              >
                ⚙️ إدارة من الإعدادات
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
                <span>مجموعات العملاء والتأمين حسب الفرع ({customerGroups.length})</span>
              </span>
              <button
                onClick={() => onNavigateTab('settings')}
                className="text-[11px] text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer"
              >
                ⚙️ إدارة من الإعدادات
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {customerGroups.map((g) => (
                <span
                  key={g.id}
                  className="px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-[11px] font-medium flex items-center gap-1.5"
                >
                  {g.isInsuranceGroup && <span>🛡️</span>}
                  <span>{g.name}</span>
                  <span className="text-[10px] text-emerald-400 font-mono font-bold">({g.discountPercentage || 0}%)</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Operations Log (Price Changes & Invoice Deletions with User Filter) */}
      <div className="bg-slate-900/95 border border-sky-500/30 rounded-3xl p-4 sm:p-5 space-y-4 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-start gap-2.5">
            <span className="w-10 h-10 rounded-2xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-lg shrink-0">
              🛡️
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="font-black text-white text-sm sm:text-base">
                  سجل العمليات الأخيرة والشفافية الرقابية
                </h4>
                <span className="px-2 py-0.5 rounded-full bg-sky-600/25 border border-sky-500/40 text-sky-300 font-mono text-[10px] font-bold">
                  {filteredActivityLogs.length} عملية
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                متابعة تعديلات الأسعار، حذف الفواتير، والعمليات الحساسة مع إمكانية الفلترة حسب المستخدم المنفّذ
              </p>
            </div>
          </div>

          {/* User Filter Dropdown */}
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="audit-user-filter" className="text-[11px] font-bold text-slate-300 whitespace-nowrap">
              👤 المستخدم:
            </label>
            <select
              id="audit-user-filter"
              value={auditUserFilter}
              onChange={(e) => setAuditUserFilter(e.target.value)}
              className="min-h-[40px] bg-slate-950 border border-slate-700 focus:border-sky-500 rounded-xl px-3 py-1.5 text-xs font-bold text-white cursor-pointer outline-none max-w-full sm:max-w-[260px]"
            >
              <option value="all">جميع المستخدمين</option>
              {auditUserOptions.map((u) => (
                <option key={u.name} value={u.name}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Category Filter Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
            {[
              { id: 'all', label: `📋 الكل (${activityLogs.length})` },
              { id: 'price_change', label: `💲 تغيير الأسعار (${priceChangesCount})` },
              { id: 'invoice_delete', label: `🗑️ حذف الفواتير (${invoiceDeletesCount})` },
              {
                id: 'other',
                label: `🛡️ عمليات أخرى (${Math.max(0, activityLogs.length - priceChangesCount - invoiceDeletesCount)})`
              }
            ].map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() =>
                  setAuditCategoryFilter(btn.id as 'all' | 'price_change' | 'invoice_delete' | 'other')
                }
                className={`min-h-[36px] px-3 py-1.5 rounded-xl border transition cursor-pointer active:scale-95 ${
                  auditCategoryFilter === btn.id
                    ? 'bg-sky-600 text-white border-sky-400 shadow'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          {auditUserFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setAuditUserFilter('all')}
              className="text-[11px] font-bold text-amber-300 hover:text-amber-200 underline cursor-pointer"
            >
              إلغاء فلتر المستخدم ✖️
            </button>
          )}
        </div>

        {/* Activity Feed */}
        {visibleActivityLogs.length === 0 ? (
          <div className="p-6 rounded-2xl bg-slate-950/80 border border-slate-800 text-center text-xs text-slate-400">
            🔍 لا توجد عمليات مسجلة مطابقة للفلتر المختار حالياً.
          </div>
        ) : (
          <div className="space-y-2">
            {visibleActivityLogs.map((log) => {
              const iconEmoji =
                log.actionCategory === 'invoice_delete' || log.categoryGroup === 'invoice_delete'
                  ? '🗑️'
                  : log.actionCategory === 'exchange_rate'
                  ? '💱'
                  : log.categoryGroup === 'price_change'
                  ? '💲'
                  : log.actionCategory === 'invoice_edit'
                  ? '✏️'
                  : log.actionCategory === 'expense_delete'
                  ? '🧾'
                  : '🛡️';

              const borderClass =
                log.severity === 'critical' || log.categoryGroup === 'invoice_delete'
                  ? 'border-rose-500/35 bg-rose-950/15'
                  : log.categoryGroup === 'price_change' || log.severity === 'warning'
                  ? 'border-amber-500/35 bg-amber-950/10'
                  : 'border-slate-800 bg-slate-950/85';

              const displayTime = log.timestamp
                ? new Date(log.timestamp).toLocaleString('ar-YE', {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit'
                  })
                : log.date;

              return (
                <div
                  key={log.id}
                  className={`p-3 rounded-2xl border ${borderClass} flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-base shrink-0">
                      {iconEmoji}
                    </span>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-black text-white">{log.title}</span>
                        <Badge
                          variant={
                            log.severity === 'critical'
                              ? 'rose'
                              : log.severity === 'warning'
                              ? 'amber'
                              : 'sky'
                          }
                        >
                          {log.categoryGroup === 'invoice_delete'
                            ? 'حذف فاتورة'
                            : log.categoryGroup === 'price_change'
                            ? 'تغيير سعر'
                            : 'عملية رقابية'}
                        </Badge>
                      </div>

                      <p className="text-[11px] text-slate-300 leading-relaxed">{log.description}</p>

                      {(log.previousValue || log.newValue) && (
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono pt-0.5">
                          {log.previousValue && (
                            <span className="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-800 text-rose-300">
                              السابق: {log.previousValue}
                            </span>
                          )}
                          {log.newValue && (
                            <span className="px-2 py-0.5 rounded-lg bg-slate-900 border border-emerald-500/30 text-emerald-300">
                              الجديد: {log.newValue}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-start sm:items-end justify-between gap-1 shrink-0 text-[10px] text-slate-400 border-t sm:border-t-0 border-slate-800/70 pt-2 sm:pt-0">
                    <span className="font-bold text-sky-300 flex items-center gap-1">
                      <span>👤</span>
                      <span>{log.resolvedActor}</span>
                      {log.actorRole && (
                        <span className="text-slate-400 font-normal">({log.resolvedRoleLabel})</span>
                      )}
                    </span>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-slate-400">
                      {log.branchName && <span>🏢 {log.branchName.split('-')[0]}</span>}
                      <span>🕒 {displayTime}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer Expand / Full Audit Modal Trigger */}
        {(filteredActivityLogs.length > 8 || onOpenAuditModal) && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/80 text-xs">
            {filteredActivityLogs.length > 8 ? (
              <button
                type="button"
                onClick={() => setShowAllAuditLogs(!showAllAuditLogs)}
                className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-sky-300 font-bold cursor-pointer"
              >
                {showAllAuditLogs
                  ? 'عرض أحدث 8 عمليات فقط 🔼'
                  : `عرض جميع العمليات (${filteredActivityLogs.length}) 🔽`}
              </button>
            ) : (
              <span />
            )}
            {onOpenAuditModal && (
              <button
                type="button"
                onClick={() => onOpenAuditModal('all')}
                className="px-3 py-1.5 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/35 text-sky-200 font-bold cursor-pointer"
              >
                فتح سجل الرقابة الكامل ←
              </button>
            )}
          </div>
        )}
      </div>

      {/* Staff Performance Enhancement Summary Card */}
      {staff.length > 0 && (
        <div className="bg-slate-900/90 border border-indigo-500/30 rounded-3xl p-4 sm:p-5 space-y-3 shadow-lg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h4 className="font-black text-white text-sm sm:text-base flex items-center gap-2">
                <span>🏆</span>
                <span>لوحة أداء الموظفين وتحسين الأداء</span>
              </h4>
              <p className="text-[11px] text-slate-400">
                متابعة المبيعات والالتزام والسلف لكل موظف مع توصيات تطوير فورية ({selectedBranchId === 'all' ? 'جميع الفروع' : activeBranchName})
              </p>
            </div>
            <button
              type="button"
              onClick={() => (onOpenStaffPerformance ? onOpenStaffPerformance() : onNavigateTab('staff'))}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer active:scale-95 shrink-0"
            >
              فتح لوحة تحسين الأداء ←
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            {staff
              .filter((s) => selectedBranchId === 'all' || s.branchId === selectedBranchId)
              .slice(0, 3)
              .map((s) => {
                const branchInvs = invoices.filter((inv) => inv.branchId === s.branchId);
                const branchTotal = branchInvs.reduce((sum, inv) => sum + (inv.totalYER || 0), 0);
                const pct = s.commissionPercentage ?? (s.commissionType === 'percentage' ? s.commissionValue : 5) ?? 0;
                const estCommission = Math.round((branchTotal * pct) / 100);
                const advanceRatio =
                  s.maxAdvanceLimitYER > 0 ? Math.round((s.currentAdvanceBalanceYER / s.maxAdvanceLimitYER) * 100) : 0;

                return (
                  <div
                    key={s.id}
                    className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-white truncate">{s.name}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-mono">
                        عمولة {pct}%
                      </span>
                    </div>
                    <p className="text-[10.5px] text-slate-400 truncate">{s.branchName}</p>
                    <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-800/70 font-mono">
                      <span className="text-emerald-400 font-bold">{estCommission.toLocaleString()} ر.ي</span>
                      <span className={advanceRatio >= 80 ? 'text-rose-400 font-bold' : 'text-slate-400'}>
                        سلف: {advanceRatio}%
                      </span>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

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

      {/* Lightbox Modal: View Attached Branch Order Invoice Photo (Sticky ← رجوع & ×) */}
      {viewingOrderImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex flex-col"
          onClick={() => setViewingOrderImage(null)}
        >
          <div
            className="sticky top-0 z-10 bg-slate-900/95 border-b border-slate-800 px-4 py-3 flex items-center justify-between gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setViewingOrderImage(null)}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold text-xs cursor-pointer"
            >
              ← رجوع
            </button>
            <h4 className="text-xs sm:text-sm font-bold text-white truncate">{viewingOrderImage.title}</h4>
            <button
              type="button"
              onClick={() => setViewingOrderImage(null)}
              className="min-h-[40px] min-w-[40px] rounded-xl bg-rose-600/20 hover:bg-rose-600/40 text-rose-300 font-black text-base cursor-pointer"
              aria-label="إغلاق"
            >
              ×
            </button>
          </div>
          <div
            className="flex-1 overflow-auto p-4 flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={viewingOrderImage.url}
              alt={viewingOrderImage.title}
              className="max-w-full max-h-[82vh] rounded-2xl border border-slate-700 shadow-2xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
};
