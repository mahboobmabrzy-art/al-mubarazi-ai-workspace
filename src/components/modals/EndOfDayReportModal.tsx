import React, { useState, useMemo, useEffect } from 'react';
import { NumericInput } from '../ui/NumericInput';
import { DocumentCaptureField } from '../ui/DocumentCaptureField';
import {
  InvoiceRecord,
  ReceiptVoucher,
  ExpenseItem,
  SupplyInvoice,
  StaffAdvanceRecord,
  CashTillItem,
  BranchItem,
  BankAccountItem,
  BankDepositConfirmation,
  AuthUserSession,
  EndOfDayReport,
  SalesReturnRecord,
  DocumentArchiveRecord,
  CurrencyConfig,
  CurrencyCode,
  StaffMember,
  CenterInfo
} from '../../types';
import { storageService } from '../../services/storageService';
import { normalizeRole } from '../../services/securityService';
import { exportShiftClosureToGoogleSheets } from '../../services/googleSheetsService';
import { syncRelationalDoc } from '../../services/firestoreSyncService';
import {
  getTodayIsoDate,
  getRecordIsoDate,
  isRecordInActiveShift,
  ShiftTimestampedRecord
} from '../../utils/shiftFilter';
import { resolveEffectiveBranchId } from '../../utils/branchIsolation';

interface EndOfDayReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSession: AuthUserSession;
  invoices: InvoiceRecord[];
  receipts: ReceiptVoucher[];
  expenses: ExpenseItem[];
  supplyInvoices: SupplyInvoice[];
  salesReturns?: SalesReturnRecord[];
  advances?: StaffAdvanceRecord[];
  cashTills?: CashTillItem[];
  bankAccounts?: BankAccountItem[];
  branches: BranchItem[];
  staff?: StaffMember[];
  currencies?: CurrencyConfig[];
  shiftCutoffAt?: string | null;
  onShiftClosed?: (closedAtIso: string) => void;
  onAddBankDeposit?: (dep: BankDepositConfirmation) => void;
  onArchiveDocument?: (doc: Omit<DocumentArchiveRecord, 'id' | 'createdAtIso'>) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  center?: CenterInfo;
}

export const EndOfDayReportModal: React.FC<EndOfDayReportModalProps> = ({
  isOpen,
  onClose,
  currentSession,
  invoices,
  receipts,
  expenses,
  supplyInvoices,
  salesReturns = [],
  advances = [],
  cashTills = [],
  bankAccounts = [],
  branches,
  staff = [],
  currencies,
  shiftCutoffAt = null,
  onShiftClosed,
  onAddBankDeposit,
  onArchiveDocument,
  onShowToast,
  center
}) => {
  const todayStr = getTodayIsoDate();
  const [reportDate, setReportDate] = useState<string>(todayStr);

  // Cash drawer opening balance and actual physical count
  const [openingBalanceYER, setOpeningBalanceYER] = useState<number>(50000);
  const [actualCountedCashYER, setActualCountedCashYER] = useState<number>(0);
  const [cashierNotes, setCashierNotes] = useState<string>('');
  const activeBankAccounts = useMemo(
    () => bankAccounts.filter((b) => b.active !== false),
    [bankAccounts]
  );

  const [depositChannelType, setDepositChannelType] = useState<'bank_transfer' | 'cash_handover'>(
    activeBankAccounts.length > 0 ? 'bank_transfer' : 'cash_handover'
  );
  const [depositBankAccountId, setDepositBankAccountId] = useState<string>(activeBankAccounts[0]?.id || '');
  const [depositReferenceNumber, setDepositReferenceNumber] = useState<string>('');
  const [depositorName, setDepositorName] = useState<string>(currentSession.name || '');
  const [branchManagerName, setBranchManagerName] = useState<string>(currentSession.name || '');
  const [depositCurrency, setDepositCurrency] = useState<CurrencyCode>('YER');
  const [depositAmount, setDepositAmount] = useState<number>(0);
  const [isDepositAmountManual, setIsDepositAmountManual] = useState<boolean>(false);
  const [remittanceDate, setRemittanceDate] = useState<string>(todayStr);
  const [depositAttachmentUrl, setDepositAttachmentUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [savedReport, setSavedReport] = useState<EndOfDayReport | null>(null);
  const [closureMeta, setClosureMeta] = useState<{
    totalExported: number;
    invoices: number;
    receipts: number;
    expenses: number;
    advances: number;
    supplyInvoices: number;
    salesReturns: number;
    syncedToApi: boolean;
  } | null>(null);

  // Restrict to cashier's concrete branch if role is 'sales'
  const isBranchRestricted = normalizeRole(currentSession.role) !== 'admin';
  const effectiveRestrictedBranchId = resolveEffectiveBranchId(
    isBranchRestricted,
    currentSession.branchId,
    currentSession.branchId,
    branches,
    undefined,
    currentSession.role
  );
  const defaultBranchId = isBranchRestricted ? effectiveRestrictedBranchId : 'all';
  const [selectedBranchId, setSelectedBranchId] = useState<string>(defaultBranchId);

  const defaultBranchManagerName = useMemo(() => {
    if (selectedBranchId === 'all') return currentSession.name || 'الإدارة العامة';
    const branchObj = branches.find((item) => item.id === selectedBranchId);
    if (branchObj?.managerName) return branchObj.managerName;
    const mgrStaff = staff.find(
      (s) =>
        s.active !== false &&
        s.branchId === selectedBranchId &&
        normalizeRole(s.role) === 'branch_manager'
    );
    return mgrStaff?.name || currentSession.name || '';
  }, [selectedBranchId, branches, staff, currentSession.name]);

  useEffect(() => {
    if (!isOpen) return;
    setSavedReport(null);
    setClosureMeta(null);
    setDepositReferenceNumber('');
    setDepositorName(currentSession.name || '');
    setBranchManagerName(defaultBranchManagerName);
    setDepositCurrency('YER');
    setIsDepositAmountManual(false);
    setRemittanceDate(todayStr);
    setDepositAttachmentUrl(null);
    if (activeBankAccounts.length > 0) {
      if (!activeBankAccounts.some((b) => b.id === depositBankAccountId)) {
        setDepositBankAccountId(activeBankAccounts[0].id);
      }
    } else if (depositBankAccountId) {
      setDepositBankAccountId('');
      setDepositChannelType('cash_handover');
    }
    if (isBranchRestricted) {
      setReportDate(todayStr);
      setSelectedBranchId(effectiveRestrictedBranchId);
    }
  }, [isOpen, isBranchRestricted, effectiveRestrictedBranchId, currentSession.name, activeBankAccounts, depositBankAccountId, todayStr]);

  useEffect(() => {
    if (isOpen) {
      setBranchManagerName(defaultBranchManagerName);
    }
  }, [isOpen, defaultBranchManagerName]);

  const matchShiftOrDate = (rec: ShiftTimestampedRecord, fallbackDate?: string): boolean => {
    if (reportDate === todayStr && (shiftCutoffAt || isBranchRestricted)) {
      return isRecordInActiveShift(rec, shiftCutoffAt, todayStr);
    }
    const recDate = getRecordIsoDate(rec) || (fallbackDate || '').slice(0, 10);
    return !reportDate || recDate === reportDate;
  };

  // Filter entities by active shift / date and branch
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const matchDate = matchShiftOrDate(inv, inv.createdAt);
      const matchBranch = selectedBranchId === 'all' || inv.branchId === selectedBranchId;
      return matchDate && matchBranch;
    });
  }, [invoices, reportDate, todayStr, shiftCutoffAt, isBranchRestricted, selectedBranchId]);

  const filteredReceipts = useMemo(() => {
    const activeBranchName = branches.find((b) => b.id === selectedBranchId)?.name;
    return receipts.filter((rec) => {
      const matchDate = matchShiftOrDate(rec, rec.date);
      const matchBranch =
        selectedBranchId === 'all' ||
        (rec as any).branchId === selectedBranchId ||
        (activeBranchName ? rec.branchName === activeBranchName : false);
      return matchDate && matchBranch;
    });
  }, [receipts, reportDate, todayStr, shiftCutoffAt, isBranchRestricted, selectedBranchId, branches]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((exp) => {
      const matchDate = matchShiftOrDate(exp, exp.date);
      const matchBranch = selectedBranchId === 'all' || exp.branchId === selectedBranchId;
      return matchDate && matchBranch;
    });
  }, [expenses, reportDate, todayStr, shiftCutoffAt, isBranchRestricted, selectedBranchId]);

  const filteredAdvances = useMemo(() => {
    return advances.filter((adv) => {
      const matchDate = matchShiftOrDate(adv, adv.date);
      if (!matchDate) return false;
      if (selectedBranchId === 'all' || cashTills.length === 0) return true;
      const till = cashTills.find((t) => t.id === adv.paidFromCashTillId);
      return Boolean(till && till.branchId === selectedBranchId);
    });
  }, [advances, reportDate, todayStr, shiftCutoffAt, isBranchRestricted, selectedBranchId, cashTills]);

  const filteredSupplies = useMemo(() => {
    const activeBranchName = branches.find((b) => b.id === selectedBranchId)?.name;
    return supplyInvoices.filter((sup) => {
      const matchDate = matchShiftOrDate(sup, sup.date);
      const matchBranch =
        selectedBranchId === 'all' ||
        sup.branchId === selectedBranchId ||
        (activeBranchName ? sup.branchName === activeBranchName : false);
      return matchDate && matchBranch;
    });
  }, [supplyInvoices, reportDate, todayStr, shiftCutoffAt, isBranchRestricted, selectedBranchId, branches]);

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

  const advancesPaidYER = useMemo(() => {
    return filteredAdvances.reduce((sum, a) => sum + (a.amountYER || 0), 0);
  }, [filteredAdvances]);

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

  const filteredSalesReturns = useMemo(() => {
    return salesReturns.filter((ret) => {
      if (!matchShiftOrDate(ret, ret.createdAt)) return false;
      return selectedBranchId === 'all' || ret.branchId === selectedBranchId;
    });
  }, [salesReturns, reportDate, selectedBranchId, shiftCutoffAt, isBranchRestricted]);

  const salesReturnsYER = useMemo(() => {
    return filteredSalesReturns.reduce((sum, r) => sum + (r.returnAmountYER || 0), 0);
  }, [filteredSalesReturns]);

  const salesReturnsCashYER = useMemo(() => {
    return filteredSalesReturns
      .filter((r) => r.refundChannelType === 'صندوق_نقدي')
      .reduce((sum, r) => sum + (r.returnAmountYER || 0), 0);
  }, [filteredSalesReturns]);

  // Net Cash Inflow/Outflow for the Drawer today (YER & Multi-Currency Equivalents SAR / USD)
  // Inflows: Cash from invoices + Receipts collected
  // Outflows: Operational expenses + Staff personal advances + Cash sales returns
  const netCashFlowYER =
    (cashSalesYER + receiptsCollectedYER) - expensesPaidYER - advancesPaidYER - salesReturnsCashYER;

  const activeCurrencies = currencies && currencies.length > 0 ? currencies : storageService.getCurrencySettings();
  const sarRate = activeCurrencies.find((c) => c.code === 'SAR')?.rateToYER || 140;
  const usdRate = activeCurrencies.find((c) => c.code === 'USD')?.rateToYER || 535;
  const netCashFlowSAR = sarRate > 0 ? Number((netCashFlowYER / sarRate).toFixed(2)) : 0;
  const netCashFlowUSD = usdRate > 0 ? Number((netCashFlowYER / usdRate).toFixed(2)) : 0;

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

  const baseRemitCashYER = actualCountedCashYER > 0 ? actualCountedCashYER : expectedDrawerCashYER;

  useEffect(() => {
    if (!isOpen || isDepositAmountManual) return;
    if (depositCurrency === 'SAR') {
      setDepositAmount(sarRate > 0 ? Number((baseRemitCashYER / sarRate).toFixed(2)) : baseRemitCashYER);
    } else if (depositCurrency === 'USD') {
      setDepositAmount(usdRate > 0 ? Number((baseRemitCashYER / usdRate).toFixed(2)) : baseRemitCashYER);
    } else {
      setDepositAmount(Math.round(baseRemitCashYER));
    }
  }, [isOpen, isDepositAmountManual, depositCurrency, baseRemitCashYER, sarRate, usdRate]);

  if (!isOpen) return null;

  // Handle Save, Custody Clearance Deposit, Batch Export to Google Sheets, and Shift Reset
  const handleSaveAndSync = async () => {
    if (!depositReferenceNumber.trim()) {
      onShowToast('يرجى إدخال رقم المرجع لإيداع صافي النقدية وإخلاء العهدة', 'error');
      return;
    }
    if (!depositorName.trim()) {
      onShowToast('يرجى إدخال اسم المودع لإتمام إخلاء العهدة', 'error');
      return;
    }
    if (!branchManagerName.trim()) {
      onShowToast('يرجى التأكد من إدخال اسم مدير الفرع في بيانات التوريد', 'error');
      return;
    }

    setIsSubmitting(true);
    const closedAtIso = new Date().toISOString();
    const effectiveRemittanceDate = isBranchRestricted ? todayStr : remittanceDate || reportDate || todayStr;
    const reportNum = `EOD-${effectiveRemittanceDate.replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`;
    const effectiveActualCash = actualCountedCashYER > 0 ? actualCountedCashYER : expectedDrawerCashYER;
    const selectedBank = activeBankAccounts.find((b) => b.id === depositBankAccountId) || activeBankAccounts[0];
    const resolvedDepositBankName =
      depositChannelType === 'cash_handover'
        ? 'صندوق الإدارة العامة (تسليم نقدي مباشر)'
        : selectedBank?.bankName || 'حساب الإدارة البنكي';
    const resolvedChannelName =
      depositChannelType === 'cash_handover'
        ? 'صندوق الإدارة العامة (تسليم نقدي مباشر)'
        : selectedBank
        ? isBranchRestricted
          ? selectedBank.bankName
          : `${selectedBank.bankName} (${selectedBank.accountNumber})`
        : 'حساب الإدارة البنكي';

    const effectiveDepositAmount =
      depositAmount > 0
        ? depositAmount
        : depositCurrency === 'SAR' && sarRate > 0
        ? Number((effectiveActualCash / sarRate).toFixed(2))
        : depositCurrency === 'USD' && usdRate > 0
        ? Number((effectiveActualCash / usdRate).toFixed(2))
        : effectiveActualCash;
    const depositedAmountYER =
      depositCurrency === 'SAR'
        ? Math.round(effectiveDepositAmount * sarRate)
        : depositCurrency === 'USD'
        ? Math.round(effectiveDepositAmount * usdRate)
        : Math.round(effectiveDepositAmount);

    const report: EndOfDayReport = {
      id: `eod-${Date.now()}`,
      reportNumber: reportNum,
      date: effectiveRemittanceDate,
      remittanceDate: effectiveRemittanceDate,
      branchId: selectedBranchId,
      branchName: branchNameDisplay,
      branchManagerName: branchManagerName.trim(),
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
      advancesPaidYER,
      advancesCount: filteredAdvances.length,
      salesReturnsYER,
      salesReturnsCashYER,
      salesReturnsCount: filteredSalesReturns.length,
      netCashFlowYER,
      netCashFlowSAR,
      netCashFlowUSD,
      sarExchangeRate: sarRate,
      usdExchangeRate: usdRate,
      supplyPurchasesYER,
      supplyPaidYER,
      supplyRemainingDueYER,
      openingBalanceYER,
      expectedDrawerCashYER,
      actualCountedCashYER: effectiveActualCash,
      cashVarianceYER: effectiveActualCash - expectedDrawerCashYER,
      varianceStatus:
        effectiveActualCash === expectedDrawerCashYER
          ? 'مطابق تماماً'
          : effectiveActualCash < expectedDrawerCashYER
          ? 'عجز نقدي'
          : 'فائض نقدي',
      depositChannelType: depositChannelType === 'bank_transfer' ? 'bank' : 'cash_handover',
      depositBankAccountId: depositChannelType === 'bank_transfer' ? selectedBank?.id : undefined,
      depositBankName: resolvedDepositBankName,
      depositChannelName: resolvedChannelName,
      depositReferenceNumber: depositReferenceNumber.trim(),
      depositorName: depositorName.trim(),
      depositCurrency,
      depositedAmountInCurrency: effectiveDepositAmount,
      depositedAmountYER,
      custodyCleared: true,
      custodyClearedAt: closedAtIso,
      notes: cashierNotes.trim() || undefined,
      syncedToGoogleSheets: false,
      closedAtIso,
      createdAt: new Date().toLocaleString('ar-YE')
    };

    // Record Bank Deposit / Cash Custody Clearance Confirmation for Finance Audit (Unified 7-field schema)
    const custodyDeposit: BankDepositConfirmation = {
      id: `dep-eod-${Date.now()}`,
      date: effectiveRemittanceDate,
      remittanceDate: effectiveRemittanceDate,
      bankAccountId: depositChannelType === 'bank_transfer' ? (selectedBank?.id || 'bank-main') : 'admin-treasury',
      bankName: resolvedDepositBankName,
      branchId: selectedBranchId,
      branchName: branchNameDisplay,
      branchManagerName: branchManagerName.trim(),
      referenceNumber: depositReferenceNumber.trim(),
      amountInCurrency: effectiveDepositAmount,
      currency: depositCurrency,
      amountYER: depositedAmountYER,
      depositorName: depositorName.trim(),
      status: 'بانتظار التأكيد',
      notes: `توريد نهاية الدوام (${reportNum}) | الفرع: ${branchNameDisplay} | مدير الفرع: ${branchManagerName.trim()} | المرجع: ${depositReferenceNumber.trim()} | المبلغ: ${effectiveDepositAmount.toLocaleString()} ${depositCurrency} | التاريخ: ${effectiveRemittanceDate}`,
      attachmentImageUrl: depositAttachmentUrl || undefined
    };
    onAddBankDeposit?.(custodyDeposit);

    if (depositAttachmentUrl && onArchiveDocument) {
      onArchiveDocument({
        docType: 'سند إيداع بنكي',
        title: `سند إخلاء عهدة نهاية الدوام (${reportNum})`,
        referenceNumber: depositReferenceNumber.trim(),
        branchId: selectedBranchId,
        branchName: branchNameDisplay,
        partyName: `${branchManagerName.trim()} / ${depositorName.trim()}`,
        amountYER: depositedAmountYER,
        date: effectiveRemittanceDate,
        imageDataUrl: depositAttachmentUrl,
        notes: `${resolvedDepositBankName} | ${effectiveDepositAmount.toLocaleString()} ${depositCurrency}`,
        recordedBy: currentSession.name
      });
    }

    // Save locally and to Cloud Firestore before batch Google Sheets push
    storageService.addEndOfDayReport(report);
    syncRelationalDoc('eodReports', report).catch(() => {});

    let closureRes = {
      syncedToApi: false,
      exportedCounts: {
        invoices: filteredInvoices.length,
        receipts: filteredReceipts.length,
        expenses: filteredExpenses.length,
        advances: filteredAdvances.length,
        supplyInvoices: filteredSupplies.length,
        salesReturns: filteredSalesReturns.length,
        total:
          filteredInvoices.length +
          filteredReceipts.length +
          filteredExpenses.length +
          filteredAdvances.length +
          filteredSupplies.length +
          filteredSalesReturns.length
      },
      queuedCount: 0,
      message: 'تم إغلاق الدوام وحفظ التقرير بنجاح'
    };

    try {
      closureRes = await exportShiftClosureToGoogleSheets({
        invoices: filteredInvoices,
        receipts: filteredReceipts,
        expenses: filteredExpenses,
        advances: filteredAdvances,
        supplyInvoices: filteredSupplies,
        salesReturns: filteredSalesReturns,
        eodReport: report
      });
      report.syncedToGoogleSheets = closureRes.syncedToApi;
      if (closureRes.syncedToApi) {
        report.syncedAt = new Date().toISOString();
      }
      storageService.addEndOfDayReport(report);
      syncRelationalDoc('eodReports', report).catch(() => {});
    } catch {
      closureRes.syncedToApi = false;
    }

    // Automatically reset active shift window for next shift/day
    storageService.saveShiftCutoffAt(closedAtIso);
    onShiftClosed?.(closedAtIso);

    setClosureMeta({
      totalExported: closureRes.exportedCounts.total,
      invoices: closureRes.exportedCounts.invoices,
      receipts: closureRes.exportedCounts.receipts,
      expenses: closureRes.exportedCounts.expenses,
      advances: closureRes.exportedCounts.advances,
      supplyInvoices: closureRes.exportedCounts.supplyInvoices,
      salesReturns: closureRes.exportedCounts.salesReturns || 0,
      syncedToApi: closureRes.syncedToApi
    });
    setSavedReport(report);
    setIsSubmitting(false);
    onShowToast(closureRes.message, closureRes.syncedToApi ? 'success' : 'info');
  };

  // WhatsApp Share Handler
  const handleShareWhatsApp = () => {
    const liveCenter = center || storageService.getCenterInfo();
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
💰 *المقبوضات والمصروفات والمردودات والسلف:*
• سندات القبض المحصلة: ${receiptsCollectedYER.toLocaleString()} ر.ي (${filteredReceipts.length} سند)
• المصروفات التشغيلية: ${expensesPaidYER.toLocaleString()} ر.ي (${filteredExpenses.length} بند)
• مردودات المبيعات: ${salesReturnsYER.toLocaleString()} ر.ي (نقدي: ${salesReturnsCashYER.toLocaleString()} ر.ي | ${filteredSalesReturns.length} فاتورة مردود)
• السلف الشخصية للموظفين: ${advancesPaidYER.toLocaleString()} ر.ي (${filteredAdvances.length} سلفة)
• صافي النقدية (ر.ي): ${netCashFlowYER.toLocaleString()} ر.ي
• المعادل متعدد العملات: ${netCashFlowSAR.toLocaleString()} ر.س | ${netCashFlowUSD.toLocaleString()} $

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

━━━━━━━━━━━━━━━━━
🔐 *بيانات توريد النقدية نهاية الدوام:*
• اسم الفرع: ${savedReport?.branchName || branchNameDisplay}
• مدير الفرع: ${savedReport?.branchManagerName || branchManagerName}
• اسم البنك/المصرف: ${savedReport?.depositBankName || (depositChannelType === 'cash_handover' ? 'صندوق الإدارة العامة (تسليم نقدي مباشر)' : (bankAccounts.find((b) => b.id === depositBankAccountId)?.bankName || 'حساب الإدارة البنكي'))}
• رقم المرجع: ${depositReferenceNumber || savedReport?.depositReferenceNumber || '—'}
• المبلغ: ${(savedReport?.depositedAmountInCurrency ?? depositAmount).toLocaleString()}
• العملة: ${savedReport?.depositCurrency || depositCurrency}
• التاريخ: ${savedReport?.remittanceDate || remittanceDate || reportDate}
• اسم المودع: ${depositorName || savedReport?.depositorName || currentSession.name}
${cashierNotes ? `\n📝 ملاحظات الكاشير: ${cashierNotes}` : ''}

_تم الاعتماد والترحيل وإخلاء العهدة بنجاح_`;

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
      style={{ touchAction: 'auto' }}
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

          <div className="flex items-center gap-2 min-w-0">
            <span className="text-base shrink-0">🌙</span>
            <div className="min-w-0 text-center">
              <h3 className="text-sm font-black text-white truncate">إغلاق وترحيل نهاية الدوام اليومي</h3>
              {center?.name && (
                <p className="text-[10px] text-sky-300 font-bold truncate">
                  {center.shortName || center.name} {center.phone ? `• ${center.phone}` : ''}
                </p>
              )}
            </div>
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
          className="flex-1 overflow-auto p-4 space-y-4 text-xs"
          style={{ touchAction: 'auto', WebkitOverflowScrolling: 'touch' }}
        >
          {/* Header Controls: Date & Branch Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 bg-slate-950/70 rounded-2xl border border-slate-800">
            <div>
              <label className="block text-slate-400 font-bold mb-1">
                تاريخ نهاية الوردية / اليوم: {isBranchRestricted && <span className="text-amber-400">(اليوم 🔒)</span>}
              </label>
              <input
                type="date"
                value={isBranchRestricted ? todayStr : reportDate}
                disabled={isBranchRestricted}
                onChange={(e) => setReportDate(e.target.value)}
                className={`w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-sky-500 ${
                  isBranchRestricted ? 'opacity-70 cursor-not-allowed' : ''
                }`}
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

          {/* Section 2: Receipts, Expenses, Advances & Net Cash Flow */}
          <div className="p-3.5 bg-slate-950/50 rounded-2xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
              <span className="font-bold text-emerald-400 flex items-center gap-1.5 text-xs">
                <span>💰</span>
                <span>2. المقبوضات والمصروفات والسلف وصافي التدفق:</span>
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                قبض: {filteredReceipts.length} • مصروف: {filteredExpenses.length} • مردود: {filteredSalesReturns.length} • سلف: {filteredAdvances.length}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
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

              <div className="p-2 bg-slate-900 rounded-xl border border-rose-500/30">
                <span className="text-[10px] text-rose-300 block">↩️ مردودات المبيعات</span>
                <span className="text-xs font-mono font-black text-rose-400">
                  -{salesReturnsYER.toLocaleString()} ر.ي
                </span>
              </div>

              <div className="p-2 bg-slate-900 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">سلف الموظفين</span>
                <span className="text-xs font-mono font-black text-amber-400">
                  {advancesPaidYER.toLocaleString()} ر.ي
                </span>
              </div>

              <div className="p-2 bg-slate-900 rounded-xl border border-slate-800 col-span-2 sm:col-span-1">
                <span className="text-[10px] text-slate-400 block">صافي التدفق للوردية</span>
                <span className={`text-xs font-mono font-black ${netCashFlowYER >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {netCashFlowYER.toLocaleString()} ر.ي
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center p-2 bg-slate-900/90 rounded-xl border border-sky-500/25">
              <div>
                <span className="text-[10px] text-slate-400 block">صافي النقدية (ر.ي)</span>
                <strong className="text-xs font-mono text-emerald-300">{netCashFlowYER.toLocaleString()} ر.ي</strong>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">معادل السعودي (ر.س)</span>
                <strong className="text-xs font-mono text-amber-300">{netCashFlowSAR.toLocaleString()} ر.س</strong>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">معادل الدولار ($)</span>
                <strong className="text-xs font-mono text-sky-300">{netCashFlowUSD.toLocaleString()} $</strong>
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

          {/* Section 5: End-of-Shift Net Cash Deposit & Custody Clearance (نموذج توريد النقدية الموحد - 7 حقول مطابقة للجدول الشهري) */}
          <div className="p-3.5 bg-gradient-to-br from-emerald-950/35 via-slate-900 to-slate-950 rounded-2xl border-2 border-emerald-500/40 space-y-3">
            <div className="flex items-center justify-between border-b border-emerald-500/20 pb-1.5 flex-wrap gap-2">
              <span className="font-bold text-emerald-300 flex items-center gap-1.5 text-xs">
                <span>🔐</span>
                <span>5. توريد نقدية نهاية الدوام وإخلاء العهدة (النموذج الموحد):</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-mono font-bold text-[10px]">
                صافي الجرد: {baseRemitCashYER.toLocaleString()} ر.ي
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDepositChannelType('bank_transfer')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition cursor-pointer ${
                  depositChannelType === 'bank_transfer'
                    ? 'bg-emerald-600/25 border-emerald-500 text-emerald-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                🏦 إيداع / تحويل بنكي أو محفظة
              </button>
              <button
                type="button"
                onClick={() => setDepositChannelType('cash_handover')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition cursor-pointer ${
                  depositChannelType === 'cash_handover'
                    ? 'bg-sky-600/25 border-sky-500 text-sky-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                🤝 تسليم نقدي مباشر لصندوق الإدارة
              </button>
            </div>

            {/* Canonical 7 Unified Remittance Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
              <div>
                <label className="block text-[11px] text-slate-400 font-bold mb-1">1. اسم الفرع:</label>
                <input
                  type="text"
                  readOnly
                  value={branchNameDisplay}
                  className="w-full bg-slate-900/70 border border-slate-800 rounded-xl px-3 py-2 text-sky-300 font-bold text-xs cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-[11px] text-emerald-300 font-bold mb-1">2. مدير الفرع *:</label>
                <input
                  type="text"
                  required
                  value={branchManagerName}
                  onChange={(e) => setBranchManagerName(e.target.value)}
                  placeholder="اسم مدير الفرع المسؤول..."
                  className="w-full bg-slate-900 border border-emerald-500/40 rounded-xl px-3 py-2 text-white text-xs font-bold focus:outline-none focus:border-emerald-400"
                />
              </div>

              {depositChannelType === 'bank_transfer' && activeBankAccounts.length > 0 ? (
                <div>
                  <label className="block text-[11px] text-slate-300 font-bold mb-1">
                    3. اسم البنك / المصرف *:
                  </label>
                  <select
                    value={depositBankAccountId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setDepositBankAccountId(nextId);
                      const picked = activeBankAccounts.find((b) => b.id === nextId);
                      if (picked?.currency) {
                        setDepositCurrency(picked.currency);
                        setIsDepositAmountManual(false);
                      }
                    }}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs font-bold focus:outline-none focus:border-emerald-500"
                  >
                    {activeBankAccounts.map((b) => (
                      <option key={b.id} value={b.id}>
                        {isBranchRestricted
                          ? b.bankName
                          : `${b.bankName} — ${b.accountNumber} (${b.accountHolder})`}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] text-slate-300 font-bold mb-1">3. اسم البنك / المصرف:</label>
                  <input
                    type="text"
                    readOnly
                    value="صندوق الإدارة العامة (تسليم نقدي مباشر)"
                    className="w-full bg-slate-900/70 border border-slate-800 rounded-xl px-3 py-2 text-sky-300 font-bold text-xs cursor-not-allowed"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] text-emerald-300 font-bold mb-1">
                  4. رقم المرجع / الإشعار *
                </label>
                <input
                  type="text"
                  required
                  value={depositReferenceNumber}
                  onChange={(e) => setDepositReferenceNumber(e.target.value)}
                  placeholder="مثال: KUR-884120 أو رقم السند"
                  className="w-full bg-slate-900 border border-emerald-500/40 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div>
                <label className="block text-[11px] text-emerald-300 font-bold mb-1">
                  5. المبلغ المورَّد ({depositCurrency}) *:
                </label>
                <NumericInput
                  min={0}
                  value={depositAmount}
                  onValueChange={(val) => {
                    setIsDepositAmountManual(true);
                    setDepositAmount(val);
                  }}
                  className="w-full bg-slate-900 border border-emerald-500/40 rounded-xl px-3 py-2 text-emerald-300 font-mono font-bold text-xs focus:outline-none focus:border-emerald-400"
                />
                {depositCurrency !== 'YER' && (
                  <span className="text-[10px] text-slate-400 mt-0.5 block font-mono">
                    ≈ {Math.round(depositAmount * (depositCurrency === 'SAR' ? sarRate : usdRate)).toLocaleString()} ر.ي
                  </span>
                )}
              </div>

              <div>
                <label className="block text-[11px] text-slate-300 font-bold mb-1">6. العملة *:</label>
                <select
                  value={depositCurrency}
                  onChange={(e) => {
                    setDepositCurrency(e.target.value as CurrencyCode);
                    setIsDepositAmountManual(false);
                  }}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs font-bold focus:outline-none focus:border-emerald-500"
                >
                  <option value="YER">🇾🇪 ريال يمني (YER)</option>
                  <option value="SAR">🇸🇦 ريال سعودي (SAR)</option>
                  <option value="USD">🇺🇸 دولار أمريكي (USD)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-slate-300 font-bold mb-1">
                  7. تاريخ التوريد * {isBranchRestricted && <span className="text-amber-400">(اليوم 🔒)</span>}
                </label>
                <input
                  type="date"
                  value={isBranchRestricted ? todayStr : remittanceDate}
                  disabled={isBranchRestricted}
                  onChange={(e) => setRemittanceDate(e.target.value || todayStr)}
                  className={`w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-emerald-500 ${
                    isBranchRestricted ? 'opacity-70 cursor-not-allowed' : ''
                  }`}
                />
              </div>

              <div>
                <label className="block text-[11px] text-emerald-300 font-bold mb-1">
                  اسم المودع / المسلِّم للعهدة *
                </label>
                <input
                  type="text"
                  required
                  value={depositorName}
                  onChange={(e) => setDepositorName(e.target.value)}
                  placeholder="اسم الموظف المودع..."
                  className="w-full bg-slate-900 border border-emerald-500/40 rounded-xl px-3 py-2 text-white text-xs font-bold focus:outline-none focus:border-emerald-400"
                />
              </div>
            </div>

            <DocumentCaptureField
              label="📷 تصوير إشعار الإيداع / سند التسليم (اختياري)"
              imageUrl={depositAttachmentUrl}
              onImageChange={(url) => setDepositAttachmentUrl(url)}
              compact
            />
          </div>

          {/* Success Banner if Saved */}
          {savedReport && (
            <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-2xl space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-300">
                <span>✅ تم إغلاق الدوام وإخلاء العهدة رقم: {savedReport.reportNumber}</span>
                <span className="font-mono text-[10px]">{savedReport.remittanceDate || savedReport.date}</span>
              </div>
              {savedReport.custodyCleared && (
                <div className="text-[11px] text-emerald-200 bg-emerald-900/30 border border-emerald-500/25 rounded-xl px-2.5 py-2 space-y-1">
                  <div>
                    🔐 الفرع: <strong>{savedReport.branchName}</strong> · مدير الفرع: <strong>{savedReport.branchManagerName || savedReport.depositorName}</strong>
                  </div>
                  <div>
                    🏦 البنك/المصرف: <strong>{savedReport.depositBankName || savedReport.depositChannelName}</strong> · المرجع: <span className="font-mono font-bold">{savedReport.depositReferenceNumber}</span>
                  </div>
                  <div>
                    💰 المبلغ: <strong className="font-mono">{(savedReport.depositedAmountInCurrency ?? savedReport.depositedAmountYER ?? 0).toLocaleString()} {savedReport.depositCurrency || 'YER'}</strong> · التاريخ: <span className="font-mono">{savedReport.remittanceDate || savedReport.date}</span>
                  </div>
                </div>
              )}
              <p className="text-[11px] text-slate-200 leading-relaxed">
                {closureMeta?.syncedToApi
                  ? `تم الترحيل الفوري إلى Google Sheets (${closureMeta.totalExported} حركة: ${closureMeta.invoices} فاتورة، ${closureMeta.receipts} سند قبض، ${closureMeta.expenses} مصروف، ${closureMeta.salesReturns} مردود، ${closureMeta.advances} سلفة، ${closureMeta.supplyInvoices} مشتريات) وتصفير واجهة موظف المبيعات لبدء يوم/وردية جديدة.`
                  : `تم إغلاق الوردية وتصفير واجهة المبيعات فوراً، وجدولة ${closureMeta?.totalExported ?? 0} حركة مع ملخص الإغلاق في طابور المزامنة الآلية لـ Google Sheets مع بقاء الأرشيف كاملاً لدى الإدارة.`}
              </p>
              <div className="flex items-center gap-2 pt-1">
                {!isBranchRestricted && (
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
              <span>{isSubmitting ? 'جاري الإغلاق والترحيل...' : 'إغلاق الدوام وترحيل الحركات وتصفير الواجهة'}</span>
            </button>
          ) : !isBranchRestricted ? (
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
