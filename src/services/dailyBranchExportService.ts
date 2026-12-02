import * as XLSX from 'xlsx';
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
  CenterInfo
} from '../types';
import {
  getAccessToken,
  getMonthlyBranchSheetTitle,
  MonthlySheetEntry,
  upsertRowsToMonthlyBranchSheet
} from './googleSheetsService';

export interface DailyBranchMovementDataset {
  date: string;
  branchId: string;
  branchName: string;
  hideBankBalances: boolean;
  invoices: InvoiceRecord[];
  receipts: ReceiptVoucher[];
  expenses: ExpenseItem[];
  supplyInvoices: SupplyInvoice[];
  advances: StaffAdvanceRecord[];
  attendance: StaffAttendanceRecord[];
  bankDeposits: BankDepositConfirmation[];
  eodReports: EndOfDayReport[];
  cashTills: CashTillItem[];
  bankAccounts: BankAccountItem[];
  summary: {
    totalSalesYER: number;
    cashSalesYER: number;
    creditRemainingYER: number;
    insuranceSalesYER: number;
    receiptsInYER: number;
    vouchersOutYER: number;
    expensesYER: number;
    supplyPaidYER: number;
    advancesYER: number;
    totalInflowsYER: number;
    totalOutflowsYER: number;
    netCashFlowYER: number;
    totalTillsBalanceYER: number;
    totalBanksBalanceYER: number;
  };
  unifiedMovements: Array<{
    date: string;
    type: string;
    refNumber: string;
    party: string;
    branch: string;
    channel: string;
    inflowYER: number;
    outflowYER: number;
    notes: string;
  }>;
}

export function buildDailyBranchDataset(params: {
  date: string; // YYYY-MM-DD or 'all'
  branchId: string; // 'all' or branch.id
  branches: BranchItem[];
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
  hideBankBalances?: boolean;
}): DailyBranchMovementDataset {
  const { date, branchId, branches, hideBankBalances = false } = params;
  const targetBranch = branches.find((b) => b.id === branchId);
  const branchName = branchId === 'all' ? 'كافة فروع صنعاء' : targetBranch?.name || 'الفرع المختار';

  const matchesBranchByNameOrId = (itemBranchId?: string, itemBranchName?: string) => {
    if (branchId === 'all') return true;
    if (itemBranchId && itemBranchId === branchId) return true;
    if (targetBranch && itemBranchName && itemBranchName === targetBranch.name) return true;
    return false;
  };

  const matchesDate = (rawDate?: string) => {
    if (!date || date === 'all') return true;
    return String(rawDate || '').slice(0, 10) === date;
  };

  const invoices = params.invoices.filter(
    (inv) => matchesBranchByNameOrId(inv.branchId, inv.branchName) && matchesDate(inv.createdAt)
  );
  const receipts = params.receipts.filter(
    (rec) => matchesBranchByNameOrId(undefined, rec.branchName) && matchesDate(rec.date)
  );
  const expenses = params.expenses.filter(
    (exp) => matchesBranchByNameOrId(exp.branchId, exp.branchName) && matchesDate(exp.date)
  );
  const supplyInvoices = params.supplyInvoices.filter(
    (sup) => matchesBranchByNameOrId(undefined, sup.branchName) && matchesDate(sup.date)
  );
  const advances = params.advances.filter((adv) => matchesDate(adv.date));
  const attendance = params.attendance.filter(
    (att) => matchesBranchByNameOrId(att.branchId, att.branchName) && matchesDate(att.date)
  );
  const bankDeposits = (params.bankDeposits || []).filter(
    (dep) => matchesBranchByNameOrId(dep.branchId, dep.branchName) && matchesDate(dep.remittanceDate || dep.date)
  );
  const eodReports = (params.eodReports || []).filter(
    (rep) => matchesBranchByNameOrId(rep.branchId, rep.branchName) && matchesDate(rep.remittanceDate || rep.date)
  );
  const cashTills = params.cashTills.filter((t) => matchesBranchByNameOrId(t.branchId, t.branchName));
  const bankAccounts = params.bankAccounts.filter((b) =>
    branchId === 'all' ? true : !b.branchId || b.branchId === 'all' || b.branchId === branchId || !branches.some((br) => br.id === b.branchId)
  );

  const totalSalesYER = invoices.reduce((s, i) => s + (i.totalYER || 0), 0);
  const cashSalesYER = invoices.reduce((s, i) => s + (i.paidYER || 0), 0);
  const creditRemainingYER = invoices.reduce((s, i) => s + (i.remainingYER || 0), 0);
  const insuranceSalesYER = invoices
    .filter((i) => i.isInsuranceOrder)
    .reduce((s, i) => s + (i.totalYER || 0), 0);

  const receiptsInYER = receipts
    .filter((r) => r.type === 'قبض')
    .reduce((s, r) => s + (r.amountYER || 0), 0);
  const vouchersOutYER = receipts
    .filter((r) => r.type === 'صرف')
    .reduce((s, r) => s + (r.amountYER || 0), 0);

  const expensesYER = expenses.reduce((s, e) => s + (e.amountYER || 0), 0);
  const supplyPaidYER = supplyInvoices.reduce((s, sup) => s + (sup.paidAmountYER || 0), 0);
  const advancesYER = advances.reduce((s, a) => s + (a.amountYER || 0), 0);

  // Avoid double counting vouchers already auto-posted to expenses
  const nonPostedVouchersOutYER = receipts
    .filter((r) => r.type === 'صرف' && !r.postedToExpenses)
    .reduce((s, r) => s + (r.amountYER || 0), 0);

  const totalInflowsYER = cashSalesYER + receiptsInYER;
  const totalOutflowsYER = expensesYER + nonPostedVouchersOutYER + supplyPaidYER + advancesYER;
  const netCashFlowYER = totalInflowsYER - totalOutflowsYER;

  const totalTillsBalanceYER = cashTills.reduce((s, t) => s + (t.currentBalanceYER || 0), 0);
  const totalBanksBalanceYER = hideBankBalances
    ? 0
    : bankAccounts.reduce((s, b) => s + (b.currentBalanceYER || 0), 0);

  const unifiedMovements: DailyBranchMovementDataset['unifiedMovements'] = [];

  invoices.forEach((inv) => {
    if ((inv.paidYER || 0) > 0) {
      unifiedMovements.push({
        date: inv.createdAt,
        type: 'تحصيل فاتورة مبيعات',
        refNumber: inv.invoiceNumber,
        party: inv.customerName,
        branch: inv.branchName || branchName,
        channel: inv.bankAccountName || inv.cashTillName || 'صندوق الفرع',
        inflowYER: inv.paidYER,
        outflowYER: 0,
        notes: `${inv.paymentTerm} (${inv.status})`
      });
    }
  });

  receipts.forEach((rec) => {
    unifiedMovements.push({
      date: rec.date,
      type: rec.type === 'قبض' ? 'سند قبض' : `سند صرف (${rec.category})`,
      refNumber: rec.voucherNumber,
      party: rec.partyName,
      branch: rec.branchName || branchName,
      channel: rec.channelDestination || 'صندوق الفرع',
      inflowYER: rec.type === 'قبض' ? rec.amountYER : 0,
      outflowYER: rec.type === 'صرف' ? rec.amountYER : 0,
      notes: rec.notes || rec.category
    });
  });

  expenses.forEach((exp) => {
    unifiedMovements.push({
      date: exp.date,
      type: `مصروف: ${exp.category}`,
      refNumber: exp.id,
      party: exp.recordedBy,
      branch: exp.branchName || branchName,
      channel: exp.paidFromChannel,
      inflowYER: 0,
      outflowYER: exp.amountYER,
      notes: exp.title
    });
  });

  supplyInvoices.forEach((sup) => {
    if ((sup.paidAmountYER || 0) > 0) {
      unifiedMovements.push({
        date: sup.date,
        type: 'دفعة مشتريات مورد',
        refNumber: sup.invoiceNumber,
        party: sup.supplierName,
        branch: sup.branchName || branchName,
        channel: sup.tillOrBankName || 'الصندوق/البنك',
        inflowYER: 0,
        outflowYER: sup.paidAmountYER,
        notes: sup.itemsDescription
      });
    }
  });

  advances.forEach((adv) => {
    unifiedMovements.push({
      date: adv.date,
      type: adv.type,
      refNumber: adv.id,
      party: adv.staffName,
      branch: branchName,
      channel: adv.paidFromCashTillName,
      inflowYER: 0,
      outflowYER: adv.amountYER,
      notes: adv.notes || adv.repaymentStatus
    });
  });

  unifiedMovements.sort((a, b) => b.date.localeCompare(a.date));

  return {
    date: date || 'all',
    branchId,
    branchName,
    hideBankBalances,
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
    summary: {
      totalSalesYER,
      cashSalesYER,
      creditRemainingYER,
      insuranceSalesYER,
      receiptsInYER,
      vouchersOutYER,
      expensesYER,
      supplyPaidYER,
      advancesYER,
      totalInflowsYER,
      totalOutflowsYER,
      netCashFlowYER,
      totalTillsBalanceYER,
      totalBanksBalanceYER
    },
    unifiedMovements
  };
}

function makeSheet(rows: Record<string, string | number>[], emptyCols: string[]) {
  const data =
    rows.length > 0
      ? rows
      : [
          emptyCols.reduce((acc, col) => {
            acc[col] = '-';
            return acc;
          }, {} as Record<string, string | number>)
        ];
  const ws = XLSX.utils.json_to_sheet(data);
  ws['!cols'] = Object.keys(data[0]).map((key) => ({ wch: Math.max(16, key.length + 6) }));
  return ws;
}

/**
 * تصدير حركة اليوم الكاملة للفرع بضغطة زر إلى ملف Excel متعدد الأوراق (.xlsx)
 */
export function exportDailyBranchToExcel(
  dataset: DailyBranchMovementDataset,
  center: CenterInfo
): string {
  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: true }] };

  const dateLabel = dataset.date === 'all' ? 'كافة_الفترات' : dataset.date;

  // 1. Summary Sheet
  const summaryRows = [
    { 'البيان المحاسبي': 'اسم المركز', 'القيمة': center.name || 'المبرزي للبصريات والسمعيات', 'ملاحظات': center.city || 'صنعاء' },
    { 'البيان المحاسبي': 'الفرع', 'القيمة': dataset.branchName, 'ملاحظات': `التاريخ: ${dateLabel}` },
    { 'البيان المحاسبي': 'إجمالي المبيعات (فواتير)', 'القيمة': dataset.summary.totalSalesYER, 'ملاحظات': `${dataset.invoices.length} فاتورة` },
    { 'البيان المحاسبي': 'المبالغ المحصلة من الفواتير', 'القيمة': dataset.summary.cashSalesYER, 'ملاحظات': 'نقداً وبنكياً' },
    { 'البيان المحاسبي': 'المتبقي الآجل والذمم', 'القيمة': dataset.summary.creditRemainingYER, 'ملاحظات': 'ذمم عملاء وتأمين' },
    { 'البيان المحاسبي': 'مبيعات التأمين الطبي', 'القيمة': dataset.summary.insuranceSalesYER, 'ملاحظات': 'شامل تحمل المريض والمطالبة' },
    { 'البيان المحاسبي': 'سندات القبض المحصلة', 'القيمة': dataset.summary.receiptsInYER, 'ملاحظات': `${dataset.receipts.filter((r) => r.type === 'قبض').length} سند قبض` },
    { 'البيان المحاسبي': 'المصروفات التشغيلية', 'القيمة': dataset.summary.expensesYER, 'ملاحظات': `${dataset.expenses.length} مصروف` },
    { 'البيان المحاسبي': 'سندات الصرف (النقدية والبنكية)', 'القيمة': dataset.summary.vouchersOutYER, 'ملاحظات': `${dataset.receipts.filter((r) => r.type === 'صرف').length} سند صرف` },
    { 'البيان المحاسبي': 'مدفوعات الموردين والمشتريات', 'القيمة': dataset.summary.supplyPaidYER, 'ملاحظات': `${dataset.supplyInvoices.length} فاتورة توريد` },
    { 'البيان المحاسبي': 'سلف الموظفين', 'القيمة': dataset.summary.advancesYER, 'ملاحظات': `${dataset.advances.length} سلفة` },
    { 'البيان المحاسبي': 'إجمالي التدفقات الداخلة (الإيرادات)', 'القيمة': dataset.summary.totalInflowsYER, 'ملاحظات': 'مبيعات محصلة + سندات قبض' },
    { 'البيان المحاسبي': 'إجمالي التدفقات الخارجة', 'القيمة': dataset.summary.totalOutflowsYER, 'ملاحظات': 'مصروفات + صرف + موردين + سلف' },
    { 'البيان المحاسبي': 'صافي الحركة النقدية للفرع', 'القيمة': dataset.summary.netCashFlowYER, 'ملاحظات': 'الداخل ناقص الخارج' },
    { 'البيان المحاسبي': 'رصيد الصناديق النقدية الحالي', 'القيمة': dataset.summary.totalTillsBalanceYER, 'ملاحظات': `${dataset.cashTills.length} صناديق` },
    ...(!dataset.hideBankBalances
      ? [{ 'البيان المحاسبي': 'رصيد الحسابات المصرفية الحالي', 'القيمة': dataset.summary.totalBanksBalanceYER, 'ملاحظات': `${dataset.bankAccounts.length} حسابات` }]
      : [])
  ];
  XLSX.utils.book_append_sheet(wb, makeSheet(summaryRows, ['البيان المحاسبي', 'القيمة', 'ملاحظات']), 'ملخص_حركة_اليوم');

  // 2. Sales Invoices Sheet
  const invoiceRows = dataset.invoices.map((inv) => ({
    'رقم الفاتورة': inv.invoiceNumber,
    'التاريخ': inv.createdAt,
    'الفرع': inv.branchName || dataset.branchName,
    'العميل': inv.customerName,
    'الجوال': inv.customerPhone || '-',
    'الأصناف': inv.items.map((it) => `${it.productName} (${it.quantity})`).join(' | '),
    'طريقة السداد': inv.paymentTerm,
    'الإجمالي (ر.ي)': inv.totalYER,
    'الواصل (ر.ي)': inv.paidYER,
    'المتبقي (ر.ي)': inv.remainingYER,
    'القناة المالية': inv.bankAccountName || inv.cashTillName || 'صندوق الفرع',
    'الحالة': inv.status
  }));
  XLSX.utils.book_append_sheet(
    wb,
    makeSheet(invoiceRows, ['رقم الفاتورة', 'التاريخ', 'العميل', 'الإجمالي (ر.ي)', 'الواصل (ر.ي)', 'المتبقي (ر.ي)']),
    'المبيعات_والفواتير'
  );

  // 3. Receipts & Vouchers Sheet
  const voucherRows = dataset.receipts.map((rec) => ({
    'رقم السند': rec.voucherNumber,
    'التاريخ': rec.date,
    'النوع': rec.type,
    'التصنيف': rec.category,
    'الطرف': rec.partyName,
    'المبلغ (ر.ي)': rec.amountYER,
    'القناة المالية': rec.channelDestination || 'صندوق الفرع',
    'الفرع': rec.branchName || dataset.branchName,
    'المستلم / المحرر': rec.receivedBy,
    'ملاحظات': rec.notes || ''
  }));
  XLSX.utils.book_append_sheet(
    wb,
    makeSheet(voucherRows, ['رقم السند', 'التاريخ', 'النوع', 'التصنيف', 'الطرف', 'المبلغ (ر.ي)']),
    'الإيرادات_والسندات'
  );

  // 4. Expenses Sheet
  const expenseRows = dataset.expenses.map((exp) => ({
    'المرجع': exp.id,
    'التاريخ': exp.date,
    'الفرع': exp.branchName || dataset.branchName,
    'بند المصروف': exp.category,
    'البيان': exp.title,
    'المبلغ (ر.ي)': exp.amountYER,
    'قناة الصرف': exp.paidFromChannel,
    'المسجل': exp.recordedBy,
    'ملاحظات': exp.notes || ''
  }));
  XLSX.utils.book_append_sheet(
    wb,
    makeSheet(expenseRows, ['المرجع', 'التاريخ', 'بند المصروف', 'البيان', 'المبلغ (ر.ي)']),
    'المصروفات_التشغيلية'
  );

  // 5. Unified Cash & Bank Movements Sheet
  const movementRows = dataset.unifiedMovements.map((m) => ({
    'التاريخ والوقت': m.date,
    'نوع الحركة': m.type,
    'المرجع': m.refNumber,
    'الطرف / المستفيد': m.party,
    'الفرع': m.branch,
    'الصندوق / الحساب البنكي': m.channel,
    'وارد / مقبوضات (ر.ي)': m.inflowYER,
    'صادر / مدفوعات (ر.ي)': m.outflowYER,
    'البيان': m.notes
  }));
  XLSX.utils.book_append_sheet(
    wb,
    makeSheet(movementRows, ['التاريخ والوقت', 'نوع الحركة', 'المرجع', 'وارد / مقبوضات (ر.ي)', 'صادر / مدفوعات (ر.ي)']),
    'الحركات_النقدية_والبنكية'
  );

  // 6. Suppliers, Advances & Attendance Sheet
  const opsRows: Record<string, string | number>[] = [
    ...dataset.supplyInvoices.map((s) => ({
      'القسم': 'مشتريات وموردون',
      'التاريخ': s.date,
      'الاسم / الطرف': s.supplierName,
      'التفاصيل': s.itemsDescription,
      'الإجمالي / المبلغ (ر.ي)': s.totalAmountYER,
      'المدفوع (ر.ي)': s.paidAmountYER,
      'المتبقي (ر.ي)': s.remainingAmountYER
    })),
    ...dataset.advances.map((a) => ({
      'القسم': 'سلف الموظفين',
      'التاريخ': a.date,
      'الاسم / الطرف': a.staffName,
      'التفاصيل': `${a.type} (${a.repaymentStatus})`,
      'الإجمالي / المبلغ (ر.ي)': a.amountYER,
      'المدفوع (ر.ي)': a.amountYER,
      'المتبقي (ر.ي)': Math.max(0, a.amountYER - a.totalDeductedYER)
    })),
    ...dataset.attendance.map((att) => ({
      'القسم': 'الحضور والانصراف',
      'التاريخ': att.date,
      'الاسم / الطرف': att.staffName,
      'التفاصيل': `${att.status} (${att.checkInTime || '-'} → ${att.checkOutTime || '-'})`,
      'الإجمالي / المبلغ (ر.ي)': 0,
      'المدفوع (ر.ي)': 0,
      'المتبقي (ر.ي)': 0
    }))
  ];
  XLSX.utils.book_append_sheet(
    wb,
    makeSheet(opsRows, ['القسم', 'التاريخ', 'الاسم / الطرف', 'التفاصيل', 'الإجمالي / المبلغ (ر.ي)']),
    'الموردون_والسلف_والحضور'
  );

  // 7. Unified End-of-Day Cash Remittance Sheet (الجدول الموحد لتوريد النقدية نهاية الدوام)
  const seenRemitRefs = new Set<string>();
  const remittanceRows: Record<string, string | number>[] = [];

  dataset.bankDeposits.forEach((dep) => {
    const ref = dep.referenceNumber || dep.id;
    seenRemitRefs.add(ref);
    remittanceRows.push({
      'اسم الفرع': dep.branchName || dataset.branchName,
      'مدير الفرع': dep.branchManagerName || dep.depositorName || '-',
      'اسم البنك/المصرف': dep.bankName || 'تسليم نقدي',
      'رقم المرجع': ref,
      'المبلغ': dep.amountInCurrency ?? dep.amountYER ?? 0,
      'العملة': dep.currency || 'YER',
      'التاريخ': String(dep.remittanceDate || dep.date || dateLabel).slice(0, 10)
    });
  });

  dataset.eodReports.forEach((rep) => {
    const ref = rep.depositReferenceNumber || rep.reportNumber;
    if (ref && seenRemitRefs.has(ref)) return;
    if (ref) seenRemitRefs.add(ref);
    remittanceRows.push({
      'اسم الفرع': rep.branchName || dataset.branchName,
      'مدير الفرع': rep.branchManagerName || rep.depositorName || rep.cashierName || '-',
      'اسم البنك/المصرف': rep.depositBankName || rep.depositChannelName || 'تسليم نقدي',
      'رقم المرجع': ref || rep.reportNumber,
      'المبلغ': rep.depositedAmountInCurrency ?? rep.depositedAmountYER ?? rep.actualCountedCashYER ?? 0,
      'العملة': rep.depositCurrency || 'YER',
      'التاريخ': String(rep.remittanceDate || rep.date || dateLabel).slice(0, 10)
    });
  });

  XLSX.utils.book_append_sheet(
    wb,
    makeSheet(remittanceRows, ['اسم الفرع', 'مدير الفرع', 'اسم البنك/المصرف', 'رقم المرجع', 'المبلغ', 'العملة', 'التاريخ']),
    'توريدات_نهاية_الدوام'
  );

  const safeBranch = dataset.branchName.replace(/[^\u0600-\u06FFa-zA-Z0-9_-]+/g, '_');
  const safeCenter = (center.shortName || center.name || 'AlMubarazi')
    .trim()
    .replace(/[^\u0600-\u06FFa-zA-Z0-9_-]+/g, '_');
  const filename = `${safeCenter}_Daily_${safeBranch}_${dateLabel}.xlsx`;
  XLSX.writeFile(wb, filename);
  return filename;
}

/**
 * التصدير المباشر لحركة اليوم الكاملة للفرع إلى ورقة شهرية واحدة لكل فرع في Google Sheets (دون تكرار أو مسح للأيام السابقة)
 */
export async function exportDailyBranchToGoogleSheets(
  dataset: DailyBranchMovementDataset,
  center: CenterInfo
): Promise<{ syncedRows: number; message: string }> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('يرجى ربط جلسة Google أولاً من نافذة مزامنة Google Sheets');
  }

  const groupedBySheet = new Map<string, MonthlySheetEntry[]>();
  const addEntry = (sheetTitle: string, entry: MonthlySheetEntry) => {
    const list = groupedBySheet.get(sheetTitle) || [];
    list.push(entry);
    groupedBySheet.set(sheetTitle, list);
  };

  const nowStr = new Date().toLocaleString('ar-YE');
  const exportDateStr =
    dataset.date === 'all' ? new Date().toISOString().slice(0, 10) : dataset.date;

  // 1. Daily Summary Entry routed to the target branch monthly sheet (or general sheet if 'all')
  const summarySheetTitle = getMonthlyBranchSheetTitle(
    dataset.branchId === 'all' ? 'الإدارة العامة' : dataset.branchName,
    exportDateStr
  );
  addEntry(summarySheetTitle, {
    key: `SUM:${exportDateStr}:${dataset.branchId}`,
    row: [
      exportDateStr,
      'ملخص حركة اليوم',
      `DAY-${exportDateStr}`,
      center.shortName || center.name || 'المبرزي للبصريات',
      '',
      `مبيعات: ${dataset.summary.totalSalesYER.toLocaleString()} | محصل: ${dataset.summary.cashSalesYER.toLocaleString()} | قبض: ${dataset.summary.receiptsInYER.toLocaleString()} | مصروف: ${dataset.summary.expensesYER.toLocaleString()} | صرف: ${dataset.summary.vouchersOutYER.toLocaleString()}`,
      dataset.branchName,
      dataset.hideBankBalances
        ? `صناديق: ${dataset.summary.totalTillsBalanceYER.toLocaleString()}`
        : `صناديق: ${dataset.summary.totalTillsBalanceYER.toLocaleString()} | مصارف: ${dataset.summary.totalBanksBalanceYER.toLocaleString()}`,
      dataset.summary.totalSalesYER,
      dataset.summary.totalInflowsYER,
      dataset.summary.totalOutflowsYER,
      `صافي: ${dataset.summary.netCashFlowYER.toLocaleString()} ر.ي`,
      nowStr
    ]
  });

  // 2. Daily Invoices
  for (const inv of dataset.invoices) {
    const dateStr = String(inv.createdAt || exportDateStr).slice(0, 10);
    const branch = inv.branchName || (dataset.branchId !== 'all' ? dataset.branchName : 'المركز الرئيسي');
    const itemsText = inv.items.map((it) => `${it.productName} (${it.quantity})`).join(' | ');
    addEntry(getMonthlyBranchSheetTitle(branch, dateStr), {
      key: `INV:${inv.invoiceNumber || inv.id}`,
      row: [
        dateStr,
        'فاتورة مبيعات',
        inv.invoiceNumber || inv.id,
        inv.customerName || 'عميل نقدي',
        inv.customerPhone || '',
        itemsText ? `${inv.paymentTerm} | ${itemsText}` : inv.paymentTerm,
        branch,
        inv.bankAccountName || inv.cashTillName || `صندوق ${branch}`,
        inv.totalYER || 0,
        inv.paidYER || 0,
        inv.remainingYER || 0,
        inv.status || 'جاهز للتسليم',
        nowStr
      ]
    });
  }

  // 3. Daily Receipts & Vouchers
  for (const rec of dataset.receipts) {
    const dateStr = String(rec.date || exportDateStr).slice(0, 10);
    const branch = rec.branchName || (dataset.branchId !== 'all' ? dataset.branchName : 'المركز الرئيسي');
    const isOut = rec.type === 'صرف';
    addEntry(getMonthlyBranchSheetTitle(branch, dateStr), {
      key: `REC:${rec.voucherNumber || rec.id}`,
      row: [
        dateStr,
        isOut ? 'سند صرف' : 'سند قبض',
        rec.voucherNumber || rec.id,
        rec.partyName || '',
        '',
        `${rec.category || ''}${rec.notes ? ' | ' + rec.notes : ''}`,
        branch,
        rec.channelDestination || `صندوق ${branch}`,
        rec.amountYER || 0,
        isOut ? 0 : rec.amountYER || 0,
        isOut ? rec.amountYER || 0 : 0,
        rec.receivedBy || 'أمين الصندوق',
        nowStr
      ]
    });
  }

  // 4. Daily Expenses
  for (const exp of dataset.expenses) {
    const dateStr = String(exp.date || exportDateStr).slice(0, 10);
    const branch = exp.branchName || (dataset.branchId !== 'all' ? dataset.branchName : 'المركز الرئيسي');
    addEntry(getMonthlyBranchSheetTitle(branch, dateStr), {
      key: `EXP:${exp.id}`,
      row: [
        dateStr,
        'مصروف تشغيلي',
        exp.id,
        exp.recordedBy || 'موظف الفرع',
        '',
        `${exp.category || 'عام'}: ${exp.title || ''}${exp.notes ? ' | ' + exp.notes : ''}`,
        branch,
        exp.paidFromChannel || `صندوق ${branch}`,
        exp.amountYER || 0,
        0,
        exp.amountYER || 0,
        'مصروف معتمد',
        nowStr
      ]
    });
  }

  // 5. Daily Supply Invoices
  for (const sup of dataset.supplyInvoices) {
    const dateStr = String(sup.date || exportDateStr).slice(0, 10);
    const branch = sup.branchName || (dataset.branchId !== 'all' ? dataset.branchName : 'المركز الرئيسي');
    addEntry(getMonthlyBranchSheetTitle(branch, dateStr), {
      key: `SUP:${sup.invoiceNumber || sup.id}`,
      row: [
        dateStr,
        'فاتورة مشتريات',
        sup.invoiceNumber || sup.id,
        sup.supplierName || 'مورد',
        '',
        sup.itemsDescription || 'توريد بضائع',
        branch,
        sup.tillOrBankName || `صندوق ${branch}`,
        sup.totalAmountYER || 0,
        0,
        sup.paidAmountYER || 0,
        `متبقي: ${(sup.remainingAmountYER || 0).toLocaleString()} ر.ي`,
        nowStr
      ]
    });
  }

  // 6. Daily Advances
  for (const adv of dataset.advances) {
    const dateStr = String(adv.date || exportDateStr).slice(0, 10);
    const matchedTill = dataset.cashTills.find((t) => t.id === adv.paidFromCashTillId);
    const branch = matchedTill?.branchName || (dataset.branchId !== 'all' ? dataset.branchName : 'الإدارة العامة');
    addEntry(getMonthlyBranchSheetTitle(branch, dateStr), {
      key: `ADV:${adv.id}`,
      row: [
        dateStr,
        adv.type || 'سلفة موظف',
        adv.id,
        adv.staffName || '',
        '',
        `قسط شهري: ${(adv.monthlyDeductionYER || 0).toLocaleString()} ر.ي${adv.notes ? ' | ' + adv.notes : ''}`,
        branch,
        adv.paidFromCashTillName || `صندوق ${branch}`,
        adv.amountYER || 0,
        0,
        adv.amountYER || 0,
        adv.repaymentStatus || 'قيد الخصم',
        nowStr
      ]
    });
  }

  // 7. Daily End-of-Day Remittances (Unified 7-field output matching googleSheetsService.ts)
  for (const dep of dataset.bankDeposits) {
    const dateStr = String(dep.remittanceDate || dep.date || exportDateStr).slice(0, 10);
    const branch = dep.branchName || (dataset.branchId !== 'all' ? dataset.branchName : 'المركز الرئيسي');
    const managerName = dep.branchManagerName || dep.depositorName || '';
    const bankName = dep.bankName || 'تسليم نقدي';
    const ref = dep.referenceNumber || dep.id;
    const cur = dep.currency || 'YER';
    const nativeAmt = dep.amountInCurrency ?? dep.amountYER ?? 0;
    const amtYER = dep.amountYER ?? nativeAmt;

    addEntry(getMonthlyBranchSheetTitle(branch, dateStr), {
      key: `DEP:${ref}`,
      row: [
        dateStr,
        'توريد نقدية نهاية الدوام',
        ref,
        managerName,
        `${nativeAmt.toLocaleString()} ${cur}`,
        `الفرع: ${branch} | مدير الفرع: ${managerName} | البنك/المصرف: ${bankName} | المرجع: ${ref} | المبلغ: ${nativeAmt.toLocaleString()} ${cur} | التاريخ: ${dateStr}`,
        branch,
        bankName,
        amtYER,
        0,
        amtYER,
        dep.status || 'بانتظار التأكيد',
        nowStr
      ]
    });
  }

  let syncedRows = 0;
  for (const [sheetTitle, entries] of groupedBySheet.entries()) {
    const res = await upsertRowsToMonthlyBranchSheet(sheetTitle, entries);
    syncedRows += res.appended + res.updated;
  }

  const sheetNamesList = Array.from(groupedBySheet.keys()).join('، ');
  return {
    syncedRows,
    message: `تم ترحيل وتحديث ${syncedRows} سجل في الجدول الشهري الموحد (${sheetNamesList}) دون تكرار أو حذف`
  };
}
