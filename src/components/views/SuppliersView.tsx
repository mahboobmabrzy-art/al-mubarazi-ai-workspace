import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Truck,
  Plus,
  Search,
  Phone,
  DollarSign,
  Building2,
  Tag,
  CheckCircle2,
  Trash2,
  FileText,
  CreditCard,
  Printer,
  PackageCheck,
  Edit2
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { NumericInput } from '../ui/NumericInput';
import { ConfirmDeleteModal } from '../ConfirmDeleteModal';
import { DocumentCaptureField } from '../ui/DocumentCaptureField';
import { SupplierOrderChatModal } from '../modals/SupplierOrderChatModal';
import {
  SupplierItem,
  SupplyInvoice,
  CenterInfo,
  UserRole,
  ExternalLabOrder,
  LabOrderStatus,
  CustomerItem,
  PatientExamRecord,
  CashTillItem,
  BankAccountItem,
  BranchItem,
  PurchaseReferenceItem,
  DocumentArchiveRecord,
  LensPurchaseRow,
  OpticalCatalogSettings,
  CustomerGroupItem,
  CurrencyConfig
} from '../../types';
import { DEFAULT_OPTICAL_CATALOG, DEFAULT_SUPPLIER_CATEGORIES } from '../../data/mockData';
import { exportImmediateToGoogleSheets } from '../../services/googleSheetsService';
import {
  resolveEffectiveBranchId,
  resolveBranchCashTill,
  resolveBranchTills
} from '../../utils/branchIsolation';

interface SuppliersViewProps {
  suppliers: SupplierItem[];
  supplyInvoices?: SupplyInvoice[];
  labOrders?: ExternalLabOrder[];
  customers?: CustomerItem[];
  exams?: PatientExamRecord[];
  cashTills?: CashTillItem[];
  bankAccounts?: BankAccountItem[];
  branches?: BranchItem[];
  selectedBranchId?: string;
  purchaseReferenceItems?: PurchaseReferenceItem[];
  center: CenterInfo;
  currentUserRole: UserRole;
  currentUserName?: string;
  onAddSupplier?: (sup: SupplierItem) => void;
  onDeleteSupplier?: (id: string) => void;
  onRecordSupplierPayment: (id: string, amount: number) => void;
  onAddSupplyInvoice?: (invoice: SupplyInvoice) => void;
  onAddPurchaseRefItem?: (item: PurchaseReferenceItem) => void;
  onUpdatePurchaseRefItem?: (item: PurchaseReferenceItem) => void;
  onDeletePurchaseRefItem?: (id: string) => void;
  onSaveLabOrder?: (order: ExternalLabOrder) => void;
  onUpdateLabOrderStatus?: (orderId: string, newStatus: LabOrderStatus) => void;
  onOpenNewLabOrder?: () => void;
  onArchiveDocument?: (doc: Omit<DocumentArchiveRecord, 'id' | 'createdAtIso'>) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onNavigateToSettings?: () => void;
  activeBranchName?: string;
  opticalCatalog?: OpticalCatalogSettings;
  supplierCategories?: string[];
  onAddSupplierCategory?: (category: string) => void;
  customerGroups?: CustomerGroupItem[];
  currencies?: CurrencyConfig[];
  onDirtyChange?: (isDirty: boolean) => void;
  onRegisterQuickSave?: (handler: (() => void) | null) => void;
}

export const SuppliersView: React.FC<SuppliersViewProps> = ({
  suppliers,
  supplyInvoices = [],
  labOrders = [],
  customers = [],
  exams = [],
  cashTills = [],
  bankAccounts = [],
  branches = [],
  selectedBranchId = 'all',
  purchaseReferenceItems = [],
  center,
  currentUserRole,
  currentUserName,
  onAddSupplier,
  onDeleteSupplier,
  onRecordSupplierPayment,
  onAddSupplyInvoice,
  onAddPurchaseRefItem,
  onUpdatePurchaseRefItem,
  onDeletePurchaseRefItem,
  onSaveLabOrder,
  onUpdateLabOrderStatus,
  onOpenNewLabOrder,
  onArchiveDocument,
  onShowToast,
  onNavigateToSettings,
  activeBranchName,
  opticalCatalog = DEFAULT_OPTICAL_CATALOG,
  supplierCategories = DEFAULT_SUPPLIER_CATEGORIES,
  onAddSupplierCategory,
  customerGroups: _customerGroups = [],
  currencies = [],
  onDirtyChange,
  onRegisterQuickSave
}) => {
  const mergedSupplierCategories = Array.from(
    new Set([
      ...DEFAULT_SUPPLIER_CATEGORIES,
      ...(supplierCategories || []),
      ...suppliers.map((s) => (s.category || '').trim()).filter(Boolean)
    ])
  );
  const isAdmin = currentUserRole === 'admin';
  const isBranchManager = currentUserRole === 'branch_manager';
  const isBranchRestricted = !isAdmin;
  const effectiveBranchId = resolveEffectiveBranchId(
    isBranchRestricted,
    selectedBranchId,
    selectedBranchId,
    branches,
    undefined,
    currentUserRole
  );
  const resolvedBranchObj = branches.find((b) => b.id === effectiveBranchId);
  const resolvedBranchName = activeBranchName || resolvedBranchObj?.name || center.shortName;
  const allowedBranchTills = resolveBranchTills(effectiveBranchId, branches, cashTills, isBranchRestricted);
  const branchPrimaryTill = resolveBranchCashTill(effectiveBranchId, branches, cashTills);
  const [activeTab, setActiveTab] = useState<'suppliers' | 'external_orders' | 'invoices'>(
    isAdmin ? 'suppliers' : 'invoices'
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  useEffect(() => {
    if (!isAdmin && !(isBranchManager && activeTab === 'external_orders') && activeTab !== 'invoices') {
      setActiveTab('invoices');
    }
  }, [isAdmin, isBranchManager, activeTab]);
  const [labStatusFilter, setLabStatusFilter] = useState<string>('all');
  const [selectedLabOrderForPrint, setSelectedLabOrderForPrint] = useState<ExternalLabOrder | null>(null);
  const [activeChatOrderId, setActiveChatOrderId] = useState<string | null>(null);
  const [draftLabStatusMap, setDraftLabStatusMap] = useState<Record<string, LabOrderStatus>>({});
  const activeChatOrder = activeChatOrderId ? labOrders.find((o) => o.id === activeChatOrderId) || null : null;

  // Modals
  const [showSupplyInvoiceModal, setShowSupplyInvoiceModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<SupplierItem | null>(null);
  const [supplierToDelete, setSupplierToDelete] = useState<SupplierItem | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentChannel, setPaymentChannel] = useState('صندوق_نقدي');
  const [paymentNotes, setPaymentNotes] = useState('');

  // Printable Payment Voucher state
  const [printedVoucher, setPrintedVoucher] = useState<{
    voucherNumber: string;
    supplierName: string;
    company: string;
    amount: number;
    channel: string;
    date: string;
    notes?: string;
  } | null>(null);

  // Supply Invoice Form State with editable date
  const [invSupplierId, setInvSupplierId] = useState(suppliers[0]?.id || '');
  const [invDate, setInvDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [invCategory, setInvCategory] = useState<string>('عدسات طبية ورقمية');
  const [showNewInvCatInput, setShowNewInvCatInput] = useState(false);
  const [newInvCatDraft, setNewInvCatDraft] = useState('');
  const [invItemsDesc, setInvItemsDesc] = useState('');
  const [invTotalAmount, setInvTotalAmount] = useState<number>(50000);
  const [invPaidAmount, setInvPaidAmount] = useState<number>(25000);
  const [invPaymentChannel, setInvPaymentChannel] = useState<'صندوق_نقدي' | 'حساب_مصرفي'>('صندوق_نقدي');
  const [invChannelName, setInvChannelName] = useState(
    branchPrimaryTill?.name || cashTills[0]?.name || 'صندوق كاشير المبيعات الرئيسي'
  );
  const [invNotes, setInvNotes] = useState('');
  const [invAttachmentImage, setInvAttachmentImage] = useState<string | null>(null);
  const [previewSupplyImage, setPreviewSupplyImage] = useState<string | null>(null);

  const lensTypeOptions = Array.from(
    new Set([
      ...(opticalCatalog?.types || []),
      ...purchaseReferenceItems.map((r) => `${r.itemName} — ${r.itemType} (${r.measurement})`)
    ].filter(Boolean))
  );

  const createEmptyLensRow = (): LensPurchaseRow => ({
    id: `lrow-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    lensType: lensTypeOptions[0] || 'بلو كات (Blue-Cut)',
    odSph: '0.00',
    odCyl: '0.00',
    odAxis: '90',
    odAdd: '',
    osSph: '0.00',
    osCyl: '0.00',
    osAxis: '90',
    osAdd: '',
    qty: 1,
    unitPriceYER: 0,
    rowTotalYER: 0
  });

  const [lensRows, setLensRows] = useState<LensPurchaseRow[]>(() => [createEmptyLensRow()]);
  const [showLensTable, setShowLensTable] = useState<boolean>(true);

  const updateLensRowsWithTotal = (nextRows: LensPurchaseRow[]) => {
    setLensRows(nextRows);
    const rowsSum = nextRows.reduce((sum, r) => sum + (Number(r.rowTotalYER) || 0), 0);
    if (rowsSum > 0) {
      setInvTotalAmount(rowsSum);
    }
  };

  const handleAddLensRow = () => {
    updateLensRowsWithTotal([...lensRows, createEmptyLensRow()]);
  };

  const handleRemoveLensRow = (rowId: string) => {
    const next = lensRows.filter((r) => r.id !== rowId);
    updateLensRowsWithTotal(next);
  };

  const handleUpdateLensRow = (rowId: string, patch: Partial<LensPurchaseRow>) => {
    const next = lensRows.map((row) => {
      if (row.id !== rowId) return row;
      const merged = { ...row, ...patch };
      const q = Math.max(1, Number(merged.qty) || 1);
      const price = Math.max(0, Number(merged.unitPriceYER) || 0);
      return {
        ...merged,
        qty: q,
        unitPriceYER: price,
        rowTotalYER: Math.round(q * price)
      };
    });
    updateLensRowsWithTotal(next);
  };

  // Master Purchases Reference Table states (جدول أصناف المشتريات المرجعي - إضافة/تعديل/حذف للمدير فقط)
  const [refSearchTerm, setRefSearchTerm] = useState('');
  const [showAddRefForm, setShowAddRefForm] = useState(false);
  const [refItemName, setRefItemName] = useState('');
  const [refItemType, setRefItemType] = useState('');
  const [refItemMeasurement, setRefItemMeasurement] = useState('');
  const [refItemCategory, setRefItemCategory] = useState<string>('عدسات طبية ورقمية');
  const [showNewRefCatInput, setShowNewRefCatInput] = useState(false);
  const [newRefCatDraft, setNewRefCatDraft] = useState('');
  const [editingRefItem, setEditingRefItem] = useState<PurchaseReferenceItem | null>(null);
  const [refItemToDelete, setRefItemToDelete] = useState<PurchaseReferenceItem | null>(null);

  const isSuppliersDirty =
    Object.keys(draftLabStatusMap).length > 0 ||
    (showAddRefForm && Boolean(refItemName.trim() || refItemType.trim() || refItemMeasurement.trim()));

  useEffect(() => {
    onDirtyChange?.(isSuppliersDirty);
  }, [isSuppliersDirty, onDirtyChange]);

  const draftLabStatusRef = useRef(draftLabStatusMap);
  draftLabStatusRef.current = draftLabStatusMap;

  useEffect(() => {
    if (!onRegisterQuickSave) return;
    onRegisterQuickSave(() => {
      const pending = Object.entries(draftLabStatusRef.current);
      if (pending.length > 0 && onUpdateLabOrderStatus) {
        pending.forEach(([id, status]) => onUpdateLabOrderStatus(id, status));
        setDraftLabStatusMap({});
      }
    });
    return () => {
      onRegisterQuickSave(null);
    };
  }, [onRegisterQuickSave, onUpdateLabOrderStatus]);

  useEffect(() => {
    return () => {
      onDirtyChange?.(false);
    };
  }, [onDirtyChange]);

  const activeBankAccounts = useMemo(
    () => bankAccounts.filter((b) => b.active !== false),
    [bankAccounts]
  );

  useEffect(() => {
    if (invPaymentChannel === 'صندوق_نقدي') {
      const targetTillName = allowedBranchTills[0]?.name || branchPrimaryTill?.name;
      if (targetTillName && (isBranchRestricted || !invChannelName) && invChannelName !== targetTillName) {
        setInvChannelName(targetTillName);
      }
    } else if (
      invPaymentChannel === 'حساب_مصرفي' &&
      activeBankAccounts.length > 0 &&
      !activeBankAccounts.some((b) => invChannelName === `${b.bankName} (${b.accountNumber})`)
    ) {
      const nextBankLabel = `${activeBankAccounts[0].bankName} (${activeBankAccounts[0].accountNumber})`;
      if (invChannelName !== nextBankLabel) {
        setInvChannelName(nextBankLabel);
      }
    }
  }, [invPaymentChannel, isBranchRestricted, allowedBranchTills, branchPrimaryTill, activeBankAccounts, invChannelName]);

  const handleExportSupplyInvToSheets = async (inv: SupplyInvoice) => {
    try {
      const res = await exportImmediateToGoogleSheets('supply_invoice', inv);
      onShowToast(res.message, 'success');
    } catch {
      onShowToast('تم نسخ بيانات فاتورة التوريد لترحيلها لجدول جوجل بنجاح', 'info');
    }
  };

  // Total balance due to all suppliers
  const totalBalanceDue = suppliers.reduce((acc, s) => acc + s.balanceDueYER, 0);

  const filteredSuppliers = suppliers.filter((s) => {
    const matchCategory = categoryFilter === 'all' || s.category === categoryFilter;
    const matchSearch =
      s.name.includes(searchTerm) ||
      s.company.includes(searchTerm) ||
      s.phone.includes(searchTerm);
    return matchCategory && matchSearch;
  });

  const filteredSupplyInvoices = supplyInvoices.filter((inv) => {
    if (isBranchRestricted) {
      const matchById = inv.branchId ? inv.branchId === effectiveBranchId : false;
      const matchByName = resolvedBranchName ? inv.branchName === resolvedBranchName : false;
      if (!matchById && !matchByName) return false;
    }
    return (
      inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.supplierName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.itemsDescription.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const filteredPurchaseRefItems = purchaseReferenceItems.filter((item) => {
    const q = refSearchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      item.itemName.toLowerCase().includes(q) ||
      item.itemType.toLowerCase().includes(q) ||
      item.measurement.toLowerCase().includes(q)
    );
  });

  const handleSavePurchaseRef = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    if (!refItemName.trim() || !refItemType.trim() || !refItemMeasurement.trim()) {
      onShowToast('يرجى تعبئة اسم الصنف والنوع والقياس بالكامل', 'error');
      return;
    }
    if (editingRefItem) {
      onUpdatePurchaseRefItem?.({
        ...editingRefItem,
        itemName: refItemName.trim(),
        itemType: refItemType.trim(),
        measurement: refItemMeasurement.trim(),
        category: refItemCategory
      });
      setEditingRefItem(null);
      setShowAddRefForm(false);
      onShowToast('تم تحديث الصنف المرجعي بنجاح', 'success');
    } else {
      onAddPurchaseRefItem?.({
        id: `pref-${Date.now()}`,
        itemName: refItemName.trim(),
        itemType: refItemType.trim(),
        measurement: refItemMeasurement.trim(),
        category: refItemCategory,
        createdAt: new Date().toISOString()
      });
      setShowAddRefForm(false);
      onShowToast('تمت إضافة الصنف المرجعي بنجاح', 'success');
    }
    setRefItemName('');
    setRefItemType('');
    setRefItemMeasurement('');
  };

  // External Supplier & Lab Orders Calculations (Streamlined SAR + Order Date Alert)
  const sarRateToYER = currencies.find((c) => c.code === 'SAR')?.rateToYER || 140;
  const getOrderPriceSAR = (order: ExternalLabOrder): number => {
    if (typeof order.priceSAR === 'number' && order.priceSAR > 0) return order.priceSAR;
    if (order.priceYER > 0) return Math.round((order.priceYER / sarRateToYER) * 10) / 10;
    return 0;
  };

  const todayStr = new Date().toISOString().split('T')[0];

  const getOrderDeliveryStatus = (order: ExternalLabOrder) => {
    const reqDate = order.orderDate || todayStr;
    const reqTime = new Date(reqDate).getTime();
    const todayTime = new Date(todayStr).getTime();
    const diffDays = Number.isFinite(reqTime)
      ? Math.max(0, Math.floor((todayTime - reqTime) / (1000 * 60 * 60 * 24)))
      : 0;

    if (order.status === 'تم التسليم للعميل') {
      return {
        status: 'delivered',
        label: '✅ تم الاستلام',
        color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
      };
    }
    if (diffDays >= 4 || (order.expectedDeliveryDate && order.expectedDeliveryDate < todayStr)) {
      return {
        status: 'overdue',
        label: `⚠️ متأخرة (منذ ${diffDays} أيام)`,
        color: 'bg-rose-500/15 text-rose-300 border-rose-500/35 font-bold'
      };
    }
    if (diffDays === 0) {
      return {
        status: 'due_today',
        label: '🆕 طُلبت اليوم',
        color: 'bg-sky-500/20 text-sky-300 border-sky-500/35 font-bold'
      };
    }
    return {
      status: 'on_track',
      label: `⏳ طُلبت منذ ${diffDays} ${diffDays === 1 ? 'يوم' : 'أيام'}`,
      color: 'bg-amber-500/20 text-amber-300 border-amber-500/30'
    };
  };

  const overdueCount = (labOrders || []).filter(
    (o) => getOrderDeliveryStatus(o).status === 'overdue'
  ).length;
  const pendingApprovalCount = (labOrders || []).filter(
    (o) => o.isApproved === false && o.status !== 'تم التسليم للعميل'
  ).length;

  const filteredLabOrders = (labOrders || []).filter((o) => {
    const q = searchTerm.trim().toLowerCase();
    const matchSearch =
      !q ||
      o.orderNumber.toLowerCase().includes(q) ||
      o.patientName.toLowerCase().includes(q) ||
      o.patientPhone.includes(q) ||
      (o.customerGroupName && o.customerGroupName.toLowerCase().includes(q)) ||
      o.branchName.toLowerCase().includes(q) ||
      o.labName.toLowerCase().includes(q) ||
      o.lensType.toLowerCase().includes(q);

    if (!matchSearch) return false;

    if (labStatusFilter === 'all') return true;
    if (labStatusFilter === 'overdue') return getOrderDeliveryStatus(o).status === 'overdue';
    if (labStatusFilter === 'pending_approval') return o.isApproved === false;
    if (labStatusFilter === 'in_lab') return o.status === 'قيد التصنيع والقص بالمعمل' || o.status === 'مرسلة للمعمل الخارجي';
    if (labStatusFilter === 'ready') return o.status === 'جاهزة للتسليم للعميل' || o.status === 'وصلت من المعمل وفحص الجودة';
    if (labStatusFilter === 'delivered') return o.status === 'تم التسليم للعميل';
    return true;
  });

  const resolveOrderSupplier = (order: ExternalLabOrder) => {
    const sup =
      (order.supplierId ? suppliers.find((s) => s.id === order.supplierId) : undefined) ||
      suppliers.find(
        (s) => s.name === order.labName || s.company === order.labName || order.labName.includes(s.name)
      );
    return {
      name: order.labName || sup?.name || 'مورد خارجي',
      phone: order.supplierPhone || sup?.phone || ''
    };
  };

  const handleMessageSupplierWhatsApp = (order: ExternalLabOrder) => {
    const sup = resolveOrderSupplier(order);
    const rawPhone = sup.phone.replace(/\D/g, '');
    const targetPhone = rawPhone.length >= 9
      ? rawPhone.startsWith('967')
        ? rawPhone
        : `967${rawPhone.replace(/^0+/, '')}`
      : '';
    const orderSar = getOrderPriceSAR(order);
    const message = `السلام عليكم الأخوة في *${sup.name}* 🌙\nمتابعة طلبية خارجية من *${center.name}* — *${order.branchName}*\n\n📌 رقم الطلب: *${order.orderNumber}*\n📅 تاريخ الطلب: *${order.orderDate}*\n👤 العميل / المجموعة: ${order.patientName}${order.customerGroupName ? ` (${order.customerGroupName})` : ''}\n🛡️ اعتماد الإدارة: ${order.departmentApproval || 'إدارة البصريات'} (${order.isApproved !== false ? 'معتمدة ✅' : 'بانتظار الاعتماد'})\n📦 المواصفات: ${order.lensType}\n💰 السعر المتفق عليه: *${orderSar.toLocaleString()} ر.س*${order.isUrgent ? '\n⚡ *طلبية مستعجلة*' : ''}\n\nيرجى إفادتنا بوضع التجهيز والتوريد.`;
    const url = targetPhone
      ? `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
    onShowToast(`تم فتح مراسلة المورد (${sup.name}) عبر واتساب`, 'info');
  };

  const handleToggleOrderApproval = (order: ExternalLabOrder) => {
    if (!onSaveLabOrder) return;
    const nextApproved = !(order.isApproved !== false);
    onSaveLabOrder({
      ...order,
      isApproved: nextApproved,
      approvedBy: nextApproved
        ? `معتمد — ${order.departmentApproval || 'الإدارة المختصة'}`
        : 'بانتظار اعتماد الإدارة'
    });
  };

  const handlePaySupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplier || paymentAmount <= 0) return;

    onRecordSupplierPayment(selectedSupplier.id, paymentAmount);

    // Prepare printable voucher
    const vNum = `PAY-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    setPrintedVoucher({
      voucherNumber: vNum,
      supplierName: selectedSupplier.name,
      company: selectedSupplier.company,
      amount: paymentAmount,
      channel: paymentChannel === 'صندوق_نقدي' ? 'نقداً من الصندوق' : 'تحويل بنكي / حساب مصرفي',
      date: new Date().toLocaleString('ar-YE'),
      notes: paymentNotes
    });

    onShowToast(`تم تسجيل سداد ${paymentAmount.toLocaleString()} ر.ي للمورد ${selectedSupplier.name} بنجاح`, 'success');
    setSelectedSupplier(null);
    setPaymentAmount(0);
    setPaymentNotes('');
  };

  const handleCreateSupplyInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const sup = suppliers.find((s) => s.id === invSupplierId);
    if (!sup) {
      onShowToast('يرجى اختيار مورد معتمد من القائمة (تُضاف الموردون حصراً من الإعدادات)', 'error');
      return;
    }

    const activeLensRows = showLensTable
      ? lensRows.filter(
          (r) =>
            r.lensType.trim() &&
            (r.qty > 0 ||
              r.odSph.trim() ||
              r.osSph.trim() ||
              r.unitPriceYER > 0)
        )
      : [];

    const lensSummaryText = activeLensRows
      .map(
        (r, i) =>
          `${i + 1}) ${r.lensType} | R(${r.odSph}/${r.odCyl}/${r.odAxis}${r.odAdd ? `/ADD ${r.odAdd}` : ''}) | L(${r.osSph}/${r.osCyl}/${r.osAxis}${r.osAdd ? `/ADD ${r.osAdd}` : ''}) × ${r.qty} = ${r.rowTotalYER.toLocaleString()} ر.ي`
      )
      .join('\n');

    const finalDescription = invItemsDesc.trim()
      ? (lensSummaryText ? `${invItemsDesc.trim()}\n${lensSummaryText}` : invItemsDesc.trim())
      : lensSummaryText;

    if (!finalDescription) {
      onShowToast('يرجى كتابة تفاصيل الأصناف الموردة أو تعبئة جدول قياسات العدسات', 'error');
      return;
    }

    const rowsSum = activeLensRows.reduce((sum, r) => sum + (Number(r.rowTotalYER) || 0), 0);
    const effectiveTotal = invTotalAmount > 0 ? invTotalAmount : rowsSum;
    const remaining = Math.max(0, effectiveTotal - invPaidAmount);
    const invoiceNum = `SUP-INV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;

    const finalDate = isAdmin ? (invDate || new Date().toISOString().split('T')[0]) : new Date().toISOString().split('T')[0];
    const newSupplyInv: SupplyInvoice = {
      id: `sup-inv-${Date.now()}`,
      invoiceNumber: invoiceNum,
      supplierId: sup.id,
      supplierName: sup.name,
      date: finalDate,
      itemsDescription: finalDescription,
      category: invCategory,
      totalAmountYER: effectiveTotal,
      paidAmountYER: invPaidAmount,
      remainingAmountYER: remaining,
      paymentChannel: invPaymentChannel,
      tillOrBankName:
        invPaymentChannel === 'صندوق_نقدي' && isBranchRestricted
          ? (allowedBranchTills[0]?.name || branchPrimaryTill?.name || invChannelName)
          : invChannelName,
      branchId: effectiveBranchId !== 'all' ? effectiveBranchId : (branches[0]?.id || 'br-mabarzi-main'),
      branchName: resolvedBranchName || activeBranchName || center.shortName,
      lensItems: activeLensRows.length > 0 ? activeLensRows : undefined,
      notes: invNotes.trim() || undefined,
      attachmentImageUrl: invAttachmentImage || undefined,
      createdAt: new Date().toLocaleString('ar-YE'),
      createdAtIso: new Date().toISOString()
    };

    if (onAddSupplyInvoice) {
      onAddSupplyInvoice(newSupplyInv);
    }

    if (invAttachmentImage && onArchiveDocument) {
      onArchiveDocument({
        docType: 'فاتورة مشتريات',
        title: `فاتورة مشتريات (${invCategory}) - ${sup.name}`,
        referenceNumber: invoiceNum,
        branchId: effectiveBranchId,
        branchName: resolvedBranchName || activeBranchName || center.shortName,
        partyName: sup.name,
        amountYER: effectiveTotal,
        date: finalDate,
        imageDataUrl: invAttachmentImage,
        notes: finalDescription.slice(0, 120),
        recordedBy: isAdmin ? 'المدير / المحاسب' : 'موظف المبيعات'
      });
    }

    // Update supplier balance if remaining > 0
    if (remaining > 0) {
      onRecordSupplierPayment(sup.id, -remaining);
    }

    onShowToast(`تم تسجيل فاتورة التوريد ${invoiceNum} بنجاح — يمكنك إدخال فاتورة أخرى أو الإغلاق بزر ×`, 'success');
    setInvItemsDesc('');
    setInvNotes('');
    setInvAttachmentImage(null);
    setLensRows([createEmptyLensRow()]);
  };

  return (
    <div className="space-y-4 pb-32 sm:pb-14 overflow-visible" style={{ touchAction: 'auto' }}>
      {/* Top Header & Dashboard Controls */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-5 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center text-2xl shadow-inner">
            🚚
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-white">
                {isAdmin ? 'إدارة الموردين والمشتريات' : 'مشتريات العدسات والإطارات'}
              </h2>
              <span className="bg-sky-500/20 text-sky-300 text-[11px] px-2.5 py-0.5 rounded-full font-bold border border-sky-400/20">
                {isAdmin ? 'شاشة مستقلة شاملة' : 'إدخال مشتريات الوردية'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {isAdmin
                ? 'كل ما يخص الموردين: السجلات، فواتير التوريد، الدفعات، وسندات الصرف الرسمية'
                : 'تسجيل فواتير مشتريات العدسات والإطارات للوردية الحالية فقط'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Total balance due chip - Admin Only */}
          {isAdmin && (
            <div className="bg-slate-950/80 border border-slate-800 px-3.5 py-2 rounded-2xl flex items-baseline gap-2">
              <span className="text-xs text-slate-400">إجمالي مستحقات الموردين:</span>
              <span className="text-base sm:text-lg font-black text-rose-400 font-mono">
                {totalBalanceDue.toLocaleString()}
              </span>
              <span className="text-xs text-slate-400 font-sans">ر.ي</span>
            </div>
          )}

          <button
            onClick={() => {
              setInvCategory('عدسات طبية ورقمية');
              setShowSupplyInvoiceModal(true);
            }}
            className="min-h-[46px] px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 text-white font-bold rounded-2xl text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-900/30 transition cursor-pointer active:scale-95"
          >
            <PackageCheck className="w-4 h-4 stroke-[2.5]" />
            <span>{isAdmin ? 'فاتورة توريد' : '+ تسجيل فاتورة عدسات / إطارات'}</span>
          </button>

          {isAdmin && onOpenNewLabOrder && (
            <button
              onClick={onOpenNewLabOrder}
              className="min-h-[46px] px-3.5 py-2 bg-gradient-to-r from-amber-600 to-orange-500 hover:from-amber-500 text-white font-bold rounded-2xl text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-amber-900/30 transition cursor-pointer active:scale-95"
              title="إصدار طلبية تصنيع عدسات أو أجهزة سمعية خارجية"
            >
              <span>🔬</span>
              <span>+ طلبية معمل خارجية</span>
            </button>
          )}

          {isAdmin && onNavigateToSettings && (
            <button
              type="button"
              onClick={onNavigateToSettings}
              className="min-h-[46px] px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-500/30 font-bold rounded-2xl text-xs flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95"
              title="إضافة وتعديل الموردين حصرياً من مركز الإعدادات"
            >
              <span>⚙️</span>
              <span>دليل الموردين (من الإعدادات)</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Tabs (Admin: all 3 tabs; Branch Manager: external orders + supply invoices) */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto">
        {isAdmin && (
          <button
            onClick={() => setActiveTab('suppliers')}
            className={`min-h-[44px] px-4 py-2 rounded-2xl font-bold text-xs sm:text-sm transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'suppliers'
                ? 'bg-sky-600 text-white shadow-md'
                : 'bg-slate-900/60 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>قائمة الموردين والشركات ({suppliers.length})</span>
          </button>
        )}

        {(isAdmin || isBranchManager) && (
          <button
            onClick={() => setActiveTab('external_orders')}
            className={`min-h-[44px] px-4 py-2 rounded-2xl font-bold text-xs sm:text-sm transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'external_orders'
                ? 'bg-sky-600 text-white shadow-md'
                : 'bg-slate-900/60 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <span>🔬</span>
            <span>الطلبيات الخارجية للموردين ({labOrders.length})</span>
          </button>
        )}

        <button
          onClick={() => setActiveTab('invoices')}
          className={`min-h-[44px] px-4 py-2 rounded-2xl font-bold text-xs sm:text-sm transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'invoices'
              ? 'bg-sky-600 text-white shadow-md'
              : 'bg-slate-900/60 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>
            {isAdmin
              ? `فواتير التوريد والمشتريات (${supplyInvoices.length})`
              : `فواتير مشتريات العدسات والإطارات للوردية (${supplyInvoices.length})`}
          </span>
        </button>
      </div>

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={activeTab === 'suppliers' ? "بحث باسم المورد، الشركة، رقم الهاتف..." : "بحث برقم فاتورة التوريد، المورد، الأصناف..."}
            className="w-full min-h-[46px] bg-slate-900/90 border border-slate-800 rounded-2xl pl-4 pr-10 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
          />
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
        </div>

        {activeTab === 'suppliers' && (
          <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-bold scrollbar-none pb-1 sm:pb-0">
            {['all', ...mergedSupplierCategories].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[40px] py-1.5 px-3 rounded-xl transition cursor-pointer whitespace-nowrap shrink-0 ${
                  categoryFilter === cat
                    ? 'bg-sky-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white bg-slate-900/80 border border-slate-800'
                }`}
              >
                {cat === 'all' ? 'كافة الأصناف' : cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* TAB 1: SUPPLIERS GRID (Admin Only) */}
      {isAdmin && activeTab === 'suppliers' && (
        <>
          {filteredSuppliers.length === 0 ? (
            <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-12 text-center text-slate-400 space-y-3">
              <Truck className="w-12 h-12 text-slate-600 mx-auto" />
              <h4 className="text-sm font-bold text-white">لا يوجد موردون مسجلون في هذا التصنيف</h4>
              <p className="text-xs text-slate-500">
                أضف موردي العدسات والإطارات والسماعات لتتبع المشتريات والأرصدة المستحقة.
              </p>
              {onNavigateToSettings && currentUserRole === 'admin' && (
                <button
                  type="button"
                  onClick={onNavigateToSettings}
                  className="mt-2 min-h-[44px] py-2 px-5 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>⚙️ إضافة الموردين حصرياً من مركز الإعدادات</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
              {filteredSuppliers.map((sup) => (
                <div
                  key={sup.id}
                  className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-4 sm:p-5 hover:border-sky-500/30 transition shadow-md flex flex-col justify-between space-y-3 text-right"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="min-w-0">
                        <h4 className="font-bold text-white text-sm sm:text-base truncate">
                          {sup.name}
                        </h4>
                        <p className="text-xs text-sky-400 font-medium truncate mt-0.5">
                          {sup.company}
                        </p>
                      </div>
                      <Badge variant="sky">{sup.category}</Badge>
                    </div>

                    <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60 text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">الهاتف والمقر:</span>
                        <span className="text-slate-200 font-mono text-[11px]">
                          {sup.phone} · {sup.city}
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-1.5 border-t border-slate-800/60">
                        <span className="text-slate-400 font-bold">الرصيد المستحق للمورد:</span>
                        <span
                          className={`font-mono tabular-nums font-black text-sm sm:text-base ${
                            sup.balanceDueYER > 0 ? 'text-rose-400' : 'text-emerald-400'
                          }`}
                        >
                          {sup.balanceDueYER.toLocaleString()} ر.ي
                        </span>
                      </div>

                      {sup.notes && (
                        <p className="text-[11px] text-slate-400 pt-1.5 border-t border-slate-800/60">
                          {sup.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons with large touch targets */}
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                    <button
                      onClick={() => {
                        setSelectedSupplier(sup);
                        setPaymentAmount(sup.balanceDueYER > 0 ? sup.balanceDueYER : 50000);
                        setShowPaymentModal(true);
                      }}
                      className="flex-1 min-h-[44px] py-2 px-3 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 rounded-xl font-bold text-xs sm:text-sm transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>تسجيل دفعة سداد للمورد</span>
                    </button>

                    <button
                      onClick={() => {
                        setInvSupplierId(sup.id);
                        setShowSupplyInvoiceModal(true);
                      }}
                      className="min-h-[44px] px-3 py-2 bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                      title="تسجيل فاتورة توريد خاصة بهذا المورد"
                    >
                      <PackageCheck className="w-4 h-4" />
                      <span className="hidden sm:inline">فاتورة توريد</span>
                    </button>

                    <a
                      href={`tel:${sup.phone}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700 rounded-xl transition cursor-pointer"
                      title="اتصال بالمورد"
                    >
                      <Phone className="w-4 h-4" />
                    </a>

                    {currentUserRole === 'admin' && (
                      <button
                        type="button"
                        onClick={() => setSupplierToDelete(sup)}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 rounded-xl transition cursor-pointer"
                        title="حذف المورد"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* TAB 2: SUPPLY INVOICES / PURCHASES LIST + MASTER REFERENCE TABLE */}
      {activeTab === 'invoices' && (
        <div className="space-y-4">
          {/* Master Purchases Reference Table: اسم الصنف | النوع | القياس (Admin-only Add/Edit/Delete) */}
          <div className="bg-slate-900/90 border border-sky-500/30 rounded-3xl p-4 shadow-xl space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-base">📋</span>
                  <h3 className="text-sm sm:text-base font-black text-white m-0">
                    جدول أصناف المشتريات المرجعي
                  </h3>
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30">
                    {isAdmin ? '🛡️ صلاحية المدير: إضافة وتعديل وحذف' : '👁️ عرض واستخدام في الفاتورة فقط'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5 mb-0">
                  جدول موحد بمواصفات العدسات والإطارات والسماعات المعتمدة ({purchaseReferenceItems.length} صنف مرجعي)
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <input
                  type="text"
                  value={refSearchTerm}
                  onChange={(e) => setRefSearchTerm(e.target.value)}
                  placeholder="بحث في الأصناف أو القياس..."
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 min-w-[160px]"
                />
                {isAdmin && onAddPurchaseRefItem && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingRefItem(null);
                      setRefItemName('');
                      setRefItemType('');
                      setRefItemMeasurement('');
                      setShowAddRefForm(!showAddRefForm);
                    }}
                    className="min-h-[38px] px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer active:scale-95 transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{showAddRefForm ? 'إخفاء النموذج' : '+ إضافة صنف مرجعي'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Admin-Only Inline Form to Add / Edit Reference Item */}
            {isAdmin && showAddRefForm && (
              <form
                onSubmit={handleSavePurchaseRef}
                className="p-3 bg-slate-950/90 border border-sky-500/30 rounded-2xl grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs"
              >
                <div>
                  <label className="block text-slate-300 font-bold mb-1">اسم الصنف *</label>
                  <input
                    type="text"
                    required
                    value={refItemName}
                    onChange={(e) => setRefItemName(e.target.value)}
                    placeholder="مثال: عدسة طبية بلو كات ألماني"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-bold mb-1">النوع *</label>
                  <input
                    type="text"
                    required
                    value={refItemType}
                    onChange={(e) => setRefItemType(e.target.value)}
                    placeholder="مثال: HMC المضادة للأشعة"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-bold mb-1">القياس / المقاس *</label>
                  <input
                    type="text"
                    required
                    value={refItemMeasurement}
                    onChange={(e) => setRefItemMeasurement(e.target.value)}
                    placeholder="مثال: 70mm · 1.61"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white font-mono"
                  />
                </div>
                <div className="flex flex-col justify-end gap-1.5">
                  <select
                    value={showNewRefCatInput ? '__ADD_NEW_SUP_CAT__' : refItemCategory}
                    onChange={(e) => {
                      if (e.target.value === '__ADD_NEW_SUP_CAT__') {
                        setShowNewRefCatInput(true);
                        setNewRefCatDraft('');
                      } else {
                        setShowNewRefCatInput(false);
                        setRefItemCategory(e.target.value);
                      }
                    }}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2 py-1.5 text-white text-[11px]"
                  >
                    {mergedSupplierCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                    <option value="__ADD_NEW_SUP_CAT__">➕ إضافة فئة موردين جديدة...</option>
                  </select>
                  {showNewRefCatInput && (
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={newRefCatDraft}
                        onChange={(e) => setNewRefCatDraft(e.target.value)}
                        placeholder="اسم الفئة..."
                        className="flex-1 bg-slate-900 border border-emerald-500/60 rounded-xl px-2 py-1 text-white text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const clean = newRefCatDraft.trim();
                          if (!clean) return;
                          onAddSupplierCategory?.(clean);
                          setRefItemCategory(clean);
                          setShowNewRefCatInput(false);
                          setNewRefCatDraft('');
                          onShowToast(`تمت إضافة "${clean}" وتعميمها على الفروع ✅`, 'success');
                        }}
                        className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-[10px] cursor-pointer shrink-0"
                      >
                        ✓
                      </button>
                    </div>
                  )}
                  <div className="flex gap-1.5">
                    <button
                      type="submit"
                      className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl cursor-pointer"
                    >
                      {editingRefItem ? 'حفظ التعديل' : 'حفظ بالجدول'}
                    </button>
                    {editingRefItem && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRefItem(null);
                          setShowAddRefForm(false);
                        }}
                        className="py-2 px-2.5 bg-slate-800 text-slate-300 rounded-xl cursor-pointer"
                      >
                        إلغاء
                      </button>
                    )}
                  </div>
                </div>
              </form>
            )}

            {/* Reference Table */}
            <div className="overflow-x-auto sm:max-h-[340px] rounded-2xl border border-slate-800">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-950 text-sky-300 border-b border-slate-800 sticky top-0">
                  <tr>
                    <th className="py-2.5 px-3 font-bold">اسم الصنف</th>
                    <th className="py-2.5 px-3 font-bold">النوع</th>
                    <th className="py-2.5 px-3 font-bold">القياس</th>
                    <th className="py-2.5 px-3 font-bold text-center">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
                  {filteredPurchaseRefItems.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-500">
                        لا توجد أصناف مرجعية مطابقة للبحث
                      </td>
                    </tr>
                  ) : (
                    filteredPurchaseRefItems.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-800/40 transition">
                        <td className="py-2.5 px-3 font-bold text-white">{item.itemName}</td>
                        <td className="py-2.5 px-3 text-sky-300">{item.itemType}</td>
                        <td className="py-2.5 px-3 font-mono text-amber-300 whitespace-nowrap">
                          {item.measurement}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                const specLine = `${item.itemName} — ${item.itemType} (القياس: ${item.measurement})`;
                                setInvItemsDesc((prev) => (prev.trim() ? `${prev.trim()}\n${specLine}` : specLine));
                                if (item.category && (isAdmin || item.category === 'عدسات طبية ورقمية' || item.category === 'إطارات ونظارات شمسية')) {
                                  setInvCategory(item.category);
                                }
                                setShowSupplyInvoiceModal(true);
                                onShowToast(`تم إدراج "${item.itemName}" في نموذج فاتورة المشتريات`, 'info');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 border border-emerald-500/30 font-bold text-[11px] cursor-pointer whitespace-nowrap"
                            >
                              ⬇️ استخدام بالفاتورة
                            </button>
                            {isAdmin && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingRefItem(item);
                                    setRefItemName(item.itemName);
                                    setRefItemType(item.itemType);
                                    setRefItemMeasurement(item.measurement);
                                    setRefItemCategory(item.category || 'عدسات طبية ورقمية');
                                    setShowAddRefForm(true);
                                  }}
                                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 cursor-pointer"
                                  title="تعديل الصنف المرجعي"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRefItemToDelete(item)}
                                  className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 cursor-pointer"
                                  title="حذف الصنف المرجعي"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {filteredSupplyInvoices.length === 0 ? (
            <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-12 text-center text-slate-400 space-y-3">
              <PackageCheck className="w-12 h-12 text-slate-600 mx-auto" />
              <h4 className="text-sm font-bold text-white">لا توجد فواتير توريد مسجلة حتى الآن</h4>
              <p className="text-xs text-slate-500">
                سجل شحنات العدسات والإطارات وقطع الغيار لتحديث الذمة المالية والمخزون.
              </p>
              <button
                onClick={() => setShowSupplyInvoiceModal(true)}
                className="mt-2 min-h-[44px] py-2 px-5 rounded-2xl bg-emerald-600 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>تسجيل فاتورة توريد جديدة</span>
              </button>
            </div>
          ) : (
            filteredSupplyInvoices.map((inv) => (
              <div
                key={inv.id}
                className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5 hover:border-slate-700 transition shadow-md text-right space-y-3"
              >
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 bg-slate-950 text-sky-400 font-mono font-bold text-xs rounded-xl border border-slate-800">
                      {inv.invoiceNumber}
                    </span>
                    <div>
                      <h4 className="font-bold text-white text-sm sm:text-base">{inv.supplierName}</h4>
                      <span className="text-xs text-slate-400 font-mono">📅 {inv.date} · {inv.branchName}</span>
                    </div>
                  </div>

                  <span className="px-3 py-1 bg-sky-500/10 text-sky-300 text-xs font-bold rounded-xl border border-sky-500/20">
                    {inv.category}
                  </span>
                </div>

                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60 text-xs space-y-2">
                  <div>
                    <span className="text-slate-400 block mb-1 font-bold">الأصناف والشحنة:</span>
                    <p className="text-slate-200 whitespace-pre-line">{inv.itemsDescription}</p>
                  </div>

                  {inv.lensItems && inv.lensItems.length > 0 && (
                    <div className="overflow-x-auto rounded-xl border border-sky-500/30 bg-slate-900/80">
                      <table className="w-full text-right text-[11px]">
                        <thead className="bg-slate-950 text-sky-300 border-b border-slate-800">
                          <tr>
                            <th className="py-1.5 px-2">نوع العدسة</th>
                            <th className="py-1.5 px-2 font-mono" dir="ltr">R (SPH/CYL/AX/ADD)</th>
                            <th className="py-1.5 px-2 font-mono" dir="ltr">L (SPH/CYL/AX/ADD)</th>
                            <th className="py-1.5 px-2 text-center">الكمية</th>
                            <th className="py-1.5 px-2 text-center">السعر</th>
                            <th className="py-1.5 px-2 text-center">الإجمالي</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {inv.lensItems.map((row) => (
                            <tr key={row.id}>
                              <td className="py-1.5 px-2 font-bold text-white">{row.lensType}</td>
                              <td className="py-1.5 px-2 font-mono text-sky-300" dir="ltr">
                                {row.odSph || '0'} / {row.odCyl || '0'} / {row.odAxis || '0'}
                                {row.odAdd ? ` / +${row.odAdd}` : ''}
                              </td>
                              <td className="py-1.5 px-2 font-mono text-teal-300" dir="ltr">
                                {row.osSph || '0'} / {row.osCyl || '0'} / {row.osAxis || '0'}
                                {row.osAdd ? ` / +${row.osAdd}` : ''}
                              </td>
                              <td className="py-1.5 px-2 font-mono text-center text-white">{row.qty}</td>
                              <td className="py-1.5 px-2 font-mono text-center text-slate-300">{row.unitPriceYER.toLocaleString()}</td>
                              <td className="py-1.5 px-2 font-mono text-center font-bold text-emerald-300">{row.rowTotalYER.toLocaleString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 bg-slate-950/40 p-3 rounded-xl border border-slate-800/60 text-center text-xs">
                  <div>
                    <span className="text-slate-400 block mb-0.5">إجمالي الفاتورة:</span>
                    <span className="font-mono font-bold text-white sm:text-sm">
                      {inv.totalAmountYER.toLocaleString()} ر.ي
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-0.5">المدفوع:</span>
                    <span className="font-mono font-bold text-emerald-400 sm:text-sm">
                      {inv.paidAmountYER.toLocaleString()} ر.ي
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-0.5">المتبقي الآجل:</span>
                    <span className={`font-mono font-bold sm:text-sm ${inv.remainingAmountYER > 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                      {inv.remainingAmountYER.toLocaleString()} ر.ي
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pt-2 border-t border-slate-800/60">
                  <div className="flex items-center gap-2 flex-wrap">
                    {inv.notes && (
                      <p className="text-xs text-slate-400">
                        <strong>ملاحظات:</strong> {inv.notes}
                      </p>
                    )}
                    {inv.attachmentImageUrl && (
                      <button
                        type="button"
                        onClick={() => setPreviewSupplyImage(inv.attachmentImageUrl!)}
                        className="px-2.5 py-1 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/30 text-[11px] font-bold cursor-pointer"
                      >
                        📷 معاينة صورة الفاتورة
                      </button>
                    )}
                  </div>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleExportSupplyInvToSheets(inv)}
                      className="min-h-[36px] py-1 px-3 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer self-end sm:self-auto"
                      title="تصدير فوري إلى Google Sheets"
                    >
                      <span>📊</span>
                      <span>تصدير لـ Google Sheets</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: STREAMLINED EXTERNAL ORDERS (Sales-style SAR Table) */}
      {(isAdmin || isBranchManager) && activeTab === 'external_orders' && (
        <div className="space-y-4">
          {/* External Orders Filter Strip & Quick Action */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-bold scrollbar-none pb-1">
              {[
                { id: 'all', label: 'كافة الطلبيات', count: labOrders.length },
                { id: 'overdue', label: '⚠️ تنبيه تأخر', count: overdueCount, alert: true },
                { id: 'pending_approval', label: '⏳ بانتظار الاعتماد', count: pendingApprovalCount },
                {
                  id: 'in_lab',
                  label: '⚙️ قيد التصنيع',
                  count: labOrders.filter(
                    (o) => o.status === 'قيد التصنيع والقص بالمعمل' || o.status === 'مرسلة للمعمل الخارجي'
                  ).length
                },
                {
                  id: 'ready',
                  label: '📦 جاهزة',
                  count: labOrders.filter(
                    (o) => o.status === 'جاهزة للتسليم للعميل' || o.status === 'وصلت من المعمل وفحص الجودة'
                  ).length
                },
                {
                  id: 'delivered',
                  label: '✅ تم الاستلام',
                  count: labOrders.filter((o) => o.status === 'تم التسليم للعميل').length
                }
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setLabStatusFilter(st.id)}
                  className={`min-h-[40px] py-1.5 px-3 rounded-xl transition cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    labStatusFilter === st.id
                      ? st.alert
                        ? 'bg-rose-600 text-white shadow-md'
                        : 'bg-sky-600 text-white shadow-md'
                      : st.alert && st.count > 0
                      ? 'bg-rose-950/60 text-rose-300 border border-rose-500/40 hover:bg-rose-900/60'
                      : 'text-slate-400 hover:text-white bg-slate-900/80 border border-slate-800'
                  }`}
                >
                  <span>{st.label}</span>
                  <span className="font-mono text-[11px] opacity-80">({st.count})</span>
                </button>
              ))}
            </div>

            {onOpenNewLabOrder && (
              <button
                type="button"
                onClick={onOpenNewLabOrder}
                className="min-h-[40px] px-4 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>طلبية خارجية جديدة</span>
              </button>
            )}
          </div>

          {/* Sales-Style External Orders Table */}
          {filteredLabOrders.length === 0 ? (
            <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-10 text-center text-slate-400 space-y-3">
              <span className="text-4xl block">🔬</span>
              <h4 className="text-sm font-bold text-white">لا توجد طلبيات خارجية مطابقة</h4>
              <p className="text-xs text-slate-500">
                سجل الطلبيات الخارجية حسب الفرع، المورد الخارجي، والسعر بالريال السعودي (ر.س).
              </p>
              {onOpenNewLabOrder && (
                <button
                  type="button"
                  onClick={onOpenNewLabOrder}
                  className="mt-2 min-h-[44px] py-2 px-5 rounded-2xl bg-sky-600 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>إصدار طلبية خارجية جديدة</span>
                </button>
              )}
            </div>
          ) : (
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-md">
              <div className="px-4 py-2.5 bg-slate-950/70 border-b border-slate-800 flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <span>🔬 جدول الطلبيات الخارجية (تصنيع حسب الفرع — ر.س)</span>
                  <span className="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 font-mono">
                    {filteredLabOrders.length}
                  </span>
                </span>
                <span className="font-mono font-bold text-emerald-300">
                  🇸🇦 الإجمالي: {filteredLabOrders.reduce((s, o) => s + getOrderPriceSAR(o), 0).toLocaleString()} ر.س
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-950 text-slate-400 border-b border-slate-800 font-bold">
                      <th className="py-2.5 px-3 whitespace-nowrap">متى طُلبت والتنبيه</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">العميل / لمن طُلبت</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">الفرع المرسل</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">جدول قياسات العدسات</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">اعتماد الإدارة المختصة</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">المورد والشات</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">السعر (ر.س)</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">الحالة والإجراء</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {filteredLabOrders.map((order) => {
                      const deliveryStatus = getOrderDeliveryStatus(order);
                      const sup = resolveOrderSupplier(order);
                      const priceSar = getOrderPriceSAR(order);
                      const draftStatus = draftLabStatusMap[order.id] ?? order.status;
                      const isStatusDirty = draftStatus !== order.status;
                      const rx = order.refractionDetails;
                      const chatCount = order.supplierChatMessages?.length || 0;

                      return (
                        <tr
                          key={order.id}
                          className={`transition ${
                            deliveryStatus.status === 'overdue'
                              ? 'bg-rose-950/20 hover:bg-rose-950/35'
                              : 'hover:bg-slate-950/60'
                          }`}
                        >
                          {/* 1. Order Date & Elapsed Alert */}
                          <td className="py-2.5 px-3 align-top whitespace-nowrap">
                            <div className="font-mono font-black text-sky-400">
                              {order.orderNumber}
                              {order.isUrgent && <span className="mr-1 text-rose-400">⚡</span>}
                            </div>
                            <div className="text-[11px] text-slate-300 font-mono">📅 {order.orderDate}</div>
                            <span
                              className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${deliveryStatus.color}`}
                            >
                              {deliveryStatus.label}
                            </span>
                          </td>

                          {/* 2. Customer Name, Requested For & Group */}
                          <td className="py-2.5 px-3 align-top">
                            <div className="font-bold text-white">{order.patientName}</div>
                            {order.requestedFor && order.requestedFor !== order.patientName && (
                              <div className="text-[10px] text-sky-300 font-semibold">
                                🎯 لمن طُلبت: {order.requestedFor}
                              </div>
                            )}
                            {order.customerGroupName && (
                              <div className="text-[10px] text-teal-300 font-semibold">
                                👥 {order.customerGroupName}
                              </div>
                            )}
                            {order.patientPhone && (
                              <div className="text-[10px] text-slate-400 font-mono">📱 {order.patientPhone}</div>
                            )}
                            {order.invoiceAttachmentUrl && (
                              <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 text-[10px] font-bold">
                                🧾 فاتورة مرفقة
                              </span>
                            )}
                          </td>

                          {/* 3. Sending Branch */}
                          <td className="py-2.5 px-3 align-top whitespace-nowrap">
                            <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 border border-slate-700 text-[11px] font-bold inline-block">
                              🏢 {order.branchName}
                            </span>
                          </td>

                          {/* 4. Compact Lens Prescription Table */}
                          <td className="py-2 px-2.5 align-top min-w-[205px]">
                            {rx ? (
                              <div className="bg-slate-950/90 border border-slate-800 rounded-lg p-1.5 text-[10px] font-mono space-y-1">
                                <div className="flex items-center justify-between text-teal-300">
                                  <span className="font-sans font-bold">OD:</span>
                                  <span>
                                    {rx.rightEyeSphere || '0.00'} / {rx.rightEyeCylinder || '0.00'} × {rx.rightEyeAxis || '—'}
                                    {rx.rightEyeAdd ? ` (+${rx.rightEyeAdd.replace(/^\+/, '')})` : ''}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between text-sky-300">
                                  <span className="font-sans font-bold">OS:</span>
                                  <span>
                                    {rx.leftEyeSphere || '0.00'} / {rx.leftEyeCylinder || '0.00'} × {rx.leftEyeAxis || '—'}
                                    {rx.leftEyeAdd ? ` (+${rx.leftEyeAdd.replace(/^\+/, '')})` : ''}
                                  </span>
                                </div>
                                {rx.pd && (
                                  <div className="text-[10px] text-slate-400 border-t border-slate-800 pt-0.5 text-center font-bold">
                                    IPD: {rx.pd}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-[10px] text-slate-500">حسب الوصفة</span>
                            )}
                          </td>

                          {/* 5. Department Approval */}
                          <td className="py-2.5 px-3 align-top space-y-1">
                            <div className="text-slate-200 font-semibold text-[11px]">
                              🛡️ {order.departmentApproval || 'إدارة البصريات'}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleToggleOrderApproval(order)}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${
                                order.isApproved !== false
                                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35'
                                  : 'bg-amber-500/20 text-amber-300 border-amber-500/35'
                              }`}
                              title="انقر لتبديل اعتماد الإدارة المختصة"
                            >
                              {order.isApproved !== false ? '✅ معتمدة' : '⏳ اعتماد الإدارة'}
                            </button>
                          </td>

                          {/* 6. Linked External Supplier + Persistent Chat Modal */}
                          <td className="py-2.5 px-3 align-top space-y-1.5">
                            <div className="text-amber-300 font-bold text-[11px] truncate max-w-[190px]">
                              🏭 {sup.name}
                            </div>
                            <button
                              type="button"
                              onClick={() => setActiveChatOrderId(order.id)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/35 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              title="فتح شات متابعة الطلبية وإرسال القياسات وصورة الفاتورة للمورد"
                            >
                              <span>💬</span>
                              <span>شات المورد</span>
                              {chatCount > 0 && (
                                <span className="bg-emerald-500/30 text-emerald-200 px-1.5 rounded-full font-mono text-[10px]">
                                  {chatCount}
                                </span>
                              )}
                            </button>
                          </td>

                          {/* 7. Price in SAR */}
                          <td className="py-2.5 px-3 align-top">
                            <div className="font-mono font-black text-emerald-300 text-sm whitespace-nowrap">
                              🇸🇦 {priceSar.toLocaleString()} ر.س
                            </div>
                            <div className="text-[10px] text-slate-400 truncate max-w-[170px]">
                              {order.lensType}
                            </div>
                          </td>

                          {/* 7. Status & Print */}
                          <td className="py-2.5 px-3 align-top space-y-1.5 min-w-[180px]">
                            <div className="flex items-center gap-1">
                              <select
                                value={draftStatus}
                                onChange={(e) => {
                                  const nextVal = e.target.value as LabOrderStatus;
                                  setDraftLabStatusMap((prev) => {
                                    const next = { ...prev };
                                    if (nextVal === order.status) delete next[order.id];
                                    else next[order.id] = nextVal;
                                    return next;
                                  });
                                }}
                                className={`flex-1 border rounded-lg px-2 py-1 text-white font-bold text-[11px] cursor-pointer outline-none ${
                                  isStatusDirty
                                    ? 'bg-amber-950/60 border-amber-500'
                                    : 'bg-slate-950 border-slate-700'
                                }`}
                              >
                                <option value="مرسلة للمعمل الخارجي">📤 مرسلة للمورد</option>
                                <option value="قيد التصنيع والقص بالمعمل">⚙️ قيد التصنيع</option>
                                <option value="وصلت من المعمل وفحص الجودة">🔍 وصلت للفرع</option>
                                <option value="جاهزة للتسليم للعميل">📦 جاهزة للتسليم</option>
                                <option value="تم التسليم للعميل">✅ تم الاستلام</option>
                                <option value="ملغاة">❌ ملغاة</option>
                              </select>
                              {isStatusDirty && onUpdateLabOrderStatus && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onUpdateLabOrderStatus(order.id, draftStatus);
                                    setDraftLabStatusMap((prev) => {
                                      const next = { ...prev };
                                      delete next[order.id];
                                      return next;
                                    });
                                    onShowToast(`تم حفظ حالة الطلبية (${order.orderNumber}) بنجاح`, 'success');
                                  }}
                                  className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] cursor-pointer whitespace-nowrap"
                                >
                                  💾 حفظ
                                </button>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedLabOrderForPrint(order)}
                              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Printer className="w-3 h-3" />
                              <span>طباعة الطلبية</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Supplier creation is strictly handled in centralized Settings */}

      {/* MODAL 2: NEW SUPPLY INVOICE (تسجيل فاتورة توريد / مشتريات) */}
      <Modal
        isOpen={showSupplyInvoiceModal}
        onClose={() => setShowSupplyInvoiceModal(false)}
        hasUnsavedChanges={Boolean(invItemsDesc.trim() || invNotes.trim() || invAttachmentImage)}
        title="تسجيل فاتورة توريد / مشتريات بضاعة"
        subtitle="توثيق شحنة عدسات أو إطارات أو سماعات طبية وتحديث الذمة المالية"
        icon={<PackageCheck className="w-4 h-4 text-emerald-400" />}
        maxWidth="lg"
      >
        <form onSubmit={handleCreateSupplyInvoice} className="space-y-4 text-right text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-slate-300 font-semibold">المورد / المعمل المصدر *</label>
                {isAdmin && onNavigateToSettings && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowSupplyInvoiceModal(false);
                      onNavigateToSettings();
                    }}
                    className="text-[10px] text-sky-400 hover:text-sky-300 font-bold cursor-pointer"
                  >
                    ⚙️ إضافة مورد
                  </button>
                )}
              </div>
              <select
                required
                value={invSupplierId}
                onChange={(e) => setInvSupplierId(e.target.value)}
                className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-sm font-semibold"
              >
                {suppliers.length === 0 ? (
                  <option value="">لا يوجد موردون معتمدون (تُضاف من الإعدادات)</option>
                ) : (
                  suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">تاريخ فاتورة التوريد *</label>
              <input
                type="date"
                required
                value={invDate}
                disabled={!isAdmin}
                onChange={(e) => setInvDate(e.target.value)}
                className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-sm font-mono focus:border-emerald-500 disabled:opacity-60 disabled:cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">تصنيف المشتريات *</label>
              <select
                value={showNewInvCatInput ? '__ADD_NEW_SUP_CAT__' : invCategory}
                onChange={(e) => {
                  if (e.target.value === '__ADD_NEW_SUP_CAT__') {
                    setShowNewInvCatInput(true);
                    setNewInvCatDraft('');
                  } else {
                    setShowNewInvCatInput(false);
                    setInvCategory(e.target.value);
                  }
                }}
                className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-sm"
              >
                {mergedSupplierCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                <option value="__ADD_NEW_SUP_CAT__">➕ إضافة فئة موردين جديدة...</option>
              </select>
              {showNewInvCatInput && (
                <div className="flex items-center gap-1.5 mt-1.5">
                  <input
                    type="text"
                    value={newInvCatDraft}
                    onChange={(e) => setNewInvCatDraft(e.target.value)}
                    placeholder="اكتب اسم الفئة الجديدة..."
                    className="flex-1 bg-slate-950 border border-emerald-500/60 rounded-xl px-2.5 py-1.5 text-white text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = newInvCatDraft.trim();
                      if (!clean) return;
                      onAddSupplierCategory?.(clean);
                      setInvCategory(clean);
                      setShowNewInvCatInput(false);
                      setNewInvCatDraft('');
                      onShowToast(`تمت إضافة "${clean}" وتعميمها على الفروع ✅`, 'success');
                    }}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs cursor-pointer shrink-0"
                  >
                    ✓ إضافة
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Interactive Optical Lenses Purchase Table (جدول قياسات العدسات: R & L SPH/CYL/AXIS/ADD + الكمية والسعر) */}
          <div className="p-3 bg-slate-950/90 border border-sky-500/35 rounded-2xl space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <span className="text-base">👓</span>
                <div>
                  <h4 className="font-bold text-sky-300 text-xs sm:text-sm">جدول قياسات عدسات المشتريات (R / L)</h4>
                  <p className="text-[10px] text-slate-400">
                    سجّل قياسات العين اليمنى (R) واليسرى (L) ونوع العدسة والكمية والسعر ليُجمع الإجمالي تلقائياً
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowLensTable(!showLensTable)}
                  className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[11px] cursor-pointer"
                >
                  {showLensTable ? 'إخفاء الجدول' : 'إظهار جدول العدسات'}
                </button>
                {showLensTable && (
                  <button
                    type="button"
                    onClick={handleAddLensRow}
                    className="px-2.5 py-1 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] cursor-pointer"
                  >
                    ➕ إضافة صف عدسة
                  </button>
                )}
              </div>
            </div>

            {showLensTable && (
              <div className="space-y-2.5 pr-0.5" style={{ touchAction: 'auto' }}>
                {lensRows.map((row, idx) => (
                  <div
                    key={row.id}
                    className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-sky-300">عدسة #{idx + 1}</span>
                      <div className="flex-1">
                        <select
                          value={row.lensType}
                          onChange={(e) => handleUpdateLensRow(row.id, { lensType: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-white text-xs font-semibold"
                        >
                          {lensTypeOptions.map((lt) => (
                            <option key={lt} value={lt}>{lt}</option>
                          ))}
                        </select>
                      </div>
                      {lensRows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveLensRow(row.id)}
                          className="w-7 h-7 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 font-bold cursor-pointer"
                          title="حذف الصف"
                        >
                          ×
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" dir="ltr">
                      <div className="p-2 rounded-lg bg-slate-950/90 border border-sky-500/25 space-y-1">
                        <span className="text-[10px] font-bold text-sky-400 block">R (OD - العين اليمنى)</span>
                        <div className="grid grid-cols-4 gap-1">
                          <input
                            type="text"
                            value={row.odSph}
                            onChange={(e) => handleUpdateLensRow(row.id, { odSph: e.target.value })}
                            placeholder="SPH"
                            title="R SPH"
                            className="bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-white text-[11px] font-mono text-center"
                          />
                          <input
                            type="text"
                            value={row.odCyl}
                            onChange={(e) => handleUpdateLensRow(row.id, { odCyl: e.target.value })}
                            placeholder="CYL"
                            title="R CYL"
                            className="bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-white text-[11px] font-mono text-center"
                          />
                          <input
                            type="text"
                            value={row.odAxis}
                            onChange={(e) => handleUpdateLensRow(row.id, { odAxis: e.target.value })}
                            placeholder="AXIS"
                            title="R AXIS"
                            className="bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-white text-[11px] font-mono text-center"
                          />
                          <input
                            type="text"
                            value={row.odAdd}
                            onChange={(e) => handleUpdateLensRow(row.id, { odAdd: e.target.value })}
                            placeholder="ADD"
                            title="R ADD"
                            className="bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-white text-[11px] font-mono text-center"
                          />
                        </div>
                      </div>

                      <div className="p-2 rounded-lg bg-slate-950/90 border border-teal-500/25 space-y-1">
                        <span className="text-[10px] font-bold text-teal-400 block">L (OS - العين اليسرى)</span>
                        <div className="grid grid-cols-4 gap-1">
                          <input
                            type="text"
                            value={row.osSph}
                            onChange={(e) => handleUpdateLensRow(row.id, { osSph: e.target.value })}
                            placeholder="SPH"
                            title="L SPH"
                            className="bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-white text-[11px] font-mono text-center"
                          />
                          <input
                            type="text"
                            value={row.osCyl}
                            onChange={(e) => handleUpdateLensRow(row.id, { osCyl: e.target.value })}
                            placeholder="CYL"
                            title="L CYL"
                            className="bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-white text-[11px] font-mono text-center"
                          />
                          <input
                            type="text"
                            value={row.osAxis}
                            onChange={(e) => handleUpdateLensRow(row.id, { osAxis: e.target.value })}
                            placeholder="AXIS"
                            title="L AXIS"
                            className="bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-white text-[11px] font-mono text-center"
                          />
                          <input
                            type="text"
                            value={row.osAdd}
                            onChange={(e) => handleUpdateLensRow(row.id, { osAdd: e.target.value })}
                            placeholder="ADD"
                            title="L ADD"
                            className="bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-white text-[11px] font-mono text-center"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-0.5">الكمية:</label>
                        <NumericInput
                          min={1}
                          value={row.qty}
                          onValueChange={(v) => handleUpdateLensRow(row.id, { qty: v })}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-white font-mono text-xs text-center font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-0.5">سعر الوحدة (ر.ي):</label>
                        <NumericInput
                          min={0}
                          value={row.unitPriceYER}
                          onValueChange={(v) => handleUpdateLensRow(row.id, { unitPriceYER: v })}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-sky-300 font-mono text-xs text-center font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-0.5">إجمالي الصف:</label>
                        <div className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-emerald-300 font-mono text-xs text-center font-black">
                          {row.rowTotalYER.toLocaleString()} ر.ي
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">تفاصيل إضافية للشحنة / الفاتورة (اختياري عند تعبئة جدول العدسات):</label>
            <textarea
              rows={2}
              value={invItemsDesc}
              onChange={(e) => setInvItemsDesc(e.target.value)}
              placeholder="مثال: 20 إطار تيتانيوم مرن كوري أو ملاحظات إضافية للشحنة..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">إجمالي الفاتورة (ر.ي) *</label>
              <NumericInput
                required
                min={1}
                value={invTotalAmount}
                onValueChange={setInvTotalAmount}
                className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono text-base font-bold text-center"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">المبلغ المسدد نقداً/بنكياً</label>
              <NumericInput
                min={0}
                value={invPaidAmount}
                onValueChange={setInvPaidAmount}
                className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-emerald-400 font-mono text-base font-bold text-center"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">المتبقي الآجل للذمة</label>
              <div className="min-h-[46px] bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-rose-400 font-mono text-base font-black flex items-center justify-center">
                {Math.max(0, invTotalAmount - invPaidAmount).toLocaleString()} ر.ي
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">قناة السداد (إن وجد مدفوع):</label>
              <select
                value={invPaymentChannel}
                onChange={(e) => setInvPaymentChannel(e.target.value as any)}
                className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-sm"
              >
                <option value="صندوق_نقدي">صندوق كاشير نقدي</option>
                <option value="حساب_مصرفي">حساب بنكي / محفظة إلكترونية</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                اسم الصندوق أو الحساب:
                {invPaymentChannel === 'صندوق_نقدي' && isBranchRestricted && (
                  <span className="text-amber-400 mr-1 text-[11px]">(صندوق الفرع تلقائياً 🔒)</span>
                )}
              </label>
              {invPaymentChannel === 'صندوق_نقدي' && allowedBranchTills.length > 0 ? (
                <select
                  value={invChannelName}
                  disabled={isBranchRestricted}
                  onChange={(e) => setInvChannelName(e.target.value)}
                  className={`w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-sm font-bold ${
                    isBranchRestricted ? 'opacity-85 cursor-not-allowed border-amber-500/40' : ''
                  }`}
                >
                  {allowedBranchTills.map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
              ) : invPaymentChannel === 'حساب_مصرفي' && activeBankAccounts.length > 0 ? (
                <select
                  value={invChannelName}
                  onChange={(e) => setInvChannelName(e.target.value)}
                  className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-sm font-bold"
                >
                  {activeBankAccounts.map((b) => {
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
                      <option key={b.id} value={`${b.bankName} (${b.accountNumber})`}>
                        {isBranchRestricted ? b.bankName : `${b.bankName} (${cTag})`}
                      </option>
                    );
                  })}
                </select>
              ) : (
                <input
                  type="text"
                  value={invChannelName}
                  readOnly={isBranchRestricted && invPaymentChannel === 'صندوق_نقدي'}
                  onChange={(e) => setInvChannelName(e.target.value)}
                  placeholder="صندوق الفرع المخصص"
                  className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-sm"
                />
              )}
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">ملاحظات إضافية:</label>
            <input
              type="text"
              value={invNotes}
              onChange={(e) => setInvNotes(e.target.value)}
              placeholder="أرقام السيريال، تاريخ استحقاق الآجل، اسم المستلم بالفرع..."
              className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-sm"
            />
          </div>

          <DocumentCaptureField
            label="📷 تصوير / إرفاق صورة فاتورة المورد (اختياري)"
            imageUrl={invAttachmentImage}
            onImageChange={(url) => setInvAttachmentImage(url)}
            compact
          />

          <div className="flex gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setShowSupplyInvoiceModal(false)}
              className="min-h-[46px] py-2.5 px-5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-2xl text-xs cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[46px] py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold rounded-2xl shadow-lg transition hover:from-emerald-500 cursor-pointer text-xs sm:text-sm active:scale-98"
            >
              اعتماد وتسجيل فاتورة التوريد
            </button>
          </div>
        </form>
      </Modal>

      {/* Supply Invoice Attachment Lightbox */}
      <Modal
        isOpen={!!previewSupplyImage}
        onClose={() => setPreviewSupplyImage(null)}
        title="📷 صورة فاتورة المشتريات / التوريد"
        maxWidth="lg"
      >
        {previewSupplyImage && (
          <div className="flex items-center justify-center bg-slate-950 rounded-2xl border border-slate-800 p-2">
            <img
              src={previewSupplyImage}
              alt="صورة فاتورة التوريد"
              className="max-w-full max-h-[75vh] object-contain rounded-xl"
            />
          </div>
        )}
      </Modal>

      {/* MODAL 3: RECORD SUPPLIER PAYMENT */}
      {selectedSupplier && (
        <Modal
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          hasUnsavedChanges={Boolean(paymentNotes.trim())}
          title={`تسجيل سداد دفعة للمورد: ${selectedSupplier.name}`}
          subtitle={selectedSupplier.company}
          icon={<DollarSign className="w-4 h-4 text-emerald-400" />}
          maxWidth="sm"
        >
          <form onSubmit={handlePaySupplier} className="space-y-4 text-right text-xs">
            <div className="p-3.5 bg-slate-950 rounded-2xl border border-slate-800 text-center font-mono">
              <span className="text-[11px] text-slate-400 block font-sans">الرصيد المستحق حالياً للمورد:</span>
              <span className="text-lg font-black text-rose-400">
                {selectedSupplier.balanceDueYER.toLocaleString()} ر.ي
              </span>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">مبلغ السداد المدفوع (ر.ي) *</label>
              <NumericInput
                required
                min={1}
                value={paymentAmount}
                onValueChange={setPaymentAmount}
                className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono text-base font-bold text-center focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">طريقة وسيلة الصرف:</label>
              <select
                value={paymentChannel}
                onChange={(e) => setPaymentChannel(e.target.value)}
                className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-sm"
              >
                <option value="صندوق_نقدي">صندوق الكاشير نقداً</option>
                <option value="حساب_مصرفي">حوالة بنكية / الكريمي جوال / ون كاش</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">بيان وملاحظات الصرف:</label>
              <input
                type="text"
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
                placeholder="سداد دفعة حساب فاتورة توريد عدسات..."
                className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-sm"
              />
            </div>

            <div className="flex gap-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="min-h-[46px] py-2.5 px-5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-2xl text-xs cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[46px] py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-2xl shadow-lg transition cursor-pointer text-xs sm:text-sm active:scale-98"
              >
                تأكيد الصرف وطباعة السند
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* PRINTABLE SUPPLIER DISBURSEMENT VOUCHER (سند صرف رسمي للمورد) */}
      {printedVoucher && (
        <div
          className="fixed inset-0 z-60 bg-black/80 flex items-center justify-center p-2.5 sm:p-4"
          style={{ touchAction: 'auto' }}
        >
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl relative text-slate-900 flex flex-col max-h-[92vh] overflow-hidden">
            {/* Pinned Top Bar with ← رجوع and × Buttons */}
            <div className="shrink-0 sticky top-0 z-30 bg-white/95 backdrop-blur-md flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPrintedVoucher(null)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                >
                  ← رجوع
                </button>
                <span className="font-bold text-slate-800 text-sm">سند صرف مالي للمورد</span>
              </div>
              <button
                type="button"
                onClick={() => setPrintedVoucher(null)}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 hover:bg-rose-100 hover:text-rose-700 flex items-center justify-center font-bold text-base cursor-pointer"
                title="إغلاق (×)"
              >
                ×
              </button>
            </div>
            <div
              className="flex-1 overflow-auto p-4 sm:p-6 space-y-4"
              style={{ touchAction: 'auto', WebkitOverflowScrolling: 'touch' }}
            >

            <div className="border-2 border-slate-800 p-5 rounded-xl space-y-3 text-right">
              <div className="text-center border-b-2 border-slate-800 pb-2">
                <h3 className="text-lg font-black">{center.name}</h3>
                <p className="text-xs text-slate-600">{center.address} - هاتف: {center.phone}</p>
                <div className="mt-1 inline-block bg-slate-900 text-white font-mono text-xs px-3 py-0.5 rounded font-bold">
                  سند صرف مالي للمورد ({printedVoucher.voucherNumber})
                </div>
              </div>

              <div className="text-xs space-y-1.5 pt-2">
                <div className="flex justify-between">
                  <span><strong>التاريخ:</strong> {printedVoucher.date}</span>
                  <span><strong>الفرع:</strong> {activeBranchName || center.shortName}</span>
                </div>
                <div><strong>صرف لصالح الأخ/السادة:</strong> {printedVoucher.supplierName} ({printedVoucher.company})</div>
                <div className="flex justify-between items-center bg-slate-100 p-2 rounded border border-slate-300 my-2">
                  <span><strong>المبلغ المصروف:</strong></span>
                  <span className="font-mono text-base font-black text-slate-900">
                    {printedVoucher.amount.toLocaleString()} ر.ي
                  </span>
                </div>
                <div><strong>طريقة الصرف:</strong> {printedVoucher.channel}</div>
                {printedVoucher.notes && (
                  <div><strong>البيان:</strong> {printedVoucher.notes}</div>
                )}
              </div>

              <div className="flex justify-between items-end pt-6 text-xs text-center border-t border-slate-300 mt-4">
                <div>
                  <div className="w-28 border-b border-slate-400 mb-1"></div>
                  <span>أمين الصندوق / المحاسب</span>
                </div>
                <div>
                  <div className="w-28 border-b border-slate-400 mb-1"></div>
                  <span>توقيع المورد المستلم</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => window.print()}
                className="px-5 py-2.5 bg-slate-900 hover:bg-black text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-md"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة سند الصرف</span>
              </button>
            </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        isOpen={!!supplierToDelete}
        title="تأكيد حذف المورد"
        itemName={supplierToDelete ? `${supplierToDelete.name} — ${supplierToDelete.company}` : ''}
        warningText="سيتم حذف سجل المورد من الدليل نهائياً."
        onConfirm={() => {
          if (supplierToDelete) {
            onDeleteSupplier?.(supplierToDelete.id);
            onShowToast(`تم حذف المورد ${supplierToDelete.name}`, 'info');
            setSupplierToDelete(null);
          }
        }}
        onClose={() => setSupplierToDelete(null)}
      />

      <ConfirmDeleteModal
        isOpen={!!refItemToDelete}
        title="تأكيد حذف الصنف المرجعي"
        itemName={refItemToDelete ? `${refItemToDelete.itemName} — ${refItemToDelete.itemType} (${refItemToDelete.measurement})` : ''}
        warningText="سيتم إزالة هذا الصنف من جدول المشتريات المرجعي نهائياً."
        onConfirm={() => {
          if (refItemToDelete && isAdmin) {
            onDeletePurchaseRefItem?.(refItemToDelete.id);
            setRefItemToDelete(null);
          }
        }}
        onClose={() => setRefItemToDelete(null)}
      />

      {selectedLabOrderForPrint && (
        <Modal
          isOpen={!!selectedLabOrderForPrint}
          onClose={() => setSelectedLabOrderForPrint(null)}
          title={`طلبية خارجية (${selectedLabOrderForPrint.orderNumber})`}
          subtitle={selectedLabOrderForPrint.branchName}
          maxWidth="md"
        >
          <div className="space-y-3 text-xs text-slate-200">
            <div className="grid grid-cols-2 gap-2.5 bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800">
              <div><span className="text-slate-400">العميل:</span> <strong>{selectedLabOrderForPrint.patientName}</strong></div>
              <div><span className="text-slate-400">لمن طُلبت:</span> <strong>{selectedLabOrderForPrint.requestedFor || selectedLabOrderForPrint.patientName}</strong></div>
              <div><span className="text-slate-400">المجموعة:</span> <strong>{selectedLabOrderForPrint.customerGroupName || '—'}</strong></div>
              <div><span className="text-slate-400">الفرع المرسل:</span> <strong>{selectedLabOrderForPrint.branchName}</strong></div>
              <div><span className="text-slate-400">تاريخ الطلب:</span> <strong className="font-mono">{selectedLabOrderForPrint.orderDate}</strong></div>
              <div><span className="text-slate-400">اعتماد الإدارة:</span> <strong>{selectedLabOrderForPrint.departmentApproval || 'إدارة البصريات'}</strong></div>
              <div><span className="text-slate-400">المورد:</span> <strong>{resolveOrderSupplier(selectedLabOrderForPrint).name}</strong></div>
              <div className="col-span-2"><span className="text-slate-400">المواصفات:</span> <strong>{selectedLabOrderForPrint.lensType}</strong></div>
              <div className="col-span-2 text-emerald-300 font-black text-sm">
                السعر: 🇸🇦 {getOrderPriceSAR(selectedLabOrderForPrint).toLocaleString()} ر.س
              </div>
            </div>

            {selectedLabOrderForPrint.refractionDetails && (
              <div className="overflow-x-auto">
                <table className="w-full text-center text-xs border-collapse border border-slate-800 rounded-xl overflow-hidden">
                  <thead>
                    <tr className="bg-slate-950 text-slate-300 font-bold">
                      <th className="py-1.5 px-2 border border-slate-800">العين</th>
                      <th className="py-1.5 px-2 border border-slate-800">SPH</th>
                      <th className="py-1.5 px-2 border border-slate-800">CYL</th>
                      <th className="py-1.5 px-2 border border-slate-800">AXIS</th>
                      <th className="py-1.5 px-2 border border-slate-800">ADD</th>
                      <th className="py-1.5 px-2 border border-slate-800">IPD</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono bg-slate-900">
                    <tr>
                      <td className="py-1.5 px-2 border border-slate-800 font-sans font-bold text-teal-300">OD اليمين</td>
                      <td className="py-1.5 px-2 border border-slate-800">{selectedLabOrderForPrint.refractionDetails.rightEyeSphere || '0.00'}</td>
                      <td className="py-1.5 px-2 border border-slate-800">{selectedLabOrderForPrint.refractionDetails.rightEyeCylinder || '0.00'}</td>
                      <td className="py-1.5 px-2 border border-slate-800">{selectedLabOrderForPrint.refractionDetails.rightEyeAxis || '—'}</td>
                      <td className="py-1.5 px-2 border border-slate-800">{selectedLabOrderForPrint.refractionDetails.rightEyeAdd || '—'}</td>
                      <td rowSpan={2} className="py-1.5 px-2 border border-slate-800 font-bold text-white">
                        {selectedLabOrderForPrint.refractionDetails.pd || '—'}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-2 border border-slate-800 font-sans font-bold text-sky-300">OS اليسار</td>
                      <td className="py-1.5 px-2 border border-slate-800">{selectedLabOrderForPrint.refractionDetails.leftEyeSphere || '0.00'}</td>
                      <td className="py-1.5 px-2 border border-slate-800">{selectedLabOrderForPrint.refractionDetails.leftEyeCylinder || '0.00'}</td>
                      <td className="py-1.5 px-2 border border-slate-800">{selectedLabOrderForPrint.refractionDetails.leftEyeAxis || '—'}</td>
                      <td className="py-1.5 px-2 border border-slate-800">{selectedLabOrderForPrint.refractionDetails.leftEyeAdd || '—'}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const ord = selectedLabOrderForPrint;
                  setSelectedLabOrderForPrint(null);
                  setActiveChatOrderId(ord.id);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
              >
                💬 شات ومتابعة المورد
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer"
              >
                🖨️ طباعة
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Supplier Order Chat & Follow-Up Modal */}
      {onSaveLabOrder && (
        <SupplierOrderChatModal
          isOpen={!!activeChatOrder}
          onClose={() => setActiveChatOrderId(null)}
          order={activeChatOrder}
          onSaveOrder={onSaveLabOrder}
          centerInfo={center}
          suppliers={suppliers}
          currencies={currencies}
          currentUserRole={currentUserRole}
          currentUserName={currentUserName}
        />
      )}
    </div>
  );
};
