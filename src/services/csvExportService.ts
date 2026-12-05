import { InvoiceRecord, ExpenseItem, BranchItem } from '../types';

export interface CSVExportFilterOptions {
  branchId: string; // 'all' or branch id
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  exportType: 'invoices' | 'expenses' | 'combined';
}

/**
 * Escapes a cell value for standard RFC 4180 CSV compliance with formula-injection protection.
 */
export function escapeCSVCell(value: any): string {
  if (value === null || value === undefined) {
    return '';
  }
  const isPureNumber = typeof value === 'number' && Number.isFinite(value);
  let str = String(value);
  // Neutralize spreadsheet formula triggers on non-numeric string values
  if (!isPureNumber && /^[\t\r ]*[=+\-@]/.test(str)) {
    str = `'${str}`;
  }
  // If string contains quotes, commas, newlines, or carriage returns, wrap in quotes and escape quotes
  if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Converts array of rows into a clean UTF-8 CSV string
 */
export function buildCSV(headers: string[], rows: (string | number)[][]): string {
  const headerLine = headers.map(escapeCSVCell).join(',');
  const rowLines = rows.map((row) => row.map(escapeCSVCell).join(','));
  return [headerLine, ...rowLines].join('\r\n');
}

/**
 * Downloads a CSV string in the browser with UTF-8 BOM (\uFEFF)
 * This guarantees proper Arabic rendering in Microsoft Excel, LibreOffice, and Google Sheets.
 */
export function downloadCSV(filename: string, csvContent: string): void {
  // Prepend UTF-8 BOM so Excel automatically recognizes Arabic without garbled characters
  const bom = '\uFEFF';
  const blob = new Blob([bom + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Filter invoices by branch and date range
 */
export function filterInvoicesForExport(
  invoices: InvoiceRecord[],
  branchId: string,
  startDate?: string,
  endDate?: string
): InvoiceRecord[] {
  return invoices.filter((inv) => {
    // Branch filter
    if (branchId !== 'all' && inv.branchId !== branchId) {
      return false;
    }

    // Date range filter
    const invDate = inv.createdAt.slice(0, 10);
    if (startDate && invDate < startDate) {
      return false;
    }
    if (endDate && invDate > endDate) {
      return false;
    }

    return true;
  });
}

/**
 * Filter expenses by branch and date range
 */
export function filterExpensesForExport(
  expenses: ExpenseItem[],
  branchId: string,
  startDate?: string,
  endDate?: string
): ExpenseItem[] {
  return expenses.filter((exp) => {
    // Branch filter
    if (branchId !== 'all' && exp.branchId !== branchId) {
      return false;
    }

    // Date range filter
    const expDate = exp.date.slice(0, 10);
    if (startDate && expDate < startDate) {
      return false;
    }
    if (endDate && expDate > endDate) {
      return false;
    }

    return true;
  });
}

/**
 * Generates Invoices CSV
 */
export function generateInvoicesCSV(
  invoices: InvoiceRecord[],
  branchName: string = 'كافة الفروع',
  dateRangeStr: string = 'كافة الفترات'
): string {
  const headers = [
    'رقم الفاتورة',
    'التاريخ والوقت',
    'الفرع',
    'اسم العميل',
    'رقم الهاتف',
    'مجموعة العملاء',
    'الأصناف المشتراة',
    'الكمية الإجمالية',
    'الإجمالي الفرعي (ر.ي)',
    'الخصم (ر.ي)',
    'إجمالي الفاتورة (ر.ي)',
    'المبلغ الواصل (ر.ي)',
    'المبلغ المتبقي (ر.ي)',
    'طريقة السداد',
    'تاريخ استحقاق المتبقي',
    'قناة التحصيل',
    'اسم الصندوق / الحساب البنكي',
    'البائع / الكاشير',
    'الرقم التأميني',
    'رقم موافقة التأمين',
    'حالة الفاتورة',
    'ملاحظات الورشة والطلب'
  ];

  const rows = invoices.map((inv) => {
    const itemsDescription = inv.items
      .map((it) => `${it.productName} (${it.quantity} × ${it.unitPriceYER})`)
      .join(' | ');
    const totalQty = inv.items.reduce((acc, it) => acc + (it.quantity || 1), 0);
    const channelName =
      inv.paymentChannelType === 'حساب_مصرفي'
        ? inv.bankAccountName || 'حساب مصرفي'
        : inv.cashTillName || 'صندوق كاشير الفرع';

    return [
      inv.invoiceNumber,
      inv.createdAt,
      inv.branchName || branchName,
      inv.customerName,
      inv.customerPhone,
      inv.customerGroupName || 'عملاء مباشرون',
      itemsDescription,
      totalQty,
      inv.subtotalYER || inv.totalYER,
      inv.discountYER || 0,
      inv.totalYER,
      inv.paidYER,
      inv.remainingYER,
      inv.paymentTerm,
      inv.dueDate || 'لا يوجد',
      inv.paymentChannelType === 'حساب_مصرفي' ? 'إيداع/حوالة بنكية' : 'صندوق نقدي',
      channelName,
      inv.salesStaffName || 'الكاشير',
      (inv as any).insuranceDetails?.insuranceCode || (inv as any).insuranceCode || '',
      (inv as any).insuranceDetails?.approvalNumber || (inv as any).approvalNumber || '',
      inv.status,
      inv.notes || ''
    ];
  });

  return buildCSV(headers, rows);
}

/**
 * Generates Expenses CSV
 */
export function generateExpensesCSV(
  expenses: ExpenseItem[],
  branchName: string = 'كافة الفروع',
  dateRangeStr: string = 'كافة الفترات'
): string {
  const headers = [
    'رقم السند',
    'التاريخ',
    'الفرع',
    'بند / فئة المصروف',
    'بيان المصروف',
    'المبلغ (ر.ي)',
    'قناة / صندوق الصرف',
    'المسجل / المحاسب',
    'ملاحظات'
  ];

  const rows = expenses.map((exp) => [
    exp.id,
    exp.date,
    exp.branchName || branchName,
    exp.category,
    exp.title,
    exp.amountYER,
    exp.paidFromChannel,
    exp.recordedBy,
    exp.notes || ''
  ]);

  return buildCSV(headers, rows);
}

/**
 * Generates Combined Financial Accounting Ledger CSV
 */
export function generateCombinedFinancialCSV(
  invoices: InvoiceRecord[],
  expenses: ExpenseItem[],
  branchName: string = 'كافة الفروع',
  dateRangeStr: string = 'كافة الفترات',
  centerName: string = 'المبرزي للبصريات والسمعيات'
): string {
  const totalSalesYER = invoices.reduce((sum, inv) => sum + inv.totalYER, 0);
  const totalPaidSalesYER = invoices.reduce((sum, inv) => sum + inv.paidYER, 0);
  const totalCreditDebtYER = invoices.reduce((sum, inv) => sum + inv.remainingYER, 0);
  const totalExpensesYER = expenses.reduce((sum, exp) => sum + exp.amountYER, 0);
  const netOperationalCashFlowYER = totalPaidSalesYER - totalExpensesYER;
  const netAccountingProfitYER = totalSalesYER - totalExpensesYER;

  const summaryHeaders = [
    'المؤشر المحاسبي',
    'القيمة (ريال يمني ر.ي)',
    'الفرع',
    'النطاق الزمني'
  ];

  const summaryRows = [
    ['إجمالي المبيعات المحققة', totalSalesYER, branchName, dateRangeStr],
    ['إجمالي المتحصلات النقدية والبنكية (المبالغ الواصلة)', totalPaidSalesYER, branchName, dateRangeStr],
    ['إجمالي الديون والذمم الآجلة المتبقية', totalCreditDebtYER, branchName, dateRangeStr],
    ['إجمالي المصروفات التشغيلية', totalExpensesYER, branchName, dateRangeStr],
    ['صافي التدفق النقدي المحصل (الواصل - المصروفات)', netOperationalCashFlowYER, branchName, dateRangeStr],
    ['صافي الأرباح التشغيلية المحاسبية (المبيعات - المصروفات)', netAccountingProfitYER, branchName, dateRangeStr],
    ['عدد الفواتير الصادرة', invoices.length, branchName, dateRangeStr],
    ['عدد سندات الصرف', expenses.length, branchName, dateRangeStr]
  ];

  const summaryCSV = buildCSV(summaryHeaders, summaryRows);

  // Detailed Ledger of transactions sorted by date
  type UnifiedTx = {
    date: string;
    type: string;
    refNo: string;
    branch: string;
    details: string;
    inflowYER: number;
    outflowYER: number;
    channel: string;
  };

  const transactions: UnifiedTx[] = [];

  invoices.forEach((inv) => {
    transactions.push({
      date: inv.createdAt,
      type: 'مبيعات - فاتورة',
      refNo: inv.invoiceNumber,
      branch: inv.branchName || branchName,
      details: `مبيعات للعميل: ${inv.customerName} (${inv.paymentTerm})`,
      inflowYER: inv.paidYER,
      outflowYER: 0,
      channel: inv.cashTillName || inv.bankAccountName || 'صندوق نقدي'
    });
  });

  expenses.forEach((exp) => {
    transactions.push({
      date: exp.date,
      type: 'مصروفات تشغيلية',
      refNo: exp.id,
      branch: exp.branchName || branchName,
      details: `${exp.category} - ${exp.title}`,
      inflowYER: 0,
      outflowYER: exp.amountYER,
      channel: exp.paidFromChannel
    });
  });

  // Sort descending by date
  transactions.sort((a, b) => b.date.localeCompare(a.date));

  const txHeaders = [
    'التاريخ والوقت',
    'نوع العملية',
    'رقم المرجع / الفاتورة',
    'الفرع',
    'البيان والتفاصيل',
    'المقبوضات الواصلة (ر.ي)',
    'المدفوعات والمصروفات (ر.ي)',
    'الصندوق / القناة المالية'
  ];

  const txRows = transactions.map((tx) => [
    tx.date,
    tx.type,
    tx.refNo,
    tx.branch,
    tx.details,
    tx.inflowYER,
    tx.outflowYER,
    tx.channel
  ]);

  const txCSV = buildCSV(txHeaders, txRows);

  return [
    `=================== التقرير المالي المحاسبي الشامل - ${centerName} ===================`,
    summaryCSV,
    '\r\n=================== كشف العمليات والقيود التفصيلية المجمعة ===================',
    txCSV
  ].join('\r\n');
}

/**
 * Standard Chart of Accounts Mapping for Yemen Desktop ERPs
 * (OnyxPro / YemenSoft / Al-Motakamel)
 */
export const ERP_CHART_OF_ACCOUNTS = {
  CASH_DRAWER: { code: '1111', name: 'الصندوق الرئيسي وصناديق الفروع' },
  BANK_ACCOUNTS: { code: '1112', name: 'الحسابات المصرفية (الكريمي/التضامن)' },
  CUSTOMERS_RECEIVABLE: { code: '1121', name: 'العملاء والمدينون (الذمم المدينة)' },
  INSURANCE_RECEIVABLE: { code: '1122', name: 'شركات التأمين الطبي ومطالبات البصريات' },
  SUPPLIERS_PAYABLE: { code: '2111', name: 'الموردون والذمم الدائنة' },
  SALES_OPTICS: { code: '4111', name: 'إيرادات مبيعات النظارات والعدسات الطبية' },
  SALES_AUDIOLOGY: { code: '4112', name: 'إيرادات مبيعات السماعات ومستلزمات السمع' },
  SALES_SERVICES: { code: '4113', name: 'إيرادات خدمات الفحص والصيانة' },
  OPERATIONAL_EXPENSES: { code: '5111', name: 'مصروفات تشغيلية وإيجارات ونثريات' },
  STAFF_ADVANCES: { code: '1131', name: 'سلف العاملين ومسحوبات الشركاء' }
};

/**
 * Generates Standard Double-Entry ERP Journal Entries CSV
 * Format: [رقم الحساب | مدين | دائن | البيان]
 * Compatible directly with OnyxPro, YemenSoft, Al-Motakamel
 */
export function generateDesktopERPJournalCSV(
  invoices: InvoiceRecord[],
  expenses: ExpenseItem[],
  branchName: string = 'كافة الفروع'
): string {
  const headers = ['رقم الحساب', 'مدين', 'دائن', 'البيان'];
  const rows: (string | number)[][] = [];

  // 1. Convert Invoices to standard double-entry journal lines
  invoices.forEach((inv) => {
    const isAudiology = inv.isAudiologyOrder || inv.items.some((it) => it.productName.includes('سماع'));
    const salesAccountCode = isAudiology ? ERP_CHART_OF_ACCOUNTS.SALES_AUDIOLOGY.code : ERP_CHART_OF_ACCOUNTS.SALES_OPTICS.code;
    const invDesc = `فاتورة مبيعات ${inv.invoiceNumber} - العميل: ${inv.customerName} (${inv.branchName || branchName})`;

    // Case A: Cash Sales
    if (inv.paidYER > 0 && inv.remainingYER <= 0) {
      // Debit Cash
      rows.push([ERP_CHART_OF_ACCOUNTS.CASH_DRAWER.code, inv.paidYER, 0, `${invDesc} - سداد نقدي كامل`]);
      // Credit Sales
      rows.push([salesAccountCode, 0, inv.paidYER, `${invDesc} - إيراد مبيعات`]);
    }
    // Case B: Credit / Partial Debt Sales
    else if (inv.remainingYER > 0 && !inv.isInsuranceOrder) {
      // Debit Cash (if partial payment)
      if (inv.paidYER > 0) {
        rows.push([ERP_CHART_OF_ACCOUNTS.CASH_DRAWER.code, inv.paidYER, 0, `${invDesc} - دفعة مقدمة نقدية`]);
      }
      // Debit Customer Receivables for remaining
      rows.push([ERP_CHART_OF_ACCOUNTS.CUSTOMERS_RECEIVABLE.code, inv.remainingYER, 0, `${invDesc} - متبقي ذمة آجلة`]);
      // Credit Sales Total
      rows.push([salesAccountCode, 0, inv.totalYER, `${invDesc} - إيراد مبيعات`]);
    }
    // Case C: Insurance Sales
    else if (inv.isInsuranceOrder) {
      const copayPaid = inv.paidYER;
      const claimAmount = inv.remainingYER > 0 ? inv.remainingYER : (inv.totalYER - copayPaid);

      if (copayPaid > 0) {
        rows.push([ERP_CHART_OF_ACCOUNTS.CASH_DRAWER.code, copayPaid, 0, `${invDesc} - تحمل المريض نقداً`]);
      }
      if (claimAmount > 0) {
        rows.push([ERP_CHART_OF_ACCOUNTS.INSURANCE_RECEIVABLE.code, claimAmount, 0, `${invDesc} - مطالبة تأمين مستحقة`]);
      }
      rows.push([salesAccountCode, 0, inv.totalYER, `${invDesc} - إجمالي إيراد خدمة التأمين`]);
    }
  });

  // 2. Convert Expenses to standard double-entry journal lines
  expenses.forEach((exp) => {
    const expDesc = `سند صرف ${exp.id} - ${exp.category}: ${exp.title} (${exp.branchName || branchName})`;
    // Debit Expenses Account
    rows.push([ERP_CHART_OF_ACCOUNTS.OPERATIONAL_EXPENSES.code, exp.amountYER, 0, expDesc]);
    // Credit Cash Drawer
    rows.push([ERP_CHART_OF_ACCOUNTS.CASH_DRAWER.code, 0, exp.amountYER, `${expDesc} - منصرف من ${exp.paidFromChannel}`]);
  });

  return buildCSV(headers, rows);
}
