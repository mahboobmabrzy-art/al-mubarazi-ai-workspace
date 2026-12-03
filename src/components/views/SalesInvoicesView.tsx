import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import {
  FileText,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Printer,
  MessageCircle,
  Trash2,
  Edit2,
  Calendar,
  Wallet,
  Landmark,
  Calculator,
  User,
  Phone,
  Tag,
  Building2,
  AlertCircle,
  Eye,
  X,
  Camera,
  Upload,
  Coins,
  Sparkles,
  Image as ImageIcon
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { NumericInput } from '../ui/NumericInput';
import { DocumentCaptureField } from '../ui/DocumentCaptureField';
import { PhoneContactInput } from '../ui/PhoneContactInput';
import { ConfirmDeleteModal } from '../ConfirmDeleteModal';
import type { ExtractedInvoiceData } from '../modals/InvoiceOCRModal';
import type { WhatsAppTemplateType } from '../modals/WhatsAppShareModal';

const WhatsAppShareModal = lazy(() =>
  import('../modals/WhatsAppShareModal').then((m) => ({ default: m.WhatsAppShareModal }))
);
const InstallmentsReminderCenterModal = lazy(() =>
  import('../modals/InstallmentsReminderCenterModal').then((m) => ({
    default: m.InstallmentsReminderCenterModal
  }))
);
const BarcodeCameraScannerModal = lazy(() =>
  import('../modals/BarcodeCameraScannerModal').then((m) => ({
    default: m.BarcodeCameraScannerModal
  }))
);
const ExportAccountingDataModal = lazy(() =>
  import('../modals/ExportAccountingDataModal').then((m) => ({
    default: m.ExportAccountingDataModal
  }))
);
import { exportImmediateToGoogleSheets } from '../../services/googleSheetsService';
import { securityService } from '../../services/securityService';
import {
  InvoiceRecord,
  ProductItem,
  BranchItem,
  CashTillItem,
  BankAccountItem,
  CustomerGroupItem,
  StaffMember,
  PaymentTerm,
  PaymentChannelType,
  CenterInfo,
  UserRole,
  BankDepositConfirmation,
  CurrencyConfig,
  CurrencyCode,
  ProductCategory,
  InsuranceCompanyItem,
  InsuranceClaimRecord,
  ExpenseItem,
  OpticalCatalogSettings,
  SalesReturnRecord,
  DocumentArchiveRecord,
  HearingAidWarrantyInfo,
  HearingAidOperationType,
  ExternalLabOrder
} from '../../types';
import { DEFAULT_OPTICAL_CATALOG } from '../../data/mockData';
import {
  resolveEffectiveBranchId,
  resolveBranchTills,
  resolveBranchCustomerGroups,
  resolveBranchStaff,
  isInsuranceCustomerGroup,
  isOrdersCustomerGroup
} from '../../utils/branchIsolation';

interface SalesInvoicesViewProps {
  invoices: InvoiceRecord[];
  expenses?: ExpenseItem[];
  products: ProductItem[];
  branches: BranchItem[];
  cashTills: CashTillItem[];
  bankAccounts: BankAccountItem[];
  customerGroups: CustomerGroupItem[];
  staff?: StaffMember[];
  selectedBranchId: string;
  center: CenterInfo;
  currentUserRole: UserRole;
  currencyConfigs?: CurrencyConfig[];
  activeCurrency?: CurrencyCode;
  insuranceCompanies?: InsuranceCompanyItem[];
  onAddInsuranceCompany?: (company: InsuranceCompanyItem) => void;
  onAddInsuranceClaim?: (claim: InsuranceClaimRecord) => void;
  onAddInvoice: (inv: InvoiceRecord) => void;
  onDeleteInvoice: (id: string) => void;
  onUpdateInvoiceStatus: (id: string, status: InvoiceRecord['status']) => void;
  onOpenReceipt: (inv: InvoiceRecord) => void;
  onAddBankDeposit?: (dep: BankDepositConfirmation) => void;
  onPayInstallment?: (
    invoiceId: string,
    amountYER: number,
    channelType: 'صندوق_كاش' | 'حساب_مصرفي',
    tillId?: string,
    bankId?: string,
    notes?: string
  ) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onOpenReceiptModal?: () => void;
  labOrders?: ExternalLabOrder[];
  onSaveLabOrder?: (order: ExternalLabOrder, options?: { silentToast?: boolean }) => void;
  onOpenBranchLabOrders?: () => void;
  opticalCatalog?: OpticalCatalogSettings;
  onNavigateToSettings?: () => void;
  salesReturns?: SalesReturnRecord[];
  onAddSalesReturn?: (ret: SalesReturnRecord) => void;
  onArchiveDocument?: (doc: Omit<DocumentArchiveRecord, 'id' | 'createdAtIso'>) => void;
  onOpenDocumentArchive?: () => void;
  documentArchivesCount?: number;
  preferredCashTillId?: string;
  preferredCustomerGroupId?: string;
}

const calcWarrantyEndDate = (startIso: string, durationVal: number, unit: 'أشهر' | 'سنوات'): string => {
  const base = startIso ? new Date(`${startIso}T00:00:00`) : new Date();
  if (Number.isNaN(base.getTime())) return startIso;
  const val = Math.max(1, Number(durationVal) || 1);
  if (unit === 'سنوات') {
    base.setFullYear(base.getFullYear() + val);
  } else {
    base.setMonth(base.getMonth() + val);
  }
  return base.toISOString().slice(0, 10);
};

const getWarrantyStatusInfo = (w: HearingAidWarrantyInfo) => {
  const todayMs = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00`).getTime();
  const endMs = new Date(`${w.warrantyEndDate}T00:00:00`).getTime();
  const diffDays = Math.ceil((endMs - todayMs) / (1000 * 60 * 60 * 24));
  const isActive = diffDays >= 0;
  return { isActive, diffDays };
};

export const SalesInvoicesView: React.FC<SalesInvoicesViewProps> = ({
  invoices,
  expenses = [],
  products,
  branches,
  cashTills,
  bankAccounts,
  customerGroups,
  staff = [],
  selectedBranchId,
  center,
  currentUserRole,
  currencyConfigs = [],
  activeCurrency = 'YER',
  insuranceCompanies = [],
  onAddInsuranceCompany,
  onAddInsuranceClaim,
  onAddInvoice,
  onDeleteInvoice,
  onUpdateInvoiceStatus,
  onOpenReceipt,
  onAddBankDeposit,
  onPayInstallment,
  onShowToast,
  onOpenReceiptModal,
  labOrders = [],
  onSaveLabOrder,
  onOpenBranchLabOrders,
  opticalCatalog = DEFAULT_OPTICAL_CATALOG,
  onNavigateToSettings,
  salesReturns = [],
  onAddSalesReturn,
  onArchiveDocument,
  onOpenDocumentArchive,
  documentArchivesCount = 0,
  preferredCashTillId,
  preferredCustomerGroupId
}) => {
  // Filters (نقداً / أجل / تأمين / طلبيات / مردودات + قائمة الأصناف)
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentTermFilter, setPaymentTermFilter] = useState<'all' | 'نقداً' | 'أجل' | 'دفعات مجدولة'>('all');
  const [quickSalesFilter, setQuickSalesFilter] = useState<'all' | 'cash' | 'credit' | 'insurance' | 'orders' | 'returns'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | InvoiceRecord['status']>('all');
  const [salesItemCategoryFilter, setSalesItemCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [invoiceCategoryChoice, setInvoiceCategoryChoice] = useState<ProductCategory>('optics');
  const [isOrderOptionEnabled, setIsOrderOptionEnabled] = useState(false);

  // Role Permissions Helpers (Strictly 2 Roles: admin | sales)
  const isAdmin = currentUserRole === 'admin';
  const isManager = isAdmin;

  // Modals
  const [showNewInvoiceModal, setShowNewInvoiceModal] = useState(false);
  const [invoiceToDelete, setInvoiceToDelete] = useState<InvoiceRecord | null>(null);

  const activeBankAccounts = useMemo(
    () => bankAccounts.filter((b) => b.active !== false),
    [bankAccounts]
  );

  // Sales Return Modal States (فواتير المردود للمبيعات)
  const [showSalesReturnModal, setShowSalesReturnModal] = useState(false);
  const [returnOrigInvoiceId, setReturnOrigInvoiceId] = useState('');
  const [returnAmount, setReturnAmount] = useState<number>(0);
  const [returnCurrency, setReturnCurrency] = useState<CurrencyCode>('YER');
  const [returnChannelType, setReturnChannelType] = useState<'صندوق_نقدي' | 'حساب_مصرفي'>('صندوق_نقدي');
  const [returnTillId, setReturnTillId] = useState('');
  const [returnBankId, setReturnBankId] = useState(activeBankAccounts[0]?.id || '');
  const [returnBankRef, setReturnBankRef] = useState('');
  const [returnReason, setReturnReason] = useState('');
  const [showReturnPinGateModal, setShowReturnPinGateModal] = useState(false);
  const [returnApproverName, setReturnApproverName] = useState('المدير / المحاسب');
  const [returnApproverPin, setReturnApproverPin] = useState('');
  const [returnPinVerified, setReturnPinVerified] = useState(false);

  const openSalesReturnFlow = () => {
    const firstInv = branchInvoices[0] || invoices[0];
    setReturnOrigInvoiceId(firstInv?.id || '');
    setReturnAmount(firstInv?.paidYER || firstInv?.totalYER || 0);
    setReturnCurrency('YER');
    setReturnChannelType('صندوق_نقدي');
    setReturnTillId(availableBranchTills[0]?.id || cashTills[0]?.id || '');
    setReturnBankId(activeBankAccounts[0]?.id || '');
    setReturnBankRef('');
    setReturnReason('');
    if (isAdmin) {
      setReturnApproverName('المدير / المحاسب');
      setReturnPinVerified(true);
      setShowSalesReturnModal(true);
    } else {
      setReturnApproverName('المدير / المحاسب');
      setReturnApproverPin('');
      setReturnPinVerified(false);
      setShowReturnPinGateModal(true);
    }
  };

  // Hearing Aid Warranty & Replacement States (ضمان وتبديل السماعات)
  const [showWarrantyFields, setShowWarrantyFields] = useState(false);
  const [haDeviceModel, setHaDeviceModel] = useState('');
  const [haSerialNumber, setHaSerialNumber] = useState('');
  const [haDurationVal, setHaDurationVal] = useState<number>(12);
  const [haDurationUnit, setHaDurationUnit] = useState<'أشهر' | 'سنوات'>('أشهر');
  const [haWarrantyStart, setHaWarrantyStart] = useState(() => new Date().toISOString().slice(0, 10));
  const [haOperationType, setHaOperationType] = useState<HearingAidOperationType>('بيع جديد');

  // OCR & Image Capture States
  const [showOCRModal, setShowOCRModal] = useState(false);
  const [viewingInvoiceImage, setViewingInvoiceImage] = useState<string | null>(null);
  const [attachedInvoiceImage, setAttachedInvoiceImage] = useState<string | null>(null);
  const [ocrDataInfo, setOcrDataInfo] = useState<any | null>(null);

  // WhatsApp Integration & Installments Due States
  const [whatsAppModalInvoice, setWhatsAppModalInvoice] = useState<InvoiceRecord | null>(null);
  const [whatsAppInitialTemplate, setWhatsAppInitialTemplate] = useState<WhatsAppTemplateType>('new_invoice');
  const [justIssuedInvoice, setJustIssuedInvoice] = useState<InvoiceRecord | null>(null);
  const [showInstallmentsCenterModal, setShowInstallmentsCenterModal] = useState(false);

  // Installment delivery state linking original invoice (توصيل قسط مع ذكر رقم الفاتورة الأصلية)
  const [selectedInvoiceForInstallment, setSelectedInvoiceForInstallment] = useState<InvoiceRecord | null>(null);
  const [installmentPayAmount, setInstallmentPayAmount] = useState<number>(0);
  const [installmentPayChannel, setInstallmentPayChannel] = useState<'صندوق_كاش' | 'حساب_مصرفي'>('صندوق_كاش');
  const [installmentTillId, setInstallmentTillId] = useState(cashTills[0]?.id || '');
  const [installmentBankId, setInstallmentBankId] = useState(activeBankAccounts[0]?.id || '');
  const [installmentNotes, setInstallmentNotes] = useState('');

  // Multi-Currency State for Standard Optical Invoices
  const [invoiceCurrency, setInvoiceCurrency] = useState<CurrencyCode>(activeCurrency || 'YER');
  const currentCurrencyConfig = currencyConfigs.find((c) => c.code === invoiceCurrency);
  const currentExchangeRate = currentCurrencyConfig?.rateToYER || (invoiceCurrency === 'SAR' ? 140 : invoiceCurrency === 'USD' ? 535 : 1);
  const sarRate = currencyConfigs.find((c) => c.code === 'SAR')?.rateToYER || 140;
  const usdRate = currencyConfigs.find((c) => c.code === 'USD')?.rateToYER || 535;

  // Optical Order Specification & Rx Measurements (for non-insurance standard orders)
  const [optItemCategory, setOptItemCategory] = useState<string>(() => opticalCatalog.items[0] || 'نظارة طبية');
  const [optItemType, setOptItemType] = useState<string>(() => opticalCatalog.types[0] || 'بلو كات (Blue-Cut)');
  const [optColor, setOptColor] = useState<string>(() => opticalCatalog.colors[0] || 'أسود مطفي');
  const [odSph, setOdSph] = useState('');
  const [odCyl, setOdCyl] = useState('');
  const [odAxis, setOdAxis] = useState('');
  const [odAdd, setOdAdd] = useState('');
  const [osSph, setOsSph] = useState('');
  const [osCyl, setOsCyl] = useState('');
  const [osAxis, setOsAxis] = useState('');
  const [osAdd, setOsAdd] = useState('');
  const [optIpd, setOptIpd] = useState('');

  // Form state for New Invoice
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  // Branch Isolation & Security (نظام الصلاحيات وحظر تقاطع البيانات بين الفروع)
  const isBranchRestricted = currentUserRole !== 'admin';
  const effectiveBranchId = resolveEffectiveBranchId(
    isBranchRestricted,
    selectedBranchId,
    selectedBranchId,
    branches,
    staff,
    currentUserRole
  );

  const [branchId, setBranchId] = useState(effectiveBranchId);

  // Allowed branches based strictly on role
  const allowedBranches = isBranchRestricted
    ? branches.filter((b) => b.id === effectiveBranchId)
    : branches;

  // Available cash tills, customer groups, and staff strictly isolated to the active branch
  const activeBranchId = isBranchRestricted ? effectiveBranchId : branchId;
  const availableBranchTills = resolveBranchTills(
    activeBranchId,
    branches,
    cashTills,
    isBranchRestricted,
    isBranchRestricted ? preferredCashTillId : undefined
  );
  const availableBranchGroups = resolveBranchCustomerGroups(
    activeBranchId,
    branches,
    customerGroups,
    isBranchRestricted,
    isBranchRestricted ? preferredCustomerGroupId : undefined
  );
  const allowedBranchStaff = resolveBranchStaff(activeBranchId, staff, isBranchRestricted);

  const [selectedGroupId, setSelectedGroupId] = useState(
    availableBranchGroups[0]?.id || customerGroups[0]?.id || ''
  );
  const [selectedCashTillId, setSelectedCashTillId] = useState(
    availableBranchTills[0]?.id || cashTills[0]?.id || ''
  );

  // Enforce branch isolation sync whenever role, selectedBranchId, or master lists change
  useEffect(() => {
    if (isBranchRestricted && effectiveBranchId && branchId !== effectiveBranchId) {
      setBranchId(effectiveBranchId);
    }
    if (availableBranchTills.length > 0 && !availableBranchTills.some((t) => t.id === selectedCashTillId)) {
      setSelectedCashTillId(availableBranchTills[0].id);
    }
    if (availableBranchGroups.length > 0 && !availableBranchGroups.some((g) => g.id === selectedGroupId)) {
      setSelectedGroupId(availableBranchGroups[0].id);
    }
  }, [
    isBranchRestricted,
    effectiveBranchId,
    branchId,
    availableBranchTills,
    selectedCashTillId,
    availableBranchGroups,
    selectedGroupId
  ]);

  const [selectedProdId, setSelectedProdId] = useState(products[0]?.id || '');
  const [quantity, setQuantity] = useState(1);

  // Manual & direct financial inputs: [الكمية، المبلغ الكلي، المبلغ الواصل]
  const [manualTotalAmount, setManualTotalAmount] = useState<number | null>(null);
  const [isTotalManuallyEdited, setIsTotalManuallyEdited] = useState(false);

  // 100% Free & Manual Discount (Amount or Percentage)
  const [discountType, setDiscountType] = useState<'amount' | 'percentage'>('amount');
  const [discountValueInput, setDiscountValueInput] = useState<number>(0);

  // Flexible Staff Commission state
  const [salesStaffId, setSalesStaffId] = useState<string>('');
  const [commissionType, setCommissionType] = useState<'percentage' | 'fixed' | 'none'>('none');
  const [commissionRate, setCommissionRate] = useState<number>(0);

  // Supported payment terms strictly: [نقداً، أقساط / دفعات، أجل]
  const [paymentTerm, setPaymentTerm] = useState<'نقداً' | 'أقساط / دفعات' | 'أجل'>('نقداً');
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [dueDate, setDueDate] = useState<string>(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1);
    return d.toISOString().slice(0, 10);
  });

  const [paymentChannelType, setPaymentChannelType] = useState<PaymentChannelType>('صندوق_نقدي');
  const [invoiceDate, setInvoiceDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [previewInvoiceNumber, setPreviewInvoiceNumber] = useState(() => `INV-2026-${Math.floor(100 + Math.random() * 900)}`);
  const [selectedBankAccountId, setSelectedBankAccountId] = useState(activeBankAccounts[0]?.id || '');

  useEffect(() => {
    const firstActiveBankId = activeBankAccounts[0]?.id || '';
    if (!activeBankAccounts.some((b) => b.id === selectedBankAccountId)) {
      if (selectedBankAccountId !== firstActiveBankId) setSelectedBankAccountId(firstActiveBankId);
    }
    if (!activeBankAccounts.some((b) => b.id === returnBankId)) {
      if (returnBankId !== firstActiveBankId) setReturnBankId(firstActiveBankId);
    }
    if (!activeBankAccounts.some((b) => b.id === installmentBankId)) {
      if (installmentBankId !== firstActiveBankId) setInstallmentBankId(firstActiveBankId);
    }
  }, [activeBankAccounts, selectedBankAccountId, returnBankId, installmentBankId]);
  const [bankReferenceNumber, setBankReferenceNumber] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'نقداً' | 'كريمي/حوالة' | 'شبكة نقاط بيع'>('نقداً');
  const [notes, setNotes] = useState('');

  // Barcode Camera Scanner & Automatic WhatsApp States
  const [showBarcodeScannerModal, setShowBarcodeScannerModal] = useState(false);
  const [autoSendWhatsApp, setAutoSendWhatsApp] = useState(true);
  const [showExportAccountingModal, setShowExportAccountingModal] = useState(false);

  // Category switcher for New Invoice Modal (renders ONLY fields/table of selected category)
  const categoryFilteredProducts = (() => {
    const matched = products.filter((p) => p.category === invoiceCategoryChoice);
    return matched.length > 0 ? matched : products;
  })();

  const handleInvoiceCategoryChange = (nextCat: ProductCategory) => {
    setInvoiceCategoryChoice(nextCat);
    setShowWarrantyFields(nextCat === 'audiology');
    const matched = products.filter((p) => p.category === nextCat);
    const firstMatch = matched[0] || products[0];
    if (firstMatch) {
      setSelectedProdId(firstMatch.id);
      const price = firstMatch.sellingPriceYER || 0;
      const newTot =
        invoiceCurrency === 'YER'
          ? price * quantity
          : Number(((price * quantity) / currentExchangeRate).toFixed(2));
      setManualTotalAmount(newTot);
      setIsTotalManuallyEdited(false);
      if (paymentTerm === 'نقداً') {
        setPaidAmount(newTot);
      } else if (paymentTerm === 'أقساط / دفعات') {
        setPaidAmount(Number((newTot * 0.5).toFixed(invoiceCurrency === 'YER' ? 0 : 2)));
      }
    }
  };

  // Handle barcode scanned product selection
  const handleBarcodeProductScanned = (product: ProductItem, scannedCode: string) => {
    const prodCat = product.category || 'optics';
    setInvoiceCategoryChoice(prodCat);
    setShowWarrantyFields(prodCat === 'audiology');
    setSelectedProdId(product.id);
    const price = product.sellingPriceYER || 0;
    const currentQ = quantity || 1;
    const newTot = price * currentQ;
    setManualTotalAmount(newTot);
    setIsTotalManuallyEdited(false);
    if (paymentTerm === 'نقداً') {
      setPaidAmount(newTot);
    } else if (paymentTerm === 'أقساط / دفعات') {
      setPaidAmount(Math.round(newTot * 0.5));
    }

    if (!showNewInvoiceModal) {
      resetForm();
      setInvoiceDate(new Date().toISOString().split('T')[0]);
      if (!salesStaffId && allowedBranchStaff.length > 0) {
        setSalesStaffId(allowedBranchStaff[0].id);
      }
      setInvoiceCategoryChoice(prodCat);
      setShowWarrantyFields(prodCat === 'audiology');
      setSelectedProdId(product.id);
      setManualTotalAmount(price);
      setPaidAmount(price);
      setShowNewInvoiceModal(true);
    }
  };

  // Mobile Clipboard Paste Helper (Direct Paste from Clipboard)
  const handlePasteClipboard = async (setter: (val: string) => void, fieldName: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text) {
          setter(text.trim());
          onShowToast(`تم لصق (${fieldName}) من الحافظة بنجاح: ${text.trim()}`, 'success');
          return;
        }
      }
      onShowToast(`يمكنك اللصق مباشرة بالضغط المطول داخل حقل ${fieldName}`, 'info');
    } catch {
      onShowToast(`يرجى استخدام اللصق بالضغط المطول داخل حقل ${fieldName}`, 'info');
    }
  };

  // Reset form to fresh state ready for next cashier sale
  const resetForm = () => {
    setCustomerName('');
    setCustomerPhone('');
    setInvoiceCategoryChoice('optics');
    const firstOpticProd = products.find((p) => p.category === 'optics') || products[0];
    if (firstOpticProd) setSelectedProdId(firstOpticProd.id);
    setQuantity(1);
    setManualTotalAmount(null);
    setIsTotalManuallyEdited(false);
    setPaidAmount(0);
    setPaymentTerm('نقداً');
    setNotes('');
    setBankReferenceNumber('');
    setAttachedInvoiceImage(null);
    setOcrDataInfo(null);
    setSalesStaffId('');
    setCommissionType('none');
    setCommissionRate(0);
    setIsInsuranceOrder(false);
    setIsOrderOptionEnabled(false);
    setInsuranceCode('');
    setApprovalNumber('');
    setInvoiceCurrency(activeCurrency || 'YER');
    setOptItemCategory(opticalCatalog.items[0] || 'نظارة طبية');
    setOptItemType(opticalCatalog.types[0] || 'بلو كات (Blue-Cut)');
    setOptColor(opticalCatalog.colors[0] || 'أسود مطفي');
    setOdSph('');
    setOdCyl('');
    setOdAxis('');
    setOdAdd('');
    setOsSph('');
    setOsCyl('');
    setOsAxis('');
    setOsAdd('');
    setOptIpd('');
    setShowWarrantyFields(false);
    setHaDeviceModel('');
    setHaSerialNumber('');
    setHaDurationVal(12);
    setHaDurationUnit('أشهر');
    setHaWarrantyStart(new Date().toISOString().slice(0, 10));
    setHaOperationType('بيع جديد');
    setPreviewInvoiceNumber(`INV-2026-${Math.floor(100 + Math.random() * 900)}`);
  };

  // Medical Insurance Form States
  const [isInsuranceOrder, setIsInsuranceOrder] = useState(false);
  const [insuranceCompanyId, setInsuranceCompanyId] = useState(insuranceCompanies[0]?.id || 'ins-uii');
  const [showQuickAddInsuranceInSales, setShowQuickAddInsuranceInSales] = useState(false);
  const [quickAddInsuranceNameInSales, setQuickAddInsuranceNameInSales] = useState('');
  const [insuranceCode, setInsuranceCode] = useState('');
  const [approvalNumber, setApprovalNumber] = useState('');
  const [approvalDate, setApprovalDate] = useState(new Date().toISOString().split('T')[0]);
  const [approvalExpiryDate, setApprovalExpiryDate] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [doctorName, setDoctorName] = useState('د. فهد عبدالجليل العبسي');
  const [insuranceCopayPercentage, setInsuranceCopayPercentage] = useState(20);

  // Dynamic Insurance Customer Financial Fields:
  // 6. المبلغ الكلي, 7. الخصم, 8. مبلغ التحمل
  const [insuranceTotalAmount, setInsuranceTotalAmount] = useState<number>(35000);
  const [insuranceDiscountAmount, setInsuranceDiscountAmount] = useState<number>(0);
  const [insuranceCopayAmount, setInsuranceCopayAmount] = useState<number>(7000);

  // Handle branch change with automatic linkage to cash till & customer group
  const handleBranchChange = (newBranchId: string) => {
    if (isBranchRestricted) return;
    setBranchId(newBranchId);
    const branchTills = resolveBranchTills(newBranchId, branches, cashTills, false);
    if (branchTills.length > 0) {
      setSelectedCashTillId(branchTills[0].id);
    }
    const branchGroups = resolveBranchCustomerGroups(newBranchId, branches, customerGroups, false);
    if (branchGroups.length > 0) {
      setSelectedGroupId(branchGroups[0].id);
    }
    const branchStaff = resolveBranchStaff(newBranchId, staff, false);
    if (branchStaff.length > 0) {
      setSalesStaffId(branchStaff[0].id);
    }
  };

  // Handle Staff Selection with auto-prefilling policy while allowing full manual edit
  const handleSelectStaff = (stId: string) => {
    setSalesStaffId(stId);
    const member = staff.find((s) => s.id === stId);
    if (member && member.commissionType && member.commissionType !== 'none') {
      setCommissionType(member.commissionType);
      setCommissionRate(member.commissionValue || 0);
    } else {
      setCommissionType('none');
      setCommissionRate(0);
    }
  };

  // Calculations for active selection in New Invoice
  const selectedProduct = products.find((p) => p.id === selectedProdId) || products[0];
  const unitPrice = selectedProduct?.sellingPriceYER || 0;
  const rawTotal = unitPrice * quantity;

  // Effective Total Amount in selected currency (for standard orders) or YER (for YER/insurance)
  const activeCurrencySymbol =
    invoiceCurrency === 'SAR' ? 'ر.س' : invoiceCurrency === 'USD' ? '$' : 'ر.ي';
  const defaultRawInSelectedCurrency =
    invoiceCurrency === 'YER'
      ? rawTotal
      : Number((rawTotal / currentExchangeRate).toFixed(2));

  const effectiveTotalAmount = isTotalManuallyEdited && manualTotalAmount !== null
    ? manualTotalAmount
    : (manualTotalAmount !== null ? manualTotalAmount : defaultRawInSelectedCurrency);

  const effectiveTotalYER =
    invoiceCurrency === 'YER'
      ? Math.round(effectiveTotalAmount)
      : Math.round(effectiveTotalAmount * currentExchangeRate);

  const currentTotal = effectiveTotalAmount;
  const totalDiscount = 0;

  // 9. الصافي (Calculated Field: المبلغ الكلي - الخصم - التحمل)
  const calculatedNetClaim = Math.max(
    0,
    (insuranceTotalAmount || 0) - (insuranceDiscountAmount || 0) - (insuranceCopayAmount || 0)
  );

  // Dynamic Detection of Insurance Category & Branch Orders Group
  const selectedCustomerGroup = customerGroups.find((g) => g.id === selectedGroupId);
  const isSelectedGroupInsurance = Boolean(
    isInsuranceOrder || isInsuranceCustomerGroup(selectedCustomerGroup)
  );
  const isSelectedGroupOrders = isOrdersCustomerGroup(selectedCustomerGroup);
  const isBranchOrderMode = !isSelectedGroupInsurance && (isSelectedGroupOrders || isOrderOptionEnabled);

  // Payment routing & RBAC guards:
  // Cash Till / Bank / Cashier collection fields appear ONLY for Cash (نقداً) or Installments (أقساط / دفعات) on non-insurance customers.
  const isCreditTerm = paymentTerm === 'أجل';
  const requiresImmediatePaymentChannel = !isSelectedGroupInsurance && !isCreditTerm;
  const canSendWhatsApp = currentUserRole !== 'sales';
  const canEditOrDeleteInvoices = currentUserRole === 'admin';

  // Compute live staff commission (in YER)
  const selectedStaffMember = staff.find((s) => s.id === salesStaffId);
  const calculatedCommission =
    commissionType === 'percentage'
      ? Math.round((effectiveTotalYER * Math.min(100, Math.max(0, commissionRate))) / 100)
      : commissionType === 'fixed'
      ? Math.max(0, commissionRate)
      : 0;

  // Compute live current paid and remaining in selected currency + YER equivalent
  const currentPaid = paymentTerm === 'نقداً' ? (paidAmount > 0 ? paidAmount : effectiveTotalAmount) : paidAmount;
  const currentRemaining = Math.max(0, Number((effectiveTotalAmount - currentPaid).toFixed(invoiceCurrency === 'YER' ? 0 : 2)));
  const currentPaidYER = invoiceCurrency === 'YER' ? Math.round(currentPaid) : Math.round(currentPaid * currentExchangeRate);
  const currentRemainingYER = Math.max(0, effectiveTotalYER - currentPaidYER);
  const currentInstallmentAmount = currentRemainingYER;

  // Sync paid amount when switching payment term
  const handlePaymentTermChange = (term: 'نقداً' | 'أقساط / دفعات' | 'أجل') => {
    setPaymentTerm(term);
    if (term === 'نقداً') {
      setPaidAmount(effectiveTotalAmount);
    } else if (term === 'أقساط / دفعات') {
      setPaidAmount(Math.round(effectiveTotalAmount * 0.5));
    } else {
      setPaidAmount(0);
    }
  };

  // Branch-scoped base invoices
  const branchInvoices = invoices.filter(
    (inv) => selectedBranchId === 'all' || inv.branchId === selectedBranchId
  );

  const cashInvoices = branchInvoices.filter(
    (inv) => inv.paymentTerm === 'نقداً' && !inv.customerGroupName?.includes('تأمين') && !inv.notes?.includes('تأمين')
  );
  const creditInvoices = branchInvoices.filter(
    (inv) => inv.remainingYER > 0 || inv.paymentTerm === 'أجل' || inv.paymentTerm === 'آجل' || inv.paymentTerm === 'دفعات مجدولة' || inv.paymentTerm === 'أقساط'
  );
  const insuranceInvoices = branchInvoices.filter(
    (inv) => inv.customerGroupName?.includes('تأمين') || inv.notes?.includes('تأمين') || !!(inv as any).insuranceCode || !!(inv as any).approvalNumber
  );
  const orderInvoices = branchInvoices.filter(
    (inv) =>
      inv.isSpecialOrder ||
      Boolean(inv.linkedLabOrderId) ||
      inv.customerGroupName?.includes('طلبيات') ||
      labOrders.some((o) => o.linkedInvoiceId === inv.id || o.linkedInvoiceNumber === inv.invoiceNumber)
  );

  const totalCashPaidYER = cashInvoices.reduce((acc, i) => acc + i.paidYER, 0);
  const totalCreditDebtYER = creditInvoices.reduce((acc, i) => acc + i.remainingYER, 0);
  const totalInsuranceYER = insuranceInvoices.reduce((acc, i) => acc + i.totalYER, 0);

  const branchReturns = salesReturns.filter(
    (r) =>
      (selectedBranchId === 'all' || r.branchId === selectedBranchId) &&
      (!searchTerm.trim() ||
        r.returnNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.originalInvoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.customerName.includes(searchTerm) ||
        r.reason.includes(searchTerm))
  );
  const totalReturnsYER = branchReturns.reduce((acc, r) => acc + (r.returnAmountYER || 0), 0);

  // Filtered invoices
  const filteredInvoices = invoices.filter((inv) => {
    const matchBranch = selectedBranchId === 'all' || inv.branchId === selectedBranchId;
    const searchLower = searchTerm.toLowerCase();
    const matchSearch =
      inv.invoiceNumber.toLowerCase().includes(searchLower) ||
      inv.customerName.includes(searchTerm) ||
      inv.customerPhone.includes(searchTerm) ||
      (inv.hearingAidWarranty?.serialNumber || '').toLowerCase().includes(searchLower) ||
      (inv.hearingAidWarranty?.deviceModel || '').toLowerCase().includes(searchLower);

    // Quick sales filter: cash / credit / insurance / orders
    let matchQuick = true;
    if (quickSalesFilter === 'cash') {
      matchQuick = inv.paymentTerm === 'نقداً' && !inv.customerGroupName?.includes('تأمين') && !inv.notes?.includes('تأمين');
    } else if (quickSalesFilter === 'credit') {
      matchQuick = inv.remainingYER > 0 || inv.paymentTerm === 'أجل' || inv.paymentTerm === 'آجل' || inv.paymentTerm === 'دفعات مجدولة' || inv.paymentTerm === 'أقساط';
    } else if (quickSalesFilter === 'insurance') {
      matchQuick = inv.customerGroupName?.includes('تأمين') || inv.notes?.includes('تأمين') || !!(inv as any).insuranceCode || !!(inv as any).approvalNumber;
    } else if (quickSalesFilter === 'orders') {
      matchQuick = Boolean(
        inv.isSpecialOrder ||
          inv.linkedLabOrderId ||
          inv.customerGroupName?.includes('طلبيات') ||
          labOrders.some((o) => o.linkedInvoiceId === inv.id || o.linkedInvoiceNumber === inv.invoiceNumber)
      );
    }

    let matchTerm = true;
    if (paymentTermFilter !== 'all') {
      if (paymentTermFilter === 'دفعات مجدولة') {
        matchTerm = inv.paymentTerm === 'دفعات مجدولة' || inv.paymentTerm === 'أقساط';
      } else if (paymentTermFilter === 'أجل') {
        matchTerm = inv.paymentTerm === 'أجل' || inv.paymentTerm === 'آجل';
      } else {
        matchTerm = inv.paymentTerm === 'نقداً';
      }
    }

    const matchStatus = statusFilter === 'all' || inv.status === statusFilter;

    let matchItemCategory = true;
    if (salesItemCategoryFilter !== 'all') {
      if (salesItemCategoryFilter === 'optics') {
        matchItemCategory = Boolean(inv.isOpticsOrder || inv.items.some((it) => it.category === 'optics'));
      } else if (salesItemCategoryFilter === 'audiology') {
        matchItemCategory = Boolean(
          inv.isAudiologyOrder || inv.hearingAidWarranty || inv.items.some((it) => it.category === 'audiology')
        );
      } else {
        matchItemCategory = inv.items.some((it) => it.category === salesItemCategoryFilter);
      }
    }

    return matchBranch && matchSearch && matchQuick && matchTerm && matchStatus && matchItemCategory;
  });

  // Calculate upcoming / overdue installments count for WhatsApp alerts (strictly filtered by branch)
  const todayStr = new Date().toISOString().slice(0, 10);
  const dueInstallmentsCount = invoices.filter(
    (i) =>
      (selectedBranchId === 'all' || i.branchId === selectedBranchId) &&
      i.remainingYER > 0 &&
      (i.paymentTerm === 'دفعات مجدولة' ||
        i.paymentTerm === 'أقساط' ||
        i.paymentTerm === 'أجل' ||
        i.paymentTerm === 'آجل' ||
        !!i.dueDate) &&
      i.dueDate &&
      i.dueDate <= todayStr
  ).length;

  // Handle smart OCR extraction application
  const handleApplyOCRData = (data: ExtractedInvoiceData) => {
    setCustomerName(data.customerName);
    setCustomerPhone(data.customerPhone);
    setAttachedInvoiceImage(data.imageUrl);
    setOcrDataInfo({
      extractedAt: data.date,
      rawText: data.rawText,
      detectedCustomerName: data.customerName,
      detectedPhone: data.customerPhone,
      detectedAmount: data.totalAmountYER,
      detectedDate: data.date,
      confidenceScore: 0.98
    });
    if (data.notes) {
      setNotes((prev) => (prev ? `${prev} | ${data.notes}` : data.notes));
    }
    // Match product category
    const matched = products.find(
      (p) =>
        (data.detectedCategory === 'audiology' && p.category === 'audiology') ||
        (data.detectedCategory === 'optics' && p.category === 'optics')
    );
    if (matched) {
      setInvoiceCategoryChoice(matched.category || 'optics');
      setShowWarrantyFields(matched.category === 'audiology');
      setSelectedProdId(matched.id);
    }
    if (data.paidAmountYER) {
      setPaidAmount(data.paidAmountYER);
    }
    setShowNewInvoiceModal(true);
    onShowToast('تم استخراج بيانات الفاتورة وإرفاق الصورة بنجاح! راجع البيانات قبل الحفظ', 'success');
  };

  // Handle invoice submission and instant thermal/PDF export
  const handleCreateInvoice = (e?: React.FormEvent, shouldExportAndPrint: boolean = false) => {
    if (e) e.preventDefault();
    if (!customerName.trim() || !selectedProduct) {
      onShowToast('يرجى إدخال اسم العميل وتحديد الصنف أولاً', 'error');
      return;
    }

    const branch = branches.find((b) => b.id === (isBranchRestricted ? effectiveBranchId : branchId)) || branches[0];
    const finalBranchName = branch?.name || center.shortName || 'الفرع الرئيسي';
    const finalBranchId = branch?.id || 'br-main';

    const group = customerGroups.find((g) => g.id === selectedGroupId) || availableBranchGroups[0];
    const finalGroupName = group?.name || 'كافة العملاء';
    const finalGroupId = group?.id;

    const till = cashTills.find((t) => t.id === selectedCashTillId) || availableBranchTills[0];
    const bank = bankAccounts.find((b) => b.id === selectedBankAccountId);

    const finalProdName = selectedProduct?.name || 'صنف بصري / سمعي';
    const finalProdId = selectedProduct?.id || 'prod-catalog';
    const finalProdCategory = selectedProduct?.category || 'optics';
    const finalUnitPrice = selectedProduct?.sellingPriceYER || 0;
    const finalCostPrice = selectedProduct?.costPriceYER || 0;

    const now = new Date();
    const invoiceNum = previewInvoiceNumber.trim() || `INV-2026-${Math.floor(100 + Math.random() * 900)}`;
    const createdDateStr = invoiceDate ? `${invoiceDate} ${now.toTimeString().slice(0, 5)}` : now.toISOString().slice(0, 16).replace('T', ' ');

    const invTotal = isSelectedGroupInsurance
      ? Math.max(0, insuranceTotalAmount - insuranceDiscountAmount)
      : effectiveTotalYER;
    const invPaid = isSelectedGroupInsurance
      ? insuranceCopayAmount
      : currentPaidYER;
    const invRemaining = isSelectedGroupInsurance
      ? calculatedNetClaim
      : currentRemainingYER;
    const invSubtotal = isSelectedGroupInsurance
      ? insuranceTotalAmount
      : effectiveTotalYER;
    const invDiscount = isSelectedGroupInsurance
      ? insuranceDiscountAmount
      : 0;

    const totalInCurr = isSelectedGroupInsurance
      ? invTotal
      : (invoiceCurrency === 'YER' ? invTotal : Number(effectiveTotalAmount.toFixed(2)));
    const paidInCurr = isSelectedGroupInsurance
      ? invPaid
      : (invoiceCurrency === 'YER' ? invPaid : Number(currentPaid.toFixed(2)));
    const remainingInCurr = isSelectedGroupInsurance
      ? invRemaining
      : (invoiceCurrency === 'YER' ? invRemaining : Math.max(0, Number((totalInCurr - paidInCurr).toFixed(2))));

    const hasRxValues = Boolean(
      odSph.trim() || odCyl.trim() || odAxis.trim() || odAdd.trim() ||
      osSph.trim() || osCyl.trim() || osAxis.trim() || osAdd.trim() ||
      optIpd.trim()
    );

    const collectImmediateChannel = requiresImmediatePaymentChannel && invPaid > 0;
    const effectivePaidYER = isSelectedGroupInsurance ? invPaid : isCreditTerm ? 0 : invPaid;
    const effectiveRemainingYER = isSelectedGroupInsurance ? invRemaining : isCreditTerm ? invTotal : invRemaining;

    const createdOrderId = isBranchOrderMode ? `lab-ord-${Date.now()}` : undefined;

    const newInvoice: InvoiceRecord = {
      id: `inv-${Date.now()}`,
      invoiceNumber: invoiceNum,
      createdAt: createdDateStr,
      createdAtIso: now.toISOString(),
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim() || center.phone,
      customerGroupId: finalGroupId,
      customerGroupName: finalGroupName,
      branchId: finalBranchId,
      branchName: finalBranchName,
      items: isSelectedGroupInsurance
        ? [
            {
              productId: 'prod-ins-approved',
              productName: `مطالبة تأمين معتمدة (${finalGroupName}) - موافقة: ${approvalNumber.trim() || 'معتمدة'}`,
              category: 'optics',
              unitPriceYER: insuranceTotalAmount,
              costPriceYER: Math.round(insuranceTotalAmount * 0.4),
              quantity: 1,
              totalYER: insuranceTotalAmount
            }
          ]
        : [
            {
              productId: finalProdId,
              productName: finalProdName,
              category: finalProdCategory,
              unitPriceYER: Math.round(effectiveTotalYER / Math.max(1, quantity)),
              costPriceYER: finalCostPrice,
              quantity,
              totalYER: effectiveTotalYER
            }
          ],
      subtotalYER: invSubtotal,
      discountYER: invDiscount,
      discountType: 'amount',
      discountValueInput: 0,
      totalYER: invTotal,
      paidYER: effectivePaidYER,
      remainingYER: effectiveRemainingYER,
      paymentTerm: isSelectedGroupInsurance ? 'آجل' : paymentTerm,
      dueDate: (!isSelectedGroupInsurance && paymentTerm !== 'نقداً') ? dueDate : undefined,
      paymentChannelType: requiresImmediatePaymentChannel ? paymentChannelType : 'صندوق_نقدي',
      cashTillId: collectImmediateChannel && paymentChannelType === 'صندوق_نقدي' ? till?.id : undefined,
      cashTillName: collectImmediateChannel && paymentChannelType === 'صندوق_نقدي' ? till?.name : undefined,
      bankAccountId: collectImmediateChannel && paymentChannelType === 'حساب_مصرفي' ? bank?.id : undefined,
      bankAccountName: collectImmediateChannel && paymentChannelType === 'حساب_مصرفي' ? bank?.bankName : undefined,
      paymentMethod: collectImmediateChannel && paymentChannelType === 'حساب_مصرفي' ? 'كريمي/حوالة' : 'نقداً',
      status: isSelectedGroupInsurance ? 'جاهز للتسليم' : 'قيد التجهيز في الورشة',
      notes: isSelectedGroupInsurance
        ? `فاتورة تأمين صحي (${finalGroupName}) - موافقة: ${approvalNumber} - كود: ${insuranceCode}${notes ? ' - ' + notes : ''}`
        : bankReferenceNumber ? `مرجع الإشعار البنكي: ${bankReferenceNumber}. ${notes}` : notes,
      isOpticsOrder: isSelectedGroupInsurance || invoiceCategoryChoice === 'optics' || isBranchOrderMode,
      isAudiologyOrder: !isSelectedGroupInsurance && invoiceCategoryChoice === 'audiology',
      isSpecialOrder: isBranchOrderMode || undefined,
      linkedLabOrderId: createdOrderId,

      // Flexible Staff Commission Tracking
      salesStaffId: selectedStaffMember?.id,
      salesStaffName: selectedStaffMember?.name,
      commissionType: commissionType,
      commissionRate: commissionRate,
      commissionAmountYER: calculatedCommission,

      // Currency & OCR extensions
      currency: isSelectedGroupInsurance ? 'YER' : invoiceCurrency,
      exchangeRate: isSelectedGroupInsurance ? 1 : currentExchangeRate,
      totalInCurrency: totalInCurr,
      paidInCurrency: paidInCurr,
      remainingInCurrency: remainingInCurr,
      invoiceImageUrl: attachedInvoiceImage || undefined,
      ocrExtractedData: ocrDataInfo || undefined,

      // Standard Optical Order Spec & Rx (for non-insurance optics or branch orders)
      opticalOrderDetails:
        !isSelectedGroupInsurance && (invoiceCategoryChoice === 'optics' || isBranchOrderMode)
          ? {
              itemCategory: optItemCategory,
              itemType: optItemType,
              color: optColor,
              rx: {
                odSph: hasRxValues ? odSph.trim() : '',
                odCyl: hasRxValues ? odCyl.trim() : '',
                odAxis: hasRxValues ? odAxis.trim() : '',
                odAdd: hasRxValues ? odAdd.trim() : '',
                osSph: hasRxValues ? osSph.trim() : '',
                osCyl: hasRxValues ? osCyl.trim() : '',
                osAxis: hasRxValues ? osAxis.trim() : '',
                osAdd: hasRxValues ? osAdd.trim() : '',
                ipd: hasRxValues ? optIpd.trim() : ''
              }
            }
          : undefined,

      // Medical Insurance Claim Details
      isInsuranceOrder: isInsuranceOrder || isSelectedGroupInsurance,
      insuranceDetails: (isInsuranceOrder || isSelectedGroupInsurance)
        ? (() => {
            const matchedInsComp = insuranceCompanies.find((c) => c.id === insuranceCompanyId);
            const resolvedInsName = matchedInsComp?.name || finalGroupName;
            return {
              companyId: matchedInsComp?.id || insuranceCompanyId || 'ins-specialized',
              companyName: resolvedInsName,
              insuranceCompanyId: matchedInsComp?.id || insuranceCompanyId || 'ins-specialized',
              insuranceCompanyName: resolvedInsName,
              insuranceCode: insuranceCode.trim() || 'INS-MED-AUTO',
            approvalNumber: approvalNumber.trim() || `APR-2026-${Math.floor(1000 + Math.random() * 9000)}`,
            approvalDate: approvalDate || now.toISOString().slice(0, 10),
            approvalExpiryDate,
            doctorName: doctorName.trim() || 'د. فهد عبدالجليل العبسي',
            totalAmountYER: isSelectedGroupInsurance ? insuranceTotalAmount : currentTotal,
            discountAmountYER: isSelectedGroupInsurance ? insuranceDiscountAmount : totalDiscount,
            netAfterDiscountYER: invTotal,
            patientCopayPercentage: insuranceCopayPercentage,
            patientCopayAmountYER: isSelectedGroupInsurance ? insuranceCopayAmount : Math.round(currentTotal * (insuranceCopayPercentage / 100)),
            insuranceNetClaimYER: isSelectedGroupInsurance ? calculatedNetClaim : Math.max(0, currentTotal - Math.round(currentTotal * (insuranceCopayPercentage / 100))),
            claimStatus: 'جديدة - بانتظار الرفع'
          };
          })()
        : undefined,

      // Hearing Aid Warranty & Replacement Tracking (strictly for audiology category)
      hearingAidWarranty:
        !isSelectedGroupInsurance &&
        invoiceCategoryChoice === 'audiology' &&
        (haDeviceModel.trim() || haSerialNumber.trim())
          ? {
              deviceModel: haDeviceModel.trim() || finalProdName,
              serialNumber: haSerialNumber.trim() || `SN-${Date.now().toString().slice(-6)}`,
              warrantyDurationValue: Math.max(1, Number(haDurationVal) || 12),
              warrantyDurationUnit: haDurationUnit,
              warrantyStartDate: haWarrantyStart || invoiceDate || now.toISOString().slice(0, 10),
              warrantyEndDate: calcWarrantyEndDate(
                haWarrantyStart || invoiceDate || now.toISOString().slice(0, 10),
                haDurationVal,
                haDurationUnit
              ),
              operationType: haOperationType
            }
          : undefined
    };

    onAddInvoice(newInvoice);

    // Direct 1-to-1 Branch-to-Dashboard Order creation (zero duplicate invoices)
    if (isBranchOrderMode && createdOrderId && onSaveLabOrder) {
      const orderCurrencyCode: CurrencyCode = invoiceCurrency;
      const sarRateVal = sarRate || 140;
      const computedSarPrice =
        orderCurrencyCode === 'SAR'
          ? totalInCurr
          : Number((invTotal / sarRateVal).toFixed(2));
      const expectedDate = new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      const branchOrder: ExternalLabOrder = {
        id: createdOrderId,
        orderNumber: invoiceNum,
        linkedInvoiceId: newInvoice.id,
        linkedInvoiceNumber: invoiceNum,
        patientName: newInvoice.customerName,
        patientPhone: newInvoice.customerPhone,
        customerGroupId: finalGroupId,
        customerGroupName: finalGroupName,
        orderDate: invoiceDate || now.toISOString().slice(0, 10),
        expectedDeliveryDate: expectedDate,
        labName: '',
        departmentApproval: 'الإدارة العامة',
        approvedBy: 'بانتظار اعتماد الإدارة',
        isApproved: false,
        lensType: `${optItemCategory} — ${optItemType} (${optColor})`,
        refractionDetails: {
          rightEyeSphere: odSph.trim(),
          rightEyeCylinder: odCyl.trim(),
          rightEyeAxis: odAxis.trim(),
          rightEyeAdd: odAdd.trim(),
          leftEyeSphere: osSph.trim(),
          leftEyeCylinder: osCyl.trim(),
          leftEyeAxis: osAxis.trim(),
          leftEyeAdd: osAdd.trim(),
          pd: optIpd.trim()
        },
        invoiceAttachmentUrl: attachedInvoiceImage || undefined,
        priceYER: invTotal,
        costYER: 0,
        paidYER: effectivePaidYER,
        remainingYER: effectiveRemainingYER,
        orderCurrency: orderCurrencyCode,
        priceSAR: computedSarPrice,
        status: 'بانتظار الاعتماد',
        branchId: finalBranchId,
        branchName: finalBranchName,
        notes: notes.trim() || undefined,
        createdAt: createdDateStr
      };
      onSaveLabOrder(branchOrder, { silentToast: true });
    }

    if (attachedInvoiceImage && onArchiveDocument) {
      onArchiveDocument({
        docType: 'فاتورة مبيعات يدوية',
        title: `${isBranchOrderMode ? 'طلبية وفاتورة مبيعات' : 'فاتورة مبيعات'} - ${newInvoice.customerName}`,
        referenceNumber: invoiceNum,
        branchId: finalBranchId,
        branchName: finalBranchName,
        partyName: newInvoice.customerName,
        amountYER: invTotal,
        date: invoiceDate || now.toISOString().slice(0, 10),
        imageDataUrl: attachedInvoiceImage,
        notes: newInvoice.items.map((it) => it.productName).join('، '),
        recordedBy: selectedStaffMember?.name || (isAdmin ? 'المدير / المحاسب' : 'موظف المبيعات')
      });
    }

    // If paid via bank on immediate cash/installment invoice, register a bank deposit for audit
    if (requiresImmediatePaymentChannel && paymentChannelType === 'حساب_مصرفي' && currentPaidYER > 0 && onAddBankDeposit && bank) {
      const depositConfirmation: BankDepositConfirmation = {
        id: `dep-${Date.now()}`,
        date: now.toISOString().slice(0, 16).replace('T', ' '),
        bankAccountId: bank.id,
        bankName: bank.bankName,
        branchId: finalBranchId,
        branchName: finalBranchName,
        referenceNumber: bankReferenceNumber || `REF-${Math.floor(100000 + Math.random() * 900000)}`,
        amountYER: currentPaidYER,
        depositorName: customerName.trim(),
        invoiceId: newInvoice.id,
        invoiceNumber: invoiceNum,
        status: 'بانتظار التأكيد',
        notes: `دفعة عن فاتورة ${invoiceNum} عبر ${bank.bankName}`
      };
      onAddBankDeposit(depositConfirmation);
    }

    // Automatic WhatsApp Notification (Strictly forbidden for sales role)
    if (canSendWhatsApp && autoSendWhatsApp && customerPhone.trim()) {
      handleSendWhatsAppNotification(newInvoice);
    }

    if (shouldExportAndPrint) {
      // Export & Print Receipt Voucher immediately
      onOpenReceipt(newInvoice);
      onShowToast(
        isBranchOrderMode
          ? `تم إصدار الفاتورة ${invoiceNum} ورفع الطلبية مباشرة إلى لوحة الإدارة بنجاح!`
          : `تم إصدار وتصدير الفاتورة ${invoiceNum} وتجهيز الكاشير للعملية التالية بنجاح!`,
        'success'
      );
    } else {
      onShowToast(
        isBranchOrderMode
          ? `تم إصدار الفاتورة ${invoiceNum} ورفع الطلبية مباشرة إلى (اللوحة) بنجاح!`
          : `تم إصدار الفاتورة رقم ${invoiceNum} بنجاح!`,
        'success'
      );
      if (canSendWhatsApp) {
        setJustIssuedInvoice(newInvoice);
        setWhatsAppModalInvoice(newInvoice);
        setWhatsAppInitialTemplate('new_invoice');
      }
    }

    // Reset form and close modal cleanly after saving
    resetForm();
    setShowNewInvoiceModal(false);
  };

  // WhatsApp formatted notification generator
  const handleSendWhatsAppNotification = (inv: InvoiceRecord) => {
    const rawPhone = inv.customerPhone?.replace(/\D/g, '') || '';
    const fallbackWa = (center.whatsapp || center.phone).replace(/\D/g, '') || '967770375650';
    const fullFallbackWa = fallbackWa.startsWith('967') ? fallbackWa : `967${fallbackWa}`;
    const targetPhone = rawPhone.length >= 9 ? (rawPhone.startsWith('967') ? rawPhone : `967${rawPhone}`) : fullFallbackWa;

    const itemsText = inv.items.map((it) => `• ${it.productName} (الكمية: ${it.quantity})`).join('\n');
    const paymentStatusText =
      inv.remainingYER === 0
        ? 'تم السداد بالكامل نقداً ✅'
        : `الواصل: ${inv.paidYER.toLocaleString()} ر.ي | المتبقي: ${inv.remainingYER.toLocaleString()} ر.ي (${inv.paymentTerm})`;

    const message = `مرحباً أستاذ/ة: ${inv.customerName} الكريم 🌸

نود إعلامكم من *${center.name}* (${center.address}) بخصوص طلبكم رقم: *${inv.invoiceNumber}*:

📌 حالة الطلب: *${inv.status}*
الفرع: ${inv.branchName}

📦 تفاصيل الصنف:
${itemsText}

💰 الحساب المالي:
• إجمالي الفاتورة: ${inv.totalYER.toLocaleString()} ر.ي
• ${paymentStatusText}

يسعدنا دوماً خدمتكم وتقديم أعلى درجات الدقة والعناية لبصركم وسمعكم.
لأي استفسار يرجى التواصل على: ${center.phone} أو واتساب ${center.whatsapp || center.phone}.`;

    const encoded = encodeURIComponent(message);
    window.open(`https://wa.me/${targetPhone}?text=${encoded}`, '_blank');
    onShowToast(`تم فتح تطبيق واتساب لإرسال إشعار الفاتورة ${inv.invoiceNumber}`, 'info');
  };

  return (
    <div className="space-y-4 pb-32 sm:pb-14 overflow-visible" style={{ touchAction: 'auto' }}>
      {/* قسم المبيعات السريع (نقداً / آجل / تأمين) */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900/95 to-slate-950 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center text-2xl shadow-inner shrink-0">
              🧾
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="m-0 text-white font-black text-base sm:text-lg truncate">
                  إدارة المبيعات السريعة
                </h3>
                <span className="bg-sky-500/20 text-sky-300 text-[11px] px-2.5 py-0.5 rounded-full font-bold border border-sky-400/20 shrink-0">
                  فرز فوري بنقرة واحدة
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 truncate">
                نقداً • آجل • عملاء التأمين — إصدار فوري وسندات قبض
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto">
            {quickSalesFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setQuickSalesFilter('all')}
                className="col-span-2 sm:col-span-1 min-h-[44px] px-3 py-2 text-xs text-slate-200 hover:text-white rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 font-bold transition cursor-pointer flex items-center justify-center gap-1.5 active:scale-95"
              >
                <span>🔄</span>
                <span>عرض الكل</span>
              </button>
            )}

            {/* Quick Branch Receipt Voucher Button */}
            {onOpenReceiptModal && (
              <button
                type="button"
                onClick={onOpenReceiptModal}
                className="min-h-[44px] py-2 px-3 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 font-bold rounded-2xl text-xs flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95"
                title="إصدار سند قبض نقدي/بنكي للفرع (اختصار: F4)"
              >
                <span>💵</span>
                <span className="truncate">سند قبض</span>
              </button>
            )}

            {/* WhatsApp Installments Due Center Button (Hidden for sales role) */}
            {canSendWhatsApp && (
              <button
                type="button"
                onClick={() => setShowInstallmentsCenterModal(true)}
                className="min-h-[44px] py-2 px-3 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 font-bold rounded-2xl text-xs flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95"
                title="متابعة أقساط العملاء المستحقة وإرسال تذكيرات واتساب فورية"
              >
                <span>⏰</span>
                <span className="hidden sm:inline">تذكيرات الأقساط</span>
                <span className="sm:hidden">الأقساط</span>
                {dueInstallmentsCount > 0 && (
                  <span className="w-5 h-5 rounded-full bg-rose-500 text-white font-mono text-[10px] flex items-center justify-center font-bold animate-pulse shrink-0">
                    {dueInstallmentsCount}
                  </span>
                )}
              </button>
            )}

            {/* Branch External Lab Orders Button (Strictly scoped to active branch) */}
            {onOpenBranchLabOrders && (
              <button
                type="button"
                onClick={onOpenBranchLabOrders}
                className="min-h-[44px] py-2 px-3 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 border border-cyan-500/35 font-bold rounded-2xl text-xs flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95"
                title="متابعة وإصدار الطلبيات الخارجية للفرع (عدسات المعامل الخارجية)"
              >
                <span>🧪</span>
                <span className="truncate">الطلبيات الخارجية</span>
                {labOrders.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-cyan-500/25 text-cyan-100 border border-cyan-400/40 font-mono text-[10px] shrink-0">
                    {labOrders.length}
                  </span>
                )}
              </button>
            )}

            {/* Export Accounting Data to Excel (CSV) - Admin Only */}
            {isAdmin && (
              <button
                id="btn-export-sales-csv"
                type="button"
                onClick={() => setShowExportAccountingModal(true)}
                className="min-h-[44px] py-2 px-3 bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 font-bold rounded-2xl text-xs flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95"
                title="تصدير بيانات الفواتير والمصروفات إلى ملف Excel (CSV)"
              >
                <span>📊</span>
                <span className="hidden sm:inline">تصدير Excel (CSV)</span>
                <span className="sm:hidden">تصدير Excel</span>
              </button>
            )}

            {/* Barcode Camera Scanner Quick Launch Button */}
            <button
              id="btn-scan-barcode-toolbar"
              type="button"
              onClick={() => setShowBarcodeScannerModal(true)}
              className="min-h-[44px] py-2 px-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 text-white font-bold rounded-2xl text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/25 transition cursor-pointer active:scale-95"
              title="مسح باركود المنتج بكاميرا الجوال وجلب بياناته وسعره تلقائياً"
            >
              <span>📷</span>
              <span className="hidden sm:inline">مسح باركود بالكاميرا</span>
              <span className="sm:hidden">مسح باركود</span>
            </button>

            {/* Sales Return Invoice Button (Admin direct / Employee behind Manager PIN) */}
            {onAddSalesReturn && (
              <button
                type="button"
                onClick={openSalesReturnFlow}
                className="min-h-[44px] py-2 px-3 bg-rose-600/20 hover:bg-rose-600/35 text-rose-300 border border-rose-500/40 font-bold rounded-2xl text-xs flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95"
                title={
                  isAdmin
                    ? 'إصدار فاتورة مردود مبيعات مستقلة مرتبطة برقم الفاتورة الأصلية'
                    : 'إصدار فاتورة مردود (مقيد — يتطلب رمز اعتماد المدير / المحاسب)'
                }
              >
                <span>{isAdmin ? '↩️' : '🔒'}</span>
                <span className="truncate">{isAdmin ? 'فاتورة مردود' : 'مردود (مدير)'}</span>
              </button>
            )}

            {/* Document Photo Archive Quick Button */}
            {onOpenDocumentArchive && (
              <button
                type="button"
                onClick={onOpenDocumentArchive}
                className="min-h-[44px] py-2 px-3 bg-teal-600/20 hover:bg-teal-600/35 text-teal-200 border border-teal-500/40 font-bold rounded-2xl text-xs flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95"
                title="الأرشيف المصور للفواتير وسندات الإيداع"
              >
                <span>🗄️</span>
                <span className="truncate">الأرشيف ({documentArchivesCount})</span>
              </button>
            )}

            <button
              id="btn-new-sales-invoice"
              type="button"
              onClick={() => {
                resetForm();
                setInvoiceDate(new Date().toISOString().split('T')[0]);
                if (!salesStaffId && allowedBranchStaff.length > 0) {
                  setSalesStaffId(allowedBranchStaff[0].id);
                }
                setShowNewInvoiceModal(true);
              }}
              className="col-span-2 sm:col-span-1 min-h-[44px] py-2 px-4 bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-500 text-white font-black rounded-2xl text-xs flex items-center justify-center gap-1.5 shadow-md shadow-sky-600/20 transition cursor-pointer active:scale-95"
              title="إصدار فاتورة جديدة (اختصار لوحة المفاتيح: F1)"
            >
              <span>➕</span>
              <span>فاتورة جديدة (F1)</span>
            </button>
          </div>
        </div>

        {/* 5 Prominent Sales Type Filter Buttons (Cash / Credit / Insurance / Orders / Returns) */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setQuickSalesFilter(quickSalesFilter === 'cash' ? 'all' : 'cash')}
            className={`min-h-[46px] py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm transition flex flex-col sm:flex-row items-center justify-center gap-1.5 shadow-md active:scale-95 cursor-pointer ${
              quickSalesFilter === 'cash'
                ? 'bg-[#0284c7] text-white ring-2 ring-sky-300 shadow-sky-600/30'
                : 'bg-slate-900/90 hover:bg-slate-800 text-sky-200 border border-slate-700/80'
            }`}
          >
            <span className="text-sm sm:text-base">💵</span>
            <span>نقداً</span>
            <span className="text-[11px] opacity-80 font-mono">({cashInvoices.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setQuickSalesFilter(quickSalesFilter === 'credit' ? 'all' : 'credit')}
            className={`min-h-[46px] py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm transition flex flex-col sm:flex-row items-center justify-center gap-1.5 shadow-md active:scale-95 cursor-pointer ${
              quickSalesFilter === 'credit'
                ? 'bg-[#0369a1] text-white ring-2 ring-sky-300 shadow-blue-600/30'
                : 'bg-slate-900/90 hover:bg-slate-800 text-sky-200 border border-slate-700/80'
            }`}
          >
            <span className="text-sm sm:text-base">⏳</span>
            <span>آجل</span>
            <span className="text-[11px] opacity-80 font-mono">({creditInvoices.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setQuickSalesFilter(quickSalesFilter === 'insurance' ? 'all' : 'insurance')}
            className={`min-h-[46px] py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm transition flex flex-col sm:flex-row items-center justify-center gap-1.5 shadow-md active:scale-95 cursor-pointer ${
              quickSalesFilter === 'insurance'
                ? 'bg-[#075985] text-white ring-2 ring-sky-300 shadow-cyan-600/30'
                : 'bg-slate-900/90 hover:bg-slate-800 text-sky-200 border border-slate-700/80'
            }`}
          >
            <span className="text-sm sm:text-base">🛡️</span>
            <span>تأمين</span>
            <span className="text-[11px] opacity-80 font-mono">({insuranceInvoices.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setQuickSalesFilter(quickSalesFilter === 'orders' ? 'all' : 'orders')}
            className={`min-h-[46px] py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm transition flex flex-col sm:flex-row items-center justify-center gap-1.5 shadow-md active:scale-95 cursor-pointer ${
              quickSalesFilter === 'orders'
                ? 'bg-cyan-600 text-white ring-2 ring-cyan-300 shadow-cyan-600/30'
                : 'bg-slate-900/90 hover:bg-slate-800 text-cyan-200 border border-cyan-500/35'
            }`}
          >
            <span className="text-sm sm:text-base">🧪</span>
            <span>الطلبيات</span>
            <span className="text-[11px] opacity-80 font-mono">({orderInvoices.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setQuickSalesFilter(quickSalesFilter === 'returns' ? 'all' : 'returns')}
            className={`col-span-2 sm:col-span-1 min-h-[46px] py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm transition flex flex-row items-center justify-center gap-1.5 shadow-md active:scale-95 cursor-pointer ${
              quickSalesFilter === 'returns'
                ? 'bg-rose-600 text-white ring-2 ring-rose-300 shadow-rose-600/30'
                : 'bg-slate-900/90 hover:bg-slate-800 text-rose-200 border border-rose-500/30'
            }`}
          >
            <span className="text-sm sm:text-base">↩️</span>
            <span>المردودات</span>
            <span className="text-[11px] opacity-80 font-mono">({branchReturns.length})</span>
          </button>
        </div>

        {/* sales-display-area: Dynamic context banner */}
        <div
          id="sales-display-area"
          className="bg-[#0f172a] p-3 sm:p-3.5 rounded-xl border border-[#334155] text-xs text-slate-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 min-h-[50px]"
        >
          {quickSalesFilter === 'all' && (
            <div className="flex items-center gap-2 text-[#94a3b8]">
              <span className="text-base">ℹ️</span>
              <span>اختر نوع البيع (نقداً / آجل / تأمين / الطلبيات / مردودات) لعرض البيانات والفواتير الخاصة به فقط...</span>
            </div>
          )}
          {quickSalesFilter === 'cash' && (
            <div className="flex items-center gap-2 text-emerald-400 font-medium">
              <span className="text-base">💵</span>
              <span>
                <strong>فواتير البيع النقدي المباشر:</strong> عدد {cashInvoices.length} فاتورة مدفوعة بالكامل بإجمالي واصل <strong>{totalCashPaidYER.toLocaleString()} ر.ي</strong>.
              </span>
            </div>
          )}
          {quickSalesFilter === 'credit' && (
            <div className="flex items-center gap-2 text-amber-300 font-medium">
              <span className="text-base">⏳</span>
              <span>
                <strong>فواتير البيع الآجل والأقساط:</strong> عدد {creditInvoices.length} فاتورة بإجمالي ديون متبقية مستحقة <strong>{totalCreditDebtYER.toLocaleString()} ر.ي</strong>.
              </span>
            </div>
          )}
          {quickSalesFilter === 'insurance' && (
            <div className="flex items-center gap-2 text-cyan-300 font-medium">
              <span className="text-base">🛡️</span>
              <span>
                <strong>مبيعات عملاء شركات التأمين الصحي:</strong> عدد {insuranceInvoices.length} فاتورة بإجمالي مطالبات معتمدة <strong>{totalInsuranceYER.toLocaleString()} ر.ي</strong>.
              </span>
            </div>
          )}
          {quickSalesFilter === 'orders' && (
            <div className="flex items-center gap-2 text-cyan-200 font-medium">
              <span className="text-base">🧪</span>
              <span>
                <strong>طلبيات الفرع المرفوعة للوحة الإدارة:</strong> عدد {orderInvoices.length} طلبية — تابع حالة الاعتماد والتنفيذ ووصولها للفرع مباشرة من البطاقات أدناه.
              </span>
            </div>
          )}
          {quickSalesFilter === 'returns' && (
            <div className="flex items-center gap-2 text-rose-300 font-medium">
              <span className="text-base">↩️</span>
              <span>
                <strong>فواتير مردودات المبيعات المستقلة:</strong> عدد {branchReturns.length} قيد مردود بإجمالي مسترجع <strong>{totalReturnsYER.toLocaleString()} ر.ي</strong> (مخصوم آلياً من الصندوق/البنك).
              </span>
            </div>
          )}

          {quickSalesFilter !== 'returns' && (
            <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto shrink-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-sky-300 font-bold">📦 الصنف:</span>
                <select
                  value={salesItemCategoryFilter}
                  onChange={(e) => setSalesItemCategoryFilter(e.target.value as 'all' | ProductCategory)}
                  className="bg-slate-900 border border-sky-500/40 rounded-lg px-2.5 py-1.5 text-xs text-white font-bold focus:outline-none focus:border-sky-400 cursor-pointer"
                  title="تصفية وعرض جدول الصنف المختار فقط"
                >
                  <option value="all">📦 كافة الأصناف</option>
                  <option value="optics">👓 نظارات وعدسات (بصريات)</option>
                  <option value="audiology">🦻 سماعات طبية (سمعيات)</option>
                  <option value="accessories">🧴 ملحقات وبطاريات</option>
                  <option value="services">🛠️ خدمات وفحص</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-400 font-mono">الحالة:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-sky-500 cursor-pointer"
                >
                  <option value="all">كافة الحالات</option>
                  <option value="قيد التجهيز في الورشة">قيد التجهيز بالورشة</option>
                  <option value="جاهز للتسليم">جاهز للتسليم</option>
                  <option value="تم الاستلام بالكامل">مستلم بالكامل</option>
                </select>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Auto-Notification Alert Banner upon New Invoice Creation (Hidden for sales role) */}
      {canSendWhatsApp && justIssuedInvoice && (
        <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-emerald-950/80 via-slate-900 to-slate-900 border border-emerald-500/40 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30 shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-white">
                  تم إصدار الفاتورة رقم ({justIssuedInvoice.invoiceNumber}) بنجاح!
                </span>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full font-bold">
                  إشعار واتساب تلقائي
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5">
                العميل: <strong className="text-white">{justIssuedInvoice.customerName}</strong> ({justIssuedInvoice.customerPhone}) · يمكنك إرسال إشعار تفاصيل الفاتورة والمبالغ للعميل الآن بنقرة واحدة
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            <button
              onClick={() => {
                setWhatsAppModalInvoice(justIssuedInvoice);
                setWhatsAppInitialTemplate('new_invoice');
              }}
              className="py-1.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-xs flex items-center gap-1.5 shadow-md shadow-emerald-600/30 transition cursor-pointer active:scale-95"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>مشاركة عبر واتساب</span>
            </button>
            <button
              onClick={() => setJustIssuedInvoice(null)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer text-xs"
              title="إغلاق التنبيه"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Invoices OR Sales Returns List */}
      {quickSalesFilter === 'returns' ? (
        branchReturns.length === 0 ? (
          <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-12 text-center text-slate-400 space-y-3">
            <span className="text-4xl block">↩️</span>
            <h4 className="text-sm font-bold text-white">لا توجد فواتير مردود مبيعات مسجلة</h4>
            <p className="text-xs text-slate-500">
              يتم توثيق كل مردود كحركة مالية مستقلة مرتبطة بالفاتورة الأصلية دون حذف الفاتورة المعتمدة.
            </p>
            {onAddSalesReturn && (
              <button
                type="button"
                onClick={openSalesReturnFlow}
                className="mt-2 py-2 px-4 rounded-xl bg-rose-600 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>{isAdmin ? '↩️ إصدار فاتورة مردود الآن' : '🔒 إصدار مردود (باعتماد المدير)'}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {branchReturns.map((ret) => (
              <div
                key={ret.id}
                className="bg-slate-900/90 border border-rose-500/35 rounded-2xl p-3.5 sm:p-4 shadow-md space-y-2.5 text-right"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/35 font-mono text-xs font-black">
                      {ret.returnNumber}
                    </span>
                    <span className="font-bold text-white text-sm">{ret.customerName}</span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      (مرجع أصل: {ret.originalInvoiceNumber})
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-black text-rose-400 text-sm">
                      -{ret.returnAmountYER.toLocaleString()} ر.ي
                    </span>
                    {ret.currency !== 'YER' && (
                      <span className="text-[10px] bg-slate-950 border border-slate-700 px-2 py-0.5 rounded font-mono text-amber-300">
                        ({ret.returnAmountInCurrency} {ret.currency === 'SAR' ? 'ر.س' : '$'})
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs bg-slate-950/60 p-2.5 rounded-xl border border-slate-800">
                  <div>
                    <span className="text-slate-400">جهة الخصم / الصرف: </span>
                    <strong className="text-sky-300">
                      {ret.cashTillName || ret.bankAccountName || 'صندوق الفرع'}
                    </strong>
                    {ret.bankReferenceNumber && (
                      <span className="block text-[10px] text-amber-300 font-mono">
                        مرجع بنكي: {ret.bankReferenceNumber}
                      </span>
                    )}
                  </div>
                  <div>
                    <span className="text-slate-400">الفرع / المعتمد: </span>
                    <strong className="text-slate-200">{ret.branchName}</strong>
                    <span className="block text-[10px] text-emerald-300 font-bold">
                      🛡️ المعتمد: {ret.approvedBy || ret.recordedBy}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">التاريخ: </span>
                    <span className="font-mono text-slate-300">{ret.createdAt}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <p className="text-rose-200 bg-rose-950/30 border border-rose-500/20 px-3 py-1.5 rounded-xl flex-1">
                    <strong>سبب المردود:</strong> {ret.reason}
                  </p>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const res = await exportImmediateToGoogleSheets('sales_return', ret);
                          onShowToast(res.message, 'success');
                        } catch {
                          onShowToast('تم ترحيل بيانات المردود لجدول جوجل', 'info');
                        }
                      }}
                      className="px-3 py-1.5 bg-emerald-950/40 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-500/40 rounded-xl font-bold text-xs cursor-pointer shrink-0"
                    >
                      📊 Google Sheets
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : filteredInvoices.length === 0 ? (
        <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-12 text-center text-slate-400 space-y-3">
          <FileText className="w-12 h-12 text-slate-600 mx-auto" />
          <h4 className="text-sm font-bold text-white">
            {!isAdmin ? 'لا توجد فواتير في الوردية النشطة حالياً' : 'لا توجد فواتير مطابقة للبحث أو التصفية'}
          </h4>
          <p className="text-xs text-slate-500">
            {!isAdmin
              ? 'الواجهة جاهزة لاستقبال مبيعات الوردية الحالية (نقداً، أقساط، آجل، أو تأمين).'
              : 'يمكنك إصدار فاتورة بيع جديدة واختيار الصندوق النقدي أو الحساب المصرفي المستلم.'}
          </p>
          <button
            onClick={() => {
              resetForm();
              setShowNewInvoiceModal(true);
            }}
            className="mt-2 py-2 px-4 rounded-xl bg-sky-600 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إصدار فاتورة الآن</span>
          </button>
        </div>
      ) : salesItemCategoryFilter !== 'all' ? (
        /* Category-Driven Fast Table View: Renders ONLY the table & fields relevant to selected item category */
        <div className="bg-slate-900/90 border border-sky-500/35 rounded-3xl overflow-hidden shadow-lg">
          <div className="p-3 sm:p-4 bg-slate-950/80 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-white">
              <span>
                {salesItemCategoryFilter === 'optics'
                  ? '👓 جدول مبيعات النظارات والعدسات'
                  : salesItemCategoryFilter === 'audiology'
                  ? '🦻 جدول مبيعات وضمان السماعات الطبية'
                  : salesItemCategoryFilter === 'accessories'
                  ? '🧴 جدول مبيعات الملحقات والبطاريات'
                  : '🛠️ جدول خدمات الفحص والصيانة'}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 font-mono">
                {filteredInvoices.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSalesItemCategoryFilter('all')}
              className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold cursor-pointer"
            >
              عرض كافة الأصناف ↩️
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950 text-slate-400 border-b border-slate-800 font-bold">
                  <th className="py-2.5 px-3 whitespace-nowrap">الفاتورة والعميل</th>
                  {salesItemCategoryFilter === 'optics' && (
                    <>
                      <th className="py-2.5 px-3 whitespace-nowrap">الصنف والنوع واللون</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">قياسات الفحص (OD / OS / IPD)</th>
                    </>
                  )}
                  {salesItemCategoryFilter === 'audiology' && (
                    <>
                      <th className="py-2.5 px-3 whitespace-nowrap">موديل السماعة والسيريال</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">العملية والضمان</th>
                    </>
                  )}
                  {(salesItemCategoryFilter === 'accessories' || salesItemCategoryFilter === 'services') && (
                    <th className="py-2.5 px-3 whitespace-nowrap">الصنف والكمية</th>
                  )}
                  <th className="py-2.5 px-3 whitespace-nowrap">الكلي / الواصل / المتبقي</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">الحالة والإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredInvoices.map((inv) => {
                  const warrantyInfo = inv.hearingAidWarranty
                    ? getWarrantyStatusInfo(inv.hearingAidWarranty)
                    : null;
                  const linkedOrder = labOrders.find(
                    (o) =>
                      (inv.linkedLabOrderId && o.id === inv.linkedLabOrderId) ||
                      o.linkedInvoiceId === inv.id ||
                      o.linkedInvoiceNumber === inv.invoiceNumber
                  );
                  return (
                    <tr key={inv.id} className="hover:bg-slate-950/60 transition">
                      <td className="py-2.5 px-3 align-top">
                        <div className="font-bold text-white">{inv.customerName}</div>
                        <div className="font-mono text-[10px] text-sky-400">
                          {inv.invoiceNumber} • {inv.customerPhone}
                        </div>
                        <div className="text-[10px] text-slate-500">{inv.branchName}</div>
                        {linkedOrder && (
                          <div className="mt-1 inline-flex flex-wrap items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-200 border border-cyan-500/35 text-[10px] font-bold">
                            <span>🧪 {linkedOrder.status}</span>
                            {linkedOrder.labName && <span className="text-teal-300">• {linkedOrder.labName}</span>}
                          </div>
                        )}
                      </td>

                      {salesItemCategoryFilter === 'optics' && (
                        <>
                          <td className="py-2.5 px-3 align-top">
                            <div className="text-slate-200 font-semibold">
                              {inv.opticalOrderDetails?.itemCategory || inv.items[0]?.productName || 'طلب بصري'}
                            </div>
                            {inv.opticalOrderDetails && (
                              <div className="text-[10px] text-teal-300">
                                {inv.opticalOrderDetails.itemType} • {inv.opticalOrderDetails.color}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 align-top font-mono text-[10px] text-slate-300" dir="ltr">
                            {inv.opticalOrderDetails?.rx &&
                            (inv.opticalOrderDetails.rx.odSph ||
                              inv.opticalOrderDetails.rx.osSph ||
                              inv.opticalOrderDetails.rx.ipd) ? (
                              <div className="space-y-0.5">
                                <div>
                                  <span className="text-sky-400">OD:</span> {inv.opticalOrderDetails.rx.odSph || '-'} /{' '}
                                  {inv.opticalOrderDetails.rx.odCyl || '-'} × {inv.opticalOrderDetails.rx.odAxis || '-'}
                                </div>
                                <div>
                                  <span className="text-teal-400">OS:</span> {inv.opticalOrderDetails.rx.osSph || '-'} /{' '}
                                  {inv.opticalOrderDetails.rx.osCyl || '-'} × {inv.opticalOrderDetails.rx.osAxis || '-'}
                                  {inv.opticalOrderDetails.rx.ipd ? ` | IPD ${inv.opticalOrderDetails.rx.ipd}` : ''}
                                </div>
                              </div>
                            ) : (
                              <span className="text-slate-500 font-sans">بدون قياسات Rx</span>
                            )}
                          </td>
                        </>
                      )}

                      {salesItemCategoryFilter === 'audiology' && (
                        <>
                          <td className="py-2.5 px-3 align-top">
                            <div className="font-bold text-purple-300">
                              {inv.hearingAidWarranty?.deviceModel || inv.items[0]?.productName}
                            </div>
                            <div className="font-mono text-[10px] text-sky-300">
                              {inv.hearingAidWarranty?.serialNumber
                                ? `SN: ${inv.hearingAidWarranty.serialNumber}`
                                : 'بدون سيريال'}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 align-top">
                            {inv.hearingAidWarranty && warrantyInfo ? (
                              <div className="space-y-0.5">
                                <span className="text-[10px] text-indigo-200 block">
                                  {inv.hearingAidWarranty.operationType}
                                </span>
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    warrantyInfo.isActive
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : 'bg-rose-500/20 text-rose-300'
                                  }`}
                                >
                                  {warrantyInfo.isActive
                                    ? `🛡️ ساري (${warrantyInfo.diffDays} يوم)`
                                    : '⚠️ منتهي'}
                                </span>
                              </div>
                            ) : (
                              <span className="text-[10px] text-slate-500">خدمة / بيع مباشر</span>
                            )}
                          </td>
                        </>
                      )}

                      {(salesItemCategoryFilter === 'accessories' || salesItemCategoryFilter === 'services') && (
                        <td className="py-2.5 px-3 align-top">
                          {inv.items.map((it, idx) => (
                            <div key={idx} className="text-slate-200">
                              {it.productName} <span className="font-mono text-sky-300">× {it.quantity}</span>
                            </div>
                          ))}
                        </td>
                      )}

                      <td className="py-2.5 px-3 align-top font-mono whitespace-nowrap">
                        <div className="text-white font-bold">{inv.totalYER.toLocaleString()} ر.ي</div>
                        <div className="text-[10px] text-emerald-400">واصل: {inv.paidYER.toLocaleString()}</div>
                        {inv.remainingYER > 0 && (
                          <div className="text-[10px] text-amber-400">متبقي: {inv.remainingYER.toLocaleString()}</div>
                        )}
                      </td>

                      <td className="py-2.5 px-3 align-top">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenReceipt(inv)}
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 text-[11px] font-bold cursor-pointer"
                          >
                            🖨️ سند
                          </button>
                          {inv.remainingYER > 0 && onPayInstallment && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedInvoiceForInstallment(inv);
                                setInstallmentPayAmount(inv.remainingYER);
                                setInstallmentNotes(`سداد قسط عن الفاتورة الأصلية (${inv.invoiceNumber})`);
                                setInstallmentTillId(
                                  isBranchRestricted
                                    ? (availableBranchTills[0]?.id || '')
                                    : (inv.cashTillId || availableBranchTills[0]?.id || cashTills[0]?.id || '')
                                );
                                setInstallmentBankId(
                                  inv.bankAccountId && activeBankAccounts.some((b) => b.id === inv.bankAccountId)
                                    ? inv.bankAccountId
                                    : (activeBankAccounts[0]?.id || '')
                                );
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/35 text-emerald-300 text-[11px] font-bold cursor-pointer"
                            >
                              💵 قسط
                            </button>
                          )}
                          {canSendWhatsApp && (
                            <button
                              type="button"
                              onClick={() => {
                                setWhatsAppModalInvoice(inv);
                                setWhatsAppInitialTemplate('new_invoice');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-[11px] font-bold cursor-pointer"
                            >
                              📲 واتساب
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredInvoices.map((inv) => {
            const linkedReturnsCount = salesReturns.filter((r) => r.originalInvoiceId === inv.id).length;
            const isImmutableApproved = Boolean(
              inv.isApprovedLocked ||
                inv.status === 'تم الاستلام بالكامل' ||
                inv.hasReturns ||
                linkedReturnsCount > 0
            );
            const warrantyBadge = inv.hearingAidWarranty
              ? getWarrantyStatusInfo(inv.hearingAidWarranty)
              : null;
            const linkedOrder = labOrders.find(
              (o) =>
                (inv.linkedLabOrderId && o.id === inv.linkedLabOrderId) ||
                o.linkedInvoiceId === inv.id ||
                o.linkedInvoiceNumber === inv.invoiceNumber
            );

            return (
            <div
              key={inv.id}
              className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-3.5 sm:p-4 hover:border-sky-500/30 transition shadow-md space-y-3"
            >
              {/* Header row: Customer, Branch, Invoice No, and Status */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-bold text-white text-sm sm:text-base flex items-center gap-1.5 flex-wrap">
                    <span>{inv.customerName}</span>
                    {inv.isAudiologyOrder && (
                      <Badge variant="purple">سمعيات</Badge>
                    )}
                    {inv.isOpticsOrder && (
                      <Badge variant="sky">بصريات</Badge>
                    )}
                    {linkedOrder && (
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full border font-bold flex items-center gap-1 ${
                          linkedOrder.status === 'واصلة للفرع' || linkedOrder.status === 'تم التسليم للعميل' || linkedOrder.status === 'جاهزة للتسليم للعميل'
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : linkedOrder.status === 'معتمدة للمورد' || linkedOrder.status === 'قيد التجهيز'
                            ? 'bg-sky-500/20 text-sky-200 border-sky-500/40'
                            : 'bg-amber-500/20 text-amber-200 border-amber-500/40'
                        }`}
                      >
                        <span>🧪 طلبية: {linkedOrder.status}</span>
                        {linkedOrder.labName && (
                          <span className="text-cyan-200 font-normal">({linkedOrder.labName})</span>
                        )}
                      </span>
                    )}
                    {inv.isInsuranceOrder && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-300 border border-teal-500/30 font-bold flex items-center gap-1 font-mono">
                        <span>🛡️</span>
                        <span>تأمين: {inv.insuranceDetails?.approvalNumber || 'معتمدة'}</span>
                      </span>
                    )}
                    {(inv.hasReturns || linkedReturnsCount > 0) && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/35 font-bold font-mono">
                        ↩️ مردود: {(inv.returnedAmountYER || 0).toLocaleString()} ر.ي
                      </span>
                    )}
                  </h4>
                  <span className="text-slate-500 text-xs">·</span>
                  <span className="font-mono text-slate-400 text-xs">{inv.invoiceNumber}</span>
                  <span className="text-slate-500 text-xs">·</span>
                  <span className="text-slate-400 text-xs">{inv.branchName}</span>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                  {/* Status Progress Button Dropdown (Locked from reverting if approved & returned) */}
                  {canEditOrDeleteInvoices ? (
                    <div className="flex items-center gap-1">
                      {(['قيد التجهيز في الورشة', 'جاهز للتسليم', 'تم الاستلام بالكامل'] as const).map(
                        (st) => {
                          const disableRollback =
                            (inv.hasReturns || linkedReturnsCount > 0) &&
                            inv.status === 'تم الاستلام بالكامل' &&
                            st !== 'تم الاستلام بالكامل';
                          return (
                          <button
                            key={st}
                            disabled={disableRollback}
                            onClick={() => {
                              if (disableRollback) return;
                              onUpdateInvoiceStatus(inv.id, st);
                              onShowToast(`تم تحديث حالة الفاتورة ${inv.invoiceNumber} إلى: ${st}`, 'success');
                            }}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition border ${
                              disableRollback ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                            } ${
                              inv.status === st
                                ? st === 'جاهز للتسليم'
                                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-sm'
                                  : st === 'تم الاستلام بالكامل'
                                  ? 'bg-blue-500/20 text-blue-300 border-blue-500/40 shadow-sm'
                                  : 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-sm'
                                : 'bg-slate-950 text-slate-500 border-slate-800 hover:text-slate-300'
                            }`}
                          >
                            {st === 'قيد التجهيز في الورشة'
                              ? '⏳ بالورشة'
                              : st === 'جاهز للتسليم'
                              ? '📦 جاهز'
                              : '✅ مستلم'}
                          </button>
                          );
                        }
                      )}
                    </div>
                  ) : (
                    <span
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                        inv.status === 'جاهز للتسليم'
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : inv.status === 'تم الاستلام بالكامل'
                          ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                          : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      }`}
                    >
                      {inv.status === 'قيد التجهيز في الورشة'
                        ? '⏳ بالورشة'
                        : inv.status === 'جاهز للتسليم'
                        ? '📦 جاهز للتسليم'
                        : '✅ مستلم بالكامل'}
                    </span>
                  )}

                  {/* Approved Immutability Lock vs Delete Button */}
                  {canEditOrDeleteInvoices && (
                    isImmutableApproved ? (
                      <span
                        className="px-2 py-1 rounded-lg bg-slate-950 text-amber-300 border border-amber-500/30 text-[10px] font-bold"
                        title="فاتورة معتمدة / مرتبطة بمردود — محمية من الحذف والتعديل (يتم إصدار فاتورة مردود مستقلة لأي تسوية)"
                      >
                        🔒 معتمدة
                      </span>
                    ) : (
                      <button
                        onClick={() => setInvoiceToDelete(inv)}
                        className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 transition cursor-pointer"
                        title="حذف الفاتورة نهائياً"
                        aria-label="حذف الفاتورة"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Items row */}
              <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60 space-y-1 text-xs">
                {inv.items.map((it, idx) => (
                  <div key={idx} className="flex items-center justify-between text-slate-300">
                    <span className="truncate">{it.productName} × {it.quantity}</span>
                    <span className="font-mono tabular-nums font-bold text-white">
                      {it.totalYER.toLocaleString()} ر.ي
                    </span>
                  </div>
                ))}

                {/* Hearing Aid Warranty Live Card Badge */}
                {inv.hearingAidWarranty && warrantyBadge && (
                  <div className="mt-1.5 pt-1.5 border-t border-purple-500/25 flex flex-wrap items-center justify-between gap-2 text-[11px] bg-purple-950/25 px-2.5 py-1.5 rounded-xl border border-purple-500/20">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-purple-300">🦻 {inv.hearingAidWarranty.deviceModel}</span>
                      <span className="font-mono text-sky-300 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-700">
                        SN: {inv.hearingAidWarranty.serialNumber}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 border border-indigo-500/30 font-bold">
                        {inv.hearingAidWarranty.operationType}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-slate-400">
                        ينتهي: {inv.hearingAidWarranty.warrantyEndDate}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold text-[10px] border ${
                          warrantyBadge.isActive
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35'
                            : 'bg-rose-500/20 text-rose-300 border-rose-500/35'
                        }`}
                      >
                        {warrantyBadge.isActive
                          ? `🛡️ ساري ضمن الضمان — متبقي ${warrantyBadge.diffDays} يوم`
                          : '⚠️ منتهي الضمان'}
                      </span>
                    </div>
                  </div>
                )}

                {!inv.isInsuranceOrder && inv.opticalOrderDetails && (
                  <div className="pt-1.5 mt-1 border-t border-slate-800/70 space-y-1 text-[10px]">
                    <div className="flex flex-wrap items-center gap-1.5 text-sky-300 font-bold">
                      <span>👓 {inv.opticalOrderDetails.itemCategory}</span>
                      <span className="text-slate-600">•</span>
                      <span className="text-teal-300">{inv.opticalOrderDetails.itemType}</span>
                      <span className="text-slate-600">•</span>
                      <span className="text-amber-300">اللون: {inv.opticalOrderDetails.color}</span>
                      {inv.currency && inv.currency !== 'YER' && inv.totalInCurrency !== undefined && (
                        <span className="mr-auto bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 px-1.5 py-0.5 rounded font-mono">
                          💱 {inv.totalInCurrency} {inv.currency === 'SAR' ? 'ر.س' : '$'}
                        </span>
                      )}
                    </div>
                    {(inv.opticalOrderDetails.rx.odSph ||
                      inv.opticalOrderDetails.rx.odCyl ||
                      inv.opticalOrderDetails.rx.osSph ||
                      inv.opticalOrderDetails.rx.osCyl ||
                      inv.opticalOrderDetails.rx.ipd) && (
                      <div className="flex flex-wrap items-center gap-2 font-mono text-slate-300 bg-slate-900/90 px-2 py-1 rounded-lg border border-slate-800/80" dir="ltr">
                        <span className="text-sky-400 font-bold">OD:</span>
                        <span>SPH {inv.opticalOrderDetails.rx.odSph || '-'}</span>
                        <span>CYL {inv.opticalOrderDetails.rx.odCyl || '-'}</span>
                        <span>AX {inv.opticalOrderDetails.rx.odAxis || '-'}</span>
                        {inv.opticalOrderDetails.rx.odAdd && <span>ADD {inv.opticalOrderDetails.rx.odAdd}</span>}
                        <span className="text-slate-600">|</span>
                        <span className="text-teal-400 font-bold">OS:</span>
                        <span>SPH {inv.opticalOrderDetails.rx.osSph || '-'}</span>
                        <span>CYL {inv.opticalOrderDetails.rx.osCyl || '-'}</span>
                        <span>AX {inv.opticalOrderDetails.rx.osAxis || '-'}</span>
                        {inv.opticalOrderDetails.rx.osAdd && <span>ADD {inv.opticalOrderDetails.rx.osAdd}</span>}
                        {inv.opticalOrderDetails.rx.ipd && (
                          <>
                            <span className="text-slate-600">|</span>
                            <span className="text-amber-300 font-bold">IPD {inv.opticalOrderDetails.rx.ipd}</span>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}
                {(inv.discountYER > 0 || inv.salesStaffName) && (
                  <div className="flex items-center justify-between border-t border-slate-800/70 pt-1.5 mt-1 text-[11px] flex-wrap gap-1">
                    {inv.discountYER > 0 && (
                      <span className="text-amber-400 font-mono font-semibold">
                        خصم ممنوح: {inv.discountYER.toLocaleString()} ر.ي {inv.discountType === 'percentage' && inv.discountValueInput ? `(${inv.discountValueInput}%)` : ''}
                      </span>
                    )}
                    {inv.salesStaffName && (
                      <span className="text-sky-300 font-semibold flex items-center gap-1 mr-auto">
                        <span>المبيعات: {inv.salesStaffName}</span>
                        {inv.commissionAmountYER && inv.commissionAmountYER > 0 ? (
                          <span className="text-amber-400 font-mono text-[10px]">
                            (عمولة: {inv.commissionAmountYER.toLocaleString()} ر.ي)
                          </span>
                        ) : null}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Financial & Payment Channel Details */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1 font-mono tabular-nums">
                <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-center">
                  <span className="text-[10px] text-slate-400 block font-sans">المبلغ الكلي</span>
                  <span className="font-black text-white text-sm">{inv.totalYER.toLocaleString()}</span>
                  <span className="text-[9px] text-slate-500 font-sans block">ر.ي</span>
                </div>

                <div className="p-2 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-center">
                  <span className="text-[10px] text-emerald-400 block font-sans">المبلغ الواصل</span>
                  <span className="font-black text-emerald-300 text-sm">{inv.paidYER.toLocaleString()}</span>
                  <span className="text-[9px] text-emerald-500/80 font-sans block">ر.ي</span>
                </div>

                <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-center">
                  <span className="text-[10px] text-slate-400 block font-sans">المتبقي</span>
                  <span
                    className={`font-black text-sm ${
                      inv.remainingYER > 0 ? 'text-amber-400' : 'text-slate-500'
                    }`}
                  >
                    {inv.remainingYER.toLocaleString()}
                  </span>
                  <span className="text-[9px] text-slate-500 font-sans block">ر.ي</span>
                </div>

                <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-center font-sans">
                  <span className="text-[10px] text-slate-400 block">شروط التوريد</span>
                  <span className="font-bold text-sky-400 text-xs block">{inv.paymentTerm}</span>
                  <span className="text-[9px] text-slate-500 truncate block">
                    {inv.cashTillName || inv.bankAccountName || inv.paymentMethod}
                  </span>
                </div>
              </div>

              {/* Action Buttons: WhatsApp Notification & Thermal Receipt */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                  <Phone className="w-3 h-3 text-slate-500" />
                  <span className="font-mono">{inv.customerPhone}</span>
                  {inv.notes && (
                    <>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-400 truncate max-w-xs">{inv.notes}</span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {/* WhatsApp Actions (Strictly Hidden for sales role) */}
                  {canSendWhatsApp && (
                    <>
                      <button
                        onClick={() => {
                          setWhatsAppModalInvoice(inv);
                          setWhatsAppInitialTemplate('new_invoice');
                        }}
                        className="py-1.5 px-3 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 rounded-xl font-bold text-xs transition flex items-center gap-1.5 cursor-pointer active:scale-95 shadow-sm shadow-emerald-950"
                        title="مشاركة الفاتورة وإرسال إشعار رسمي عبر واتساب"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>مشاركة عبر واتساب</span>
                      </button>

                      <button
                        onClick={() => handleSendWhatsAppNotification(inv)}
                        className="py-1.5 px-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs transition flex items-center gap-1 cursor-pointer active:scale-95 shadow-md shadow-emerald-950/40"
                        title="فتح محادثة واتساب العميل وإرسال إشعار الفاتورة فوراً بلمسة واحدة"
                      >
                        <span>📲 إرسال فوري</span>
                      </button>

                      {inv.remainingYER > 0 &&
                        (inv.paymentTerm === 'دفعات مجدولة' ||
                          inv.paymentTerm === 'أقساط' ||
                          inv.paymentTerm === 'أجل' ||
                          inv.paymentTerm === 'آجل' ||
                          !!inv.dueDate) && (
                          <button
                            onClick={() => {
                              setWhatsAppModalInvoice(inv);
                              setWhatsAppInitialTemplate('due_reminder');
                            }}
                            className="py-1.5 px-2.5 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 rounded-xl font-bold text-xs transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                            title="إرسال تذكير بموعد استحقاق القسط أو الرصيد المتبقي عبر واتساب"
                          >
                            <Clock className="w-3.5 h-3.5 text-amber-400" />
                            <span>تذكير بالقسط</span>
                          </button>
                        )}
                    </>
                  )}

                  {/* Direct Installment Delivery with Original Invoice Reference */}
                  {inv.remainingYER > 0 && onPayInstallment && (
                    <button
                      onClick={() => {
                        setSelectedInvoiceForInstallment(inv);
                        setInstallmentPayAmount((inv as any).installmentPlan?.amountPerPaymentYER || inv.remainingYER);
                        setInstallmentNotes(`سداد قسط عن الفاتورة الأصلية (${inv.invoiceNumber})`);
                        setInstallmentTillId(
                          isBranchRestricted
                            ? (availableBranchTills[0]?.id || '')
                            : (inv.cashTillId || availableBranchTills[0]?.id || cashTills[0]?.id || '')
                        );
                        setInstallmentBankId(
                          inv.bankAccountId && activeBankAccounts.some((b) => b.id === inv.bankAccountId)
                            ? inv.bankAccountId
                            : (activeBankAccounts[0]?.id || '')
                        );
                      }}
                      className="min-h-[38px] px-3.5 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white border border-emerald-400/40 rounded-xl font-bold text-xs transition flex items-center gap-1.5 cursor-pointer active:scale-95 shadow-md shadow-emerald-950"
                      title="توصيل قسط وتسجيل سند قبض رسمي يذكر رقم الفاتورة الأصلية"
                    >
                      <Wallet className="w-4 h-4 text-emerald-200" />
                      <span>💵 توصيل قسط</span>
                    </button>
                  )}

                  {/* Thermal Receipt Print */}
                  <button
                    onClick={() => onOpenReceipt(inv)}
                    className="min-h-[38px] px-3 bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700/80 rounded-xl font-bold text-xs transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                    title="معاينة وطباعة السند الحراري"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>السند الحراري</span>
                  </button>

                  {inv.invoiceImageUrl && (
                    <button
                      type="button"
                      onClick={() => setViewingInvoiceImage(inv.invoiceImageUrl!)}
                      className="min-h-[38px] px-3 bg-teal-950/50 hover:bg-teal-900/60 text-teal-300 border border-teal-500/35 rounded-xl font-bold text-xs transition flex items-center gap-1 cursor-pointer active:scale-95"
                      title="عرض صورة الفاتورة اليدوية المؤرشفة"
                    >
                      <span>📷 صورة الفاتورة</span>
                    </button>
                  )}

                  {/* Immediate Google Sheets Export (Admin Only) */}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const res = await exportImmediateToGoogleSheets('invoice', inv);
                          onShowToast(res.message, 'success');
                        } catch {
                          onShowToast('تم نسخ بيانات الفاتورة للحافظة لترحيلها لجدول جوجل بنجاح', 'info');
                        }
                      }}
                      className="min-h-[38px] px-3 bg-emerald-950/40 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-500/40 rounded-xl font-bold text-xs transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                      title="تصدير فوري ومباشر إلى Google Sheets"
                    >
                      <span>📊</span>
                      <span>Google Sheets</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}

      {/* Modal 1: New Invoice Modal with Full Financial Breakdown */}
      <Modal
        isOpen={showNewInvoiceModal}
        onClose={() => setShowNewInvoiceModal(false)}
        hasUnsavedChanges={Boolean(
          customerName.trim() ||
            customerPhone.trim() ||
            attachedInvoiceImage ||
            odSph.trim() ||
            osSph.trim()
        )}
        title="إصدار فاتورة بيع جديدة"
        subtitle={`${center.name} - النظام المؤسسي VIP`}
        icon={<FileText className="w-4 h-4 text-sky-400" />}
        maxWidth="lg"
      >
        <form onSubmit={handleCreateInvoice} className="space-y-4 text-right">
          {/* Core Invoice Header: رقم الفاتورة (يولد تلقائياً)، التاريخ، البائع/الكاشير */}
          <div className="p-3 bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900 border border-sky-500/40 rounded-2xl space-y-2.5 text-xs shadow-md">
            <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
              <span className="font-bold text-sky-400 flex items-center gap-1.5">
                <span>📋</span>
                <span>بيانات الفاتورة والكاشير الأساسية</span>
              </span>
              <span className="text-[10px] bg-sky-500/20 text-sky-300 border border-sky-500/30 px-2 py-0.5 rounded-full font-bold">
                {center.shortName || center.name} VIP
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* رقم الفاتورة (يولد تلقائياً) */}
              <div>
                <label className="block text-slate-300 font-bold mb-1">
                  رقم الفاتورة: <span className="text-[10px] text-emerald-400 font-normal">(يولد تلقائياً)</span>
                </label>
                <div className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sky-400 font-mono font-black text-xs flex items-center justify-between">
                  <span>{previewInvoiceNumber}</span>
                  <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded font-bold font-sans">
                    توليد آلي
                  </span>
                </div>
              </div>

              {/* تاريخ الفاتورة */}
              <div>
                <label className="block text-slate-300 font-bold mb-1">تاريخ الفاتورة:</label>
                <input
                  type="date"
                  value={invoiceDate}
                  disabled={!isAdmin}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-sky-500 font-bold disabled:opacity-60 disabled:cursor-not-allowed"
                />
              </div>

              {/* البائع / الكاشير */}
              <div>
                <label className="block text-slate-300 font-bold mb-1">البائع / الكاشير المسؤول:</label>
                <select
                  value={salesStaffId}
                  onChange={(e) => handleSelectStaff(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-white text-xs cursor-pointer font-bold focus:outline-none focus:border-sky-500"
                >
                  <option value="">-- كاشير المبيعات العام --</option>
                  {allowedBranchStaff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Mandatory Triple Linkage: [الفرع، الصندوق، مجموعة العملاء] مع حظر تقاطع البيانات بين الفروع */}
          <div className="p-3 bg-slate-950/90 border border-sky-500/30 rounded-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-sky-400 flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-sky-400" />
                <span>الربط الإلزامي: [الفرع ⬅️ الصندوق ⬅️ مجموعة العملاء]</span>
              </span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${
                isBranchRestricted
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
              }`}>
                {isBranchRestricted ? '🔒 فرعك مقيد بالصلاحيات' : '🛡️ صلاحية الإدارة العامة'}
              </span>
            </div>

            {/* 1. قائمة الفرع (مقيدة تلقائياً بحسب صلاحيات الموظف) */}
            <div>
              <div className="flex items-center justify-between mb-1 text-xs">
                <label className="text-slate-300 font-bold">1. فرع المركز المنفذ للفاتورة:</label>
                {isBranchRestricted && (
                  <span className="text-[10px] text-emerald-400 font-semibold">
                    محظور تقاطع الفروع 🔒
                  </span>
                )}
              </div>

              {isBranchRestricted ? (
                <div className="w-full bg-slate-900 border border-emerald-500/40 rounded-xl px-3 py-2 text-white text-xs font-bold flex items-center justify-between">
                  <span>{allowedBranches[0]?.name || 'فرع المركز المعتمد'} ({allowedBranches[0]?.city || 'صنعاء'})</span>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded font-mono">
                    فرعك المعتمد
                  </span>
                </div>
              ) : (
                <select
                  value={branches.some((b) => b.id === branchId) ? branchId : (branches[0]?.id || '')}
                  onChange={(e) => handleBranchChange(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs cursor-pointer font-bold focus:border-sky-500"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* 2. الصندوق & 3. مجموعة العملاء (يظهر الصندوق حصرياً في النقدي والأقساط لغير التأمين) */}
            <div className={`grid grid-cols-1 ${requiresImmediatePaymentChannel ? 'sm:grid-cols-2' : ''} gap-2 text-xs`}>
              {requiresImmediatePaymentChannel && (
                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    2. صندوق الفرع المالي المخصص:
                    {isBranchRestricted && <span className="text-amber-400 mr-1">(تلقائي 🔒)</span>}
                  </label>
                  <select
                    value={selectedCashTillId}
                    disabled={isBranchRestricted}
                    onChange={(e) => setSelectedCashTillId(e.target.value)}
                    className={`w-full bg-slate-900 border border-teal-500/30 rounded-xl px-2.5 py-2 text-white text-xs font-bold focus:border-teal-400 ${
                      isBranchRestricted ? 'opacity-85 cursor-not-allowed border-emerald-500/40' : 'cursor-pointer'
                    }`}
                  >
                    {availableBranchTills.length === 0 ? (
                      <option value="">لا يوجد صندوق مخصص لهذا الفرع</option>
                    ) : (
                      availableBranchTills.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-300 font-bold text-xs">
                    {requiresImmediatePaymentChannel ? '3. مجموعة عملاء الفرع:' : '2. مجموعة عملاء الفرع (ترحيل تأمين / آجل بدون صندوق):'}
                  </label>
                  {isSelectedGroupInsurance && (
                    <span className="text-[10px] bg-teal-500/20 text-teal-300 border border-teal-500/30 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                      <span>🛡️</span>
                      <span>فئة تأمين معتمدة</span>
                    </span>
                  )}
                  {isBranchOrderMode && (
                    <span className="text-[10px] bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                      <span>🧪</span>
                      <span>طلبية مرفوعة للوحة</span>
                    </span>
                  )}
                </div>

                <select
                  value={availableBranchGroups.some((g) => g.id === selectedGroupId) ? selectedGroupId : (availableBranchGroups[0]?.id || '')}
                  onChange={(e) => {
                    const newId = e.target.value;
                    setSelectedGroupId(newId);
                    const grp = customerGroups.find((g) => g.id === newId);
                    const isIns = Boolean(
                      grp && (
                        grp.isInsuranceGroup ||
                        grp.name.includes('تأمين') ||
                        grp.name.includes('المتخصصه') ||
                        grp.name.includes('متخصصه') ||
                        grp.id === 'grp-insurance' ||
                        grp.id === 'grp-insurance-specialized'
                      )
                    );
                    const isOrdGrp = isOrdersCustomerGroup(grp);
                    setIsInsuranceOrder(isIns);
                    if (isIns && grp?.insuranceCompanyId) {
                      setInsuranceCompanyId(grp.insuranceCompanyId);
                    }
                    if (isOrdGrp) {
                      setInvoiceCategoryChoice('optics');
                      setShowWarrantyFields(false);
                    }
                  }}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-2 text-white text-xs cursor-pointer focus:border-sky-500 font-bold"
                >
                  {availableBranchGroups.length === 0 ? (
                    <option value="">كافة العملاء</option>
                  ) : (
                    availableBranchGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))
                  )}
                </select>

                {/* Inline Branch Order Activation Toggle (same form, zero duplicate invoice) */}
                {!isSelectedGroupInsurance && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextVal = !isOrderOptionEnabled;
                      setIsOrderOptionEnabled(nextVal);
                      if (nextVal) {
                        setInvoiceCategoryChoice('optics');
                        setShowWarrantyFields(false);
                      }
                    }}
                    className={`mt-2 w-full min-h-[42px] py-2 px-3 rounded-xl text-xs font-bold border transition flex items-center justify-between gap-2 cursor-pointer ${
                      isBranchOrderMode
                        ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200 shadow-sm'
                        : 'bg-slate-900/90 border-slate-700/80 text-slate-300 hover:border-cyan-500/40'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <span>🧪</span>
                      <span>خيار الطلبية (إرسال مباشر إلى اللوحة للإدارة)</span>
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                        isBranchOrderMode ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {isBranchOrderMode ? '✓ مفعّل' : 'تفعيل'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {isBranchOrderMode && (
              <div className="p-2.5 bg-cyan-950/50 border border-cyan-500/40 rounded-xl text-[11px] text-cyan-200 flex items-center gap-2 font-semibold">
                <span>📤</span>
                <span>
                  ستُنشأ هذه الطلبية مباشرة من الفاتورة رقم <strong className="font-mono text-white">{previewInvoiceNumber}</strong> وتظهر فوراً في <strong>اللوحة</strong> للإدارة لتحديد المورد وسعر الطلبية دون تكرار الفواتير.
                </span>
              </div>
            )}
          </div>

          {/* Conditional Customer & Order Section:
              If isSelectedGroupInsurance: Display ONLY the 9 exact required fields!
              Else: Display clean customer info without network prefix buttons
          */}
          {isSelectedGroupInsurance ? (
            <div className="p-4 bg-slate-950/90 border-2 border-teal-500/40 rounded-2xl space-y-3.5 text-xs shadow-lg shadow-teal-500/5">
              <div className="flex items-center justify-between border-b border-teal-500/20 pb-2">
                <div className="flex items-center gap-2">
                  <span className="text-base">🛡️</span>
                  <div>
                    <h4 className="font-bold text-white text-sm">بيانات ومطالبة عميل التأمين الصحي</h4>
                    <p className="text-[11px] text-teal-300">
                      الفئة المحددة: {selectedCustomerGroup?.name || 'عملاء المتخصصه للتأمين'}
                    </p>
                  </div>
                </div>
                <span className="text-[10px] bg-teal-500/20 text-teal-300 border border-teal-500/40 px-2.5 py-1 rounded-full font-bold">
                  موافقة رسمية
                </span>
              </div>

              {/* Row 1 & 2: 1. اسم العميل & 2. رقم الجوال / الواتساب */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    1. اسم العميل / المريض: <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="اسم المريض الثلاثي..."
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-2 text-white placeholder:text-slate-600 focus:outline-none focus:border-teal-400 font-semibold text-xs"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    2. رقم الجوال / الواتساب: <span className="text-rose-400">*</span>
                  </label>
                  <PhoneContactInput
                    required
                    value={customerPhone}
                    onChange={(val) => setCustomerPhone(val)}
                    onSelectContact={(c) => {
                      setCustomerPhone(c.phone);
                      if (!customerName.trim() && c.name) {
                        setCustomerName(c.name);
                      }
                    }}
                    onToast={onShowToast}
                    placeholder="770000000"
                    className="bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-teal-400 font-bold text-xs"
                  />
                </div>
              </div>

              {/* Insurance Company Unified Dropdown (Shared across all branches + quick-add) */}
              <div>
                <label className="block text-slate-300 font-bold mb-1">
                  شركة التأمين الصحي المعتمدة (معمّمة على جميع الفروع): <span className="text-rose-400">*</span>
                </label>
                <select
                  value={showQuickAddInsuranceInSales ? '__ADD_NEW_INSURANCE__' : insuranceCompanyId}
                  onChange={(e) => {
                    if (e.target.value === '__ADD_NEW_INSURANCE__') {
                      setShowQuickAddInsuranceInSales(true);
                      setQuickAddInsuranceNameInSales('');
                    } else {
                      setShowQuickAddInsuranceInSales(false);
                      setInsuranceCompanyId(e.target.value);
                      const comp = insuranceCompanies.find((c) => c.id === e.target.value);
                      if (comp && comp.defaultCopayPercentage !== undefined) {
                        setInsuranceCopayPercentage(comp.defaultCopayPercentage);
                      }
                    }
                  }}
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-2 text-white font-bold text-xs focus:outline-none focus:border-teal-400"
                >
                  {insuranceCompanies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (خصم {c.defaultDiscountPercentage}% · تحمّل {c.defaultCopayPercentage}%)
                    </option>
                  ))}
                  <option value="__ADD_NEW_INSURANCE__">➕ إضافة شركة تأمين جديدة...</option>
                </select>
                {showQuickAddInsuranceInSales && (
                  <div className="flex items-center gap-1.5 mt-2">
                    <input
                      type="text"
                      value={quickAddInsuranceNameInSales}
                      onChange={(e) => setQuickAddInsuranceNameInSales(e.target.value)}
                      placeholder="اكتب اسم شركة التأمين الجديدة..."
                      className="flex-1 bg-slate-900 border border-teal-500/60 rounded-xl px-3 py-1.5 text-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const clean = quickAddInsuranceNameInSales.trim();
                        if (!clean) {
                          onShowToast('يرجى كتابة اسم شركة التأمين أولاً', 'error');
                          return;
                        }
                        const created: InsuranceCompanyItem = {
                          id: `ins-${Date.now()}`,
                          name: clean,
                          code: `INS-${Math.floor(100 + Math.random() * 900)}`,
                          defaultDiscountPercentage: 15,
                          defaultCopayPercentage: 20,
                          address: center.city || 'صنعاء',
                          active: true
                        };
                        onAddInsuranceCompany?.(created);
                        setInsuranceCompanyId(created.id);
                        setShowQuickAddInsuranceInSales(false);
                        setQuickAddInsuranceNameInSales('');
                        onShowToast(`تمت إضافة "${clean}" وتعميمها على الفروع ✅`, 'success');
                      }}
                      className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-xl font-bold text-xs cursor-pointer shrink-0"
                    >
                      ✓ إضافة وتعميم
                    </button>
                  </div>
                )}
              </div>

              {/* Row 3, 4, 5: 3. الرقم التأميني, 4. كود / رقم الموافقة, 5. التاريخ */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    3. الرقم التأميني: <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={insuranceCode}
                    onChange={(e) => setInsuranceCode(e.target.value)}
                    placeholder="مثال: INS-90821"
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-2 text-sky-400 font-mono font-bold focus:outline-none focus:border-teal-400 text-left text-xs"
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    4. كود / رقم الموافقة: <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={approvalNumber}
                    onChange={(e) => setApprovalNumber(e.target.value)}
                    placeholder="مثال: APR-2026-904"
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-2 text-emerald-400 font-mono font-bold focus:outline-none focus:border-teal-400 text-left text-xs"
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    5. التاريخ: <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={approvalDate}
                    onChange={(e) => setApprovalDate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-teal-400 text-xs"
                  />
                </div>
              </div>

              {/* Row 6, 7, 8: 6. المبلغ الكلي, 7. الخصم, 8. نسبة / مبلغ التحمل */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    6. المبلغ الكلي (ر.ي): <span className="text-rose-400">*</span>
                  </label>
                  <NumericInput
                    min={0}
                    required
                    value={insuranceTotalAmount}
                    onValueChange={(val) => {
                      setInsuranceTotalAmount(val);
                      const netB = Math.max(0, val - insuranceDiscountAmount);
                      setInsuranceCopayAmount(Math.round((netB * insuranceCopayPercentage) / 100));
                    }}
                    placeholder="0"
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-2 text-white font-mono font-bold text-sm focus:outline-none focus:border-teal-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    7. الخصم (ر.ي):
                  </label>
                  <NumericInput
                    min={0}
                    value={insuranceDiscountAmount}
                    onValueChange={(disc) => {
                      setInsuranceDiscountAmount(disc);
                      const netB = Math.max(0, insuranceTotalAmount - disc);
                      setInsuranceCopayAmount(Math.round((netB * insuranceCopayPercentage) / 100));
                    }}
                    placeholder="0"
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-2 text-rose-400 font-mono font-bold text-sm focus:outline-none focus:border-teal-400"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-300 font-bold">8. نسبة / مبلغ التحمل:</label>
                    <span className="text-[10px] text-amber-400 font-mono">({insuranceCopayPercentage}%)</span>
                  </div>
                  <div className="flex gap-1.5">
                    <NumericInput
                      min={0}
                      max={100}
                      allowDecimal
                      value={insuranceCopayPercentage}
                      onValueChange={(val) => {
                        const pct = Math.min(100, Math.max(0, val));
                        setInsuranceCopayPercentage(pct);
                        const netB = Math.max(0, insuranceTotalAmount - insuranceDiscountAmount);
                        setInsuranceCopayAmount(Math.round((netB * pct) / 100));
                      }}
                      title="نسبة التحمل %"
                      placeholder="%"
                      className="w-16 bg-slate-900 border border-amber-500/40 rounded-xl px-1.5 py-2 text-amber-300 font-mono font-bold text-center text-xs"
                    />
                    <NumericInput
                      min={0}
                      value={insuranceCopayAmount}
                      onValueChange={(copay) => {
                        setInsuranceCopayAmount(copay);
                        const netB = Math.max(0, insuranceTotalAmount - insuranceDiscountAmount);
                        if (netB > 0) {
                          setInsuranceCopayPercentage(Math.min(100, Math.round((copay / netB) * 100)));
                        }
                      }}
                      placeholder="مبلغ التحمل"
                      className="flex-1 bg-slate-900 border border-amber-500/40 rounded-xl px-3 py-2 text-amber-300 font-mono font-bold text-sm focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>
              </div>

              {/* 9. الصافي (Calculated Field: المبلغ الكلي - الخصم - التحمل) */}
              <div className="p-3.5 bg-gradient-to-r from-teal-950/80 via-slate-900 to-slate-900 border-2 border-teal-500/50 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-white">9. الصافي (المطالبة لشركة التأمين):</span>
                    <span className="text-[10px] bg-teal-500/20 text-teal-300 px-2 py-0.5 rounded-full font-mono font-bold">
                      المبلغ الكلي - الخصم - التحمل
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 font-mono">
                    {insuranceTotalAmount.toLocaleString()} - {insuranceDiscountAmount.toLocaleString()} - {insuranceCopayAmount.toLocaleString()} =
                  </p>
                </div>

                <div className="text-right">
                  <span className="text-xl sm:text-2xl font-black text-teal-300 font-mono">
                    {calculatedNetClaim.toLocaleString()}{' '}
                    <span className="text-xs text-slate-400 font-normal">ر.ي</span>
                  </span>
                  <div className="text-[10px] text-emerald-400 font-semibold">
                    المطالبة الرسمية المسجلة
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Regular Customer Info - Clean, with Direct Clipboard Paste for Mobile */
            <div className="p-3 bg-slate-950/70 border border-slate-800/80 rounded-2xl space-y-2.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-300 font-bold text-xs">
                      اسم العميل: <span className="text-rose-400">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handlePasteClipboard(setCustomerName, 'اسم العميل')}
                      className="text-[10px] bg-slate-900 hover:bg-slate-800 text-sky-400 hover:text-sky-300 border border-slate-700/80 px-2 py-0.5 rounded-lg flex items-center gap-1 transition cursor-pointer active:scale-95"
                      title="لصق مباشر من الحافظة"
                    >
                      <span>📋</span>
                      <span>لصق</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="مثال: يحيى صالح الحيمي"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder:text-slate-600 focus:outline-none focus:border-sky-500 font-semibold text-xs"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-300 font-bold text-xs">
                      رقم الجوال / الواتساب: <span className="text-rose-400">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handlePasteClipboard((txt) => {
                        setCustomerPhone(txt);
                        const clean = txt.replace(/[^0-9]/g, '');
                        if (isAdmin && clean.length >= 7) {
                          const match = invoices.find((inv) => {
                            if (!inv.customerPhone) return false;
                            const invClean = inv.customerPhone.replace(/[^0-9]/g, '');
                            return invClean.endsWith(clean) || clean.endsWith(invClean);
                          });
                          if (match && !customerName) {
                            setCustomerName(match.customerName);
                            if (match.customerGroupId) setSelectedGroupId(match.customerGroupId);
                            onShowToast(`تم التعرف تلقائياً على العميل: ${match.customerName}`, 'info');
                          }
                        }
                      }, 'رقم الجوال')}
                      className="text-[10px] bg-slate-900 hover:bg-slate-800 text-emerald-400 hover:text-emerald-300 border border-slate-700/80 px-2 py-0.5 rounded-lg flex items-center gap-1 transition cursor-pointer active:scale-95"
                      title="لصق مباشر من الحافظة"
                    >
                      <span>📋</span>
                      <span>لصق</span>
                    </button>
                  </div>
                  <PhoneContactInput
                    required
                    value={customerPhone}
                    onChange={(val) => {
                      setCustomerPhone(val);
                      const clean = val.replace(/[^0-9]/g, '');
                      if (isAdmin && clean.length >= 7) {
                        const match = invoices.find((inv) => {
                          if (!inv.customerPhone) return false;
                          const invClean = inv.customerPhone.replace(/[^0-9]/g, '');
                          return invClean.endsWith(clean) || clean.endsWith(invClean);
                        });
                        if (match && !customerName) {
                          setCustomerName(match.customerName);
                          if (match.customerGroupId) {
                            setSelectedGroupId(match.customerGroupId);
                          }
                          onShowToast(`تم التعرف تلقائياً على العميل: ${match.customerName}`, 'info');
                        }
                      }
                    }}
                    onSelectContact={(c) => {
                      setCustomerPhone(c.phone);
                      if (!customerName.trim() && c.name) {
                        setCustomerName(c.name);
                      }
                    }}
                    onToast={onShowToast}
                    placeholder="770000000"
                    className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-sky-500 font-bold text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Category-Driven Retail Order Section (نقداً / أقساط / أجل) - Renders ONLY selected item category fields */}
          {!isSelectedGroupInsurance && (
            <div className="p-3.5 bg-slate-950/80 border border-sky-500/40 rounded-2xl space-y-3.5 text-xs shadow-lg">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2 flex-wrap gap-1.5">
                <span className="font-bold text-sky-400 flex items-center gap-1.5 text-xs">
                  <span>🧾</span>
                  <span>نوع الصنف والبيانات المالية (نقداً / أقساط / أجل)</span>
                </span>
                <div className="flex items-center gap-1.5">
                  {isAdmin && onNavigateToSettings && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowNewInvoiceModal(false);
                        onNavigateToSettings();
                      }}
                      className="text-[10px] text-amber-300 hover:text-amber-200 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-full font-bold cursor-pointer"
                    >
                      ⚙️ تعديل القوائم من الإعدادات
                    </button>
                  )}
                </div>
              </div>

              {/* Primary Item Category Dropdown + Filtered Product Dropdown */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 bg-slate-900/80 border border-sky-500/30 rounded-2xl">
                <div>
                  <label className="block text-sky-300 font-bold mb-1 text-xs">
                    📦 اختر نوع / قسم الصنف (لعرض حقوله فقط): *
                  </label>
                  <select
                    value={invoiceCategoryChoice}
                    onChange={(e) => handleInvoiceCategoryChange(e.target.value as ProductCategory)}
                    className="w-full bg-slate-950 border border-sky-500/50 rounded-xl px-3 py-2 text-white text-xs font-bold cursor-pointer focus:outline-none focus:border-sky-400"
                  >
                    <option value="optics">👓 نظارات وعدسات وإطارات (بصريات)</option>
                    <option value="audiology">🦻 سماعات طبية وبرمجة (سمعيات)</option>
                    <option value="accessories">🧴 ملحقات وبطاريات ومحاليل</option>
                    <option value="services">🛠️ خدمات الفحص والصيانة</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-300 font-bold text-xs">المنتج / الباقة التسعيرية:</label>
                    <button
                      type="button"
                      onClick={() => setShowBarcodeScannerModal(true)}
                      className="text-[11px] bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-lg font-bold cursor-pointer transition active:scale-95"
                      title="مسح باركود المنتج بكاميرا الجوال"
                    >
                      <span>📷 باركود</span>
                    </button>
                  </div>
                  <select
                    value={selectedProdId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setSelectedProdId(id);
                      const pr = products.find((p) => p.id === id);
                      const price = pr?.sellingPriceYER || 0;
                      const newTot = invoiceCurrency === 'YER' ? price * quantity : Number(((price * quantity) / currentExchangeRate).toFixed(2));
                      setManualTotalAmount(newTot);
                      setIsTotalManuallyEdited(false);
                      if (paymentTerm === 'نقداً') setPaidAmount(newTot);
                    }}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs cursor-pointer font-semibold focus:border-sky-500"
                  >
                    {categoryFilteredProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Optical Catalog + Optical Rx Table: Shown when 'optics' OR Branch Order Mode is active */}
              {(invoiceCategoryChoice === 'optics' || isBranchOrderMode) && (
                <div className="p-3 bg-slate-900/75 border border-slate-800 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-teal-300">👓 قياسات الفحص ومواصفات الطلبية (OD / OS / IPD):</span>
                    <span className="text-[10px] text-cyan-300 font-mono font-bold">LTR • إدخال لمسي مريح</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-slate-300 font-bold mb-1 text-[11px]">الصنف:</label>
                      <select
                        value={optItemCategory}
                        onChange={(e) => setOptItemCategory(e.target.value)}
                        className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-white text-xs font-bold cursor-pointer focus:outline-none focus:border-sky-500"
                      >
                        {(opticalCatalog?.items?.length ? opticalCatalog.items : DEFAULT_OPTICAL_CATALOG.items).map((it) => (
                          <option key={it} value={it}>{it}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-300 font-bold mb-1 text-[11px]">النوع:</label>
                      <select
                        value={optItemType}
                        onChange={(e) => setOptItemType(e.target.value)}
                        className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-white text-xs font-bold cursor-pointer focus:outline-none focus:border-sky-500"
                      >
                        {(opticalCatalog?.types?.length ? opticalCatalog.types : DEFAULT_OPTICAL_CATALOG.types).map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-300 font-bold mb-1 text-[11px]">اللون:</label>
                      <select
                        value={optColor}
                        onChange={(e) => setOptColor(e.target.value)}
                        className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-white text-xs font-bold cursor-pointer focus:outline-none focus:border-sky-500"
                      >
                        {(opticalCatalog?.colors?.length ? opticalCatalog.colors : DEFAULT_OPTICAL_CATALOG.colors).map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Optical Rx Measurements Table: Strict LTR, Large Touch Inputs, Zero Default .00 Zeros */}
                  <div className="pt-2 border-t border-slate-800/80 space-y-2.5" dir="ltr">
                    <div className="overflow-x-auto text-left" dir="ltr">
                      <table className="w-full text-center text-xs border-collapse" dir="ltr">
                        <thead>
                          <tr className="text-slate-300 font-mono border-b border-slate-800">
                            <th className="py-1.5 px-1.5 text-left">Eye</th>
                            <th className="py-1.5 px-1">SPH</th>
                            <th className="py-1.5 px-1">CYL</th>
                            <th className="py-1.5 px-1">AXIS</th>
                            <th className="py-1.5 px-1">ADD</th>
                          </tr>
                        </thead>
                        <tbody className="font-mono">
                          <tr>
                            <td className="py-1.5 px-1.5 text-left font-black text-sky-400 whitespace-nowrap text-xs">OD (R)</td>
                            <td className="p-1"><input type="text" dir="ltr" inputMode="text" value={odSph} onChange={(e) => setOdSph(e.target.value)} placeholder="SPH" className="w-full min-w-[66px] min-h-[46px] bg-slate-950 border border-slate-600 rounded-xl px-2 py-2 text-white text-center text-sm font-bold focus:outline-none focus:border-sky-400" /></td>
                            <td className="p-1"><input type="text" dir="ltr" inputMode="text" value={odCyl} onChange={(e) => setOdCyl(e.target.value)} placeholder="CYL" className="w-full min-w-[66px] min-h-[46px] bg-slate-950 border border-slate-600 rounded-xl px-2 py-2 text-white text-center text-sm font-bold focus:outline-none focus:border-sky-400" /></td>
                            <td className="p-1"><input type="text" dir="ltr" inputMode="numeric" value={odAxis} onChange={(e) => setOdAxis(e.target.value)} placeholder="AXIS" className="w-full min-w-[60px] min-h-[46px] bg-slate-950 border border-slate-600 rounded-xl px-2 py-2 text-white text-center text-sm font-bold focus:outline-none focus:border-sky-400" /></td>
                            <td className="p-1"><input type="text" dir="ltr" inputMode="text" value={odAdd} onChange={(e) => setOdAdd(e.target.value)} placeholder="ADD" className="w-full min-w-[64px] min-h-[46px] bg-slate-950 border border-slate-600 rounded-xl px-2 py-2 text-white text-center text-sm font-bold focus:outline-none focus:border-sky-400" /></td>
                          </tr>
                          <tr>
                            <td className="py-1.5 px-1.5 text-left font-black text-teal-400 whitespace-nowrap text-xs">OS (L)</td>
                            <td className="p-1"><input type="text" dir="ltr" inputMode="text" value={osSph} onChange={(e) => setOsSph(e.target.value)} placeholder="SPH" className="w-full min-w-[66px] min-h-[46px] bg-slate-950 border border-slate-600 rounded-xl px-2 py-2 text-white text-center text-sm font-bold focus:outline-none focus:border-teal-400" /></td>
                            <td className="p-1"><input type="text" dir="ltr" inputMode="text" value={osCyl} onChange={(e) => setOsCyl(e.target.value)} placeholder="CYL" className="w-full min-w-[66px] min-h-[46px] bg-slate-950 border border-slate-600 rounded-xl px-2 py-2 text-white text-center text-sm font-bold focus:outline-none focus:border-teal-400" /></td>
                            <td className="p-1"><input type="text" dir="ltr" inputMode="numeric" value={osAxis} onChange={(e) => setOsAxis(e.target.value)} placeholder="AXIS" className="w-full min-w-[60px] min-h-[46px] bg-slate-950 border border-slate-600 rounded-xl px-2 py-2 text-white text-center text-sm font-bold focus:outline-none focus:border-teal-400" /></td>
                            <td className="p-1"><input type="text" dir="ltr" inputMode="text" value={osAdd} onChange={(e) => setOsAdd(e.target.value)} placeholder="ADD" className="w-full min-w-[64px] min-h-[46px] bg-slate-950 border border-slate-600 rounded-xl px-2 py-2 text-white text-center text-sm font-bold focus:outline-none focus:border-teal-400" /></td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <div className="flex items-center justify-between gap-3 pt-1" dir="ltr">
                      <label className="text-xs text-amber-300 font-bold whitespace-nowrap font-mono">
                        IPD (mm)
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        dir="ltr"
                        value={optIpd}
                        onChange={(e) => setOptIpd(e.target.value)}
                        placeholder="IPD"
                        className="w-40 min-h-[46px] bg-slate-950 border border-amber-500/50 rounded-xl px-3 py-2 text-amber-200 font-mono font-bold text-center text-sm focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Hearing Aid Serial & Warranty Panel: Shown ONLY when 'audiology' is selected */}
              {invoiceCategoryChoice === 'audiology' && (
                <div className="p-3 bg-purple-950/20 border border-purple-500/35 rounded-2xl space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2 border-b border-purple-500/20 pb-1.5">
                    <span className="font-bold text-purple-300 flex items-center gap-1.5">
                      <span>🦻</span>
                      <span>بيانات السماعة الطبية والضمان (السيريال والمدة):</span>
                    </span>
                    <span className="text-[10px] bg-purple-500/20 text-purple-200 px-2 py-0.5 rounded-full font-bold">
                      تتبع ضمان السمعيات
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">نوع / موديل السماعة:</label>
                      <input
                        type="text"
                        value={haDeviceModel}
                        onChange={(e) => setHaDeviceModel(e.target.value)}
                        placeholder={selectedProduct?.name || 'مثال: Phonak Audeo P50 / Starkey'}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-purple-400"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">الرقم التسلسلي (Serial Number):</label>
                      <input
                        type="text"
                        value={haSerialNumber}
                        onChange={(e) => setHaSerialNumber(e.target.value)}
                        placeholder="مثال: SN-HA-2026-8841"
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sky-300 font-mono font-bold text-xs focus:outline-none focus:border-purple-400"
                        dir="ltr"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">نوع العملية:</label>
                      <select
                        value={haOperationType}
                        onChange={(e) => setHaOperationType(e.target.value as HearingAidOperationType)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white text-xs font-bold cursor-pointer"
                      >
                        <option value="بيع جديد">بيع جديد</option>
                        <option value="صيانة تحت الضمان">صيانة تحت الضمان</option>
                        <option value="تبديل ضمن الضمان">تبديل ضمن الضمان</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">مدة الضمان:</label>
                      <div className="flex gap-1.5">
                        <NumericInput
                          min={1}
                          value={haDurationVal}
                          onValueChange={(v) => setHaDurationVal(Math.max(1, v || 1))}
                          className="w-16 bg-slate-900 border border-slate-700 rounded-xl px-2 py-2 text-white font-mono text-center text-xs font-bold"
                        />
                        <select
                          value={haDurationUnit}
                          onChange={(e) => setHaDurationUnit(e.target.value as 'أشهر' | 'سنوات')}
                          className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-2 py-2 text-white text-xs font-bold cursor-pointer"
                        >
                          <option value="أشهر">أشهر</option>
                          <option value="سنوات">سنوات</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">تاريخ بدء الضمان:</label>
                      <input
                        type="date"
                        value={haWarrantyStart}
                        onChange={(e) => setHaWarrantyStart(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white font-mono text-xs"
                      />
                    </div>
                  </div>

                  <div className="p-2 bg-slate-900/90 border border-purple-500/25 rounded-xl flex items-center justify-between text-[11px]">
                    <span className="text-purple-200 font-semibold">تاريخ انتهاء الضمان المحسوب آلياً:</span>
                    <span className="font-mono font-black text-emerald-300">
                      🛡️ {calcWarrantyEndDate(haWarrantyStart, haDurationVal, haDurationUnit)}
                    </span>
                  </div>
                </div>
              )}

              {/* 1. نوع الفاتورة + العملة (ري / رس / دولار) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-300 font-bold mb-1 text-xs">
                    1. نوع الفاتورة:
                  </label>
                  <select
                    value={paymentTerm}
                    onChange={(e) => {
                      const term = e.target.value as 'نقداً' | 'أقساط / دفعات' | 'أجل';
                      setPaymentTerm(term);
                      if (term === 'نقداً') {
                        setPaidAmount(effectiveTotalAmount);
                      } else if (term === 'أقساط / دفعات') {
                        setPaidAmount(Number((effectiveTotalAmount * 0.5).toFixed(invoiceCurrency === 'YER' ? 0 : 2)));
                      } else {
                        setPaidAmount(0);
                      }
                    }}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs font-bold cursor-pointer focus:outline-none focus:border-sky-500"
                  >
                    <option value="نقداً">نقداً (سداد كامل فوري)</option>
                    <option value="أقساط / دفعات">أقساط / دفعات (دفعة مقدمة + متبقي)</option>
                    <option value="أجل">أجل (ذمم آجلة)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-amber-300 font-bold mb-1 text-xs">
                    💱 عملة الفاتورة:
                  </label>
                  <select
                    value={invoiceCurrency}
                    onChange={(e) => {
                      const nextCode = e.target.value as CurrencyCode;
                      const oldRate = currentExchangeRate;
                      const nextRate = currencyConfigs.find((c) => c.code === nextCode)?.rateToYER || (nextCode === 'SAR' ? sarRate : nextCode === 'USD' ? usdRate : 1);
                      const convertedTotal = Number(((effectiveTotalAmount * oldRate) / nextRate).toFixed(nextCode === 'YER' ? 0 : 2));
                      const convertedPaid = paymentTerm === 'نقداً'
                        ? convertedTotal
                        : Number(((paidAmount * oldRate) / nextRate).toFixed(nextCode === 'YER' ? 0 : 2));
                      setInvoiceCurrency(nextCode);
                      setManualTotalAmount(convertedTotal);
                      setPaidAmount(convertedPaid);
                    }}
                    className="w-full bg-slate-900 border border-amber-500/40 rounded-xl px-3 py-2 text-amber-200 text-xs font-bold cursor-pointer focus:outline-none focus:border-amber-400"
                  >
                    <option value="YER">ري - ريال يمني (الأساس)</option>
                    <option value="SAR">رس - ريال سعودي (1 ر.س = {sarRate} ر.ي)</option>
                    <option value="USD">$ - دولار أمريكي (1$ = {usdRate} ر.ي)</option>
                  </select>
                </div>
              </div>

              {/* 2. حقول الإدخال اليدوي المباشرة: [الكمية، المبلغ الكلي، المبلغ الواصل] + [المبلغ المتبقي] للعرض فقط */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                {/* حقل الكمية */}
                <div>
                  <label className="block text-slate-300 font-bold mb-1 text-[11px]">
                    2. الكمية:
                  </label>
                  <NumericInput
                    min={1}
                    emptyValue={1}
                    required
                    value={quantity}
                    onValueChange={(val) => {
                      const q = Math.max(1, val || 1);
                      setQuantity(q);
                      if (!isTotalManuallyEdited) {
                        const newTot = invoiceCurrency === 'YER' ? unitPrice * q : Number(((unitPrice * q) / currentExchangeRate).toFixed(2));
                        setManualTotalAmount(newTot);
                        if (paymentTerm === 'نقداً') {
                          setPaidAmount(newTot);
                        }
                      }
                    }}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono font-bold text-center text-xs focus:outline-none focus:border-sky-500"
                  />
                </div>

                {/* حقل المبلغ الكلي */}
                <div>
                  <label className="block text-slate-300 font-bold mb-1 text-[11px]">
                    3. المبلغ الكلي ({activeCurrencySymbol}):
                  </label>
                  <NumericInput
                    min={0}
                    allowDecimal={invoiceCurrency !== 'YER'}
                    required
                    value={effectiveTotalAmount}
                    onValueChange={(val) => {
                      const v = Math.max(0, val);
                      setManualTotalAmount(v);
                      setIsTotalManuallyEdited(true);
                      if (paymentTerm === 'نقداً') {
                        setPaidAmount(v);
                      }
                    }}
                    placeholder="0"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono font-bold text-xs focus:outline-none focus:border-sky-500"
                  />
                </div>

                {/* حقل المبلغ الواصل (يُقفل على 0 في الآجل) */}
                <div>
                  <label className="block text-emerald-400 font-bold mb-1 text-[11px]">
                    4. المبلغ الواصل ({activeCurrencySymbol}):
                  </label>
                  {isCreditTerm ? (
                    <input
                      type="text"
                      readOnly
                      disabled
                      value={`0 ${activeCurrencySymbol} (آجل)`}
                      className="w-full bg-slate-900/70 border border-amber-500/40 rounded-xl px-3 py-2 text-amber-300 font-mono font-bold text-xs text-center cursor-not-allowed"
                    />
                  ) : (
                    <NumericInput
                      min={0}
                      allowDecimal={invoiceCurrency !== 'YER'}
                      value={paidAmount}
                      onValueChange={(val) => setPaidAmount(Math.max(0, val))}
                      placeholder="0"
                      className="w-full bg-slate-900 border border-emerald-500/50 rounded-xl px-3 py-2 text-emerald-300 font-mono font-bold text-xs focus:outline-none focus:border-emerald-400"
                    />
                  )}
                </div>

                {/* حقل المبلغ المتبقي (للعرض فقط) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-amber-400 font-bold text-[11px]">
                      5. المبلغ المتبقي:
                    </label>
                    <span className="text-[9px] text-slate-400 font-mono">حساب آلي</span>
                  </div>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={`${currentRemaining.toLocaleString()} ${activeCurrencySymbol}`}
                    className={`w-full border rounded-xl px-3 py-2 font-mono font-black text-xs text-center cursor-not-allowed select-none ${
                      currentRemaining > 0
                        ? 'bg-amber-950/40 border-amber-500/50 text-amber-300'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                    title="المبلغ المتبقي = المبلغ الكلي - المبلغ الواصل (للعرض فقط)"
                  />
                </div>
              </div>

              {invoiceCurrency !== 'YER' && (
                <div className="p-2 bg-amber-950/30 border border-amber-500/30 rounded-xl flex items-center justify-between text-[11px] font-mono">
                  <span className="text-amber-300 font-sans font-bold">
                    المعادل بالريال اليمني (للقيد والصندوق):
                  </span>
                  <span className="text-white font-black">
                    الإجمالي: {effectiveTotalYER.toLocaleString()} ر.ي | الواصل: {currentPaidYER.toLocaleString()} ر.ي
                  </span>
                </div>
              )}

              {/* تاريخ استحقاق المتبقي في حالة الآجل أو الأقساط */}
              {currentRemainingYER > 0 && paymentTerm !== 'نقداً' && (
                <div className="p-2.5 bg-slate-900/60 rounded-xl border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="text-slate-300 text-xs font-semibold">
                    تاريخ استحقاق تصفية المتبقي ({currentRemaining.toLocaleString()} {activeCurrencySymbol}):
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-amber-400"
                  />
                </div>
              )}
            </div>
          )}

      {/* Payment Destination (المورد المالي: صندوق الفرع أو حساب مصرفي — يظهر حصرياً للنقدي والأقساط دون التأمين والآجل) */}
      {!requiresImmediatePaymentChannel ? (
        <div className="p-3 bg-slate-950/70 border border-amber-500/30 rounded-2xl text-xs flex items-center gap-2 text-amber-200">
          <span>📌</span>
          <span>
            {isSelectedGroupInsurance
              ? 'معاملة تأمين صحي معتمدة: تُرحَّل المطالبة لحساب شركة التأمين دون الحاجة لاختيار صندوق نقدي أو تحويل بنكي فوري.'
              : 'معاملة بيع بالآجل (الدفتر): تُقيد في ذمة العميل الآجلة دون الحاجة لاختيار صندوق نقدي أو تحويل بنكي فوري.'}
          </span>
        </div>
      ) : (
        <div className="p-3 bg-slate-950/70 border border-teal-500/30 rounded-2xl space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <label className="text-teal-300 font-bold flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-teal-400" />
              <span>
                {`المورد المالي لإيداع المبلغ الواصل (${currentPaid.toLocaleString()} ${activeCurrencySymbol}):`}
              </span>
            </label>
          </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentChannelType('صندوق_نقدي')}
                  className={`py-2 px-2 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    paymentChannelType === 'صندوق_نقدي'
                      ? 'bg-teal-600/30 border-teal-500 text-teal-300'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  <Wallet className="w-3.5 h-3.5" />
                  <span>استلام نقدي بصندوق الفرع</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentChannelType('حساب_مصرفي')}
                  className={`py-2 px-2 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    paymentChannelType === 'حساب_مصرفي'
                      ? 'bg-sky-600/30 border-sky-500 text-sky-300'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  <Landmark className="w-3.5 h-3.5" />
                  <span>إيداع / تحويل مصرفي</span>
                </button>
              </div>

              {paymentChannelType === 'صندوق_نقدي' ? (
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] text-slate-400">صندوق الفرع المستلم:</label>
                    <span className="text-[10px] text-teal-400 font-bold">صندوق الفرع المحدد حصراً</span>
                  </div>
                  <select
                    value={selectedCashTillId}
                    disabled={isBranchRestricted}
                    onChange={(e) => setSelectedCashTillId(e.target.value)}
                    className={`w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs font-bold ${
                      isBranchRestricted ? 'opacity-85 cursor-not-allowed border-emerald-500/40' : 'cursor-pointer'
                    }`}
                  >
                    {availableBranchTills.length === 0 ? (
                      <option value="">لا يوجد صندوق مخصص لهذا الفرع</option>
                    ) : (
                      availableBranchTills.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              ) : (
                <div className="space-y-2">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] text-slate-400">المصرف / الحساب البنكي المودع به:</label>
                      {isAdmin && onNavigateToSettings && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowNewInvoiceModal(false);
                            onNavigateToSettings();
                          }}
                          className="text-[10px] text-sky-400 hover:text-sky-300 font-bold cursor-pointer"
                        >
                          ⚙️ إدارة المصارف من الإعدادات
                        </button>
                      )}
                    </div>
                    <select
                      value={selectedBankAccountId}
                      onChange={(e) => setSelectedBankAccountId(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs cursor-pointer font-bold"
                    >
                      {activeBankAccounts.length === 0 ? (
                        <option value="">لا توجد حسابات مصرفية مفعّلة حالياً</option>
                      ) : (
                        activeBankAccounts.map((b) => {
                          const splitCount = b.currencyBalances
                            ? Object.values(b.currencyBalances).filter((v) => (v || 0) > 0).length
                            : 0;
                          const cTag =
                            splitCount > 1
                              ? '💱 متعدد العملات'
                              : b.currency === 'SAR'
                              ? '🇸🇦 ر.س'
                              : b.currency === 'USD'
                              ? '🇺🇸 $'
                              : '🇾🇪 ر.ي';
                          return (
                            <option key={b.id} value={b.id}>
                              {isAdmin ? `${b.bankName} (${cTag})` : b.bankName}
                            </option>
                          );
                        })
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">رقم مرجع الإشعار البنكي / الحوالة:</label>
                    <input
                      type="text"
                      value={bankReferenceNumber}
                      onChange={(e) => setBankReferenceNumber(e.target.value)}
                      placeholder="مثال: KUR-982341 أو رقم إشعار المحفظة"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs font-mono focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Hearing Aid Warranty moved inline above (renders strictly when category === 'audiology') */}

          {/* Instant Camera Photo Capture for Manual Sales Invoice / Order */}
          <DocumentCaptureField
            label={
              isBranchOrderMode
                ? '📷 صورة الفاتورة / كرت الفحص (تظهر مباشرة في اللوحة للإدارة)'
                : '📷 تصوير الفاتورة اليدوية / المرفق (يُحفظ بالأرشيف المصور)'
            }
            imageUrl={attachedInvoiceImage}
            onImageChange={(url) => setAttachedInvoiceImage(url)}
            compact={!isBranchOrderMode}
          />

          {/* Notes */}
          <div>
            <label className="block text-slate-300 font-semibold mb-1 text-xs">
              ملاحظات الورشة والتجهيز:
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مقاسات العدسات، توصيات الفني، تفاصيل الاستلام..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-sky-500"
            />
          </div>

          {/* Automatic WhatsApp Notification Toggle (Strictly hidden for sales role) */}
          {canSendWhatsApp && (
            <div className="p-3 bg-emerald-950/40 border border-emerald-500/30 rounded-2xl flex items-center justify-between gap-2 shadow-sm">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-emerald-300">
                <input
                  type="checkbox"
                  checked={autoSendWhatsApp}
                  onChange={(e) => setAutoSendWhatsApp(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-600 accent-emerald-500 cursor-pointer"
                />
                <span>📲 إرسال إشعار الفاتورة للواتساب تلقائياً فور الحفظ</span>
              </label>
              {customerPhone && (
                <span className="text-[10px] text-emerald-400 font-mono bg-emerald-900/50 px-2 py-0.5 rounded-full shrink-0">
                  {customerPhone}
                </span>
              )}
            </div>
          )}

          {/* Modal Actions */}
          <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={(e) => handleCreateInvoice(e, true)}
              className="flex-1 py-3 px-4 bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 hover:from-emerald-500 hover:to-sky-500 text-white font-black rounded-2xl shadow-xl transition cursor-pointer text-xs sm:text-sm flex items-center justify-center gap-2 active:scale-98 border border-emerald-400/30"
              title="تصدير وطباعة الفاتورة حرارياً فور الحفظ وتحديث الأرصدة وتفريغ النموذج للعميل التالي"
            >
              <Printer className="w-4 h-4 text-emerald-200" />
              <span>🖨️ تصدير وطباعة الفاتورة (الكاشير السريع)</span>
            </button>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 sm:flex-initial py-2.5 px-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold rounded-2xl transition cursor-pointer text-xs whitespace-nowrap active:scale-98"
                title="حفظ الفاتورة فقط دون فتح نافذة الطباعة"
              >
                💾 {isSelectedGroupInsurance ? 'حفظ فاتورة التأمين' : 'حفظ الفاتورة والسند'}
              </button>
              <button
                type="button"
                onClick={() => setShowNewInvoiceModal(false)}
                className="py-2.5 px-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 font-semibold rounded-2xl transition cursor-pointer text-xs"
              >
                إلغاء
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Master data edit/delete modals confined strictly to centralized Settings */}

      {/* Delete Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={!!invoiceToDelete}
        title="تأكيد حذف الفاتورة"
        itemName={invoiceToDelete ? `${invoiceToDelete.invoiceNumber} (${invoiceToDelete.customerName})` : ''}
        warningText="سيتم حذف هذه الفاتورة وسجلاتها من قاعدة البيانات بصورة نهائية."
        onConfirm={() => {
          if (invoiceToDelete) {
            onDeleteInvoice(invoiceToDelete.id);
            onShowToast(`تم حذف الفاتورة ${invoiceToDelete.invoiceNumber} بنجاح`, 'info');
            setInvoiceToDelete(null);
          }
        }}
        onClose={() => setInvoiceToDelete(null)}
      />

      {/* WhatsApp Share & Installments Modals (Strictly hidden for sales role) */}
      {canSendWhatsApp && (!!whatsAppModalInvoice || showInstallmentsCenterModal) && (
        <Suspense fallback={null}>
          {!!whatsAppModalInvoice && (
            <WhatsAppShareModal
              isOpen={!!whatsAppModalInvoice}
              onClose={() => setWhatsAppModalInvoice(null)}
              invoice={whatsAppModalInvoice}
              center={center}
              initialTemplate={whatsAppInitialTemplate}
              onShowToast={onShowToast}
            />
          )}

          {showInstallmentsCenterModal && (
            <InstallmentsReminderCenterModal
              isOpen={showInstallmentsCenterModal}
              onClose={() => setShowInstallmentsCenterModal(false)}
              invoices={invoices}
              center={center}
              onOpenWhatsAppShare={(inv, templateType) => {
                setWhatsAppModalInvoice(inv);
                setWhatsAppInitialTemplate(templateType || 'due_reminder');
              }}
              onShowToast={onShowToast}
            />
          )}
        </Suspense>
      )}

      {/* Touch-Optimized Installment Delivery Modal (توصيل قسط مع توثيق الفاتورة الأصلية) */}
      {selectedInvoiceForInstallment && (
        <Modal
          isOpen={!!selectedInvoiceForInstallment}
          onClose={() => setSelectedInvoiceForInstallment(null)}
          hasUnsavedChanges={Boolean(installmentNotes.trim())}
          title={`توصيل قسط: ${selectedInvoiceForInstallment.customerName}`}
          subtitle={`مرجع الفاتورة الأصلية: ${selectedInvoiceForInstallment.invoiceNumber}`}
          icon={<Wallet className="w-5 h-5 text-emerald-400" />}
          maxWidth="md"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!selectedInvoiceForInstallment || !onPayInstallment) return;
              if (installmentPayAmount <= 0) {
                onShowToast('يرجى تحديد مبلغ سداد أكبر من الصفر', 'error');
                return;
              }
              onPayInstallment(
                selectedInvoiceForInstallment.id,
                installmentPayAmount,
                installmentPayChannel,
                installmentPayChannel === 'صندوق_كاش' ? installmentTillId : undefined,
                installmentPayChannel === 'حساب_مصرفي' ? installmentBankId : undefined,
                installmentNotes
              );
              const nextPaid = selectedInvoiceForInstallment.paidYER + installmentPayAmount;
              const nextRemaining = Math.max(0, selectedInvoiceForInstallment.totalYER - nextPaid);
              setSelectedInvoiceForInstallment({
                ...selectedInvoiceForInstallment,
                paidYER: nextPaid,
                remainingYER: nextRemaining
              });
              setInstallmentPayAmount(nextRemaining);
              setInstallmentNotes('');
            }}
            className="space-y-4 text-right"
            dir="rtl"
          >
            {/* Prominent High-Contrast Original Invoice Callout Box */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-950/60 to-slate-900 border-2 border-emerald-500/40 shadow-inner space-y-2">
              <div className="flex items-center justify-between border-b border-emerald-500/30 pb-2">
                <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-emerald-400" />
                  <span>بيانات الفاتورة الأصلية (مرجع السداد):</span>
                </span>
                <span className="font-mono font-black text-sm text-amber-300 bg-amber-500/10 px-2.5 py-0.5 rounded-lg border border-amber-500/30">
                  {selectedInvoiceForInstallment.invoiceNumber}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center font-mono tabular-nums text-xs">
                <div className="p-2 bg-slate-950/80 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block font-sans">إجمالي الفاتورة</span>
                  <span className="font-bold text-white text-xs">{selectedInvoiceForInstallment.totalYER.toLocaleString()}</span>
                  <span className="text-[9px] text-slate-500 font-sans block">ر.ي</span>
                </div>
                <div className="p-2 bg-slate-950/80 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-emerald-400 block font-sans">الواصل سابقاً</span>
                  <span className="font-bold text-emerald-300 text-xs">{selectedInvoiceForInstallment.paidYER.toLocaleString()}</span>
                  <span className="text-[9px] text-slate-500 font-sans block">ر.ي</span>
                </div>
                <div className="p-2 bg-rose-950/40 rounded-xl border border-rose-500/30">
                  <span className="text-[10px] text-rose-300 block font-sans font-bold">المتبقي حالياً</span>
                  <span className="font-black text-rose-300 text-xs">{selectedInvoiceForInstallment.remainingYER.toLocaleString()}</span>
                  <span className="text-[9px] text-rose-400 font-sans block">ر.ي</span>
                </div>
              </div>
            </div>

            {/* Quick-Touch Payment Amount Chips */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-200">
                مبلغ القسط المسدد حالياً (ر.ي):
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => setInstallmentPayAmount(selectedInvoiceForInstallment.remainingYER)}
                  className="min-h-[42px] px-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1 active:scale-95 cursor-pointer"
                >
                  <span>سداد كامل (100%)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInstallmentPayAmount(Math.round(selectedInvoiceForInstallment.remainingYER / 2))}
                  className="min-h-[42px] px-2 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-sky-300 font-bold text-xs flex items-center justify-center gap-1 active:scale-95 cursor-pointer"
                >
                  <span>نصف المبلغ (50%)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInstallmentPayAmount(Math.min(selectedInvoiceForInstallment.remainingYER, 10000))}
                  className="min-h-[42px] px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold font-mono text-xs flex items-center justify-center active:scale-95 cursor-pointer"
                >
                  <span>10,000 ر.ي</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInstallmentPayAmount(Math.min(selectedInvoiceForInstallment.remainingYER, 20000))}
                  className="min-h-[42px] px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold font-mono text-xs flex items-center justify-center active:scale-95 cursor-pointer"
                >
                  <span>20,000 ر.ي</span>
                </button>
              </div>

              {/* Large Touch Input for Mobile Numpad */}
              <div className="relative mt-2">
                <NumericInput
                  min={1}
                  max={selectedInvoiceForInstallment.remainingYER}
                  value={installmentPayAmount}
                  onValueChange={(val) => setInstallmentPayAmount(Math.min(selectedInvoiceForInstallment.remainingYER, val))}
                  placeholder="0"
                  className="w-full min-h-[50px] bg-slate-900 border-2 border-emerald-500/50 rounded-2xl px-4 py-2.5 text-white font-mono text-lg font-black text-center focus:outline-none focus:ring-4 focus:ring-emerald-500/30"
                />
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-400">
                  ريال يمني
                </span>
              </div>

              {/* Balance after payment preview */}
              <div className="flex items-center justify-between text-xs px-2 pt-1 text-slate-400 font-mono">
                <span>المتبقي في ذمة العميل بعد هذا السداد:</span>
                <span className="font-bold text-white">
                  {Math.max(0, selectedInvoiceForInstallment.remainingYER - installmentPayAmount).toLocaleString()} ر.ي
                </span>
              </div>
            </div>

            {/* Payment Destination Channel: Cash Till or Bank Account */}
            <div className="space-y-2 pt-1">
              <label className="block text-xs font-bold text-slate-200">جهة التوريد المالية:</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setInstallmentPayChannel('صندوق_كاش')}
                  className={`min-h-[46px] p-2.5 rounded-xl border flex items-center justify-center gap-2 font-bold text-xs transition active:scale-95 cursor-pointer ${
                    installmentPayChannel === 'صندوق_كاش'
                      ? 'bg-emerald-600/30 border-emerald-500 text-emerald-300 shadow-md'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <Wallet className="w-4 h-4" />
                  <span>صندوق نقدي (كاش)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setInstallmentPayChannel('حساب_مصرفي')}
                  className={`min-h-[46px] p-2.5 rounded-xl border flex items-center justify-center gap-2 font-bold text-xs transition active:scale-95 cursor-pointer ${
                    installmentPayChannel === 'حساب_مصرفي'
                      ? 'bg-sky-600/30 border-sky-500 text-sky-300 shadow-md'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <Landmark className="w-4 h-4" />
                  <span>حساب مصرفي / كريمي</span>
                </button>
              </div>

              {installmentPayChannel === 'صندوق_كاش' ? (
                <select
                  value={installmentTillId}
                  disabled={isBranchRestricted}
                  onChange={(e) => setInstallmentTillId(e.target.value)}
                  className={`w-full min-h-[46px] bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs font-bold ${
                    isBranchRestricted ? 'opacity-85 cursor-not-allowed border-emerald-500/40' : 'cursor-pointer'
                  }`}
                >
                  {(isBranchRestricted ? availableBranchTills : cashTills).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  value={installmentBankId}
                  onChange={(e) => setInstallmentBankId(e.target.value)}
                  className="w-full min-h-[46px] bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs font-bold cursor-pointer"
                >
                  {activeBankAccounts.length === 0 ? (
                    <option value="">لا توجد حسابات مصرفية مفعّلة حالياً</option>
                  ) : (
                    activeBankAccounts.map((b) => {
                      const splitCount = b.currencyBalances
                        ? Object.values(b.currencyBalances).filter((v) => (v || 0) > 0).length
                        : 0;
                      const cTag =
                        splitCount > 1
                          ? '💱 متعدد العملات'
                          : b.currency === 'SAR'
                          ? '🇸🇦 ر.س'
                          : b.currency === 'USD'
                          ? '🇺🇸 $'
                          : '🇾🇪 ر.ي';
                      return (
                        <option key={b.id} value={b.id}>
                          {isAdmin ? `${b.bankName} (${cTag})` : b.bankName}
                        </option>
                      );
                    })
                  )}
                </select>
              )}
            </div>

            {/* Notes with Original Invoice number clearly stated */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                ملاحظات سند القبض الرسمي:
              </label>
              <input
                type="text"
                value={installmentNotes}
                onChange={(e) => setInstallmentNotes(e.target.value)}
                placeholder="سداد قسط..."
                className="w-full min-h-[46px] bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-white text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Confirm & Generate Receipt Button */}
            <div className="pt-2 flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 min-h-[48px] bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-500 text-white font-black rounded-2xl text-sm shadow-lg shadow-emerald-950 flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-200" />
                <span>تأكيد سداد القسط وتوليد سند القبض 🖨️</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedInvoiceForInstallment(null)}
                className="min-h-[48px] px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-2xl text-xs cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Mobile Camera Barcode Scanner Modal */}
      {showBarcodeScannerModal && (
        <Suspense fallback={null}>
          <BarcodeCameraScannerModal
            isOpen={showBarcodeScannerModal}
            onClose={() => setShowBarcodeScannerModal(false)}
            products={products}
            onProductScanned={handleBarcodeProductScanned}
            onShowToast={onShowToast}
          />
        </Suspense>
      )}

      {/* Export Accounting Data Modal (Excel / CSV) */}
      {showExportAccountingModal && (
        <Suspense fallback={null}>
          <ExportAccountingDataModal
            isOpen={showExportAccountingModal}
            onClose={() => setShowExportAccountingModal(false)}
            invoices={invoices}
            expenses={expenses}
            branches={branches}
            currentBranchId={selectedBranchId}
            currentUserRole={currentUserRole}
            initialExportType="invoices"
            onShowToast={onShowToast}
          />
        </Suspense>
      )}

      {/* Sales Return Invoice Modal (فاتورة مردود مبيعات مستقلة) */}
      <Modal
        isOpen={showSalesReturnModal}
        onClose={() => setShowSalesReturnModal(false)}
        hasUnsavedChanges={Boolean(returnReason.trim() || returnBankRef.trim())}
        title="↩️ إصدار فاتورة مردود مبيعات"
        subtitle="تسجيل قيد مردود مستقل مخصوم من الصندوق أو المصرف مع الإبقاء على الفاتورة الأصلية محمية"
        maxWidth="md"
      >
        {(() => {
          const origInv = invoices.find((i) => i.id === returnOrigInvoiceId) || branchInvoices[0];
          const retRate =
            currencyConfigs.find((c) => c.code === returnCurrency)?.rateToYER ||
            (returnCurrency === 'SAR' ? sarRate : returnCurrency === 'USD' ? usdRate : 1);
          const retAmountYER =
            returnCurrency === 'YER'
              ? Math.round(returnAmount || 0)
              : Math.round((returnAmount || 0) * retRate);
          const selectedRetTill = availableBranchTills.find((t) => t.id === returnTillId) || availableBranchTills[0] || cashTills[0];
          const selectedRetBank = activeBankAccounts.find((b) => b.id === returnBankId) || activeBankAccounts[0];

          const handleSubmitReturn = (e: React.FormEvent) => {
            e.preventDefault();
            if (!onAddSalesReturn) return;
            if (!origInv) {
              onShowToast('لا توجد فاتورة أصلية محددة للربط بالمردود', 'error');
              return;
            }
            if (retAmountYER <= 0) {
              onShowToast('يرجى إدخال مبلغ مردود أكبر من الصفر', 'error');
              return;
            }
            if (returnChannelType === 'حساب_مصرفي' && !returnBankRef.trim()) {
              onShowToast('يرجى إدخال رقم المرجع البنكي للتحويل المرتجع', 'error');
              return;
            }
            if (!returnReason.trim()) {
              onShowToast('يرجى كتابة سبب المردود لتوثيق القيد', 'error');
              return;
            }

            const now = new Date();
            const retRecord: SalesReturnRecord = {
              id: `ret-${Date.now()}`,
              returnNumber: `RET-${now.getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
              originalInvoiceId: origInv.id,
              originalInvoiceNumber: origInv.invoiceNumber,
              customerName: origInv.customerName,
              branchId: origInv.branchId || activeBranchId,
              branchName: origInv.branchName,
              returnAmountYER: retAmountYER,
              currency: returnCurrency,
              exchangeRate: retRate,
              returnAmountInCurrency: Number(returnAmount || 0),
              refundChannelType: returnChannelType,
              cashTillId: returnChannelType === 'صندوق_نقدي' ? selectedRetTill?.id : undefined,
              cashTillName: returnChannelType === 'صندوق_نقدي' ? selectedRetTill?.name : undefined,
              bankAccountId: returnChannelType === 'حساب_مصرفي' ? selectedRetBank?.id : undefined,
              bankAccountName: returnChannelType === 'حساب_مصرفي' ? selectedRetBank?.bankName : undefined,
              bankReferenceNumber: returnChannelType === 'حساب_مصرفي' ? returnBankRef.trim() : undefined,
              reason: returnReason.trim(),
              recordedBy: isAdmin ? 'المدير / المحاسب' : `موظف المبيعات (باعتماد: ${returnApproverName.trim() || 'المدير'})`,
              approvedBy: returnApproverName.trim() || 'المدير / المحاسب',
              approvedByPinVerified: isAdmin ? true : returnPinVerified,
              createdAt: now.toISOString().slice(0, 16).replace('T', ' '),
              createdAtIso: now.toISOString()
            };

            onAddSalesReturn(retRecord);
            setReturnPinVerified(false);
            setReturnReason('');
            setReturnBankRef('');
            setReturnAmount(0);
          };

          return (
            <form onSubmit={handleSubmitReturn} className="space-y-3.5 text-right text-xs">
              <div className="p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/30 flex items-center justify-between text-[11px]">
                <span className="text-emerald-300 font-bold">🛡️ اعتماد المردود:</span>
                <span className="text-white font-black">{returnApproverName}</span>
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1">1. رقم الفاتورة الأصلية المرتبطة *:</label>
                <select
                  value={origInv?.id || ''}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setReturnOrigInvoiceId(nextId);
                    const found = invoices.find((i) => i.id === nextId);
                    if (found) setReturnAmount(found.paidYER || found.totalYER);
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white font-bold"
                >
                  {branchInvoices.length === 0 ? (
                    <option value="">لا توجد فواتير بالفرع</option>
                  ) : (
                    branchInvoices.map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.invoiceNumber}
                      </option>
                    ))
                  )}
                </select>
              </div>

              {origInv && (
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 grid grid-cols-3 gap-2 text-center font-mono">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-sans">إجمالي الأصل</span>
                    <strong className="text-white">{origInv.totalYER.toLocaleString()} ر.ي</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-emerald-400 block font-sans">الواصل سابقاً</span>
                    <strong className="text-emerald-300">{origInv.paidYER.toLocaleString()} ر.ي</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-amber-400 block font-sans">مرتجع سابقاً</span>
                    <strong className="text-rose-300">{(origInv.returnedAmountYER || 0).toLocaleString()} ر.ي</strong>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-rose-300 font-bold mb-1">2. المبلغ المردود *:</label>
                  <NumericInput
                    min={1}
                    allowDecimal={returnCurrency !== 'YER'}
                    required
                    value={returnAmount}
                    onValueChange={setReturnAmount}
                    className="w-full bg-slate-950 border border-rose-500/40 rounded-xl px-3 py-2 text-rose-300 font-mono font-black text-sm"
                  />
                </div>
                <div>
                  <label className="block text-amber-300 font-bold mb-1">3. العملة:</label>
                  <select
                    value={returnCurrency}
                    onChange={(e) => setReturnCurrency(e.target.value as CurrencyCode)}
                    className="w-full bg-slate-950 border border-amber-500/40 rounded-xl px-3 py-2 text-amber-200 font-bold"
                  >
                    <option value="YER">ر.ي — ريال يمني</option>
                    <option value="SAR">ر.س — ريال سعودي ({sarRate} ر.ي)</option>
                    <option value="USD">$ — دولار أمريكي ({usdRate} ر.ي)</option>
                  </select>
                </div>
              </div>

              {returnCurrency !== 'YER' && (
                <div className="p-2 rounded-xl bg-amber-950/30 border border-amber-500/30 text-[11px] flex items-center justify-between font-mono">
                  <span className="text-amber-300 font-sans">المعادل بالريال اليمني المخصوم:</span>
                  <strong className="text-white">{retAmountYER.toLocaleString()} ر.ي</strong>
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-slate-300 font-bold">4. الجهة التي تم الخصم / الصرف منها *:</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setReturnChannelType('صندوق_نقدي')}
                    className={`py-2 px-3 rounded-xl border font-bold cursor-pointer ${
                      returnChannelType === 'صندوق_نقدي'
                        ? 'bg-emerald-600/25 border-emerald-500 text-emerald-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    💵 صندوق الفرع
                  </button>
                  <button
                    type="button"
                    onClick={() => setReturnChannelType('حساب_مصرفي')}
                    className={`py-2 px-3 rounded-xl border font-bold cursor-pointer ${
                      returnChannelType === 'حساب_مصرفي'
                        ? 'bg-sky-600/25 border-sky-500 text-sky-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    🏦 المصرف / البنك
                  </button>
                </div>

                {returnChannelType === 'صندوق_نقدي' ? (
                  <select
                    value={selectedRetTill?.id || ''}
                    disabled={isBranchRestricted}
                    onChange={(e) => setReturnTillId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-bold disabled:opacity-80"
                  >
                    {(isBranchRestricted ? availableBranchTills : cashTills).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="space-y-2">
                    <select
                      value={selectedRetBank?.id || ''}
                      onChange={(e) => setReturnBankId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-bold"
                    >
                      {activeBankAccounts.length === 0 ? (
                        <option value="">لا توجد حسابات مصرفية مفعّلة حالياً</option>
                      ) : (
                        activeBankAccounts.map((b) => {
                          const splitCount = b.currencyBalances
                            ? Object.values(b.currencyBalances).filter((v) => (v || 0) > 0).length
                            : 0;
                          const cTag =
                            splitCount > 1
                              ? '💱 متعدد العملات'
                              : b.currency === 'SAR'
                              ? '🇸🇦 ر.س'
                              : b.currency === 'USD'
                              ? '🇺🇸 $'
                              : '🇾🇪 ر.ي';
                          return (
                            <option key={b.id} value={b.id}>
                              {isAdmin ? `${b.bankName} (${cTag})` : b.bankName}
                            </option>
                          );
                        })
                      )}
                    </select>
                    <input
                      type="text"
                      required
                      value={returnBankRef}
                      onChange={(e) => setReturnBankRef(e.target.value)}
                      placeholder="رقم المرجع للتحويل البنكي * (إلزامي)"
                      className="w-full bg-slate-950 border border-sky-500/40 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">5. سبب المردود *:</label>
                <input
                  type="text"
                  required
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  placeholder="مثال: استرجاع إطار، تعديل مقاس عدسات، إلغاء طلب قبل التجهيز..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="flex gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowSalesReturnModal(false)}
                  className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-2xl font-bold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-gradient-to-r from-rose-600 to-orange-600 hover:from-rose-500 text-white font-black rounded-2xl shadow-lg cursor-pointer"
                >
                  ↩️ اعتماد فاتورة المردود وخصم الرصيد
                </button>
              </div>
            </form>
          );
        })()}
      </Modal>

      {/* Archived Sales Invoice Photo Lightbox */}
      <Modal
        isOpen={!!viewingInvoiceImage}
        onClose={() => setViewingInvoiceImage(null)}
        title="📷 صورة الفاتورة اليدوية المؤرشفة"
        maxWidth="lg"
      >
        {viewingInvoiceImage && (
          <div className="flex items-center justify-center bg-slate-950 rounded-2xl border border-slate-800 p-2">
            <img
              src={viewingInvoiceImage}
              alt="صورة الفاتورة المؤرشفة"
              className="max-w-full max-h-[75vh] object-contain rounded-xl"
            />
          </div>
        )}
      </Modal>

      {/* Manager PIN Approval Gate for Sales Returns in Employee Mode */}
      <Modal
        isOpen={showReturnPinGateModal}
        onClose={() => {
          setShowReturnPinGateModal(false);
          setReturnApproverPin('');
        }}
        hasUnsavedChanges={Boolean(returnApproverPin.trim())}
        title="🔒 اعتماد المدير / المحاسب لإصدار مردود"
        subtitle="إصدار فواتير المردود مقيد بصلاحية الإدارة — أدخل رمز الأمان الإداري للمتابعة"
        maxWidth="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!returnApproverName.trim()) {
              onShowToast('يرجى كتابة اسم المدير أو المحاسب المعتمد', 'error');
              return;
            }
            if (!securityService.verifyPin(returnApproverPin)) {
              onShowToast('رمز الأمان الإداري غير صحيح — غير مصرح بإصدار المردود ❌', 'error');
              return;
            }
            setReturnPinVerified(true);
            setReturnApproverPin('');
            setShowReturnPinGateModal(false);
            setShowSalesReturnModal(true);
          }}
          className="space-y-3 text-right text-xs"
        >
          <div>
            <label className="block text-slate-300 font-bold mb-1">اسم المدير / المحاسب المعتمد *:</label>
            <input
              type="text"
              required
              value={returnApproverName}
              onChange={(e) => setReturnApproverName(e.target.value)}
              placeholder="مثال: أ. محبوب / المحاسب المالي"
              className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold"
            />
          </div>

          <div>
            <label className="block text-emerald-300 font-bold mb-1">رمز الأمان الإداري (Admin PIN) *:</label>
            <input
              type="password"
              inputMode="numeric"
              required
              autoFocus
              value={returnApproverPin}
              onChange={(e) => setReturnApproverPin(e.target.value)}
              placeholder="أدخل رمز اعتماد المدير..."
              className="w-full min-h-[42px] bg-slate-950 border border-emerald-500/40 rounded-xl px-3 py-2 text-white font-mono tracking-widest"
            />
          </div>

          <div className="flex gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => {
                setShowReturnPinGateModal(false);
                setReturnApproverPin('');
              }}
              className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 text-white font-black rounded-xl shadow-lg cursor-pointer"
            >
              🔓 تحقق وفتح فاتورة المردود
            </button>
          </div>
        </form>
      </Modal>

      {/* Docked Mobile Bottom Quick-Action Bar (Zero Card Overlap on Mobile Screens) */}
      <div className="fixed bottom-0 inset-x-0 z-30 sm:hidden bg-slate-950/95 backdrop-blur-md border-t border-slate-800 px-3 py-2 flex items-center gap-2 shadow-2xl">
        <button
          type="button"
          onClick={() => setShowBarcodeScannerModal(true)}
          className="flex-1 min-h-[44px] py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-lg border border-emerald-400/30 active:scale-95 transition cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <span>📷</span>
          <span>مسح بالكاميرا</span>
        </button>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setInvoiceDate(new Date().toISOString().split('T')[0]);
            if (!salesStaffId && allowedBranchStaff.length > 0) {
              setSalesStaffId(allowedBranchStaff[0].id);
            }
            setShowNewInvoiceModal(true);
          }}
          className="flex-[1.3] min-h-[44px] py-2 px-4 rounded-xl bg-gradient-to-r from-sky-600 via-teal-500 to-emerald-500 text-white font-black text-xs shadow-lg border border-sky-300/30 active:scale-95 transition cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>فاتورة بيع جديدة</span>
        </button>
      </div>
    </div>
  );
};
