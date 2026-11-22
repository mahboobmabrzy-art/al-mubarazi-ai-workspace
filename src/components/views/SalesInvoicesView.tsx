import React, { useState, useEffect, lazy, Suspense } from 'react';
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
  OpticalCatalogSettings
} from '../../types';
import { DEFAULT_OPTICAL_CATALOG } from '../../data/mockData';
import {
  resolveEffectiveBranchId,
  resolveBranchTills,
  resolveBranchCustomerGroups,
  resolveBranchStaff,
  isInsuranceCustomerGroup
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
  onAddInsuranceClaim?: (claim: InsuranceClaimRecord) => void;
  onAddInvoice: (inv: InvoiceRecord) => void;
  onDeleteInvoice: (id: string) => void;
  onUpdateInvoiceStatus: (id: string, status: InvoiceRecord['status']) => void;
  onOpenReceipt: (inv: InvoiceRecord) => void;
  onAddBranch: (b: BranchItem) => void;
  onUpdateBranch?: (b: BranchItem) => void;
  onDeleteBranch?: (id: string) => void;
  onAddCashTill: (t: CashTillItem) => void;
  onUpdateCashTill?: (t: CashTillItem) => void;
  onDeleteCashTill?: (id: string) => void;
  onAddBankAccount: (a: BankAccountItem) => void;
  onUpdateBankAccount?: (a: BankAccountItem) => void;
  onDeleteBankAccount?: (id: string) => void;
  onAddCustomerGroup: (g: CustomerGroupItem) => void;
  onUpdateCustomerGroup?: (g: CustomerGroupItem) => void;
  onDeleteCustomerGroup?: (id: string) => void;
  onAddProduct?: (p: ProductItem) => void;
  onUpdateProduct?: (p: ProductItem) => void;
  onDeleteProduct?: (id: string) => void;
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
  onOpenEndOfDayModal?: () => void;
  onOpenReceiptModal?: () => void;
  opticalCatalog?: OpticalCatalogSettings;
  onNavigateToSettings?: () => void;
}

// Fast Touch Quick-Tap Presets for Fast Mobile POS Sales
const QUICK_POS_ITEMS = [
  { name: 'نظارة طبية كاملة (إطار + عدسات)', price: 18000, category: 'optics' as ProductCategory, icon: '👓' },
  { name: 'عدسات حماية بلو كات Blue-Cut', price: 9000, category: 'optics' as ProductCategory, icon: '🛡️' },
  { name: 'إطار طبي مرن TR90', price: 12000, category: 'optics' as ProductCategory, icon: '🕶️' },
  { name: 'فحص نظر كمبيوتري شامل', price: 3000, category: 'services' as ProductCategory, icon: '🔬' },
  { name: 'سماعة رقمية داخل الأذن CIC', price: 75000, category: 'audiology' as ProductCategory, icon: '🦻' },
  { name: 'صيانة نظارة وضبط وسادات', price: 1500, category: 'services' as ProductCategory, icon: '🔧' },
  { name: 'محلول حفظ العدسات 360ml', price: 3500, category: 'accessories' as ProductCategory, icon: '💧' },
  { name: 'كرت بطاريات سماعات طبية (6)', price: 2500, category: 'audiology' as ProductCategory, icon: '🔋' }
];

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
  onAddInsuranceClaim,
  onAddInvoice,
  onDeleteInvoice,
  onUpdateInvoiceStatus,
  onOpenReceipt,
  onAddBranch,
  onUpdateBranch,
  onDeleteBranch,
  onAddCashTill,
  onUpdateCashTill,
  onDeleteCashTill,
  onAddBankAccount,
  onUpdateBankAccount,
  onDeleteBankAccount,
  onAddCustomerGroup,
  onUpdateCustomerGroup,
  onDeleteCustomerGroup,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onAddBankDeposit,
  onPayInstallment,
  onShowToast,
  onOpenEndOfDayModal,
  onOpenReceiptModal,
  opticalCatalog = DEFAULT_OPTICAL_CATALOG,
  onNavigateToSettings
}) => {
  // Filters (نقداً / أجل / دفعات مجدولة / تأمين)
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentTermFilter, setPaymentTermFilter] = useState<'all' | 'نقداً' | 'أجل' | 'دفعات مجدولة'>('all');
  const [quickSalesFilter, setQuickSalesFilter] = useState<'all' | 'cash' | 'credit' | 'insurance'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | InvoiceRecord['status']>('all');

  // Role Permissions Helpers (Strictly 2 Roles: admin | sales)
  const isAdmin = currentUserRole === 'admin';
  const isManager = isAdmin;

  // Modals
  const [showNewInvoiceModal, setShowNewInvoiceModal] = useState(false);
  const [invoiceToDelete, setInvoiceToDelete] = useState<InvoiceRecord | null>(null);

  // Sub-modal states for Editing & Deleting dropdown options
  const [editingBranch, setEditingBranch] = useState<BranchItem | null>(null);
  const [branchToDelete, setBranchToDelete] = useState<BranchItem | null>(null);

  const [editingTill, setEditingTill] = useState<CashTillItem | null>(null);
  const [tillToDelete, setTillToDelete] = useState<CashTillItem | null>(null);

  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [productToDelete, setProductToDelete] = useState<ProductItem | null>(null);

  const [editingBank, setEditingBank] = useState<BankAccountItem | null>(null);
  const [bankToDelete, setBankToDelete] = useState<BankAccountItem | null>(null);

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
  const [installmentBankId, setInstallmentBankId] = useState(bankAccounts[0]?.id || '');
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
  const availableBranchTills = resolveBranchTills(activeBranchId, branches, cashTills, isBranchRestricted);
  const availableBranchGroups = resolveBranchCustomerGroups(activeBranchId, branches, customerGroups, isBranchRestricted);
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

  // Custom text typing states for open, dynamic product entry
  const [isCustomProduct, setIsCustomProduct] = useState(false);
  const [customProductName, setCustomProductName] = useState('');
  const [customProductPrice, setCustomProductPrice] = useState<number>(0);
  const [customProductCategory, setCustomProductCategory] = useState<ProductCategory>('optics');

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
  const [selectedBankAccountId, setSelectedBankAccountId] = useState(bankAccounts[0]?.id || '');
  const [bankReferenceNumber, setBankReferenceNumber] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'نقداً' | 'كريمي/حوالة' | 'شبكة نقاط بيع'>('نقداً');
  const [notes, setNotes] = useState('');

  // Barcode Camera Scanner & Automatic WhatsApp States
  const [showBarcodeScannerModal, setShowBarcodeScannerModal] = useState(false);
  const [autoSendWhatsApp, setAutoSendWhatsApp] = useState(true);
  const [showExportAccountingModal, setShowExportAccountingModal] = useState(false);

  // Handle barcode scanned product selection
  const handleBarcodeProductScanned = (product: ProductItem, scannedCode: string) => {
    setSelectedProdId(product.id);
    setIsCustomProduct(false);
    setCustomProductName('');
    setCustomProductPrice(0);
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
    setIsCustomProduct(false);
    setCustomProductName('');
    setCustomProductPrice(0);
    setIsInsuranceOrder(false);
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
    setPreviewInvoiceNumber(`INV-2026-${Math.floor(100 + Math.random() * 900)}`);
  };

  // Medical Insurance Form States
  const [isInsuranceOrder, setIsInsuranceOrder] = useState(false);
  const [insuranceCompanyId, setInsuranceCompanyId] = useState(insuranceCompanies[0]?.id || 'ins-uii');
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
  const unitPrice = isCustomProduct ? customProductPrice : (selectedProduct?.sellingPriceYER || 0);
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

  // Dynamic Detection of Insurance Category (e.g. عملاء المتخصصه للتأمين)
  const selectedCustomerGroup = customerGroups.find((g) => g.id === selectedGroupId);
  const isSelectedGroupInsurance = Boolean(
    isInsuranceOrder || isInsuranceCustomerGroup(selectedCustomerGroup)
  );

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

  const totalCashPaidYER = cashInvoices.reduce((acc, i) => acc + i.paidYER, 0);
  const totalCreditDebtYER = creditInvoices.reduce((acc, i) => acc + i.remainingYER, 0);
  const totalInsuranceYER = insuranceInvoices.reduce((acc, i) => acc + i.totalYER, 0);

  // Filtered invoices
  const filteredInvoices = invoices.filter((inv) => {
    const matchBranch = selectedBranchId === 'all' || inv.branchId === selectedBranchId;
    const matchSearch =
      inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.customerName.includes(searchTerm) ||
      inv.customerPhone.includes(searchTerm);

    // Quick sales filter: cash / credit / insurance
    let matchQuick = true;
    if (quickSalesFilter === 'cash') {
      matchQuick = inv.paymentTerm === 'نقداً' && !inv.customerGroupName?.includes('تأمين') && !inv.notes?.includes('تأمين');
    } else if (quickSalesFilter === 'credit') {
      matchQuick = inv.remainingYER > 0 || inv.paymentTerm === 'أجل' || inv.paymentTerm === 'آجل' || inv.paymentTerm === 'دفعات مجدولة' || inv.paymentTerm === 'أقساط';
    } else if (quickSalesFilter === 'insurance') {
      matchQuick = inv.customerGroupName?.includes('تأمين') || inv.notes?.includes('تأمين') || !!(inv as any).insuranceCode || !!(inv as any).approvalNumber;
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
    return matchBranch && matchSearch && matchQuick && matchTerm && matchStatus;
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

    const finalProdName = isCustomProduct && customProductName.trim() ? customProductName.trim() : (selectedProduct?.name || 'صنف مخصص');
    const finalProdId = isCustomProduct ? `custom-prod-${Date.now()}` : (selectedProduct?.id || 'prod-custom');
    const finalProdCategory = isCustomProduct ? customProductCategory : (selectedProduct?.category || 'optics');
    const finalUnitPrice = isCustomProduct ? customProductPrice : (selectedProduct?.sellingPriceYER || 0);
    const finalCostPrice = isCustomProduct ? Math.round(customProductPrice * 0.7) : (selectedProduct?.costPriceYER || 0);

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
      isOpticsOrder: isSelectedGroupInsurance || finalProdCategory !== 'audiology',
      isAudiologyOrder: !isSelectedGroupInsurance && finalProdCategory === 'audiology',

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

      // Standard Optical Order Spec & Rx (strictly for non-insurance orders)
      opticalOrderDetails: !isSelectedGroupInsurance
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
        ? {
            companyId: insuranceCompanyId || 'ins-specialized',
            companyName: finalGroupName,
            insuranceCompanyId: insuranceCompanyId || 'ins-specialized',
            insuranceCompanyName: finalGroupName,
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
          }
        : undefined
    };

    onAddInvoice(newInvoice);

    // If paid via bank on immediate cash/installment invoice, register a bank deposit for audit
    if (requiresImmediatePaymentChannel && paymentChannelType === 'حساب_مصرفي' && currentPaidYER > 0 && onAddBankDeposit && bank) {
      const depositConfirmation: BankDepositConfirmation = {
        id: `dep-${Date.now()}`,
        date: now.toISOString().slice(0, 16).replace('T', ' '),
        bankAccountId: bank.id,
        bankName: bank.bankName,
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
      onShowToast(`تم إصدار وتصدير الفاتورة ${invoiceNum} وتجهيز الكاشير للعملية التالية بنجاح!`, 'success');
    } else {
      onShowToast(`تم إصدار الفاتورة رقم ${invoiceNum} بنجاح!`, 'success');
      if (canSendWhatsApp) {
        setJustIssuedInvoice(newInvoice);
        setWhatsAppModalInvoice(newInvoice);
        setWhatsAppInitialTemplate('new_invoice');
      }
    }

    // Immediately close modal & reset form for the next customer
    setShowNewInvoiceModal(false);
    resetForm();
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
    <div className="space-y-4 pb-28 sm:pb-12 touch-pan-y">
      {/* قسم المبيعات السريع (نقداً / آجل / تأمين) */}
      <div className="bg-[#1e293b] p-4 sm:p-5 rounded-2xl border border-[#334155] shadow-xl space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="m-0 text-[#38bdf8] font-black text-sm sm:text-base flex items-center gap-2">
              <span>⚡</span>
              <span>إدارة المبيعات السريعة</span>
            </h3>
            <span className="text-[11px] text-slate-400 bg-slate-900/60 px-2 py-0.5 rounded-full border border-slate-700/50">
              فرز فوري بنقرة واحدة
            </span>
          </div>

          <div
            className="flex items-center gap-2 overflow-x-auto scrollbar-none touch-pan-x pb-1 sm:pb-0 w-full sm:w-auto"
            style={{ touchAction: 'pan-x pan-y pinch-zoom', WebkitOverflowScrolling: 'touch' }}
          >
            {quickSalesFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setQuickSalesFilter('all')}
                className="text-xs text-slate-300 hover:text-white px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 transition cursor-pointer shrink-0 whitespace-nowrap"
              >
                إلغاء التصفية (عرض الكل)
              </button>
            )}

            {/* Quick Branch Receipt Voucher Button */}
            {onOpenReceiptModal && (
              <button
                type="button"
                onClick={onOpenReceiptModal}
                className="py-1.5 px-3 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 font-bold rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer active:scale-95 shrink-0"
                title="إصدار سند قبض نقدي/بنكي للفرع (اختصار: F4)"
              >
                <span>💵</span>
                <span>سند قبض</span>
              </button>
            )}

            {/* WhatsApp Installments Due Center Button (Hidden for sales role) */}
            {canSendWhatsApp && (
              <button
                onClick={() => setShowInstallmentsCenterModal(true)}
                className="py-1.5 px-3 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 font-bold rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer shrink-0"
                title="متابعة أقساط العملاء المستحقة وإرسال تذكيرات واتساب فورية"
              >
                <Clock className="w-4 h-4 text-amber-400" />
                <span className="hidden sm:inline">تذكيرات الأقساط</span>
                <span className="sm:hidden">الأقساط</span>
                {dueInstallmentsCount > 0 && (
                  <span className="w-5 h-5 rounded-full bg-rose-500 text-white font-mono text-[10px] flex items-center justify-center font-bold animate-pulse">
                    {dueInstallmentsCount}
                  </span>
                )}
              </button>
            )}

            {/* End of Day Shift Close Button */}
            {onOpenEndOfDayModal && (
              <button
                type="button"
                onClick={onOpenEndOfDayModal}
                className="py-1.5 px-3 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 font-bold rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer active:scale-95 shrink-0"
                title="إغلاق وترحيل نهاية الدوام اليومي ومطابقة الصندوق مع Google Sheets"
              >
                <span>🌙</span>
                <span className="hidden sm:inline">إغلاق وترحيل الدوام</span>
              </button>
            )}

            {/* Export Accounting Data to Excel (CSV) - Admin Only */}
            {isAdmin && (
              <button
                id="btn-export-sales-csv"
                type="button"
                onClick={() => setShowExportAccountingModal(true)}
                className="py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 font-bold rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer active:scale-95 shrink-0"
                title="تصدير بيانات الفواتير والمصروفات إلى ملف Excel (CSV)"
              >
                <span>📊</span>
                <span className="hidden sm:inline">تصدير Excel (CSV)</span>
                <span className="sm:hidden">تصدير</span>
              </button>
            )}

            {/* Barcode Camera Scanner Quick Launch Button */}
            <button
              id="btn-scan-barcode-toolbar"
              type="button"
              onClick={() => setShowBarcodeScannerModal(true)}
              className="py-1.5 px-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md shadow-emerald-600/25 transition cursor-pointer active:scale-95 shrink-0"
              title="مسح باركود المنتج بكاميرا الجوال وجلب بياناته وسعره تلقائياً"
            >
              <Camera className="w-4 h-4 text-emerald-200" />
              <span>📷 مسح باركود بالكاميرا</span>
            </button>

            <button
              id="btn-new-sales-invoice"
              onClick={() => {
                resetForm();
                setInvoiceDate(new Date().toISOString().split('T')[0]);
                if (!salesStaffId && allowedBranchStaff.length > 0) {
                  setSalesStaffId(allowedBranchStaff[0].id);
                }
                setShowNewInvoiceModal(true);
              }}
              className="py-1.5 px-3.5 bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md shadow-sky-600/20 transition cursor-pointer active:scale-95 shrink-0"
              title="إصدار فاتورة جديدة (اختصار لوحة المفاتيح: F1)"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>فاتورة جديدة (F1)</span>
            </button>
          </div>
        </div>

        {/* 3 Prominent Sales Type Filter Buttons */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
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
        </div>

        {/* sales-display-area: Dynamic context banner */}
        <div
          id="sales-display-area"
          className="bg-[#0f172a] p-3 sm:p-3.5 rounded-xl border border-[#334155] text-xs text-slate-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 min-h-[50px]"
        >
          {quickSalesFilter === 'all' && (
            <div className="flex items-center gap-2 text-[#94a3b8]">
              <span className="text-base">ℹ️</span>
              <span>اختر نوع البيع (نقداً / آجل / تأمين) لعرض البيانات والفواتير الخاصة به فقط...</span>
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

          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            <span className="text-[11px] text-slate-400 font-mono">الحالة:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-sky-500 cursor-pointer"
            >
              <option value="all">كافة الحالات</option>
              <option value="قيد التجهيز في الورشة">قيد التجهيز بالورشة</option>
              <option value="جاهز للتسليم">جاهز للتسليم</option>
              <option value="تم الاستلام بالكامل">مستلم بالكامل</option>
            </select>
          </div>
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

      {/* Invoices List / Table */}
      {filteredInvoices.length === 0 ? (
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
      ) : (
        <div className="space-y-3">
          {filteredInvoices.map((inv) => (
            <div
              key={inv.id}
              className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-3.5 sm:p-4 hover:border-sky-500/30 transition shadow-md space-y-3"
            >
              {/* Header row: Customer, Branch, Invoice No, and Status */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-bold text-white text-sm sm:text-base flex items-center gap-1.5">
                    <span>{inv.customerName}</span>
                    {inv.isAudiologyOrder && (
                      <Badge variant="purple">سمعيات</Badge>
                    )}
                    {inv.isOpticsOrder && (
                      <Badge variant="sky">بصريات</Badge>
                    )}
                    {inv.isInsuranceOrder && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-300 border border-teal-500/30 font-bold flex items-center gap-1 font-mono">
                        <span>🛡️</span>
                        <span>تأمين: {inv.insuranceDetails?.approvalNumber || 'معتمدة'}</span>
                      </span>
                    )}
                  </h4>
                  <span className="text-slate-500 text-xs">·</span>
                  <span className="font-mono text-slate-400 text-xs">{inv.invoiceNumber}</span>
                  <span className="text-slate-500 text-xs">·</span>
                  <span className="text-slate-400 text-xs">{inv.branchName}</span>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  {/* Status Progress Button Dropdown (Editable ONLY by Admin; read-only badge for Sales/Staff) */}
                  {canEditOrDeleteInvoices ? (
                    <div className="flex items-center gap-1">
                      {(['قيد التجهيز في الورشة', 'جاهز للتسليم', 'تم الاستلام بالكامل'] as const).map(
                        (st) => (
                          <button
                            key={st}
                            onClick={() => {
                              onUpdateInvoiceStatus(inv.id, st);
                              onShowToast(`تم تحديث حالة الفاتورة ${inv.invoiceNumber} إلى: ${st}`, 'success');
                            }}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer border ${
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
                        )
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

                  {/* Delete button (Strictly Admin Only) */}
                  {canEditOrDeleteInvoices && (
                    <button
                      onClick={() => setInvoiceToDelete(inv)}
                      className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 transition cursor-pointer"
                      title="حذف الفاتورة نهائياً"
                      aria-label="حذف الفاتورة"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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
                        setInstallmentBankId(inv.bankAccountId || bankAccounts[0]?.id || '');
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
          ))}
        </div>
      )}

      {/* Modal 1: New Invoice Modal with Full Financial Breakdown */}
      <Modal
        isOpen={showNewInvoiceModal}
        onClose={() => setShowNewInvoiceModal(false)}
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
                      {isAdmin ? `${s.name} (${s.branchName})` : s.name}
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
                      {b.name} ({b.city}) {b.isMain ? '★ الفرع الرئيسي' : ''}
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
                          {isAdmin
                            ? `${t.name} (${t.currentBalanceYER.toLocaleString()} ر.ي) - ${t.custodianName}`
                            : `${t.name} - ${t.custodianName}`}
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
                    setIsInsuranceOrder(isIns);
                    if (isIns && grp?.insuranceCompanyId) {
                      setInsuranceCompanyId(grp.insuranceCompanyId);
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
              </div>
            </div>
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
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="770000000"
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-teal-400 font-bold text-xs"
                  />
                </div>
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
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => {
                      const val = e.target.value;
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
                    placeholder="770000000"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-sky-500 font-bold text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Simplified Financial & Retail Inputs + Optical Rx Specs (نقداً / أقساط / أجل) - Non-Insurance */}
          {!isSelectedGroupInsurance && (
            <div className="p-3.5 bg-slate-950/80 border border-sky-500/40 rounded-2xl space-y-3.5 text-xs shadow-lg">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2 flex-wrap gap-1.5">
                <span className="font-bold text-sky-400 flex items-center gap-1.5 text-xs">
                  <Calculator className="w-4 h-4 text-sky-400" />
                  <span>طلبية البصريات والبيانات المالية (نقداً / أقساط / أجل)</span>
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
                  <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full">
                    إدخال مباشر وسريع
                  </span>
                </div>
              </div>

              {/* Optical Catalog Classification: الصنف / النوع / اللون (linked strictly to centralized Settings) */}
              <div className="p-3 bg-slate-900/75 border border-slate-800 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-teal-300">👓 تصنيف الطلبية البصرية والمواصفات:</span>
                  <span className="text-[10px] text-slate-400">مربوط مركزياً بالإعدادات</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block text-slate-300 font-bold mb-1 text-[11px]">الصنف:</label>
                    <select
                      value={optItemCategory}
                      onChange={(e) => setOptItemCategory(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-white text-xs font-bold cursor-pointer focus:outline-none focus:border-sky-500"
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
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-white text-xs font-bold cursor-pointer focus:outline-none focus:border-sky-500"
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
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-white text-xs font-bold cursor-pointer focus:outline-none focus:border-sky-500"
                    >
                      {(opticalCatalog?.colors?.length ? opticalCatalog.colors : DEFAULT_OPTICAL_CATALOG.colors).map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Optical Rx Measurements Table: SPH, CYL, AXIS, ADD, IPD */}
                <div className="pt-2 border-t border-slate-800/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-sky-300">🔬 قياسات الفحص الطبي للعدسات (Optical Rx):</span>
                    <span className="text-[10px] text-slate-400 font-mono">OD / OS + IPD</span>
                  </div>
                  <div className="overflow-x-auto" dir="ltr">
                    <table className="w-full text-center text-[11px] border-collapse">
                      <thead>
                        <tr className="text-slate-400 font-mono border-b border-slate-800">
                          <th className="py-1 px-1 text-left">Eye</th>
                          <th className="py-1 px-1">SPH</th>
                          <th className="py-1 px-1">CYL</th>
                          <th className="py-1 px-1">AXIS</th>
                          <th className="py-1 px-1">ADD</th>
                        </tr>
                      </thead>
                      <tbody className="font-mono">
                        <tr>
                          <td className="py-1 px-1 text-left font-bold text-sky-400 whitespace-nowrap">OD (R)</td>
                          <td className="p-0.5"><input type="text" inputMode="decimal" value={odSph} onChange={(e) => setOdSph(e.target.value)} placeholder="-1.25" className="w-full min-w-[54px] bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1.5 text-white text-center font-bold focus:outline-none focus:border-sky-500" /></td>
                          <td className="p-0.5"><input type="text" inputMode="decimal" value={odCyl} onChange={(e) => setOdCyl(e.target.value)} placeholder="-0.50" className="w-full min-w-[54px] bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1.5 text-white text-center font-bold focus:outline-none focus:border-sky-500" /></td>
                          <td className="p-0.5"><input type="text" inputMode="numeric" value={odAxis} onChange={(e) => setOdAxis(e.target.value)} placeholder="90" className="w-full min-w-[50px] bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1.5 text-white text-center font-bold focus:outline-none focus:border-sky-500" /></td>
                          <td className="p-0.5"><input type="text" inputMode="decimal" value={odAdd} onChange={(e) => setOdAdd(e.target.value)} placeholder="+1.50" className="w-full min-w-[54px] bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1.5 text-white text-center font-bold focus:outline-none focus:border-sky-500" /></td>
                        </tr>
                        <tr>
                          <td className="py-1 px-1 text-left font-bold text-teal-400 whitespace-nowrap">OS (L)</td>
                          <td className="p-0.5"><input type="text" inputMode="decimal" value={osSph} onChange={(e) => setOsSph(e.target.value)} placeholder="-1.00" className="w-full min-w-[54px] bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1.5 text-white text-center font-bold focus:outline-none focus:border-teal-500" /></td>
                          <td className="p-0.5"><input type="text" inputMode="decimal" value={osCyl} onChange={(e) => setOsCyl(e.target.value)} placeholder="-0.50" className="w-full min-w-[54px] bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1.5 text-white text-center font-bold focus:outline-none focus:border-teal-500" /></td>
                          <td className="p-0.5"><input type="text" inputMode="numeric" value={osAxis} onChange={(e) => setOsAxis(e.target.value)} placeholder="85" className="w-full min-w-[50px] bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1.5 text-white text-center font-bold focus:outline-none focus:border-teal-500" /></td>
                          <td className="p-0.5"><input type="text" inputMode="decimal" value={osAdd} onChange={(e) => setOsAdd(e.target.value)} placeholder="+1.50" className="w-full min-w-[54px] bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1.5 text-white text-center font-bold focus:outline-none focus:border-teal-500" /></td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <label className="text-[11px] text-amber-300 font-bold whitespace-nowrap">
                      المسافة البؤرية بين الحدقتين (IPD mm):
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      dir="ltr"
                      value={optIpd}
                      onChange={(e) => setOptIpd(e.target.value)}
                      placeholder="63 mm"
                      className="w-32 bg-slate-950 border border-amber-500/40 rounded-lg px-2.5 py-1 text-amber-200 font-mono font-bold text-center text-xs focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>
              </div>

              {/* Product selection (Clean dropdown or custom typing) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-300 font-bold text-xs">المنتج / الباقة التسعيرية:</label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowBarcodeScannerModal(true)}
                      className="text-[11px] bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-lg font-bold flex items-center gap-1 cursor-pointer transition active:scale-95"
                      title="مسح باركود المنتج بكاميرا الجوال وجلب بياناته وسعره تلقائياً"
                    >
                      <Camera className="w-3 h-3 text-emerald-300" />
                      <span>📷 مسح باركود</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCustomProduct(!isCustomProduct);
                        if (!isCustomProduct) {
                          setCustomProductName('');
                          setCustomProductPrice(0);
                        }
                      }}
                      className="text-[10px] text-amber-400 hover:text-amber-300 font-bold cursor-pointer"
                    >
                      {isCustomProduct ? '📋 اختيار من القائمة' : '✏️ كتابة صنف وسعر حر'}
                    </button>
                  </div>
                </div>

                {isCustomProduct ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="اكتب اسم الصنف بحرية (مثل: نظارة طبية + عدسات بلوكات)"
                      value={customProductName}
                      onChange={(e) => setCustomProductName(e.target.value)}
                      className="w-full bg-slate-900 border border-amber-500/50 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-400 font-semibold"
                    />
                    <NumericInput
                      min={0}
                      value={customProductPrice}
                      onValueChange={(val) => {
                        const p = Math.max(0, val);
                        setCustomProductPrice(p);
                        const totInCurr = invoiceCurrency === 'YER' ? p * quantity : Number(((p * quantity) / currentExchangeRate).toFixed(2));
                        setManualTotalAmount(totInCurr);
                        if (paymentTerm === 'نقداً') setPaidAmount(totInCurr);
                      }}
                      placeholder="السعر الفردي (ر.ي)"
                      className="w-full bg-slate-900 border border-amber-500/50 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-amber-400 font-bold"
                    />
                  </div>
                ) : (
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
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs cursor-pointer font-semibold focus:border-sky-500"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        [{p.category === 'optics' ? 'بصريات' : p.category === 'audiology' ? 'سمعيات' : 'خدمات'}]{' '}
                        {p.name} - {p.sellingPriceYER.toLocaleString()} ر.ي
                      </option>
                    ))}
                  </select>
                )}
              </div>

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
                          {isAdmin
                            ? `${t.name} - رصيد: ${t.currentBalanceYER.toLocaleString()} ر.ي (${t.custodianName})`
                            : `${t.name} (${t.custodianName}) 🔒`}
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
                      {isAdmin && (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {onNavigateToSettings && (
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
                          {bankAccounts.length > 0 && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  const cur = bankAccounts.find((b) => b.id === selectedBankAccountId) || bankAccounts[0];
                                  if (cur) setEditingBank({ ...cur });
                                }}
                                className="text-[10px] text-amber-400 hover:text-amber-300 font-bold cursor-pointer flex items-center gap-0.5"
                                title="تعديل بيانات الحساب المصرفي"
                              >
                                <Edit2 className="w-3 h-3" />
                                <span>تعديل</span>
                              </button>
                              {bankAccounts.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const cur = bankAccounts.find((b) => b.id === selectedBankAccountId) || bankAccounts[0];
                                    if (cur) setBankToDelete(cur);
                                  }}
                                  className="text-[10px] text-rose-400 hover:text-rose-300 font-bold cursor-pointer flex items-center gap-0.5"
                                  title="حذف الحساب المصرفي"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>حذف</span>
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                    <select
                      value={selectedBankAccountId}
                      onChange={(e) => setSelectedBankAccountId(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs cursor-pointer font-bold"
                    >
                      {bankAccounts.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.bankName} - رقم: {b.accountNumber} ({b.accountHolder})
                        </option>
                      ))}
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

      {/* Inline add modals confined strictly to centralized Settings */}

      {/* 5. Edit Branch Modal */}
      <Modal
        isOpen={!!editingBranch}
        onClose={() => setEditingBranch(null)}
        title="تعديل بيانات الفرع"
        maxWidth="sm"
      >
        {editingBranch && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (onUpdateBranch) {
                onUpdateBranch(editingBranch);
              }
              setEditingBranch(null);
              onShowToast(`تم تحديث بيانات الفرع (${editingBranch.name}) بنجاح`, 'success');
            }}
            className="space-y-3 text-xs"
          >
            <div>
              <label className="block text-slate-300 mb-1">اسم الفرع:</label>
              <input
                type="text"
                required
                value={editingBranch.name}
                onChange={(e) => setEditingBranch({ ...editingBranch, name: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">المدينة:</label>
              <input
                type="text"
                value={editingBranch.city}
                onChange={(e) => setEditingBranch({ ...editingBranch, city: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">العنوان:</label>
              <input
                type="text"
                value={editingBranch.address}
                onChange={(e) => setEditingBranch({ ...editingBranch, address: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">الهاتف:</label>
              <input
                type="text"
                value={editingBranch.phone}
                onChange={(e) => setEditingBranch({ ...editingBranch, phone: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingBranch(null)}
                className="py-2 px-3 bg-slate-800 rounded-xl text-slate-300 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="flex-1 py-2 bg-sky-600 rounded-xl text-white font-bold cursor-pointer"
              >
                حفظ التعديلات
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Delete Branch Confirmation */}
      <ConfirmDeleteModal
        isOpen={!!branchToDelete}
        title="تأكيد حذف الفرع من النظام"
        itemName={branchToDelete ? branchToDelete.name : ''}
        warningText="سيتم حذف الفرع المحدد من قائمة الفروع."
        onConfirm={() => {
          if (branchToDelete && onDeleteBranch) {
            onDeleteBranch(branchToDelete.id);
            if (branchId === branchToDelete.id) {
              const remaining = branches.filter((b) => b.id !== branchToDelete.id);
              if (remaining.length > 0) setBranchId(remaining[0].id);
            }
            setBranchToDelete(null);
          }
        }}
        onClose={() => setBranchToDelete(null)}
      />

      {/* 6. Edit Cash Till Modal */}
      <Modal
        isOpen={!!editingTill}
        onClose={() => setEditingTill(null)}
        title="تعديل بيانات الصندوق النقدي"
        maxWidth="sm"
      >
        {editingTill && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (onUpdateCashTill) {
                onUpdateCashTill(editingTill);
              }
              setEditingTill(null);
              onShowToast(`تم تحديث الصندوق (${editingTill.name}) بنجاح`, 'success');
            }}
            className="space-y-3 text-xs"
          >
            <div>
              <label className="block text-slate-300 mb-1">اسم الصندوق:</label>
              <input
                type="text"
                required
                value={editingTill.name}
                onChange={(e) => setEditingTill({ ...editingTill, name: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">أمين الصندوق المسؤول:</label>
              <input
                type="text"
                value={editingTill.custodianName}
                onChange={(e) => setEditingTill({ ...editingTill, custodianName: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">الرصيد النقدي الحالي (ر.ي):</label>
              <NumericInput
                min={0}
                value={editingTill.currentBalanceYER}
                onValueChange={(val) => setEditingTill({ ...editingTill, currentBalanceYER: val })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingTill(null)}
                className="py-2 px-3 bg-slate-800 rounded-xl text-slate-300 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="flex-1 py-2 bg-teal-600 rounded-xl text-white font-bold cursor-pointer"
              >
                حفظ التعديلات
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Delete Cash Till Confirmation */}
      <ConfirmDeleteModal
        isOpen={!!tillToDelete}
        title="تأكيد حذف الصندوق النقدي"
        itemName={tillToDelete ? tillToDelete.name : ''}
        warningText="سيتم حذف الصندوق النقدي المحدد وإزالته من خيارات السداد."
        onConfirm={() => {
          if (tillToDelete && onDeleteCashTill) {
            onDeleteCashTill(tillToDelete.id);
            if (selectedCashTillId === tillToDelete.id) {
              const remaining = availableBranchTills.filter((t) => t.id !== tillToDelete.id);
              if (remaining.length > 0) setSelectedCashTillId(remaining[0].id);
            }
            setTillToDelete(null);
          }
        }}
        onClose={() => setTillToDelete(null)}
      />

      {/* Inline add product modal confined strictly to centralized Settings */}

      {/* 9. Edit Product Modal */}
      <Modal
        isOpen={!!editingProduct}
        onClose={() => setEditingProduct(null)}
        title="تعديل بيانات الصنف في القائمة"
        maxWidth="sm"
      >
        {editingProduct && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (onUpdateProduct) {
                onUpdateProduct(editingProduct);
              }
              setEditingProduct(null);
              onShowToast(`تم تحديث بيانات الصنف (${editingProduct.name}) بنجاح`, 'success');
            }}
            className="space-y-3 text-xs"
          >
            <div>
              <label className="block text-slate-300 mb-1">اسم الصنف:</label>
              <input
                type="text"
                required
                value={editingProduct.name}
                onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 mb-1">التصنيف:</label>
                <select
                  value={editingProduct.category}
                  onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value as ProductCategory })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white cursor-pointer"
                >
                  <option value="optics">بصريات ونظارات</option>
                  <option value="audiology">سمعيات وسماعات</option>
                  <option value="services">فحوصات وخدمات</option>
                  <option value="accessories">إكسسوارات</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-300 mb-1">سعر البيع (ر.ي):</label>
                <NumericInput
                  min={0}
                  required
                  value={editingProduct.sellingPriceYER}
                  onValueChange={(val) => setEditingProduct({ ...editingProduct, sellingPriceYER: val })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-slate-300 mb-1">الماركة:</label>
              <input
                type="text"
                value={editingProduct.brand}
                onChange={(e) => setEditingProduct({ ...editingProduct, brand: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="py-2 px-3 bg-slate-800 rounded-xl text-slate-300 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="flex-1 py-2 bg-sky-600 rounded-xl text-white font-bold cursor-pointer"
              >
                حفظ التعديلات
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Delete Product Confirmation */}
      <ConfirmDeleteModal
        isOpen={!!productToDelete}
        title="تأكيد حذف الصنف من القائمة"
        itemName={productToDelete ? productToDelete.name : ''}
        warningText="سيتم حذف هذا الصنف من قائمة المنتجات المتاحة في القوائم المنسدلة."
        onConfirm={() => {
          if (productToDelete && onDeleteProduct) {
            onDeleteProduct(productToDelete.id);
            if (selectedProdId === productToDelete.id) {
              const remaining = products.filter((p) => p.id !== productToDelete.id);
              if (remaining.length > 0) setSelectedProdId(remaining[0].id);
            }
            setProductToDelete(null);
          }
        }}
        onClose={() => setProductToDelete(null)}
      />

      {/* 10. Edit Bank Account Modal */}
      <Modal
        isOpen={!!editingBank}
        onClose={() => setEditingBank(null)}
        title="تعديل بيانات الحساب المصرفي / المحفظة"
        maxWidth="sm"
      >
        {editingBank && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (onUpdateBankAccount) {
                onUpdateBankAccount(editingBank);
              }
              setEditingBank(null);
              onShowToast(`تم تحديث بيانات المصرف (${editingBank.bankName}) بنجاح`, 'success');
            }}
            className="space-y-3 text-xs"
          >
            <div>
              <label className="block text-slate-300 mb-1">اسم المصرف أو المحفظة:</label>
              <input
                type="text"
                required
                value={editingBank.bankName}
                onChange={(e) => setEditingBank({ ...editingBank, bankName: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">رقم الحساب / الآيبان:</label>
              <input
                type="text"
                value={editingBank.accountNumber}
                onChange={(e) => setEditingBank({ ...editingBank, accountNumber: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">اسم صاحب الحساب:</label>
              <input
                type="text"
                value={editingBank.accountHolder}
                onChange={(e) => setEditingBank({ ...editingBank, accountHolder: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">الرصيد الدفتري (ر.ي):</label>
              <NumericInput
                min={0}
                value={editingBank.currentBalanceYER}
                onValueChange={(val) => setEditingBank({ ...editingBank, currentBalanceYER: val })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingBank(null)}
                className="py-2 px-3 bg-slate-800 rounded-xl text-slate-300 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="flex-1 py-2 bg-sky-600 rounded-xl text-white font-bold cursor-pointer"
              >
                حفظ التعديلات
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Delete Bank Account Confirmation */}
      <ConfirmDeleteModal
        isOpen={!!bankToDelete}
        title="تأكيد حذف الحساب المصرفي"
        itemName={bankToDelete ? bankToDelete.bankName : ''}
        warningText="سيتم حذف هذا الحساب المصرفي من قائمة الحسابات المعتمدة."
        onConfirm={() => {
          if (bankToDelete && onDeleteBankAccount) {
            onDeleteBankAccount(bankToDelete.id);
            if (selectedBankAccountId === bankToDelete.id) {
              const remaining = bankAccounts.filter((b) => b.id !== bankToDelete.id);
              if (remaining.length > 0) setSelectedBankAccountId(remaining[0].id);
            }
            setBankToDelete(null);
          }
        }}
        onClose={() => setBankToDelete(null)}
      />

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
              setSelectedInvoiceForInstallment(null);
            }}
            className="space-y-4 text-right select-none"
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
                      {isAdmin
                        ? `${t.name} (الرصيد: ${t.currentBalanceYER.toLocaleString()} ر.ي)`
                        : `${t.name} 🔒`}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  value={installmentBankId}
                  onChange={(e) => setInstallmentBankId(e.target.value)}
                  className="w-full min-h-[46px] bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs font-bold cursor-pointer"
                >
                  {bankAccounts.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bankName} - {b.accountNumber} ({b.accountHolder})
                    </option>
                  ))}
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

      {/* Mobile Floating Action Buttons (FAB) for Instant 1-Thumb Barcode Scanning & Sales Invoice Creation */}
      <div className="fixed bottom-6 left-5 z-40 sm:hidden flex items-center gap-2">
        <button
          type="button"
          onClick={() => setShowBarcodeScannerModal(true)}
          className="w-12 h-12 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xl shadow-2xl shadow-emerald-600/60 border border-emerald-300/40 active:scale-95 transition cursor-pointer flex items-center justify-center hover:brightness-110"
          title="مسح باركود المنتج بكاميرا الجوال"
        >
          <span>📷</span>
        </button>

        <button
          onClick={() => {
            resetForm();
            setShowNewInvoiceModal(true);
          }}
          className="flex items-center gap-2 py-3 px-4 rounded-full bg-gradient-to-r from-sky-600 via-teal-500 to-emerald-500 text-white font-black text-xs shadow-2xl shadow-sky-600/50 border border-sky-300/40 active:scale-95 transition cursor-pointer hover:brightness-110"
          title="إصدار فاتورة بيع جديدة"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>+ فاتورة</span>
        </button>
      </div>
    </div>
  );
};
