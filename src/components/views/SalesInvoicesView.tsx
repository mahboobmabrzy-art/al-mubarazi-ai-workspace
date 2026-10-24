import React, { useState } from 'react';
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
import { ConfirmDeleteModal } from '../ConfirmDeleteModal';
import { InvoiceOCRModal, ExtractedInvoiceData } from '../modals/InvoiceOCRModal';
import { WhatsAppShareModal, WhatsAppTemplateType } from '../modals/WhatsAppShareModal';
import { InstallmentsReminderCenterModal } from '../modals/InstallmentsReminderCenterModal';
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
  ProductCategory
} from '../../types';

interface SalesInvoicesViewProps {
  invoices: InvoiceRecord[];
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
  onAddInvoice: (inv: InvoiceRecord) => void;
  onDeleteInvoice: (id: string) => void;
  onUpdateInvoiceStatus: (id: string, status: InvoiceRecord['status']) => void;
  onOpenReceipt: (inv: InvoiceRecord) => void;
  onAddBranch: (b: BranchItem) => void;
  onAddCashTill: (t: CashTillItem) => void;
  onAddBankAccount: (a: BankAccountItem) => void;
  onAddCustomerGroup: (g: CustomerGroupItem) => void;
  onAddBankDeposit?: (dep: BankDepositConfirmation) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const SalesInvoicesView: React.FC<SalesInvoicesViewProps> = ({
  invoices,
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
  onAddInvoice,
  onDeleteInvoice,
  onUpdateInvoiceStatus,
  onOpenReceipt,
  onAddBranch,
  onAddCashTill,
  onAddBankAccount,
  onAddCustomerGroup,
  onAddBankDeposit,
  onShowToast
}) => {
  // Filters (نقداً / أجل / دفعات مجدولة)
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentTermFilter, setPaymentTermFilter] = useState<'all' | 'نقداً' | 'أجل' | 'دفعات مجدولة'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | InvoiceRecord['status']>('all');

  // Modals
  const [showNewInvoiceModal, setShowNewInvoiceModal] = useState(false);
  const [invoiceToDelete, setInvoiceToDelete] = useState<InvoiceRecord | null>(null);

  // OCR & Image Capture States
  const [showOCRModal, setShowOCRModal] = useState(false);
  const [viewingInvoiceImage, setViewingInvoiceImage] = useState<string | null>(null);
  const [attachedInvoiceImage, setAttachedInvoiceImage] = useState<string | null>(null);
  const [ocrDataInfo, setOcrDataInfo] = useState<any | null>(null);

  // WhatsApp Integration & Installments Due States
  const [whatsAppModalInvoice, setWhatsAppModalInvoice] = useState<InvoiceRecord | null>(null);
  const [whatsAppInitialTemplate, setWhatsAppInitialTemplate] = useState<WhatsAppTemplateType>('new_invoice');
  const [showInstallmentsCenterModal, setShowInstallmentsCenterModal] = useState(false);
  const [justIssuedInvoice, setJustIssuedInvoice] = useState<InvoiceRecord | null>(null);

  // Multi-Currency State for Invoices
  const [invoiceCurrency, setInvoiceCurrency] = useState<CurrencyCode>(activeCurrency || 'YER');
  const currentCurrencyConfig = currencyConfigs.find((c) => c.code === invoiceCurrency);
  const currentExchangeRate = currentCurrencyConfig?.rateToYER || (invoiceCurrency === 'SAR' ? 140 : invoiceCurrency === 'USD' ? 535 : 1);
  const sarRate = currencyConfigs.find((c) => c.code === 'SAR')?.rateToYER || 140;
  const usdRate = currencyConfigs.find((c) => c.code === 'USD')?.rateToYER || 535;

  // Sub-modals for quick addition
  const [showAddBranchModal, setShowAddBranchModal] = useState(false);
  const [showAddCashTillModal, setShowAddCashTillModal] = useState(false);
  const [showAddBankAccountModal, setShowAddBankAccountModal] = useState(false);
  const [showAddCustomerGroupModal, setShowAddCustomerGroupModal] = useState(false);

  // Form state for New Invoice
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [branchId, setBranchId] = useState(branches[0]?.id || 'br-zubairi');

  // Custom text typing states for open, dynamic dropdowns
  const [isCustomBranch, setIsCustomBranch] = useState(false);
  const [customBranchName, setCustomBranchName] = useState('');
  const [isCustomGroup, setIsCustomGroup] = useState(false);
  const [customGroupName, setCustomGroupName] = useState('');

  // Available cash tills and customer groups strictly filtered by branch
  const availableBranchTills = cashTills.filter((t) => t.branchId === branchId);
  const availableBranchGroups = customerGroups.filter(
    (g) => g.branchId === branchId || g.branchId === 'all' || !g.branchId
  );

  const [selectedGroupId, setSelectedGroupId] = useState(
    availableBranchGroups[0]?.id || customerGroups[0]?.id || ''
  );
  const [selectedCashTillId, setSelectedCashTillId] = useState(
    availableBranchTills[0]?.id || cashTills[0]?.id || ''
  );

  const [selectedProdId, setSelectedProdId] = useState(products[0]?.id || '');
  const [quantity, setQuantity] = useState(1);

  // Custom text typing states for open, dynamic product entry
  const [isCustomProduct, setIsCustomProduct] = useState(false);
  const [customProductName, setCustomProductName] = useState('');
  const [customProductPrice, setCustomProductPrice] = useState<number>(0);
  const [customProductCategory, setCustomProductCategory] = useState<ProductCategory>('optics');

  // 100% Free & Manual Discount (Amount or Percentage - No forced category discount)
  const [discountType, setDiscountType] = useState<'amount' | 'percentage'>('amount');
  const [discountValueInput, setDiscountValueInput] = useState<number>(0);

  // Flexible Staff Commission state
  const [salesStaffId, setSalesStaffId] = useState<string>('');
  const [commissionType, setCommissionType] = useState<'percentage' | 'fixed' | 'none'>('none');
  const [commissionRate, setCommissionRate] = useState<number>(0);

  // Supported payment terms strictly: (نقداً / أجل / دفعات مجدولة)
  const [paymentTerm, setPaymentTerm] = useState<'نقداً' | 'أجل' | 'دفعات مجدولة'>('نقداً');
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [installmentsCount, setInstallmentsCount] = useState(2);
  const [installmentFrequency, setInstallmentFrequency] = useState('شهري');
  const [dueDate, setDueDate] = useState<string>(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1);
    return d.toISOString().slice(0, 10);
  });

  const [paymentChannelType, setPaymentChannelType] = useState<PaymentChannelType>('صندوق_نقدي');
  const [selectedBankAccountId, setSelectedBankAccountId] = useState(bankAccounts[0]?.id || '');
  const [bankReferenceNumber, setBankReferenceNumber] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'نقداً' | 'كريمي/حوالة' | 'شبكة نقاط بيع'>('نقداً');
  const [notes, setNotes] = useState('');

  // Sub-modal creation inputs
  const [newBranchName, setNewBranchName] = useState('');
  const [newBranchCode, setNewBranchCode] = useState('');
  const [newBranchCity, setNewBranchCity] = useState('صنعاء');
  const [newBranchAddress, setNewBranchAddress] = useState('');
  const [newBranchPhone, setNewBranchPhone] = useState('');

  const [newTillName, setNewTillName] = useState('');
  const [newTillCustodian, setNewTillCustodian] = useState('');
  const [newTillBalance, setNewTillBalance] = useState<number>(0);

  const [newBankName, setNewBankName] = useState('');
  const [newBankAccountNum, setNewBankAccountNum] = useState('');
  const [newBankAccountHolder, setNewBankAccountHolder] = useState('المبرزي للبصريات والسمعيات');
  const [newBankBalance, setNewBankBalance] = useState<number>(0);

  const [newGrpName, setNewGrpName] = useState('');
  const [newGrpDiscount, setNewGrpDiscount] = useState<number>(10);
  const [newGrpDesc, setNewGrpDesc] = useState('');

  // Handle branch change with automatic linkage to cash till & customer group
  const handleBranchChange = (newBranchId: string) => {
    setBranchId(newBranchId);
    const branchTills = cashTills.filter((t) => t.branchId === newBranchId);
    if (branchTills.length > 0) {
      setSelectedCashTillId(branchTills[0].id);
    }
    const branchGroups = customerGroups.filter(
      (g) => g.branchId === newBranchId || g.branchId === 'all' || !g.branchId
    );
    if (branchGroups.length > 0) {
      setSelectedGroupId(branchGroups[0].id);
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

  // 100% Free & Manual Discount Calculation (No forced auto discounts)
  const totalDiscount =
    discountType === 'percentage'
      ? Math.round((rawTotal * Math.min(100, Math.max(0, discountValueInput))) / 100)
      : Math.min(rawTotal, Math.max(0, discountValueInput));

  const currentTotal = Math.max(0, rawTotal - totalDiscount);

  // Compute live staff commission
  const selectedStaffMember = staff.find((s) => s.id === salesStaffId);
  const calculatedCommission =
    commissionType === 'percentage'
      ? Math.round((currentTotal * Math.min(100, Math.max(0, commissionRate))) / 100)
      : commissionType === 'fixed'
      ? Math.max(0, commissionRate)
      : 0;

  // Compute live current paid and remaining
  const currentPaid = paymentTerm === 'نقداً' ? (paidAmount > 0 ? paidAmount : currentTotal) : paidAmount;
  const currentRemaining = Math.max(0, currentTotal - currentPaid);
  const currentInstallmentAmount =
    paymentTerm === 'دفعات مجدولة' && installmentsCount > 0
      ? Math.ceil(currentRemaining / installmentsCount)
      : 0;

  // Sync paid amount when switching payment term
  const handlePaymentTermChange = (term: 'نقداً' | 'أجل' | 'دفعات مجدولة') => {
    setPaymentTerm(term);
    if (term === 'نقداً') {
      setPaidAmount(currentTotal);
    } else if (term === 'دفعات مجدولة') {
      setPaidAmount(Math.round(currentTotal * 0.4)); // 40% initial down payment
    } else {
      setPaidAmount(0); // 0 down payment by default for credit
    }
  };

  // Filtered invoices
  const filteredInvoices = invoices.filter((inv) => {
    const matchBranch = selectedBranchId === 'all' || inv.branchId === selectedBranchId;
    const matchSearch =
      inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.customerName.includes(searchTerm) ||
      inv.customerPhone.includes(searchTerm);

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
    return matchBranch && matchSearch && matchTerm && matchStatus;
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

  // Handle invoice submission
  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !selectedProduct) return;

    const branch = branches.find((b) => b.id === branchId) || branches[0];
    const finalBranchName = isCustomBranch && customBranchName.trim() ? customBranchName.trim() : (branch?.name || 'الفرع الرئيسي');
    const finalBranchId = isCustomBranch ? `custom-br-${Date.now()}` : (branch?.id || 'br-main');

    const group = customerGroups.find((g) => g.id === selectedGroupId) || availableBranchGroups[0];
    const finalGroupName = isCustomGroup && customGroupName.trim() ? customGroupName.trim() : (group?.name || 'كافة العملاء');
    const finalGroupId = isCustomGroup ? `custom-grp-${Date.now()}` : group?.id;

    const till = cashTills.find((t) => t.id === selectedCashTillId) || availableBranchTills[0];
    const bank = bankAccounts.find((b) => b.id === selectedBankAccountId);

    const finalProdName = isCustomProduct && customProductName.trim() ? customProductName.trim() : (selectedProduct?.name || 'صنف مخصص');
    const finalProdId = isCustomProduct ? `custom-prod-${Date.now()}` : (selectedProduct?.id || 'prod-custom');
    const finalProdCategory = isCustomProduct ? customProductCategory : (selectedProduct?.category || 'optics');
    const finalUnitPrice = isCustomProduct ? customProductPrice : (selectedProduct?.sellingPriceYER || 0);
    const finalCostPrice = isCustomProduct ? Math.round(customProductPrice * 0.7) : (selectedProduct?.costPriceYER || 0);

    const now = new Date();
    const invoiceNum = `INV-2026-${Math.floor(100 + Math.random() * 900)}`;

    const totalInCurr = invoiceCurrency === 'YER' ? currentTotal : Number((currentTotal / currentExchangeRate).toFixed(2));
    const paidInCurr = invoiceCurrency === 'YER' ? currentPaid : Number((currentPaid / currentExchangeRate).toFixed(2));
    const remainingInCurr = invoiceCurrency === 'YER' ? currentRemaining : Math.max(0, Number((totalInCurr - paidInCurr).toFixed(2)));

    const newInvoice: InvoiceRecord = {
      id: `inv-${Date.now()}`,
      invoiceNumber: invoiceNum,
      createdAt: now.toISOString().slice(0, 16).replace('T', ' '),
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim() || '770375650',
      customerGroupId: finalGroupId,
      customerGroupName: finalGroupName,
      branchId: finalBranchId,
      branchName: finalBranchName,
      items: [
        {
          productId: finalProdId,
          productName: finalProdName,
          category: finalProdCategory,
          unitPriceYER: finalUnitPrice,
          costPriceYER: finalCostPrice,
          quantity,
          totalYER: finalUnitPrice * quantity
        }
      ],
      subtotalYER: rawTotal,
      discountYER: totalDiscount,
      discountType,
      discountValueInput,
      totalYER: currentTotal,
      paidYER: currentPaid,
      remainingYER: currentRemaining,
      paymentTerm,
      installmentDetails:
        paymentTerm === 'دفعات مجدولة'
          ? {
              installmentsCount,
              installmentAmountYER: currentInstallmentAmount,
              frequency: installmentFrequency,
              nextDueDate: dueDate
            }
          : undefined,
      dueDate: paymentTerm !== 'نقداً' ? dueDate : undefined,
      paymentChannelType,
      cashTillId: paymentChannelType === 'صندوق_نقدي' ? till?.id : undefined,
      cashTillName: paymentChannelType === 'صندوق_نقدي' ? till?.name : undefined,
      bankAccountId: paymentChannelType === 'حساب_مصرفي' ? bank?.id : undefined,
      bankAccountName: paymentChannelType === 'حساب_مصرفي' ? bank?.bankName : undefined,
      paymentMethod: paymentChannelType === 'حساب_مصرفي' ? 'كريمي/حوالة' : 'نقداً',
      status: 'قيد التجهيز في الورشة',
      notes: bankReferenceNumber ? `مرجع الإشعار البنكي: ${bankReferenceNumber}. ${notes}` : notes,
      isOpticsOrder: selectedProduct.category === 'optics',
      isAudiologyOrder: selectedProduct.category === 'audiology',

      // Flexible Staff Commission Tracking
      salesStaffId: selectedStaffMember?.id,
      salesStaffName: selectedStaffMember?.name,
      commissionType: commissionType,
      commissionRate: commissionRate,
      commissionAmountYER: calculatedCommission,

      // Currency & OCR extensions
      currency: invoiceCurrency,
      exchangeRate: currentExchangeRate,
      totalInCurrency: totalInCurr,
      paidInCurrency: paidInCurr,
      remainingInCurrency: remainingInCurr,
      invoiceImageUrl: attachedInvoiceImage || undefined,
      ocrExtractedData: ocrDataInfo || undefined
    };

    onAddInvoice(newInvoice);

    // If paid via bank, automatically register a bank deposit for audit and reconciliation
    if (paymentChannelType === 'حساب_مصرفي' && currentPaid > 0 && onAddBankDeposit && bank) {
      const depositConfirmation: BankDepositConfirmation = {
        id: `dep-${Date.now()}`,
        date: now.toISOString().slice(0, 16).replace('T', ' '),
        bankAccountId: bank.id,
        bankName: bank.bankName,
        referenceNumber: bankReferenceNumber || `REF-${Math.floor(100000 + Math.random() * 900000)}`,
        amountYER: currentPaid,
        depositorName: customerName.trim(),
        invoiceId: newInvoice.id,
        invoiceNumber: invoiceNum,
        status: 'بانتظار التأكيد',
        notes: `دفعة عن فاتورة ${invoiceNum} عبر ${bank.bankName}`
      };
      onAddBankDeposit(depositConfirmation);
    }

    onShowToast(`تم إصدار الفاتورة رقم ${invoiceNum} بنجاح!`, 'success');

    // Automatically trigger WhatsApp share modal for customer notification
    setJustIssuedInvoice(newInvoice);
    setWhatsAppModalInvoice(newInvoice);
    setWhatsAppInitialTemplate('new_invoice');

    // Reset Form
    setShowNewInvoiceModal(false);
    setCustomerName('');
    setCustomerPhone('');
    setDiscountValueInput(0);
    setDiscountType('amount');
    setPaidAmount(0);
    setBankReferenceNumber('');
    setNotes('');
    setAttachedInvoiceImage(null);
    setOcrDataInfo(null);
    setSalesStaffId('');
    setCommissionType('none');
    setCommissionRate(0);
    setIsCustomBranch(false);
    setCustomBranchName('');
    setIsCustomGroup(false);
    setCustomGroupName('');
  };

  // WhatsApp formatted notification generator
  const handleSendWhatsAppNotification = (inv: InvoiceRecord) => {
    // Standard phone number specified by user instruction: fallback to 967770375650
    const rawPhone = inv.customerPhone?.replace(/\D/g, '') || '';
    const targetPhone = rawPhone.length >= 9 ? (rawPhone.startsWith('967') ? rawPhone : `967${rawPhone}`) : '967770375650';

    const itemsText = inv.items.map((it) => `• ${it.productName} (الكمية: ${it.quantity})`).join('\n');
    const paymentStatusText =
      inv.remainingYER === 0
        ? 'تم السداد بالكامل نقداً ✅'
        : `الواصل: ${inv.paidYER.toLocaleString()} ر.ي | المتبقي: ${inv.remainingYER.toLocaleString()} ر.ي (${inv.paymentTerm})`;

    const message = `مرحباً أستاذ/ة: ${inv.customerName} الكريم 🌸

نود إعلامكم من *${center.name}* (صنعاء - شارع الزبيري) بخصوص طلبكم رقم: *${inv.invoiceNumber}*:

📌 حالة الطلب: *${inv.status}*
الفرع: ${inv.branchName}

📦 تفاصيل الصنف:
${itemsText}

💰 الحساب المالي:
• إجمالي الفاتورة: ${inv.totalYER.toLocaleString()} ر.ي
• ${paymentStatusText}

يسعدنا دوماً خدمتكم وتقديم أعلى درجات الدقة والعناية لبصركم وسمعكم.
لأي استفسار يرجى التواصل على: ${center.phone} أو واتساب 967770375650.`;

    const encoded = encodeURIComponent(message);
    window.open(`https://wa.me/${targetPhone}?text=${encoded}`, '_blank');
    onShowToast(`تم فتح تطبيق واتساب لإرسال إشعار الفاتورة ${inv.invoiceNumber}`, 'info');
  };

  return (
    <div className="space-y-4">
      {/* Top Filter and Action Bar */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-3.5 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-lg">
        {/* Payment Term Filter Tabs: نقداً / أجل / دفعات مجدولة */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 text-xs font-bold scrollbar-none">
          {(['all', 'نقداً', 'أجل', 'دفعات مجدولة'] as const).map((term) => (
            <button
              key={term}
              onClick={() => setPaymentTermFilter(term)}
              className={`py-1.5 px-3 rounded-xl transition cursor-pointer whitespace-nowrap shrink-0 ${
                paymentTermFilter === term
                  ? 'bg-sky-600 text-white shadow-md shadow-sky-600/20'
                  : 'text-slate-400 hover:text-white bg-slate-950/60 hover:bg-slate-800'
              }`}
            >
              {term === 'all' ? 'جميع الفواتير' : term}
            </button>
          ))}
        </div>

        {/* Status Filter Dropdown & New Invoice Button */}
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-300 font-semibold focus:outline-none focus:border-sky-500 cursor-pointer"
          >
            <option value="all">كافة الحالات</option>
            <option value="قيد التجهيز في الورشة">قيد التجهيز في الورشة</option>
            <option value="جاهز للتسليم">جاهز للتسليم</option>
            <option value="تم الاستلام بالكامل">تم الاستلام بالكامل</option>
          </select>

          {/* WhatsApp Installments Due Center Button */}
          <button
            onClick={() => setShowInstallmentsCenterModal(true)}
            className="py-1.5 px-3 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 font-bold rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer shrink-0"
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

          <button
            onClick={() => {
              setPaidAmount(currentTotal);
              setShowNewInvoiceModal(true);
            }}
            className="py-1.5 px-3.5 bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md shadow-sky-600/20 transition cursor-pointer active:scale-95 shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>فاتورة جديدة</span>
          </button>
        </div>
      </div>

      {/* Auto-Notification Alert Banner upon New Invoice Creation */}
      {justIssuedInvoice && (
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
          <h4 className="text-sm font-bold text-white">لا توجد فواتير مطابقة للبحث أو التصفية</h4>
          <p className="text-xs text-slate-500">
            يمكنك إصدار فاتورة بيع جديدة واختيار الصندوق النقدي أو الحساب المصرفي المستلم.
          </p>
          <button
            onClick={() => setShowNewInvoiceModal(true)}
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
                  </h4>
                  <span className="text-slate-500 text-xs">·</span>
                  <span className="font-mono text-slate-400 text-xs">{inv.invoiceNumber}</span>
                  <span className="text-slate-500 text-xs">·</span>
                  <span className="text-slate-400 text-xs">{inv.branchName}</span>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  {/* Status Progress Button Dropdown */}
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

                  {/* Delete button (for admin / manager) */}
                  {currentUserRole === 'admin' && (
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
                  {/* Exact requested button: مشاركة عبر واتساب */}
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

                  {/* Installment Due Reminder Button if customer has pending installments or credit */}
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

                  {/* Thermal Receipt Print */}
                  <button
                    onClick={() => onOpenReceipt(inv)}
                    className="py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700/80 rounded-xl font-bold text-xs transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                    title="معاينة وطباعة السند الحراري"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>السند الحراري</span>
                  </button>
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
        subtitle="المبرزي للبصريات والسمعيات - النظام المؤسسي VIP"
        icon={<FileText className="w-4 h-4 text-sky-400" />}
        maxWidth="lg"
      >
        <form onSubmit={handleCreateInvoice} className="space-y-4 text-right">
          {/* Mandatory Triple Linkage: Branch -> Branch Cash Till -> Customer Group */}
          <div className="p-3 bg-slate-950/90 border border-sky-500/30 rounded-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-sky-400 flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-sky-400" />
                الربط الإلزامي للعملية (الفرع ⬅️ صندوق الفرع ⬅️ مجموعة العملاء)
              </span>
              <span className="text-[10px] text-slate-400 font-mono">نظام تدقيق الفروع</span>
            </div>

            {/* 1. Branch Selection (Open / Manual or Dropdown) */}
            <div>
              <div className="flex items-center justify-between mb-1 text-xs">
                <label className="text-slate-300 font-semibold">1. فرع المركز المنفذ للفاتورة:</label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsCustomBranch(!isCustomBranch)}
                    className="text-[10px] text-amber-400 hover:text-amber-300 font-bold cursor-pointer transition flex items-center gap-0.5"
                  >
                    <span>{isCustomBranch ? '📋 اختيار من القائمة' : '✏️ كتابة فرع يدوياً'}</span>
                  </button>
                  {!isCustomBranch && (
                    <button
                      type="button"
                      onClick={() => setShowAddBranchModal(true)}
                      className="text-[10px] text-sky-400 hover:text-sky-300 font-bold cursor-pointer"
                    >
                      + فرع جديد
                    </button>
                  )}
                </div>
              </div>

              {isCustomBranch ? (
                <input
                  type="text"
                  value={customBranchName}
                  onChange={(e) => setCustomBranchName(e.target.value)}
                  placeholder="اكتب اسم الفرع أو نقطة البيع يدوياً وبحرية كاملة..."
                  className="w-full bg-slate-900 border border-amber-500/40 rounded-xl px-3 py-2 text-white text-xs font-bold focus:outline-none focus:border-amber-400 placeholder:text-slate-600"
                />
              ) : (
                <select
                  value={branches.some((b) => b.id === branchId) ? branchId : (branches[0]?.id || '')}
                  onChange={(e) => handleBranchChange(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs cursor-pointer font-bold"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.city}) {b.isMain ? '★ الفرع الرئيسي' : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* 2. Branch Cash Till & 3. Customer Group (Open / Manual) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-300 font-semibold">2. صندوق الفرع المالي المخصص:</label>
                  <button
                    type="button"
                    onClick={() => setShowAddCashTillModal(true)}
                    className="text-[10px] text-teal-400 hover:text-teal-300 font-bold cursor-pointer"
                  >
                    + صندوق
                  </button>
                </div>
                <select
                  value={selectedCashTillId}
                  onChange={(e) => setSelectedCashTillId(e.target.value)}
                  className="w-full bg-slate-900 border border-teal-500/30 rounded-xl px-2.5 py-2 text-white text-xs cursor-pointer"
                >
                  {availableBranchTills.length === 0 ? (
                    <option value="">لا يوجد صندوق مخصص لهذا الفرع</option>
                  ) : (
                    availableBranchTills.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.currentBalanceYER.toLocaleString()} ر.ي)
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-300 font-semibold">3. فئة ومجموعة عملاء الفرع:</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsCustomGroup(!isCustomGroup)}
                      className="text-[10px] text-amber-400 hover:text-amber-300 font-bold cursor-pointer transition flex items-center gap-0.5"
                    >
                      <span>{isCustomGroup ? '📋 القائمة' : '✏️ كتابة فئة'}</span>
                    </button>
                    {!isCustomGroup && (
                      <button
                        type="button"
                        onClick={() => setShowAddCustomerGroupModal(true)}
                        className="text-[10px] text-sky-400 hover:text-sky-300 font-bold cursor-pointer"
                      >
                        + إضافة فئة
                      </button>
                    )}
                  </div>
                </div>

                {isCustomGroup ? (
                  <input
                    type="text"
                    value={customGroupName}
                    onChange={(e) => setCustomGroupName(e.target.value)}
                    placeholder="اكتب تصنيف العميل يدوياً (مثال: عملاء VIP، جهة متعاقدة)..."
                    className="w-full bg-slate-900 border border-amber-500/40 rounded-xl px-2.5 py-2 text-white text-xs focus:outline-none focus:border-amber-400 placeholder:text-slate-600"
                  />
                ) : (
                  <select
                    value={availableBranchGroups.some((g) => g.id === selectedGroupId) ? selectedGroupId : (availableBranchGroups[0]?.id || '')}
                    onChange={(e) => setSelectedGroupId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-2 text-white text-xs cursor-pointer"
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
                )}
              </div>
            </div>
          </div>

          {/* Customer Info */}
          <div className="p-3 bg-slate-950/70 border border-slate-800/80 rounded-2xl space-y-2.5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">اسم العميل:</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="مثال: يحيى صالح الحيمي"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder:text-slate-600 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">هاتف الواتساب:</label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="770000000"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>
          </div>

          {/* Product and Quantity */}
          <div className="p-3 bg-slate-950/70 border border-slate-800/80 rounded-2xl space-y-2.5 text-xs">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-slate-300 font-semibold text-xs">المنتج / الصنف المطلوب:</label>
                <button
                  type="button"
                  onClick={() => setIsCustomProduct(!isCustomProduct)}
                  className="text-[10px] text-amber-400 hover:text-amber-300 font-bold underline cursor-pointer"
                >
                  {isCustomProduct ? '📋 اختيار من القائمة' : '✏️ كتابة صنف مخصص'}
                </button>
              </div>

              {isCustomProduct ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="اكتب اسم الصنف بحرية (مثل: إطار تيتانيوم VIP / سماعة خاصة)"
                      value={customProductName}
                      onChange={(e) => setCustomProductName(e.target.value)}
                      className="w-full bg-slate-900 border border-amber-500/50 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-400"
                    />
                    <select
                      value={customProductCategory}
                      onChange={(e) => setCustomProductCategory(e.target.value as ProductCategory)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs cursor-pointer"
                    >
                      <option value="optics">بصريات ونظارات</option>
                      <option value="audiology">سمعيات وسماعات</option>
                      <option value="services">فحوصات وخدمات وصيانة</option>
                      <option value="accessories">إكسسوارات وبطاريات</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-[11px] text-slate-300 whitespace-nowrap">السعر الفردي (ر.ي):</label>
                    <input
                      type="number"
                      min="0"
                      value={customProductPrice || ''}
                      onChange={(e) => setCustomProductPrice(Number(e.target.value))}
                      placeholder="0"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>
              ) : (
                <select
                  value={selectedProdId}
                  onChange={(e) => setSelectedProdId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs cursor-pointer"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.category === 'optics' ? 'بصريات' : p.category === 'audiology' ? 'سمعيات' : 'خدمات/أخرى'}]{' '}
                      {p.name} - {p.sellingPriceYER.toLocaleString()} ر.ي
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">الكمية:</label>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-sky-500"
                />
              </div>

              {/* 100% Free & Manual Discount Controller */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-slate-300 font-semibold text-xs">خصم يدوي حر للفاتورة:</label>
                  <div className="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setDiscountType('amount')}
                      className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition cursor-pointer ${
                        discountType === 'amount'
                          ? 'bg-amber-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      مبلغ (ر.ي)
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiscountType('percentage')}
                      className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition cursor-pointer ${
                        discountType === 'percentage'
                          ? 'bg-amber-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      نسبة (%)
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    step={discountType === 'percentage' ? '0.5' : '50'}
                    value={discountValueInput || ''}
                    onChange={(e) => setDiscountValueInput(Math.max(0, Number(e.target.value) || 0))}
                    placeholder="0"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-amber-500 placeholder:text-slate-600"
                  />
                  <span className="absolute left-3 top-2.5 text-[11px] font-bold font-mono text-amber-400">
                    {discountType === 'percentage' ? '%' : 'ر.ي'}
                  </span>
                </div>

                {/* Quick Chips */}
                <div className="flex items-center gap-1 flex-wrap pt-0.5">
                  <button
                    type="button"
                    onClick={() => setDiscountValueInput(0)}
                    className="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 text-[10px] text-slate-400 rounded-md border border-slate-800 cursor-pointer"
                  >
                    بدون خصم
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDiscountType('percentage');
                      setDiscountValueInput(5);
                    }}
                    className="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 text-[10px] text-amber-400 rounded-md border border-slate-800 cursor-pointer font-mono"
                  >
                    5%
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDiscountType('percentage');
                      setDiscountValueInput(10);
                    }}
                    className="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 text-[10px] text-amber-400 rounded-md border border-slate-800 cursor-pointer font-mono"
                  >
                    10%
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDiscountType('amount');
                      setDiscountValueInput(1000);
                    }}
                    className="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 text-[10px] text-emerald-400 rounded-md border border-slate-800 cursor-pointer font-mono"
                  >
                    1,000 ر.ي
                  </button>
                </div>

                {totalDiscount > 0 && (
                  <p className="text-[10px] text-amber-400 font-mono font-semibold pt-0.5">
                    ✓ إجمالي الخصم المعتمد: {totalDiscount.toLocaleString()} ر.ي
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Flexible Staff Commission Controller */}
          <div className="p-3 bg-slate-950/70 border border-amber-500/30 rounded-2xl space-y-2.5 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
              <span className="font-bold text-amber-300 flex items-center gap-1.5">
                <User className="w-4 h-4 text-amber-400" />
                عمولة موظف المبيعات / الكاشير (مرنة وحرة لكل عملية)
              </span>
              <span className="text-[10px] text-slate-400">اختيارية وقابلة للتعديل</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 mb-1">موظف المبيعات المسؤول:</label>
                <select
                  value={salesStaffId}
                  onChange={(e) => handleSelectStaff(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-2 text-white text-xs cursor-pointer font-semibold"
                >
                  <option value="">بدون تحديد موظف (مبيعات عامة)</option>
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.branchName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 mb-1">نوع العمولة لهذه العملية:</label>
                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setCommissionType('none');
                      setCommissionRate(0);
                    }}
                    className={`py-1.5 px-1 rounded-lg text-[11px] font-bold text-center cursor-pointer transition ${
                      commissionType === 'none'
                        ? 'bg-slate-700 text-white'
                        : 'bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                  >
                    بدون عمولة
                  </button>
                  <button
                    type="button"
                    onClick={() => setCommissionType('percentage')}
                    className={`py-1.5 px-1 rounded-lg text-[11px] font-bold text-center cursor-pointer transition ${
                      commissionType === 'percentage'
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                  >
                    نسبة (%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCommissionType('fixed')}
                    className={`py-1.5 px-1 rounded-lg text-[11px] font-bold text-center cursor-pointer transition ${
                      commissionType === 'fixed'
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                  >
                    مبلغ (ر.ي)
                  </button>
                </div>
              </div>
            </div>

            {commissionType !== 'none' && (
              <div className="flex items-center gap-2 pt-1">
                <label className="text-slate-300 text-xs whitespace-nowrap">
                  {commissionType === 'percentage' ? 'نسبة العمولة المطبقة (%):' : 'مبلغ العمولة الثابت (ر.ي):'}
                </label>
                <input
                  type="number"
                  min="0"
                  step={commissionType === 'percentage' ? '0.1' : '100'}
                  value={commissionRate || ''}
                  onChange={(e) => setCommissionRate(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="0"
                  className="w-28 bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-mono text-xs focus:outline-none focus:border-amber-400"
                />
                <span className="text-amber-400 font-mono font-bold text-xs">
                  {commissionType === 'percentage'
                    ? `= ${calculatedCommission.toLocaleString()} ر.ي عمولة مستحقة`
                    : `مبلغ العمولة: ${calculatedCommission.toLocaleString()} ر.ي`}
                </span>
              </div>
            )}
          </div>

          {/* Financial Live Calculation Card */}
          <div className="p-3 bg-slate-950 border border-slate-800 rounded-2xl space-y-2 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
              <span className="font-bold text-white flex items-center gap-1.5">
                <Calculator className="w-4 h-4 text-sky-400" />
                بطاقة ملخص الحساب المالي للفاتورة
              </span>
              <span className="text-[10px] text-slate-500 font-mono">احتساب تلقائي فوري</span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center font-mono tabular-nums">
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block font-sans mb-0.5">المبلغ الكلي</span>
                <span className="text-sm font-black text-white">{currentTotal.toLocaleString()}</span>
                <span className="text-[9px] text-slate-500 font-sans block">ر.ي</span>
              </div>

              <div className="p-2.5 rounded-xl bg-emerald-950/40 border border-emerald-500/40">
                <span className="text-[10px] text-emerald-400 font-bold block font-sans mb-0.5">
                  المبلغ الواصل
                </span>
                <span className="text-sm font-black text-emerald-300">{currentPaid.toLocaleString()}</span>
                <span className="text-[9px] text-emerald-500/80 font-sans block">ر.ي</span>
              </div>

              <div
                className={`p-2.5 rounded-xl border ${
                  currentRemaining > 0 ? 'bg-amber-950/40 border-amber-500/40' : 'bg-slate-900 border-slate-800'
                }`}
              >
                <span
                  className={`text-[10px] font-bold block font-sans mb-0.5 ${
                    currentRemaining > 0 ? 'text-amber-400' : 'text-slate-400'
                  }`}
                >
                  المبلغ المتبقي
                </span>
                <span
                  className={`text-sm font-black ${
                    currentRemaining > 0 ? 'text-amber-300' : 'text-slate-400'
                  }`}
                >
                  {currentRemaining.toLocaleString()}
                </span>
                <span className="text-[9px] text-slate-500 font-sans block">ر.ي</span>
              </div>
            </div>
          </div>

          {/* Payment Terms: (نقداً / أجل / دفعات مجدولة) */}
          <div className="p-3 bg-slate-950/70 border border-slate-800/80 rounded-2xl space-y-2.5 text-xs">
            <label className="block text-slate-300 font-bold">خيارات السداد المعتمدة حصراً:</label>
            <div className="grid grid-cols-3 gap-1.5 font-bold">
              {(['نقداً', 'أجل', 'دفعات مجدولة'] as const).map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => handlePaymentTermChange(term)}
                  className={`py-2 px-1 rounded-xl border text-center transition cursor-pointer flex flex-col items-center gap-0.5 ${
                    paymentTerm === term
                      ? term === 'نقداً'
                        ? 'bg-emerald-600/30 border-emerald-500 text-emerald-300 font-black'
                        : term === 'دفعات مجدولة'
                        ? 'bg-sky-600/30 border-sky-500 text-sky-300 font-black'
                        : 'bg-amber-600/30 border-amber-500 text-amber-300 font-black'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <span>{term}</span>
                  <span className="text-[9px] font-normal opacity-80">
                    {term === 'نقداً' ? 'سداد فوري' : term === 'دفعات مجدولة' ? 'أقساط مجدولة' : 'ذمم آجلة'}
                  </span>
                </button>
              ))}
            </div>

            {/* Inputs based on Term */}
            {paymentTerm === 'نقداً' && (
              <div>
                <label className="block text-slate-300 text-xs mb-1">المبلغ المقبوض نقداً (الواصل):</label>
                <input
                  type="number"
                  value={paidAmount || currentTotal}
                  onChange={(e) => setPaidAmount(Number(e.target.value) || 0)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>
            )}

            {paymentTerm === 'دفعات مجدولة' && (
              <div className="space-y-2 bg-slate-900/60 p-2.5 rounded-xl border border-sky-500/20">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-300 text-[11px] mb-1">الدفعة الأولى المقدمة (الواصل):</label>
                    <input
                      type="number"
                      value={paidAmount}
                      onChange={(e) => setPaidAmount(Number(e.target.value) || 0)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 text-[11px] mb-1">عدد الدفعات المجدولة:</label>
                    <select
                      value={installmentsCount}
                      onChange={(e) => setInstallmentsCount(Number(e.target.value) || 2)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white text-xs"
                    >
                      <option value={2}>دفعتان (2)</option>
                      <option value={3}>3 دفعات</option>
                      <option value={4}>4 دفعات</option>
                      <option value={6}>6 دفعات</option>
                      <option value={12}>12 دفعة</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-300 text-[11px] mb-1">دورية السداد:</label>
                    <select
                      value={installmentFrequency}
                      onChange={(e) => setInstallmentFrequency(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2 py-2 text-white text-xs"
                    >
                      <option value="شهري">شهري</option>
                      <option value="نصف شهري">كل 15 يوماً</option>
                      <option value="أسبوعي">أسبوعي</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-300 text-[11px] mb-1">تاريخ استحقاق أول دفعة:</label>
                    <input
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2 py-1.5 text-white text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="p-2 rounded-lg bg-sky-950/40 border border-sky-500/30 text-sky-300 text-xs flex justify-between items-center font-bold">
                  <span>قيمة كل دفعة مجدولة:</span>
                  <span className="font-mono text-white">
                    {currentInstallmentAmount.toLocaleString()} ر.ي / {installmentFrequency}
                  </span>
                </div>
              </div>
            )}

            {paymentTerm === 'أجل' && (
              <div className="space-y-2 bg-slate-900/60 p-2.5 rounded-xl border border-amber-500/20">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-300 text-[11px] mb-1">المبلغ الواصل (عربون إن وجد):</label>
                    <input
                      type="number"
                      value={paidAmount}
                      onChange={(e) => setPaidAmount(Number(e.target.value) || 0)}
                      placeholder="0 إذا كان مؤجلاً بالكامل"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 text-[11px] mb-1">تاريخ استحقاق تصفية الآجل:</label>
                    <input
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2 py-1.5 text-white text-xs font-mono"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Payment Destination (المورد المالي: صندوق الفرع أو حساب مصرفي) */}
          {currentPaid > 0 && (
            <div className="p-3 bg-slate-950/70 border border-teal-500/30 rounded-2xl space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <label className="text-teal-300 font-bold flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5 text-teal-400" />
                  المورد المالي لإيداع المبلغ الواصل ({currentPaid.toLocaleString()} ر.ي):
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
                    onChange={(e) => setSelectedCashTillId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs cursor-pointer font-bold"
                  >
                    {availableBranchTills.length === 0 ? (
                      <option value="">لا يوجد صندوق مخصص لهذا الفرع</option>
                    ) : (
                      availableBranchTills.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} - رصيد: {t.currentBalanceYER.toLocaleString()} ر.ي ({t.custodianName})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              ) : (
                <div className="space-y-2">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">المصرف / الحساب البنكي المودع به:</label>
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

          {/* Modal Actions */}
          <div className="flex gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setShowNewInvoiceModal(false)}
              className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-2xl transition cursor-pointer text-xs"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 bg-gradient-to-r from-sky-600 via-teal-500 to-emerald-500 text-white font-black rounded-2xl shadow-lg transition hover:brightness-110 cursor-pointer text-xs active:scale-98"
            >
              حفظ وإصدار الفاتورة والسند
            </button>
          </div>
        </form>
      </Modal>

      {/* Quick Add Sub-modals */}
      {/* 1. Add Branch Modal */}
      <Modal
        isOpen={showAddBranchModal}
        onClose={() => setShowAddBranchModal(false)}
        title="إضافة فرع جديد - المبرزي للبصريات والسمعيات"
        maxWidth="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newBranchName) return;
            const b: BranchItem = {
              id: `br-${Date.now()}`,
              name: newBranchName,
              code: newBranchCode || `BR-${Math.floor(10 + Math.random() * 90)}`,
              city: newBranchCity,
              address: newBranchAddress,
              phone: newBranchPhone || center.phone
            };
            onAddBranch(b);
            setBranchId(b.id);
            setShowAddBranchModal(false);
            setNewBranchName('');
            onShowToast(`تمت إضافة الفرع الجديد: ${b.name}`, 'success');
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="block text-slate-300 mb-1">اسم الفرع:</label>
            <input
              type="text"
              required
              value={newBranchName}
              onChange={(e) => setNewBranchName(e.target.value)}
              placeholder="مثال: فرع الستين الغربي"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-300 mb-1">عنوان الفرع:</label>
            <input
              type="text"
              value={newBranchAddress}
              onChange={(e) => setNewBranchAddress(e.target.value)}
              placeholder="صنعاء - شارع الستين"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
            />
          </div>
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddBranchModal(false)}
              className="py-2 px-3 bg-slate-800 rounded-xl text-slate-300"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="flex-1 py-2 bg-sky-600 rounded-xl text-white font-bold"
            >
              حفظ الفرع
            </button>
          </div>
        </form>
      </Modal>

      {/* 2. Add Cash Till Modal */}
      <Modal
        isOpen={showAddCashTillModal}
        onClose={() => setShowAddCashTillModal(false)}
        title="إضافة صندوق نقدي جديد"
        maxWidth="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newTillName) return;
            const b = branches.find((item) => item.id === branchId) || branches[0];
            const t: CashTillItem = {
              id: `till-${Date.now()}`,
              name: newTillName,
              branchId: b.id,
              branchName: b.name,
              currentBalanceYER: newTillBalance,
              custodianName: newTillCustodian || 'أمين الصندوق'
            };
            onAddCashTill(t);
            setSelectedCashTillId(t.id);
            setShowAddCashTillModal(false);
            setNewTillName('');
            onShowToast(`تمت إضافة الصندوق النقدي: ${t.name}`, 'success');
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="block text-slate-300 mb-1">اسم الصندوق:</label>
            <input
              type="text"
              required
              value={newTillName}
              onChange={(e) => setNewTillName(e.target.value)}
              placeholder="صندوق المبيعات المسائي"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-300 mb-1">اسم أمين الصندوق:</label>
            <input
              type="text"
              value={newTillCustodian}
              onChange={(e) => setNewTillCustodian(e.target.value)}
              placeholder="فؤاد الصبري"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-300 mb-1">الرصيد الافتتاحي (ر.ي):</label>
            <input
              type="number"
              value={newTillBalance || ''}
              onChange={(e) => setNewTillBalance(Number(e.target.value) || 0)}
              placeholder="0"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
            />
          </div>
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddCashTillModal(false)}
              className="py-2 px-3 bg-slate-800 rounded-xl text-slate-300"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="flex-1 py-2 bg-teal-600 rounded-xl text-white font-bold"
            >
              حفظ الصندوق
            </button>
          </div>
        </form>
      </Modal>

      {/* 3. Add Bank Account Modal */}
      <Modal
        isOpen={showAddBankAccountModal}
        onClose={() => setShowAddBankAccountModal(false)}
        title="إضافة حساب بنكي / محفظة جديدة"
        maxWidth="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newBankName) return;
            const a: BankAccountItem = {
              id: `bank-${Date.now()}`,
              bankName: newBankName,
              accountNumber: newBankAccountNum || '770000000',
              accountHolder: newBankAccountHolder,
              currentBalanceYER: newBankBalance
            };
            onAddBankAccount(a);
            setSelectedBankAccountId(a.id);
            setShowAddBankAccountModal(false);
            setNewBankName('');
            onShowToast(`تمت إضافة الحساب المصرفي: ${a.bankName}`, 'success');
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="block text-slate-300 mb-1">اسم البنك أو المحفظة:</label>
            <input
              type="text"
              required
              value={newBankName}
              onChange={(e) => setNewBankName(e.target.value)}
              placeholder="بنك القطيبي / محفظة كاش"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-300 mb-1">رقم الحساب:</label>
            <input
              type="text"
              value={newBankAccountNum}
              onChange={(e) => setNewBankAccountNum(e.target.value)}
              placeholder="12345678"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
            />
          </div>
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddBankAccountModal(false)}
              className="py-2 px-3 bg-slate-800 rounded-xl text-slate-300"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="flex-1 py-2 bg-sky-600 rounded-xl text-white font-bold"
            >
              حفظ المصرف
            </button>
          </div>
        </form>
      </Modal>

      {/* 4. Add Customer Group Modal */}
      <Modal
        isOpen={showAddCustomerGroupModal}
        onClose={() => setShowAddCustomerGroupModal(false)}
        title="إضافة مجموعة عملاء جديدة"
        maxWidth="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newGrpName) return;
            const g: CustomerGroupItem = {
              id: `grp-${Date.now()}`,
              name: newGrpName,
              discountPercentage: newGrpDiscount,
              description: newGrpDesc || 'خصم مخصص للمنتسبين'
            };
            onAddCustomerGroup(g);
            setSelectedGroupId(g.id);
            setShowAddCustomerGroupModal(false);
            setNewGrpName('');
            onShowToast(`تمت إضافة مجموعة العملاء: ${g.name}`, 'success');
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="block text-slate-300 mb-1">اسم المجموعة:</label>
            <input
              type="text"
              required
              value={newGrpName}
              onChange={(e) => setNewGrpName(e.target.value)}
              placeholder="منسوبو جامعة صنعاء"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-300 mb-1">نسبة الخصم (%):</label>
            <input
              type="number"
              min="0"
              max="100"
              value={newGrpDiscount}
              onChange={(e) => setNewGrpDiscount(Number(e.target.value) || 0)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
            />
          </div>
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddCustomerGroupModal(false)}
              className="py-2 px-3 bg-slate-800 rounded-xl text-slate-300"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="flex-1 py-2 bg-purple-600 rounded-xl text-white font-bold"
            >
              حفظ المجموعة
            </button>
          </div>
        </form>
      </Modal>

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

      {/* WhatsApp Share & Custom Notification Modal */}
      <WhatsAppShareModal
        isOpen={!!whatsAppModalInvoice}
        onClose={() => setWhatsAppModalInvoice(null)}
        invoice={whatsAppModalInvoice}
        center={center}
        initialTemplate={whatsAppInitialTemplate}
        onShowToast={onShowToast}
      />

      {/* WhatsApp Installments Due Reminder Center Modal */}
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
    </div>
  );
};
