import React, { useState } from 'react';
import {
  BranchOrder,
  FinancialDeposit,
  SystemUserRole,
  ROLE_PERMISSIONS_CONFIG,
  BranchInfo,
  EmployeeInfo,
  BankEntity,
  CustomerGroupType,
  InsuranceCompany,
  CustomerInsuranceDetails,
  AccountingJournalEntry
} from '../types';
import { AL_MUBARAZI_KNOWLEDGE } from '../services/aiService';
import { ThermalReceiptModal } from './ThermalReceiptModal';
import { CustomerGroupsManager } from './CustomerGroupsManager';
import { GoogleSheetsConfigModal } from './GoogleSheetsConfigModal';
import { syncOrderToGoogleSheets } from '../services/googleSheetsService';
import {
  Activity,
  Package,
  DollarSign,
  Building2,
  CheckCircle2,
  Clock,
  Send,
  Eye,
  Search,
  Filter,
  ArrowUpRight,
  Lock,
  ShieldCheck,
  ShieldAlert,
  MapPin,
  Phone,
  MessageCircle,
  Plus,
  UserPlus,
  CreditCard,
  User,
  Check,
  Receipt,
  Sparkles,
  Share2,
  ExternalLink,
  ChevronRight,
  X,
  Printer,
  FileSpreadsheet,
  Layers,
  FileText,
  RefreshCw,
  Download,
  Percent
} from 'lucide-react';

interface OperationsDashboardProps {
  currentUserType?: SystemUserRole;
  branches?: BranchInfo[];
  onAddBranch?: (branch: BranchInfo) => void;
}

export const OperationsDashboard: React.FC<OperationsDashboardProps> = ({
  currentUserType = 'almubarazi_admin',
  branches = AL_MUBARAZI_KNOWLEDGE.branches
}) => {
  const [selectedBranch, setSelectedBranch] = useState<string>('الكل');
  const [activeTab, setActiveTab] = useState<'sales_pos' | 'orders' | 'customer_groups' | 'insurance' | 'accounting_sheets' | 'customers' | 'deposits' | 'management'>('sales_pos');

  const permissions = ROLE_PERMISSIONS_CONFIG[currentUserType];
  const isAlmubarazi = currentUserType === 'almubarazi_admin';
  const isSupervisor = currentUserType === 'branch_supervisor';
  const isSalesCashier = currentUserType === 'sales_cashier';

  // Modal for Thermal Receipt Printing
  const [selectedOrderForReceipt, setSelectedOrderForReceipt] = useState<BranchOrder | null>(null);
  const [showSheetsConfigModal, setShowSheetsConfigModal] = useState(false);

  // Insurance Companies Database
  const [insuranceCompanies, setInsuranceCompanies] = useState<InsuranceCompany[]>([
    {
      id: 'ins-01',
      name: 'الشركة المتحدة للتأمين (United Insurance)',
      code: 'UIC-YE',
      defaultDiscountPercent: 15,
      defaultCopayPercent: 20,
      contactPerson: 'د. خالد العماري',
      phone: '777890123',
      activeClaimsCount: 14,
      status: 'نشط'
    },
    {
      id: 'ins-02',
      name: 'شركة كاك للتأمين (CAC Insurance)',
      code: 'CAC-INS',
      defaultDiscountPercent: 20,
      defaultCopayPercent: 15,
      contactPerson: 'أ. طارق الشامي',
      phone: '771234567',
      activeClaimsCount: 19,
      status: 'نشط'
    },
    {
      id: 'ins-03',
      name: 'شركة يمن للتأمين وإعادة التأمين',
      code: 'YIC-SANAA',
      defaultDiscountPercent: 15,
      defaultCopayPercent: 25,
      contactPerson: 'أ. محمد الحيمي',
      phone: '774567890',
      activeClaimsCount: 8,
      status: 'نشط'
    },
    {
      id: 'ins-04',
      name: 'شركة مأرب للتأمين الصحي',
      code: 'MAREB-HLTH',
      defaultDiscountPercent: 10,
      defaultCopayPercent: 20,
      contactPerson: 'د. سليم القدسي',
      phone: '733221100',
      activeClaimsCount: 6,
      status: 'نشط'
    }
  ]);

  // Orders State with Customer Group, Insurance, and Accounting details
  const [orders, setOrders] = useState<BranchOrder[]>([
    {
      id: 'ord-101',
      invoiceNo: 'INV-2026-9021',
      customerName: 'فؤاد محمد الشامي',
      customerPhone: '777123456',
      customerGroup: 'تأمين صحي',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      type: 'بصريات (ضد ليزر)',
      items: 'عدسات Anti-Laser & Blue-Cut نانوية + إطار أسود تيتانيوم',
      grossAmountYER: 30000,
      amountYER: 24000,
      paymentMethod: 'بنك التضامن الإسلامي',
      status: 'قيد التجهيز بالمخازن',
      timestamp: 'منذ 10 دقائق',
      employeeName: 'أحمد الصنعاني (بائع)',
      whatsappReceiptSent: true,
      receiptSentAt: '11:15 ص',
      accountingVoucherNo: 'VCH-2026-9021',
      syncedToGoogleSheets: true,
      sheetsSyncedAt: '11:16 ص',
      insuranceDetails: {
        insuranceCompanyId: 'ins-01',
        insuranceCompanyName: 'الشركة المتحدة للتأمين (United Insurance)',
        insuranceCardNumber: 'UIC-882910-YEM',
        approvalReferenceNo: 'APPR-2026-7719',
        approvalDate: '2026/09/29',
        procedureCode: 'OPT-LNS-01',
        discountPercent: 20,
        discountAmountYER: 6000,
        patientCopayPercent: 20,
        patientCopayAmountYER: 4800,
        insuranceClaimAmountYER: 19200
      }
    },
    {
      id: 'ord-102',
      invoiceNo: 'INV-2026-9020',
      customerName: 'المهندس طارق باعباد',
      customerPhone: '771987654',
      customerGroup: 'نقداً',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      type: 'بصريات (ضد كسر)',
      items: 'عدسات Polycarbonate ضد الكسر والصدمات 100% + إطار مرن',
      grossAmountYER: 28000,
      amountYER: 28000,
      paymentMethod: 'نقداً',
      status: 'بانتظار الصرف',
      timestamp: 'منذ 25 دقيقة',
      employeeName: 'أحمد الصنعاني (بائع)',
      whatsappReceiptSent: true,
      receiptSentAt: '11:00 ص',
      accountingVoucherNo: 'VCH-2026-9020',
      syncedToGoogleSheets: true,
      sheetsSyncedAt: '11:01 ص'
    },
    {
      id: 'ord-103',
      invoiceNo: 'INV-2026-9018',
      customerName: 'د. سهى عبدالكريم',
      customerPhone: '733887766',
      customerGroup: 'دفعات وأقساط',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      type: 'عدسات لاصقة',
      items: 'عدسات لاصقة ملونة مسامية + محلول إيطالي معقم كبير',
      grossAmountYER: 12000,
      amountYER: 12000,
      paymentMethod: 'محفظة ون كاش OneCash',
      status: 'جاهز للاستلام',
      timestamp: 'منذ 40 دقيقة',
      employeeName: 'أحمد الصنعاني (بائع)',
      installmentNotes: 'دفعة أولى 6,000 ريال والمتبقي عند استلام العدسات البديلة',
      whatsappReceiptSent: true,
      receiptSentAt: '10:45 ص',
      accountingVoucherNo: 'VCH-2026-9018',
      syncedToGoogleSheets: true
    },
    {
      id: 'ord-104',
      invoiceNo: 'INV-2026-9015',
      customerName: 'الحاج عبدالله القاضي',
      customerPhone: '770112233',
      customerGroup: 'تأمين صحي',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      type: 'سمعيات ReSound',
      items: 'سماعة ReSound ONE رقمية مخفية + شاحن سريع + برمجة مجانية',
      grossAmountYER: 200000,
      amountYER: 180000,
      paymentMethod: 'بنك الكريمي للتمويل الأصغر',
      status: 'جاهز للاستلام',
      timestamp: 'منذ ساعة',
      employeeName: 'سامي الحكيمي (مشرف فرع)',
      whatsappReceiptSent: true,
      receiptSentAt: '10:15 ص',
      accountingVoucherNo: 'VCH-2026-9015',
      syncedToGoogleSheets: true,
      insuranceDetails: {
        insuranceCompanyId: 'ins-02',
        insuranceCompanyName: 'شركة كاك للتأمين (CAC Insurance)',
        insuranceCardNumber: 'CAC-551920-A',
        approvalReferenceNo: 'MED-AUD-99120',
        approvalDate: '2026/09/29',
        procedureCode: 'AUD-RESOUND-01',
        discountPercent: 10,
        discountAmountYER: 20000,
        patientCopayPercent: 15,
        patientCopayAmountYER: 27000,
        insuranceClaimAmountYER: 153000
      }
    },
    {
      id: 'ord-105',
      invoiceNo: 'INV-2026-9010',
      customerName: 'الكابتن مروان العديني',
      customerPhone: '775664433',
      customerGroup: 'آجل / حسابات مدينة',
      branch: 'فرع حدة',
      type: 'نظارات شمسية',
      items: 'نظارة شمسية Polarized UV400 الأصلية + علبة جلدية',
      grossAmountYER: 22000,
      amountYER: 22000,
      paymentMethod: 'آجل معتمد',
      creditNotes: 'حساب آجل معتمد لنادي الفروسية - استحقاق 2026/10/15',
      status: 'تم التسليم',
      timestamp: 'منذ ساعتين',
      employeeName: 'سامي الحكيمي (مشرف فرع)',
      whatsappReceiptSent: true,
      receiptSentAt: '09:20 ص',
      accountingVoucherNo: 'VCH-2026-9010',
      syncedToGoogleSheets: false
    }
  ]);

  // Accounting Journal Entries State
  const [journalEntries, setJournalEntries] = useState<AccountingJournalEntry[]>([
    {
      id: 'jrn-01',
      voucherNo: 'VCH-2026-9021',
      date: '2026/09/29',
      invoiceNo: 'INV-2026-9021',
      customerName: 'فؤاد محمد الشامي',
      customerGroup: 'تأمين صحي',
      debitAccount: 'حـ/ الصندوق + حـ/ ذمم الشركة المتحدة للتأمين',
      creditAccount: 'حـ/ إيرادات مبيعات البصريات والسمعيات',
      amountYER: 24000,
      description: 'إثبات مبيعات عدسات ضد ليزر لعميل تأمين صحي مع خصم وتحمل',
      status: 'مرحل للنظام المحاسبي',
      syncedToSheets: true,
      timestamp: '11:15 ص'
    },
    {
      id: 'jrn-02',
      voucherNo: 'VCH-2026-9020',
      date: '2026/09/29',
      invoiceNo: 'INV-2026-9020',
      customerName: 'المهندس طارق باعباد',
      customerGroup: 'نقداً',
      debitAccount: 'حـ/ الصندوق النقدي (الفرع الرئيسي)',
      creditAccount: 'حـ/ إيرادات مبيعات البصريات والسمعيات',
      amountYER: 28000,
      description: 'إثبات مبيعات عدسات بوليكاربونات ضد الكسر نقداً',
      status: 'مرحل للنظام المحاسبي',
      syncedToSheets: true,
      timestamp: '11:00 ص'
    },
    {
      id: 'jrn-03',
      voucherNo: 'VCH-2026-9015',
      date: '2026/09/29',
      invoiceNo: 'INV-2026-9015',
      customerName: 'الحاج عبدالله القاضي',
      customerGroup: 'تأمين صحي',
      debitAccount: 'حـ/ بنك الكريمي + حـ/ ذمم شركة كاك للتأمين',
      creditAccount: 'حـ/ إيرادات مبيعات أجهزة السمعيات ReSound',
      amountYER: 180000,
      description: 'إثبات مبيعات سماعة ReSound ONE رقمية مخفية بموجب موافقة تأمين',
      status: 'مرحل للنظام المحاسبي',
      syncedToSheets: true,
      timestamp: '10:15 ص'
    }
  ]);

  // Financial Bank Deposits
  const [deposits, setDeposits] = useState<FinancialDeposit[]>([
    {
      id: 'dep-901',
      clientName: 'فؤاد محمد الشامي',
      amount: 24000,
      currency: 'ريال يمني',
      bank: 'بنك التضامن الإسلامي',
      referenceNo: 'TAD-991823',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      status: 'تم التحقق',
      timestamp: '11:15 ص',
      verifiedBy: 'المحاسب المالي'
    },
    {
      id: 'dep-902',
      clientName: 'الحاج عبدالله القاضي',
      amount: 180000,
      currency: 'ريال يمني',
      bank: 'بنك الكريمي للتمويل الأصغر',
      referenceNo: 'KUR-551029',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      status: 'تم التحقق',
      timestamp: '10:30 ص',
      verifiedBy: 'المحاسب المالي'
    }
  ]);

  // Dynamic Employees List
  const [employees, setEmployees] = useState<EmployeeInfo[]>([
    {
      id: 'emp-01',
      name: 'محبوب المبرزي',
      phone: '770375650',
      role: 'almubarazi_admin',
      branch: 'الإدارة العامة (شارع الزبيري)',
      status: 'نشط',
      hireDate: '2022/01/01'
    },
    {
      id: 'emp-02',
      name: 'سامي الحكيمي',
      phone: '772114455',
      role: 'branch_supervisor',
      branch: 'فرع حدة',
      status: 'نشط',
      hireDate: '2023/06/15'
    },
    {
      id: 'emp-03',
      name: 'أحمد الصنعاني',
      phone: '774558899',
      role: 'sales_cashier',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      status: 'نشط',
      hireDate: '2024/02/10'
    }
  ]);

  // Dynamic Banks List
  const [banksList, setBanksList] = useState<BankEntity[]>([
    {
      id: 'bnk-01',
      name: 'بنك الكريمي للتمويل الأصغر الإسلامي',
      accountNumber: '3001899201',
      accountHolder: 'مركز المبرزي للبصريات والسمعيات',
      branchLinked: 'كافة الفروع',
      status: 'نشط'
    },
    {
      id: 'bnk-02',
      name: 'بنك التضامن الإسلامي الدولي',
      accountNumber: '1102948201',
      accountHolder: 'مركز المبرزي للبصريات - صنعاء',
      branchLinked: 'كافة الفروع',
      status: 'نشط'
    },
    {
      id: 'bnk-03',
      name: 'محفظة ون كاش (OneCash) الرقمية',
      accountNumber: '770375650',
      accountHolder: 'المبرزي للبصريات',
      branchLinked: 'الفرع الرئيسي (شارع الزبيري)',
      status: 'نشط'
    }
  ]);

  // Fast Sales POS Form State
  const [newOrderCustomerName, setNewOrderCustomerName] = useState('');
  const [newOrderCustomerPhone, setNewOrderCustomerPhone] = useState('');
  const [newOrderCustomerGroup, setNewOrderCustomerGroup] = useState<CustomerGroupType | string>('نقداً');
  const [newOrderBranch, setNewOrderBranch] = useState('الفرع الرئيسي (شارع الزبيري)');
  const [newOrderType, setNewOrderType] = useState<BranchOrder['type']>('بصريات (ضد ليزر)');
  const [newOrderItems, setNewOrderItems] = useState('');
  const [newOrderGrossAmount, setNewOrderGrossAmount] = useState<number>(18000);
  const [newOrderPaidAmount, setNewOrderPaidAmount] = useState<number>(18000);
  const [newOrderPayment, setNewOrderPayment] = useState('نقداً');
  const [newOrderInstallmentNotes, setNewOrderInstallmentNotes] = useState('');
  const [newOrderCreditNotes, setNewOrderCreditNotes] = useState('');

  // Dynamic Customer Groups in POS
  const [availableCustomerGroups, setAvailableCustomerGroups] = useState<string[]>([
    'نقداً',
    'تأمين صحي',
    'دفعات وأقساط',
    'آجل / حسابات مدينة',
    'كبار العملاء VIP',
    'منسوبي مستشفى نور اليمن للعيون'
  ]);
  const [showAddCustomGroupQuick, setShowAddCustomGroupQuick] = useState(false);
  const [quickNewGroupName, setQuickNewGroupName] = useState('');
  const [quickNewGroupDiscount, setQuickNewGroupDiscount] = useState<number>(10);
  const [quickNewGroupCategory, setQuickNewGroupCategory] = useState<CustomerGroupType>('نقداً');

  // Insurance Specific POS Fields
  const [selectedInsuranceCompanyId, setSelectedInsuranceCompanyId] = useState(insuranceCompanies[0]?.id || 'ins-01');
  const [insuranceCardNo, setInsuranceCardNo] = useState('');
  const [insuranceApprovalRef, setInsuranceApprovalRef] = useState('');
  const [insuranceApprovalDate, setInsuranceApprovalDate] = useState('2026/09/29');
  const [insuranceProcedureCode, setInsuranceProcedureCode] = useState('OPT-LNS-2026');
  const [insuranceDiscountPercent, setInsuranceDiscountPercent] = useState<number>(15);
  const [insuranceCopayPercent, setInsuranceCopayPercent] = useState<number>(20);

  // Success Alert State
  const [posSuccessAlert, setPosSuccessAlert] = useState<{
    invoiceNo: string;
    customerName: string;
    phone: string;
    amount: number;
    customerGroup: CustomerGroupType | string;
    orderObj: BranchOrder;
  } | null>(null);

  // Modal States
  const [showAddInsuranceModal, setShowAddInsuranceModal] = useState(false);
  const [newInsName, setNewInsName] = useState('');
  const [newInsCode, setNewInsCode] = useState('');
  const [newInsDiscount, setNewInsDiscount] = useState<number>(15);
  const [newInsCopay, setNewInsCopay] = useState<number>(20);
  const [newInsContact, setNewInsContact] = useState('');
  const [newInsPhone, setNewInsPhone] = useState('');

  const [showAddEmployeeModal, setShowAddEmployeeModal] = useState(false);
  const [newEmpName, setNewEmpName] = useState('');
  const [newEmpPhone, setNewEmpPhone] = useState('');
  const [newEmpRole, setNewEmpRole] = useState<SystemUserRole>('sales_cashier');
  const [newEmpBranch, setNewEmpBranch] = useState('الفرع الرئيسي (شارع الزبيري)');

  const [showAddBankModal, setShowAddBankModal] = useState(false);
  const [newBankName, setNewBankName] = useState('');
  const [newBankAccount, setNewBankAccount] = useState('');
  const [newBankHolder, setNewBankHolder] = useState('مركز المبرزي للبصريات والسمعيات');
  const [newBankBranch, setNewBankBranch] = useState('كافة الفروع');

  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [notificationSentModal, setNotificationSentModal] = useState<string | null>(null);
  const [sheetsSyncSuccessMessage, setSheetsSyncSuccessMessage] = useState<string | null>(null);

  // Calculations for Insurance in POS
  const selectedInsuranceCo = insuranceCompanies.find((c) => c.id === selectedInsuranceCompanyId) || insuranceCompanies[0];
  const calculatedDiscountAmount = Math.round((newOrderGrossAmount * (insuranceDiscountPercent || 0)) / 100);
  const calculatedNetAfterDiscount = newOrderGrossAmount - calculatedDiscountAmount;
  const calculatedCopayAmount = Math.round((calculatedNetAfterDiscount * (insuranceCopayPercent || 0)) / 100);
  const calculatedInsuranceClaimAmount = calculatedNetAfterDiscount - calculatedCopayAmount;

  // Handlers
  const handleCreateOrderPOS = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrderCustomerName.trim() || !newOrderCustomerPhone.trim()) {
      alert('يرجى كتابة اسم العميل ورقم هاتفه لإرسال إشعار الفاتورة والمتابعة');
      return;
    }

    const nextInvoiceNumber = `INV-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const nextVoucherNo = `VCH-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    let netPayableAmount = Number(newOrderGrossAmount) || 18000;
    let insDetails: CustomerInsuranceDetails | undefined = undefined;

    if (newOrderCustomerGroup === 'تأمين صحي') {
      netPayableAmount = calculatedNetAfterDiscount;
      insDetails = {
        insuranceCompanyId: selectedInsuranceCo?.id || 'ins-01',
        insuranceCompanyName: selectedInsuranceCo?.name || 'شركة تأمين',
        insuranceCardNumber: insuranceCardNo || 'INS-CARD-9921',
        approvalReferenceNo: insuranceApprovalRef || `APPR-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        approvalDate: insuranceApprovalDate || '2026/09/29',
        procedureCode: insuranceProcedureCode || 'OPT-01',
        discountPercent: insuranceDiscountPercent,
        discountAmountYER: calculatedDiscountAmount,
        patientCopayPercent: insuranceCopayPercent,
        patientCopayAmountYER: calculatedCopayAmount,
        insuranceClaimAmountYER: calculatedInsuranceClaimAmount
      };
    }

    const enteredPaid = newOrderPaidAmount !== undefined ? Number(newOrderPaidAmount) : netPayableAmount;
    const finalPaid = newOrderCustomerGroup === 'تأمين صحي' ? calculatedCopayAmount : enteredPaid;
    const finalRemaining = Math.max(0, netPayableAmount - finalPaid);

    const newOrder: BranchOrder = {
      id: `ord-${Date.now()}`,
      invoiceNo: nextInvoiceNumber,
      customerName: newOrderCustomerName.trim(),
      customerPhone: newOrderCustomerPhone.trim(),
      customerGroup: newOrderCustomerGroup,
      branch: newOrderBranch,
      type: newOrderType,
      items: newOrderItems || `${newOrderType} - فحص وتركيب معتمد من مركز المبرزي`,
      grossAmountYER: Number(newOrderGrossAmount) || 18000,
      amountYER: netPayableAmount,
      paidAmountYER: finalPaid,
      remainingAmountYER: finalRemaining,
      paymentMethod: newOrderCustomerGroup === 'تأمين صحي' ? `تحمل نقدي (${calculatedCopayAmount.toLocaleString()} ر.ي) + مطالبة شركة التأمين` : newOrderPayment,
      status: 'بانتظار الصرف',
      timestamp: 'الآن (جديد)',
      employeeName: isSalesCashier ? 'أحمد الصنعاني (بائع)' : 'مسؤول المبيعات',
      whatsappReceiptSent: true,
      receiptSentAt: 'الآن',
      insuranceDetails: insDetails,
      installmentNotes: newOrderCustomerGroup === 'دفعات وأقساط' ? newOrderInstallmentNotes : undefined,
      creditNotes: newOrderCustomerGroup === 'آجل / حسابات مدينة' ? newOrderCreditNotes : undefined,
      accountingVoucherNo: nextVoucherNo,
      syncedToGoogleSheets: true,
      sheetsSyncedAt: 'الآن'
    };

    setOrders((prev) => [newOrder, ...prev]);
    syncOrderToGoogleSheets(newOrder);

    // Create Accounting Journal Entry
    const newJournal: AccountingJournalEntry = {
      id: `jrn-${Date.now()}`,
      voucherNo: nextVoucherNo,
      date: '2026/09/29',
      invoiceNo: nextInvoiceNumber,
      customerName: newOrderCustomerName.trim(),
      customerGroup: newOrderCustomerGroup,
      debitAccount:
        newOrderCustomerGroup === 'تأمين صحي'
          ? `حـ/ الصندوق (${calculatedCopayAmount.toLocaleString()} ر.ي) + حـ/ ذمم ${selectedInsuranceCo?.name}`
          : newOrderCustomerGroup === 'آجل / حسابات مدينة'
          ? `حـ/ مدينون - ${newOrderCustomerName}`
          : 'حـ/ الصندوق النقدي للفرع',
      creditAccount: 'حـ/ إيرادات مبيعات البصريات والسمعيات',
      amountYER: netPayableAmount,
      description: `إثبات مبيعات ${newOrderType} - فاتورة ${nextInvoiceNumber}`,
      status: 'مرحل للنظام المحاسبي',
      syncedToSheets: true,
      timestamp: 'الآن'
    };

    setJournalEntries((prev) => [newJournal, ...prev]);

    setPosSuccessAlert({
      invoiceNo: nextInvoiceNumber,
      customerName: newOrderCustomerName,
      phone: newOrderCustomerPhone,
      amount: netPayableAmount,
      customerGroup: newOrderCustomerGroup,
      orderObj: newOrder
    });

    // Reset Form
    setNewOrderCustomerName('');
    setNewOrderCustomerPhone('');
    setNewOrderItems('');
    setInsuranceCardNo('');
    setInsuranceApprovalRef('');
    setNewOrderInstallmentNotes('');
    setNewOrderCreditNotes('');
  };

  const handleUpdateOrderStatus = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          const nextStatus =
            o.status === 'بانتظار الصرف'
              ? 'قيد التجهيز بالمخازن'
              : o.status === 'قيد التجهيز بالمخازن'
              ? 'جاهز للاستلام'
              : 'تم التسليم';
          return { ...o, status: nextStatus };
        }
        return o;
      })
    );
  };

  const handleAddInsuranceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInsName || !newInsCode) return;
    const newCo: InsuranceCompany = {
      id: `ins-${Date.now()}`,
      name: newInsName,
      code: newInsCode,
      defaultDiscountPercent: Number(newInsDiscount) || 15,
      defaultCopayPercent: Number(newInsCopay) || 20,
      contactPerson: newInsContact || 'مسؤول التأمين',
      phone: newInsPhone || '770000000',
      activeClaimsCount: 0,
      status: 'نشط'
    };
    setInsuranceCompanies((prev) => [...prev, newCo]);
    setShowAddInsuranceModal(false);
    setNewInsName('');
    setNewInsCode('');
  };

  const handleAddEmployeeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmpName || !newEmpPhone) return;
    const newEmp: EmployeeInfo = {
      id: `emp-${Date.now()}`,
      name: newEmpName,
      phone: newEmpPhone,
      role: newEmpRole,
      branch: newEmpBranch,
      status: 'نشط',
      hireDate: '2026/09/29'
    };
    setEmployees((prev) => [...prev, newEmp]);
    setShowAddEmployeeModal(false);
    setNewEmpName('');
    setNewEmpPhone('');
  };

  const handleAddBankSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBankName || !newBankAccount) return;
    const newBank: BankEntity = {
      id: `bnk-${Date.now()}`,
      name: newBankName,
      accountNumber: newBankAccount,
      accountHolder: newBankHolder,
      branchLinked: newBankBranch,
      status: 'نشط'
    };
    setBanksList((prev) => [...prev, newBank]);
    setShowAddBankModal(false);
    setNewBankName('');
    setNewBankAccount('');
  };

  const handleSyncAllToSheets = () => {
    setOrders((prev) =>
      prev.map((o) => ({ ...o, syncedToGoogleSheets: true, sheetsSyncedAt: 'الآن' }))
    );
    setJournalEntries((prev) =>
      prev.map((j) => ({ ...j, syncedToSheets: true }))
    );
    setSheetsSyncSuccessMessage('تم ترحيل وتحديث كافة الفواتير وسندات القيود في جداول بيانات Google بنجاح.');
    setTimeout(() => setSheetsSyncSuccessMessage(null), 4000);
  };

  // Filter orders based on role & branch
  const filteredOrders = orders.filter((o) => {
    if (isSalesCashier) {
      return o.branch.includes('الزبيري');
    }
    if (selectedBranch === 'الكل') return true;
    return o.branch.includes(selectedBranch);
  });

  // Calculate totals strictly according to permissions
  const totalSalesYER = orders.reduce((sum, o) => sum + o.amountYER, 0);
  const totalInsuranceClaimsYER = orders
    .filter((o) => o.customerGroup === 'تأمين صحي' && o.insuranceDetails)
    .reduce((sum, o) => sum + (o.insuranceDetails?.insuranceClaimAmountYER || 0), 0);
  const totalPatientCopayYER = orders
    .filter((o) => o.customerGroup === 'تأمين صحي' && o.insuranceDetails)
    .reduce((sum, o) => sum + (o.insuranceDetails?.patientCopayAmountYER || 0), 0);
  const totalCreditReceivablesYER = orders
    .filter((o) => o.customerGroup === 'آجل / حسابات مدينة')
    .reduce((sum, o) => sum + o.amountYER, 0);
  const estimatedNetProfitYER = Math.round(totalSalesYER * 0.58);

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8">
      
      {/* Header & Role Context Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl lg:text-3xl font-bold text-white font-display">
              {isSalesCashier
                ? 'واجهة الكاشير والمبيعات السريعة والطباعة الحرارية'
                : 'لوحة العمليات والتقارير المالية ومجموعات العملاء والتأمين'}
            </h1>
            <span
              className={`text-xs px-3 py-1 rounded-full font-bold border ${
                isAlmubarazi
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                  : isSupervisor
                  ? 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
              }`}
            >
              {permissions.roleBadge}
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            {isSalesCashier
              ? 'تسجيل فواتير الزبائن (نقداً، تأمين صحي، دفعات، آجل) مع الطباعة الحرارية والمشاركة المباشرة'
              : 'متابعة فواتير التأمين الصحي، سندات القيد المحاسبي، الترحيل إلى Google Sheets، وإدارة الموظفين والبنوك'}
          </p>
        </div>

        {/* Action Buttons for Admin */}
        {isAlmubarazi && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowAddInsuranceModal(true)}
              className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-teal-500/50 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm"
            >
              <ShieldCheck className="w-4 h-4 text-teal-400" />
              <span>إضافة شركة تأمين</span>
            </button>

            <button
              onClick={() => setShowSheetsConfigModal(true)}
              className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-green-500/50 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm"
              title="إعدادات الربط مع Google Sheets API والمفتاح والرابط"
            >
              <FileSpreadsheet className="w-4 h-4 text-green-400" />
              <span>إعدادات رابط ومفتاح Google Sheets</span>
            </button>

            <button
              onClick={handleSyncAllToSheets}
              className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-emerald-500/50 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span>ترحيل الكل لـ Google Sheets</span>
            </button>
          </div>
        )}
      </div>

      {sheetsSyncSuccessMessage && (
        <div className="mb-6 p-4 rounded-2xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{sheetsSyncSuccessMessage}</span>
        </div>
      )}

      {/* Security Banner for Sales Cashier */}
      {isSalesCashier && (
        <div className="mb-6 p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">واجهة البائع الميسرة المباشرة</div>
              <div className="text-xs text-slate-400">
                تسجيل فواتير الزبائن (نقداً / تأمين صحي / دفعات / آجل)، إرسال الإشعارات، وطباعة الفاتورة الحرارية 80mm فوراً.
              </div>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-1 text-[11px] text-emerald-400 bg-emerald-900/40 px-3 py-1.5 rounded-lg border border-emerald-500/20">
            <Lock className="w-3.5 h-3.5" />
            <span>حظر أرباح المؤسسة وإجماليات الفروع مفعّل</span>
          </div>
        </div>
      )}

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2 border-b border-slate-800">
        <button
          onClick={() => setActiveTab('sales_pos')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
            activeTab === 'sales_pos'
              ? 'bg-teal-500 text-slate-950 shadow-lg shadow-teal-500/20 font-semibold'
              : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Receipt className="w-4 h-4" />
          <span>واجهة المبيعات السريعة (POS) والطباعة</span>
        </button>

        <button
          onClick={() => setActiveTab('orders')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
            activeTab === 'orders'
              ? 'bg-teal-500 text-slate-950 shadow-lg shadow-teal-500/20 font-semibold'
              : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>سجل فواتير العملاء ({filteredOrders.length})</span>
        </button>

        {!isSalesCashier && (
          <button
            onClick={() => setActiveTab('customer_groups')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'customer_groups'
                ? 'bg-teal-500 text-slate-950 shadow-lg shadow-teal-500/20 font-semibold'
                : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>مجموعات العملاء والربط المحاسبي</span>
          </button>
        )}

        {!isSalesCashier && (
          <button
            onClick={() => setActiveTab('insurance')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'insurance'
                ? 'bg-teal-500 text-slate-950 shadow-lg shadow-teal-500/20 font-semibold'
                : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>شركات التأمين الصحي والمطالبات</span>
          </button>
        )}

        {!isSalesCashier && (
          <button
            onClick={() => setActiveTab('accounting_sheets')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'accounting_sheets'
                ? 'bg-teal-500 text-slate-950 shadow-lg shadow-teal-500/20 font-semibold'
                : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>الترحيل المحاسبي وجداول Google</span>
          </button>
        )}

        {!isSalesCashier && (
          <button
            onClick={() => setActiveTab('customers')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'customers'
                ? 'bg-teal-500 text-slate-950 shadow-lg shadow-teal-500/20 font-semibold'
                : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Phone className="w-4 h-4" />
            <span>دليل العملاء للمتابعة والتسويق</span>
          </button>
        )}

        {isAlmubarazi && (
          <button
            onClick={() => setActiveTab('management')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'management'
                ? 'bg-teal-500 text-slate-950 shadow-lg shadow-teal-500/20 font-semibold'
                : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>إدارة الموظفين والبنوك والشركات</span>
          </button>
        )}
      </div>

      {/* MACRO FINANCIAL CARDS (Strictly for Al-Mubarazi General Admin) */}
      {isAlmubarazi && activeTab !== 'sales_pos' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-900/50 border border-slate-800 relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-400 font-semibold">إجمالي المبيعات المحققة</span>
              <DollarSign className="w-5 h-5 text-amber-400" />
            </div>
            <div className="text-2xl font-black text-white font-mono-numbers">
              {totalSalesYER.toLocaleString()} <span className="text-xs text-amber-400 font-normal">ريال يمني</span>
            </div>
            <div className="text-[11px] text-emerald-400 mt-2 flex items-center gap-1 font-semibold">
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>معدل نمو +24% مقارنة بالشهر السابق</span>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-900/50 border border-slate-800 relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-400 font-semibold">ذمم مطالبات التأمين الصحي</span>
              <ShieldCheck className="w-5 h-5 text-teal-400" />
            </div>
            <div className="text-2xl font-black text-teal-400 font-mono-numbers">
              {totalInsuranceClaimsYER.toLocaleString()} <span className="text-xs text-teal-300 font-normal">ريال يمني</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-2 font-mono-numbers">
              تحمل المرضى المحصل نقداً: <span className="text-white font-bold">{totalPatientCopayYER.toLocaleString()} ريال</span>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-900/50 border border-slate-800 relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-400 font-semibold">الربح الصافي التقديري</span>
              <Sparkles className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="text-2xl font-black text-emerald-400 font-mono-numbers">
              {estimatedNetProfitYER.toLocaleString()} <span className="text-xs text-emerald-300 font-normal">ريال يمني</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-2 font-mono-numbers">
              هامش ربح إجمالي: <span className="text-emerald-400 font-bold">58.4%</span>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-900/50 border border-slate-800 relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-400 font-semibold">الحسابات المدينة والآجل</span>
              <FileText className="w-5 h-5 text-blue-400" />
            </div>
            <div className="text-2xl font-black text-blue-400 font-mono-numbers">
              {totalCreditReceivablesYER.toLocaleString()} <span className="text-xs text-blue-300 font-normal">ريال يمني</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-2">
              حسابات معتمدة تستحق خلال الشهر
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: FAST SALES POS INTERFACE WITH CUSTOMER GROUPS & INSURANCE */}
      {activeTab === 'sales_pos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Fast Entry Form (Left / Main) */}
          <div className="lg:col-span-7 bg-slate-900/80 border border-slate-800 rounded-3xl p-6 lg:p-8 shadow-xl relative overflow-hidden">
            
            <div className="flex items-center justify-between pb-5 border-b border-slate-800 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-teal-500/20 text-teal-400 flex items-center justify-center">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">تسجيل مبيعات جديدة وإصدار الفاتورة الحرارية</h2>
                  <p className="text-xs text-slate-400">إدخال بيانات العميل، تحديد مجموعة السداد، واحتساب التأمين آلياً</p>
                </div>
              </div>
              <span className="text-xs font-mono-numbers text-teal-400 bg-teal-950/60 px-3 py-1 rounded-lg border border-teal-500/30">
                صنعاء - شارع الزبيري
              </span>
            </div>

            {posSuccessAlert && (
              <div className="mb-6 p-4 rounded-2xl bg-teal-500/10 border border-teal-500/30 flex items-start justify-between gap-3 animate-fadeIn">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-teal-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-bold text-teal-200">
                      تم تسجيل الفاتورة بنجاح ({posSuccessAlert.invoiceNo}) - فئة: {posSuccessAlert.customerGroup}
                    </div>
                    <div className="text-xs text-slate-300 mt-1">
                      العميل: <span className="font-semibold text-white">{posSuccessAlert.customerName}</span> | الهاتف: <span className="font-mono-numbers text-emerald-400 font-bold">{posSuccessAlert.phone}</span> | الصافي: <span className="font-mono-numbers text-amber-300 font-bold">{posSuccessAlert.amount.toLocaleString()} ريال</span>
                    </div>
                    
                    <div className="mt-3 flex items-center gap-2">
                      <button
                        onClick={() => setSelectedOrderForReceipt(posSuccessAlert.orderObj)}
                        className="px-3 py-1.5 rounded-xl bg-teal-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-sm hover:bg-teal-400 transition-all"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>معاينة وطباعة الفاتورة الحرارية</span>
                      </button>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setPosSuccessAlert(null)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <form onSubmit={handleCreateOrderPOS} className="space-y-4">
              
              {/* Customer Group Selector with Quick Add */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-slate-300">
                    مجموعة وفئة العميل وطريقة السداد <span className="text-rose-400">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowAddCustomGroupQuick(true)}
                    className="text-[11px] text-teal-400 hover:text-teal-300 font-semibold flex items-center gap-1 hover:underline"
                  >
                    <Plus className="w-3 h-3" />
                    <span>إضافة فئة عملاء جديدة</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {availableCustomerGroups.map((grp) => (
                    <button
                      key={grp}
                      type="button"
                      onClick={() => {
                        setNewOrderCustomerGroup(grp);
                        if (grp === 'كبار العملاء VIP') {
                          setInsuranceDiscountPercent(20);
                        }
                      }}
                      className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border text-center ${
                        newOrderCustomerGroup === grp
                          ? 'bg-teal-500 text-slate-950 border-teal-400 shadow-md shadow-teal-500/20'
                          : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      {grp}
                    </button>
                  ))}
                </div>
              </div>

              {/* Customer Name & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    اسم العميل الكامل <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: يحيى صالح الحيمي"
                    value={newOrderCustomerName}
                    onChange={(e) => setNewOrderCustomerName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-400 focus:ring-1 focus:ring-teal-400 text-sm text-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    رقم هاتف العميل (واتساب للمتابعة والإشعار) <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      required
                      placeholder="770000000 أو 730000000"
                      value={newOrderCustomerPhone}
                      onChange={(e) => setNewOrderCustomerPhone(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-400 focus:ring-1 focus:ring-teal-400 text-sm font-mono-numbers text-white outline-none text-left dir-ltr"
                    />
                    <Phone className="w-4 h-4 text-slate-500 absolute right-3 top-3 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* SPECIAL SECTION: HEALTH INSURANCE FORM */}
              {newOrderCustomerGroup === 'تأمين صحي' && (
                <div className="p-4 rounded-2xl bg-teal-950/40 border border-teal-500/30 space-y-3 animate-fadeIn">
                  <div className="flex items-center justify-between border-b border-teal-500/20 pb-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-teal-300">
                      <ShieldCheck className="w-4 h-4 text-teal-400" />
                      <span>بيانات وثيقة التأمين الطبي والموافقة</span>
                    </div>
                    <span className="text-[10px] text-teal-400 bg-teal-900/50 px-2 py-0.5 rounded border border-teal-500/30">
                      احتساب آلي لنسبة التحمل والخصم
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        الشركة المؤمنة
                      </label>
                      <select
                        value={selectedInsuranceCompanyId}
                        onChange={(e) => {
                          const coId = e.target.value;
                          setSelectedInsuranceCompanyId(coId);
                          const found = insuranceCompanies.find((c) => c.id === coId);
                          if (found) {
                            setInsuranceDiscountPercent(found.defaultDiscountPercent);
                            setInsuranceCopayPercent(found.defaultCopayPercent);
                          }
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-teal-400"
                      >
                        {insuranceCompanies.map((co) => (
                          <option key={co.id} value={co.id}>
                            {co.name} ({co.code})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        الرقم التأميني (ID / Member No) <span className="text-rose-400">*</span>
                      </label>
                      <input
                        type="text"
                        required={newOrderCustomerGroup === 'تأمين صحي'}
                        placeholder="مثال: UIC-882910-YEM"
                        value={insuranceCardNo}
                        onChange={(e) => setInsuranceCardNo(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-teal-400 font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        رقم الموافقة الطبية
                      </label>
                      <input
                        type="text"
                        placeholder="APPR-2026-9012"
                        value={insuranceApprovalRef}
                        onChange={(e) => setInsuranceApprovalRef(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-teal-400 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        تاريخ الموافقة
                      </label>
                      <input
                        type="text"
                        value={insuranceApprovalDate}
                        onChange={(e) => setInsuranceApprovalDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-teal-400 font-mono-numbers"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        كود الإجراء / التشخيص
                      </label>
                      <input
                        type="text"
                        value={insuranceProcedureCode}
                        onChange={(e) => setInsuranceProcedureCode(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-teal-400 font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-teal-500/20 text-center">
                    <div className="p-2 rounded-lg bg-slate-950/80">
                      <div className="text-[10px] text-slate-400">نسبة الخصم</div>
                      <div className="text-xs font-bold text-amber-400 font-mono-numbers">%{insuranceDiscountPercent}</div>
                      <div className="text-[10px] text-slate-500">(-{calculatedDiscountAmount.toLocaleString()} ر.ي)</div>
                    </div>

                    <div className="p-2 rounded-lg bg-slate-950/80">
                      <div className="text-[10px] text-slate-400">نسبة التحمل</div>
                      <div className="text-xs font-bold text-teal-400 font-mono-numbers">%{insuranceCopayPercent}</div>
                      <div className="text-[10px] text-slate-500">(يدفعه العميل)</div>
                    </div>

                    <div className="p-2 rounded-lg bg-teal-900/40 border border-teal-500/30">
                      <div className="text-[10px] text-teal-300 font-semibold">تحمل العميل كاش</div>
                      <div className="text-xs font-black text-white font-mono-numbers">{calculatedCopayAmount.toLocaleString()} ر.ي</div>
                    </div>

                    <div className="p-2 rounded-lg bg-blue-900/40 border border-blue-500/30">
                      <div className="text-[10px] text-blue-300 font-semibold">مطالبة شركة التأمين</div>
                      <div className="text-xs font-black text-white font-mono-numbers">{calculatedInsuranceClaimAmount.toLocaleString()} ر.ي</div>
                    </div>
                  </div>
                </div>
              )}

              {/* SPECIAL SECTION: INSTALLMENTS */}
              {newOrderCustomerGroup === 'دفعات وأقساط' && (
                <div className="p-3.5 rounded-2xl bg-amber-950/30 border border-amber-500/30 space-y-2 animate-fadeIn text-xs">
                  <div className="font-bold text-amber-300 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-amber-400" />
                    <span>ملاحظات وجدولة الدفعات والأقساط</span>
                  </div>
                  <input
                    type="text"
                    placeholder="مثال: دفعة أولى 10,000 ريال والمتبقي 14,000 ريال عند الاستلام"
                    value={newOrderInstallmentNotes}
                    onChange={(e) => setNewOrderInstallmentNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-amber-400 text-xs"
                  />
                </div>
              )}

              {/* SPECIAL SECTION: CREDIT */}
              {newOrderCustomerGroup === 'آجل / حسابات مدينة' && (
                <div className="p-3.5 rounded-2xl bg-blue-950/30 border border-blue-500/30 space-y-2 animate-fadeIn text-xs">
                  <div className="font-bold text-blue-300 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-blue-400" />
                    <span>بيانات الحساب الآجل والجهة الضامنة</span>
                  </div>
                  <input
                    type="text"
                    placeholder="مثال: جهة العمل: مستشفى نور اليمن - استحقاق نهاية الشهر"
                    value={newOrderCreditNotes}
                    onChange={(e) => setNewOrderCreditNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-blue-400 text-xs"
                  />
                </div>
              )}

              {/* Product & Branch */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    تصنيف المنتج الأساسي <span className="text-rose-400">*</span>
                  </label>
                  <select
                    value={newOrderType}
                    onChange={(e) => setNewOrderType(e.target.value as BranchOrder['type'])}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-400 focus:ring-1 focus:ring-teal-400 text-sm text-white outline-none"
                  >
                    <option value="بصريات (ضد ليزر)">عدسات ضد الليزر وأشعة الشاشات (Blue-Cut)</option>
                    <option value="بصريات (ضد كسر)">عدسات ضد الكسر والصدمات (Polycarbonate)</option>
                    <option value="عدسات لاصقة">العدسات اللاصقة التجميلية والطبية</option>
                    <option value="نظارات شمسية">النظارات الشمسية المستقطبة (Polarized UV400)</option>
                    <option value="سمعيات ReSound">سماعات ReSound الدنماركية المخفية</option>
                    <option value="باقة متكاملة">باقة فحص وتجهيز متكاملة</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    الفرع الصادر منه الفاتورة
                  </label>
                  <select
                    value={newOrderBranch}
                    onChange={(e) => setNewOrderBranch(e.target.value)}
                    disabled={isSalesCashier}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-400 focus:ring-1 focus:ring-teal-400 text-sm text-white outline-none disabled:opacity-75"
                  >
                    <option value="الفرع الرئيسي (شارع الزبيري)">الفرع الرئيسي (شارع الزبيري - جوار مستشفى نور اليمن)</option>
                    <option value="فرع حدة">فرع حدة</option>
                    <option value="فرع التحرير">فرع التحرير</option>
                    <option value="فرع الستين">فرع الستين</option>
                  </select>
                </div>
              </div>

              {/* Item Details */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  تفاصيل الوصفة الطبية / قياسات النظر / الإطار
                </label>
                <input
                  type="text"
                  placeholder="مثال: فحص كمبيوتري + إطار مرن خفيف + عدسات مضغوطة Hi-Index 1.61"
                  value={newOrderItems}
                  onChange={(e) => setNewOrderItems(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-400 focus:ring-1 focus:ring-teal-400 text-sm text-white outline-none"
                />
              </div>

              {/* Financials: Total, Paid, Remaining & Payment Method */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    المبلغ الإجمالي الكلي (ريال) <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    step={500}
                    value={newOrderGrossAmount}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setNewOrderGrossAmount(val);
                      if (newOrderCustomerGroup !== 'دفعات وأقساط' && newOrderCustomerGroup !== 'آجل / حسابات مدينة') {
                        setNewOrderPaidAmount(val);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 text-sm font-bold font-mono-numbers text-amber-400 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-emerald-300 mb-1">
                    المبلغ الواصل (المسدد نقداً) <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    step={500}
                    value={newOrderCustomerGroup === 'تأمين صحي' ? calculatedCopayAmount : newOrderPaidAmount}
                    onChange={(e) => setNewOrderPaidAmount(Number(e.target.value))}
                    disabled={newOrderCustomerGroup === 'تأمين صحي'}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-emerald-500/50 focus:border-emerald-400 text-sm font-bold font-mono-numbers text-emerald-400 outline-none disabled:opacity-80"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    المبلغ المتبقي (الآجل)
                  </label>
                  <div className={`px-3 py-2 rounded-xl bg-slate-900 border font-mono-numbers font-bold text-sm flex items-center justify-between ${
                    (newOrderCustomerGroup === 'تأمين صحي'
                      ? 0
                      : Math.max(0, newOrderGrossAmount - newOrderPaidAmount)) > 0
                      ? 'border-amber-500/50 text-amber-300'
                      : 'border-slate-800 text-slate-400'
                  }`}>
                    <span>
                      {(newOrderCustomerGroup === 'تأمين صحي'
                        ? 0
                        : Math.max(0, newOrderGrossAmount - newOrderPaidAmount)
                      ).toLocaleString()}
                    </span>
                    <span className="text-[10px] font-sans font-normal text-slate-500">ريال</span>
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  طريقة السداد المباشر <span className="text-rose-400">*</span>
                </label>
                <select
                  value={newOrderPayment}
                  onChange={(e) => setNewOrderPayment(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-400 focus:ring-1 focus:ring-teal-400 text-sm text-white outline-none"
                >
                  <option value="نقداً">نقداً (في صندوق الفرع)</option>
                  <option value="بنك الكريمي للتمويل الأصغر">إيداع / تحويل بنك الكريمي (3001899201)</option>
                  <option value="بنك التضامن الإسلامي">إيداع / تحويل بنك التضامن (1102948201)</option>
                  <option value="محفظة ون كاش OneCash">محفظة ون كاش الرقمية (770375650)</option>
                  <option value="شبكة النجم للحوالات">شبكة النجم للحوالات المالية</option>
                </select>
              </div>

              <div className="pt-3">
                <button
                  type="submit"
                  className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-teal-500/20 transition-all cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>تسجيل الفاتورة وإصدار الإيصال الحراري وترحيل القيد</span>
                </button>
              </div>

            </form>
          </div>

          {/* Recent Orders in Current Shift & Quick Print Panel (Right) */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            
            <div className="p-5 rounded-3xl bg-slate-900/80 border border-slate-800">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-teal-400" />
                  <h3 className="text-sm font-bold text-white">فواتير الوردية الحالية</h3>
                </div>
                <span className="text-xs text-slate-400 font-mono-numbers">{filteredOrders.length} فواتير</span>
              </div>

              <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                {filteredOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800/80 hover:border-slate-700 transition-all flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-1.5">
                          <span>{ord.customerName}</span>
                          <span className="text-[10px] text-teal-400 font-mono-numbers">({ord.invoiceNo})</span>
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3 text-emerald-400" />
                          <span className="font-mono-numbers text-emerald-300 font-medium">{ord.customerPhone}</span>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-md font-semibold ${
                          ord.customerGroup === 'تأمين صحي'
                            ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                            : ord.customerGroup === 'دفعات وأقساط'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : ord.customerGroup === 'آجل / حسابات مدينة'
                            ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {ord.customerGroup}
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-300 line-clamp-1">
                      {ord.items}
                    </div>

                    {ord.customerGroup === 'تأمين صحي' && ord.insuranceDetails && (
                      <div className="text-[10.5px] text-teal-400 bg-teal-950/50 px-2 py-1 rounded border border-teal-500/20 flex items-center justify-between">
                        <span>{ord.insuranceDetails.insuranceCompanyName}</span>
                        <span className="font-mono-numbers font-bold">تحمل: {ord.insuranceDetails.patientCopayAmountYER.toLocaleString()} ر.ي</span>
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-900 text-xs space-y-1">
                      <div className="grid grid-cols-3 gap-1 text-[10.5px] font-mono-numbers bg-slate-900/60 p-2 rounded-xl">
                        <div>
                          <span className="text-slate-500 font-sans block text-[9px]">الإجمالي:</span>
                          <span className="font-bold text-white">{(ord.grossAmountYER || ord.amountYER).toLocaleString()}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 font-sans block text-[9px]">الواصل:</span>
                          <span className="font-bold text-emerald-400">
                            {(ord.paidAmountYER !== undefined
                              ? ord.paidAmountYER
                              : ord.customerGroup === 'تأمين صحي' && ord.insuranceDetails
                              ? ord.insuranceDetails.patientCopayAmountYER
                              : ord.amountYER
                            ).toLocaleString()}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 font-sans block text-[9px]">المتبقي:</span>
                          <span className={`font-bold ${(ord.remainingAmountYER || 0) > 0 ? 'text-amber-400' : 'text-slate-400'}`}>
                            {(ord.remainingAmountYER || 0).toLocaleString()}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-slate-400 font-sans">
                          {ord.branch}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setSelectedOrderForReceipt(ord)}
                            className="px-2.5 py-1 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 text-[11px] font-semibold flex items-center gap-1 transition-colors border border-teal-500/20"
                          >
                            <Printer className="w-3 h-3" />
                            <span>إيصال</span>
                          </button>

                          <button
                            onClick={() => handleUpdateOrderStatus(ord.id)}
                            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold transition-colors"
                          >
                            {ord.status}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Location Badge */}
            <div className="p-4 rounded-2xl bg-slate-900/40 border border-slate-800/80 flex items-center gap-3">
              <MapPin className="w-5 h-5 text-teal-400 shrink-0" />
              <div className="text-xs text-slate-400">
                <span className="text-slate-200 font-semibold">مركز المبرزي للبصريات والسمعيات:</span> صنعاء - شارع الزبيري جوار مستشفى نور اليمن للعيون (هاتف: 733367588 | واتس: 770375650)
              </div>
            </div>

          </div>

        </div>
      )}

      {/* TAB 2: FULL ORDERS TABLE WITH GROUPS & PRINTING */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          
          {/* Filter Bar */}
          {!isSalesCashier && (
            <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900 border border-slate-800 flex-wrap">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-teal-400" />
                <span className="text-xs font-bold text-slate-300">تصفية حسب الفرع:</span>
                {['الكل', 'الزبيري', 'حدة', 'التحرير', 'الستين'].map((br) => (
                  <button
                    key={br}
                    onClick={() => setSelectedBranch(br)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                      selectedBranch === br
                        ? 'bg-teal-500 text-slate-950'
                        : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {br}
                  </button>
                ))}
              </div>

              <div className="text-xs text-slate-400 font-mono-numbers">
                عدد الفواتير المعروضة: <span className="text-white font-bold">{filteredOrders.length}</span>
              </div>
            </div>
          )}

          {/* Orders Table */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 uppercase font-semibold">
                  <tr>
                    <th className="px-6 py-4">رقم الفاتورة والعميل</th>
                    <th className="px-6 py-4">العميل ورقم الفاتورة</th>
                    <th className="px-6 py-4">المجموعة ورقم الهاتف</th>
                    <th className="px-6 py-4">الفرع والصنف والمواصفات</th>
                    <th className="px-6 py-4">الإجمالي / الواصل / المتبقي</th>
                    <th className="px-6 py-4">الترحيل المحاسبي</th>
                    <th className="px-6 py-4 text-center">طباعة وإشعار</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-800/30 transition-colors">
                      
                      <td className="px-6 py-4">
                        <div className="font-bold text-white text-sm">{ord.customerName}</div>
                        <div className="text-[11px] font-mono-numbers text-teal-400">{ord.invoiceNo}</div>
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`inline-block text-[10px] px-2 py-0.5 rounded font-semibold mb-1 ${
                            ord.customerGroup === 'تأمين صحي'
                              ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                              : ord.customerGroup === 'دفعات وأقساط'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : ord.customerGroup === 'آجل / حسابات مدينة'
                              ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {ord.customerGroup}
                        </span>
                        <a
                          href={`https://wa.me/967${ord.customerPhone}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 text-emerald-400 font-mono-numbers font-semibold hover:underline"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>{ord.customerPhone}</span>
                        </a>
                      </td>

                      <td className="px-6 py-4 max-w-xs">
                        <div className="text-slate-200 font-medium">{ord.type}</div>
                        <div className="text-[11px] text-slate-400 line-clamp-1">{ord.items}</div>
                        {ord.customerGroup === 'تأمين صحي' && ord.insuranceDetails && (
                          <div className="text-[10px] text-teal-400 font-mono mt-0.5">
                            {ord.insuranceDetails.insuranceCompanyName} (بطاقة: {ord.insuranceDetails.insuranceCardNumber})
                          </div>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <div className="space-y-0.5 font-mono-numbers text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-500 text-[10px] font-sans">الإجمالي:</span>
                            <span className="font-bold text-white">{(ord.grossAmountYER || ord.amountYER).toLocaleString()} ر.ي</span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-500 text-[10px] font-sans">الواصل:</span>
                            <span className="font-bold text-emerald-400">
                              {(ord.paidAmountYER !== undefined
                                ? ord.paidAmountYER
                                : ord.customerGroup === 'تأمين صحي' && ord.insuranceDetails
                                ? ord.insuranceDetails.patientCopayAmountYER
                                : ord.amountYER
                              ).toLocaleString()} ر.ي
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 pt-0.5">
                            <span className="text-slate-500 text-[10px] font-sans">المتبقي:</span>
                            <span className={`font-bold ${(ord.remainingAmountYER || 0) > 0 ? 'text-amber-400' : 'text-slate-400'}`}>
                              {(ord.remainingAmountYER || 0).toLocaleString()} ر.ي
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1 text-slate-300 text-[11px]">
                          <FileSpreadsheet className="w-3.5 h-3.5 text-green-400" />
                          <span>{ord.syncedToGoogleSheets ? 'مرحل لـ Google Sheets' : 'بانتظار الترحيل'}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">{ord.accountingVoucherNo || 'VCH-AUTO'}</div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => setSelectedOrderForReceipt(ord)}
                            title="معاينة وطباعة الفاتورة الحرارية"
                            className="p-2 rounded-xl bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border border-teal-500/20 transition-all"
                          >
                            <Printer className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => {
                              setSelectedOrderForReceipt(ord);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-[11px] transition-all"
                          >
                            تفاصيل
                          </button>
                        </div>
                      </td>

                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* TAB: CUSTOMER GROUPS & ACCOUNTING LINKS */}
      {!isSalesCashier && activeTab === 'customer_groups' && (
        <CustomerGroupsManager insuranceCompanies={insuranceCompanies} />
      )}

      {/* TAB 3: INSURANCE COMPANIES & CLAIMS MANAGEMENT */}
      {!isSalesCashier && activeTab === 'insurance' && (
        <div className="space-y-6">
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-3xl bg-slate-900 border border-slate-800">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-teal-400" />
                <span>إدارة شركات التأمين الصحي المعتمدة والمطالبات</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                تحديد نسب الخصم والتحمل، وإصدار كشوفات المطالبات التأمينية الموجهة للشركات
              </p>
            </div>

            <button
              onClick={() => setShowAddInsuranceModal(true)}
              className="px-3.5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-teal-500/20"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة شركة تأمين</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {insuranceCompanies.map((co) => (
              <div
                key={co.id}
                className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono text-teal-400 bg-teal-950 px-2 py-0.5 rounded border border-teal-500/30">
                      {co.code}
                    </span>
                    <span className="text-[10px] text-emerald-400 font-semibold">{co.status}</span>
                  </div>

                  <h3 className="text-sm font-bold text-white">{co.name}</h3>
                  <div className="text-xs text-slate-400 mt-2">
                    المسؤول: <span className="text-slate-200">{co.contactPerson}</span>
                  </div>
                  <div className="text-xs text-slate-400 mt-1 flex items-center gap-1 font-mono-numbers">
                    <Phone className="w-3 h-3 text-teal-400" />
                    <span>{co.phone}</span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>خصم المركز المعتمد:</span>
                    <span className="font-bold text-amber-400 font-mono-numbers">%{co.defaultDiscountPercent}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>نسبة تحمل المريض:</span>
                    <span className="font-bold text-teal-400 font-mono-numbers">%{co.defaultCopayPercent}</span>
                  </div>
                  <div className="flex justify-between text-slate-400 font-semibold pt-1 border-t border-slate-800">
                    <span>المطالبات المسجلة:</span>
                    <span className="text-white font-mono-numbers">{co.activeClaimsCount} مطالبة</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

        </div>
      )}

      {/* TAB 4: ACCOUNTING JOURNAL ENTRIES & GOOGLE SHEETS EXPORT */}
      {!isSalesCashier && activeTab === 'accounting_sheets' && (
        <div className="space-y-6">
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-3xl bg-slate-900 border border-slate-800">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-green-400" />
                <span>الترحيل المحاسبي وتكامل جداول بيانات Google (Google Sheets)</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                سندات القيود المحاسبية اليومية وترحيل المبيعات والتأمين إلى الشيت السحابي تلقائياً
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleSyncAllToSheets}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-400 hover:to-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-all shadow-md"
              >
                <RefreshCw className="w-4 h-4" />
                <span>مزامنة وترحيل كافة القيود الآن</span>
              </button>
            </div>
          </div>

          {/* Google Sheets Simulation Card */}
          <div className="p-5 rounded-3xl bg-slate-950 border border-slate-800 font-mono text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3 text-slate-400">
              <div className="flex items-center gap-2 text-green-400 font-bold">
                <FileSpreadsheet className="w-4 h-4" />
                <span>Google Sheets: [Al-Mubarazi_Optics_Sales_Ledger_2026]</span>
              </div>
              <span className="text-[11px] text-slate-500">حالة الربط: متصل ومحدث سحابياً</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-900 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="p-2.5">رقم السند</th>
                    <th className="p-2.5">التاريخ</th>
                    <th className="p-2.5">رقم الفاتورة</th>
                    <th className="p-2.5">العميل والمجموعة</th>
                    <th className="p-2.5">الحساب المدين (من حـ/)</th>
                    <th className="p-2.5">الحساب الدائن (إلى حـ/)</th>
                    <th className="p-2.5">المبلغ (ريال)</th>
                    <th className="p-2.5 text-center">حالة الشيت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900">
                  {journalEntries.map((jrn) => (
                    <tr key={jrn.id} className="hover:bg-slate-900/50">
                      <td className="p-2.5 font-bold text-teal-400">{jrn.voucherNo}</td>
                      <td className="p-2.5 text-slate-400">{jrn.date}</td>
                      <td className="p-2.5 text-slate-300">{jrn.invoiceNo}</td>
                      <td className="p-2.5 font-semibold text-white">
                        {jrn.customerName} <span className="text-[10px] text-slate-400">({jrn.customerGroup})</span>
                      </td>
                      <td className="p-2.5 text-amber-300">{jrn.debitAccount}</td>
                      <td className="p-2.5 text-emerald-300">{jrn.creditAccount}</td>
                      <td className="p-2.5 font-bold text-white font-mono-numbers">{jrn.amountYER.toLocaleString()}</td>
                      <td className="p-2.5 text-center">
                        <span className="px-2 py-0.5 rounded bg-green-500/10 text-green-400 border border-green-500/30 text-[10px]">
                          Synced ✓
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* TAB 5: CUSTOMERS DIRECTORY */}
      {!isSalesCashier && activeTab === 'customers' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-3xl bg-slate-900 border border-slate-800">
            <div>
              <h2 className="text-base font-bold text-white">دليل هواتف العملاء ومجموعاتهم للمتابعة</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                تخزين أرقام العملاء للتواصل وإرسال عروض AIDA الموسمية وإيصالات الفواتير
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <input
                type="text"
                placeholder="بحث بالاسم أو رقم الهاتف..."
                value={customerSearchQuery}
                onChange={(e) => setCustomerSearchQuery(e.target.value)}
                className="w-full px-4 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 outline-none focus:border-teal-400"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3 pointer-events-none" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {orders
              .filter((o) =>
                o.customerName.includes(customerSearchQuery) ||
                o.customerPhone.includes(customerSearchQuery)
              )
              .map((cust) => (
                <div
                  key={cust.id}
                  className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between mb-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-800 text-teal-400 flex items-center justify-center font-bold text-sm">
                        {cust.customerName.charAt(0)}
                      </div>
                      <span className="text-[10px] text-teal-300 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                        {cust.customerGroup}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-white">{cust.customerName}</h3>
                    
                    <div className="flex items-center gap-1 text-emerald-400 text-xs font-mono-numbers font-semibold mt-1">
                      <Phone className="w-3.5 h-3.5" />
                      <span>{cust.customerPhone}</span>
                    </div>

                    <div className="text-xs text-slate-400 mt-2 line-clamp-2">
                      <span className="text-slate-300 font-semibold">الصنف:</span> {cust.items}
                    </div>
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-800/80 flex items-center justify-between gap-2">
                    <span className="text-xs font-mono-numbers font-bold text-amber-400">
                      {cust.amountYER.toLocaleString()} ريال
                    </span>

                    <button
                      onClick={() => setSelectedOrderForReceipt(cust)}
                      className="px-3 py-1.5 rounded-xl bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 text-xs font-semibold flex items-center gap-1.5 transition-all border border-teal-500/20"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>الفاتورة</span>
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* TAB 6: MANAGEMENT OF EMPLOYEES, BANKS & COMPANIES */}
      {isAlmubarazi && activeTab === 'management' && (
        <div className="space-y-8">
          
          {/* Section 1: Employees */}
          <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <User className="w-5 h-5 text-teal-400" />
                  <span>دليل الموظفين وتوزيع الصلاحيات</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  إدارة الموظفين وتحديد مستويات الوصول (المبرزي، مشرف فرع، بائع)
                </p>
              </div>

              <button
                onClick={() => setShowAddEmployeeModal(true)}
                className="px-3.5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-teal-500/20"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة موظف جديد</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {employees.map((emp) => {
                const roleConfig = ROLE_PERMISSIONS_CONFIG[emp.role];
                return (
                  <div
                    key={emp.id}
                    className="p-4 rounded-2xl bg-slate-950 border border-slate-800/80 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded font-bold border ${
                            emp.role === 'almubarazi_admin'
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                              : emp.role === 'branch_supervisor'
                              ? 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          }`}
                        >
                          {roleConfig.roleBadge}
                        </span>
                        <span className="text-[10px] text-emerald-400 font-semibold">{emp.status}</span>
                      </div>

                      <div className="font-bold text-white text-sm">{emp.name}</div>
                      <div className="text-xs text-slate-400 flex items-center gap-1 mt-1 font-mono-numbers">
                        <Phone className="w-3 h-3 text-teal-400" />
                        <span>{emp.phone}</span>
                      </div>
                      <div className="text-xs text-slate-400 mt-1">{emp.branch}</div>
                    </div>

                    <div className="text-[11px] text-slate-500 mt-3 pt-3 border-t border-slate-900 flex items-center justify-between">
                      <span>تاريخ التعيين:</span>
                      <span className="font-mono-numbers">{emp.hireDate}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: Banks */}
          <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-emerald-400" />
                  <span>الحسابات البنكية المعتمدة للمركز</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  أرقام الحسابات البنكية والمحافظ الرقمية المعتمدة لاستلام تحويلات الزبائن
                </p>
              </div>

              <button
                onClick={() => setShowAddBankModal(true)}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-emerald-500/20"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة حساب بنكي</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {banksList.map((bnk) => (
                <div
                  key={bnk.id}
                  className="p-4 rounded-2xl bg-slate-950 border border-slate-800/80 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-emerald-400">{bnk.name}</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1">رقم الحساب / المحفظة:</div>
                    <div className="text-sm font-black text-white font-mono-numbers mt-0.5 tracking-wider">
                      {bnk.accountNumber}
                    </div>
                    <div className="text-xs text-slate-400 mt-1.5">
                      باسم: <span className="text-slate-200">{bnk.accountHolder}</span>
                    </div>
                  </div>

                  <div className="text-[10px] text-teal-400 mt-3 pt-3 border-t border-slate-900">
                    الفرع: {bnk.branchLinked}
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* MODAL: THERMAL RECEIPT PRINTING */}
      {selectedOrderForReceipt && (
        <ThermalReceiptModal
          order={selectedOrderForReceipt}
          onClose={() => setSelectedOrderForReceipt(null)}
          onSyncGoogleSheets={(ord) => {
            setOrders((prev) =>
              prev.map((o) =>
                o.id === ord.id ? { ...o, syncedToGoogleSheets: true } : o
              )
            );
          }}
        />
      )}

      {/* MODAL: ADD INSURANCE COMPANY */}
      {showAddInsuranceModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl animate-scaleUp">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-teal-400" />
                <span>إضافة شركة تأمين صحي معتمدة</span>
              </h3>
              <button onClick={() => setShowAddInsuranceModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddInsuranceSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">اسم شركة التأمين</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: الشركة المتحدة للتأمين"
                  value={newInsName}
                  onChange={(e) => setNewInsName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">رمز الشركة (Code)</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: UIC-YE"
                  value={newInsCode}
                  onChange={(e) => setNewInsCode(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">نسبة الخصم المتفق عليها (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={newInsDiscount}
                    onChange={(e) => setNewInsDiscount(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400 font-mono-numbers"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">نسبة تحمل المؤمن (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={newInsCopay}
                    onChange={(e) => setNewInsCopay(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400 font-mono-numbers"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">مسؤول التواصل</label>
                  <input
                    type="text"
                    placeholder="د. خالد العماري"
                    value={newInsContact}
                    onChange={(e) => setNewInsContact(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">رقم الهاتف</label>
                  <input
                    type="tel"
                    placeholder="770000000"
                    value={newInsPhone}
                    onChange={(e) => setNewInsPhone(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400 font-mono-numbers text-left dir-ltr"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddInsuranceModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-semibold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-500 text-slate-950 font-bold hover:bg-teal-400"
                >
                  إضافة الشركة
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD EMPLOYEE */}
      {showAddEmployeeModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl animate-scaleUp">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-teal-400" />
                <span>إضافة موظف جديد وتحديد الصلاحية</span>
              </h3>
              <button onClick={() => setShowAddEmployeeModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddEmployeeSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">اسم الموظف الكامل</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: حسام محمد العنسي"
                  value={newEmpName}
                  onChange={(e) => setNewEmpName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">رقم الهاتف / الواتساب</label>
                <input
                  type="tel"
                  required
                  placeholder="770000000"
                  value={newEmpPhone}
                  onChange={(e) => setNewEmpPhone(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400 font-mono-numbers text-left dir-ltr"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">مستوى الصلاحية (RBAC)</label>
                <select
                  value={newEmpRole}
                  onChange={(e) => setNewEmpRole(e.target.value as SystemUserRole)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400"
                >
                  <option value="sales_cashier">بائع / كاشير (مبيعات فقط + حظر الأرقام الإجمالية)</option>
                  <option value="branch_supervisor">مشرف فرع (مبيعات + تأمين + إخلاء العهدة)</option>
                  <option value="almubarazi_admin">المبرزي (مدير ومحاسب مالي كامل الصلاحيات)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  الفرع المخصص للتعيين <span className="text-rose-400">*</span>
                </label>
                <select
                  value={newEmpBranch}
                  onChange={(e) => setNewEmpBranch(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-teal-500/50 text-white outline-none focus:border-teal-400 font-bold"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.name}>
                      {b.name} {b.isMainBranch ? '⭐ (الفرع الرئيسي)' : ''}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-500 mt-1">
                  يرتبط الموظف مباشرة بهذا الفرع وتظهر مبيعاته ضمن تقارير هذا الفرع
                </p>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddEmployeeModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-semibold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-500 text-slate-950 font-bold hover:bg-teal-400"
                >
                  حفظ وتعيين الموظف بالفرع
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: QUICK ADD CUSTOMER GROUP IN POS */}
      {showAddCustomGroupQuick && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl animate-scaleUp space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Plus className="w-5 h-5 text-teal-400" />
                <span>إضافة فئة ومجموعة عملاء جديدة</span>
              </h3>
              <button
                onClick={() => setShowAddCustomGroupQuick(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!quickNewGroupName.trim()) return;
                const grpName = quickNewGroupName.trim();
                setAvailableCustomerGroups((prev) => [...prev, grpName]);
                setNewOrderCustomerGroup(grpName);
                if (quickNewGroupDiscount > 0) {
                  setInsuranceDiscountPercent(quickNewGroupDiscount);
                }
                setShowAddCustomGroupQuick(false);
                setQuickNewGroupName('');
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-slate-300 font-semibold mb-1">اسم الفئة / المجموعة الجديدة <span className="text-rose-400">*</span>:</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: نقابة المهندسين / موظفي جامعة صنعاء"
                  value={quickNewGroupName}
                  onChange={(e) => setQuickNewGroupName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">طريقة المعاملة:</label>
                  <select
                    value={quickNewGroupCategory}
                    onChange={(e) => setQuickNewGroupCategory(e.target.value as CustomerGroupType)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400"
                  >
                    <option value="نقداً">نقداً مع خصم</option>
                    <option value="تأمين صحي">تأمين صحي</option>
                    <option value="دفعات وأقساط">دفعات وأقساط</option>
                    <option value="آجل / حسابات مدينة">آجل وحسابات مدينة</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">نسبة الخصم المعتمدة %:</label>
                  <input
                    type="number"
                    value={quickNewGroupDiscount}
                    onChange={(e) => setQuickNewGroupDiscount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-teal-300 font-bold outline-none focus:border-teal-400 font-mono"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddCustomGroupQuick(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-semibold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-500 text-slate-950 font-bold hover:bg-teal-400"
                >
                  إضافة واعتماد الفئة
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD BANK */}
      {showAddBankModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl animate-scaleUp">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-emerald-400" />
                <span>إضافة حساب بنكي معتمد</span>
              </h3>
              <button onClick={() => setShowAddBankModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddBankSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">اسم البنك / المحفظة</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: بنك اليمن والكويت / محفظة جوالي"
                  value={newBankName}
                  onChange={(e) => setNewBankName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">رقم الحساب / الآيبان</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: 5500918231"
                  value={newBankAccount}
                  onChange={(e) => setNewBankAccount(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400 font-mono-numbers text-left dir-ltr"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddBankModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-semibold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400"
                >
                  إضافة الحساب
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: GOOGLE SHEETS CONFIG */}
      {showSheetsConfigModal && (
        <GoogleSheetsConfigModal
          onClose={() => setShowSheetsConfigModal(false)}
          onSaved={() => {
            setSheetsSyncSuccessMessage('تم حفظ إعدادات الربط وتحديث الرابط ومفتاح Google Sheets بنجاح');
            setTimeout(() => setSheetsSyncSuccessMessage(null), 3500);
          }}
        />
      )}

    </div>
  );
};
