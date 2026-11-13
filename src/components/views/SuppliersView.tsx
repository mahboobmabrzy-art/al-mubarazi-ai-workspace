import React, { useState } from 'react';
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
  Calendar,
  AlertCircle
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { NumericInput } from '../ui/NumericInput';
import { ConfirmDeleteModal } from '../ConfirmDeleteModal';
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
  BankAccountItem
} from '../../types';
import { exportImmediateToGoogleSheets } from '../../services/googleSheetsService';

interface SuppliersViewProps {
  suppliers: SupplierItem[];
  supplyInvoices?: SupplyInvoice[];
  labOrders?: ExternalLabOrder[];
  customers?: CustomerItem[];
  exams?: PatientExamRecord[];
  cashTills?: CashTillItem[];
  bankAccounts?: BankAccountItem[];
  center: CenterInfo;
  currentUserRole: UserRole;
  onAddSupplier: (sup: SupplierItem) => void;
  onDeleteSupplier: (id: string) => void;
  onRecordSupplierPayment: (id: string, amount: number) => void;
  onAddSupplyInvoice?: (invoice: SupplyInvoice) => void;
  onSaveLabOrder?: (order: ExternalLabOrder) => void;
  onUpdateLabOrderStatus?: (orderId: string, newStatus: LabOrderStatus) => void;
  onOpenNewLabOrder?: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  activeBranchName?: string;
}

export const SuppliersView: React.FC<SuppliersViewProps> = ({
  suppliers,
  supplyInvoices = [],
  labOrders = [],
  customers = [],
  exams = [],
  cashTills = [],
  bankAccounts = [],
  center,
  currentUserRole,
  onAddSupplier,
  onDeleteSupplier,
  onRecordSupplierPayment,
  onAddSupplyInvoice,
  onSaveLabOrder,
  onUpdateLabOrderStatus,
  onOpenNewLabOrder,
  onShowToast,
  activeBranchName
}) => {
  const [activeTab, setActiveTab] = useState<'suppliers' | 'external_orders' | 'invoices'>('suppliers');
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [labStatusFilter, setLabStatusFilter] = useState<string>('all');
  const [selectedLabOrderForPrint, setSelectedLabOrderForPrint] = useState<ExternalLabOrder | null>(null);

  // Modals
  const [showAddSupplierModal, setShowAddSupplierModal] = useState(false);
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

  // Supplier Form State
  const [supName, setSupName] = useState('');
  const [supCompany, setSupCompany] = useState('');
  const [supCategory, setSupCategory] = useState<SupplierItem['category']>('عدسات طبية ورقمية');
  const [supPhone, setSupPhone] = useState('');
  const [supCity, setSupCity] = useState('صنعاء');
  const [supBalance, setSupBalance] = useState<number>(0);
  const [supNotes, setSupNotes] = useState('');

  // Supply Invoice Form State with editable date
  const [invSupplierId, setInvSupplierId] = useState(suppliers[0]?.id || '');
  const [invDate, setInvDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [invCategory, setInvCategory] = useState<SupplierItem['category']>('عدسات طبية ورقمية');
  const [invItemsDesc, setInvItemsDesc] = useState('');
  const [invTotalAmount, setInvTotalAmount] = useState<number>(50000);
  const [invPaidAmount, setInvPaidAmount] = useState<number>(25000);
  const [invPaymentChannel, setInvPaymentChannel] = useState<'صندوق_نقدي' | 'حساب_مصرفي'>('صندوق_نقدي');
  const [invChannelName, setInvChannelName] = useState('صندوق كاشير المبيعات الرئيسي');
  const [invNotes, setInvNotes] = useState('');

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
    return (
      inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.supplierName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.itemsDescription.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  // External Supplier & Lab Orders Calculations
  const todayStr = new Date().toISOString().split('T')[0];
  const overdueCount = (labOrders || []).filter(
    (o) => o.status !== 'تم التسليم للعميل' && o.expectedDeliveryDate < todayStr
  ).length;
  const dueTodayCount = (labOrders || []).filter(
    (o) => o.status !== 'تم التسليم للعميل' && o.expectedDeliveryDate === todayStr
  ).length;

  const getDaysRemaining = (targetDate: string) => {
    const diff = new Date(targetDate).getTime() - new Date(todayStr).getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  const getOrderDeliveryStatus = (order: ExternalLabOrder) => {
    if (order.status === 'تم التسليم للعميل') {
      return { status: 'delivered', label: 'تم التسليم للعميل', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' };
    }
    if (order.expectedDeliveryDate < todayStr) {
      return { status: 'overdue', label: '⚠️ متأخرة عن موعد التسليم!', color: 'bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse font-black' };
    }
    if (order.expectedDeliveryDate === todayStr) {
      return { status: 'due_today', label: '⏰ موعد التسليم اليوم!', color: 'bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold' };
    }
    const days = getDaysRemaining(order.expectedDeliveryDate);
    return { status: 'on_track', label: `⏳ متبقي ${days} أيام`, color: 'bg-sky-500/20 text-sky-300 border-sky-500/30' };
  };

  const filteredLabOrders = (labOrders || []).filter((o) => {
    const q = searchTerm.toLowerCase();
    const matchSearch =
      o.orderNumber.toLowerCase().includes(q) ||
      o.patientName.toLowerCase().includes(q) ||
      o.patientPhone.includes(q) ||
      o.labName.toLowerCase().includes(q) ||
      o.lensType.toLowerCase().includes(q);

    if (!matchSearch) return false;

    if (labStatusFilter === 'all') return true;
    if (labStatusFilter === 'overdue') return o.status !== 'تم التسليم للعميل' && o.expectedDeliveryDate < todayStr;
    if (labStatusFilter === 'due_today') return o.status !== 'تم التسليم للعميل' && o.expectedDeliveryDate === todayStr;
    if (labStatusFilter === 'in_lab') return o.status === 'قيد التصنيع والقص بالمعمل' || o.status === 'مرسلة للمعمل الخارجي';
    if (labStatusFilter === 'ready') return o.status === 'جاهزة للتسليم للعميل' || o.status === 'وصلت من المعمل وفحص الجودة';
    if (labStatusFilter === 'delivered') return o.status === 'تم التسليم للعميل';
    return true;
  });

  const handleSendLabOrderWhatsApp = (order: ExternalLabOrder) => {
    const rawPhone = order.patientPhone?.replace(/\D/g, '') || '';
    const fallbackWa = (center.whatsapp || center.phone).replace(/\D/g, '') || '967770375650';
    const fullFallbackWa = fallbackWa.startsWith('967') ? fallbackWa : `967${fallbackWa}`;
    const targetPhone = rawPhone.length >= 9 ? (rawPhone.startsWith('967') ? rawPhone : `967${rawPhone}`) : fullFallbackWa;
    const message = `مرحباً أستاذ/ة: ${order.patientName} الكريم 🌸\n\nنود إفادتكم من *${center.name}* (${center.address}) بخصوص طلبيتكم لتصنيع: *${order.lensType}*:\n\n📌 رقم أمر التشغيل: *${order.orderNumber}*\n📌 حالة الطلبية الحالية: *${order.status}*\n📅 موعد التسليم المحدد: *${order.expectedDeliveryDate}*\n\n💰 الحساب المالي:\n• إجمالي الطلبية: ${order.priceYER.toLocaleString()} ر.ي\n• الواصل: ${order.paidYER.toLocaleString()} ر.ي\n• المتبقي: ${order.remainingYER.toLocaleString()} ر.ي\n\nنحرص على دقة فحصكم وتسليمكم في الموعد بدون أي تأخير.\nللاستفسار: ${center.phone}`;
    window.open(`https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`, '_blank');
    onShowToast(`تم فتح واتساب لإرسال إشعار متابعة الطلبية للعميل ${order.patientName}`, 'info');
  };

  const handleCreateSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName.trim() || !supCompany.trim()) return;

    const newSup: SupplierItem = {
      id: `sup-${Date.now()}`,
      name: supName.trim(),
      company: supCompany.trim(),
      category: supCategory,
      phone: supPhone.trim() || center.phone,
      city: supCity.trim() || 'صنعاء',
      balanceDueYER: supBalance,
      notes: supNotes.trim() || undefined
    };

    onAddSupplier(newSup);
    onShowToast(`تمت إضافة المورد ${newSup.name} بنجاح`, 'success');
    setShowAddSupplierModal(false);

    // Reset Form
    setSupName('');
    setSupCompany('');
    setSupPhone('');
    setSupBalance(0);
    setSupNotes('');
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

    onShowToast(`تم تسجيل سداد ${paymentAmount.toLocaleString()} ر.ي للمورد ${selectedSupplier.name}`, 'success');
    setShowPaymentModal(false);
    setPaymentAmount(0);
    setPaymentNotes('');
  };

  const handleCreateSupplyInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const sup = suppliers.find((s) => s.id === invSupplierId);
    if (!sup) {
      onShowToast('يرجى اختيار المورد أولاً', 'error');
      return;
    }
    if (!invItemsDesc.trim()) {
      onShowToast('يرجى كتابة تفاصيل الأصناف الموردة', 'error');
      return;
    }

    const remaining = Math.max(0, invTotalAmount - invPaidAmount);
    const invoiceNum = `SUP-INV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;

    const newSupplyInv: SupplyInvoice = {
      id: `sup-inv-${Date.now()}`,
      invoiceNumber: invoiceNum,
      supplierId: sup.id,
      supplierName: sup.name,
      date: invDate || new Date().toISOString().split('T')[0],
      itemsDescription: invItemsDesc.trim(),
      category: invCategory,
      totalAmountYER: invTotalAmount,
      paidAmountYER: invPaidAmount,
      remainingAmountYER: remaining,
      paymentChannel: invPaymentChannel,
      tillOrBankName: invChannelName,
      branchName: activeBranchName || center.shortName,
      notes: invNotes.trim() || undefined,
      createdAt: new Date().toLocaleString('ar-YE')
    };

    if (onAddSupplyInvoice) {
      onAddSupplyInvoice(newSupplyInv);
    }

    // Update supplier balance if remaining > 0
    if (remaining > 0) {
      onRecordSupplierPayment(sup.id, -remaining);
    }

    onShowToast(`تم تسجيل فاتورة التوريد ${invoiceNum} بنجاح`, 'success');
    setShowSupplyInvoiceModal(false);
    setInvItemsDesc('');
    setInvNotes('');
  };

  return (
    <div className="space-y-4 pb-28 sm:pb-12 touch-pan-y">
      {/* Top Header & Dashboard Controls */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-5 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center text-2xl shadow-inner">
            🚚
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-white">إدارة الموردين والمشتريات</h2>
              <span className="bg-sky-500/20 text-sky-300 text-[11px] px-2.5 py-0.5 rounded-full font-bold border border-sky-400/20">
                شاشة مستقلة شاملة
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              كل ما يخص الموردين: السجلات، فواتير التوريد، الدفعات، وسندات الصرف الرسمية
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Total balance due chip */}
          <div className="bg-slate-950/80 border border-slate-800 px-3.5 py-2 rounded-2xl flex items-baseline gap-2">
            <span className="text-xs text-slate-400">إجمالي مستحقات الموردين:</span>
            <span className="text-base sm:text-lg font-black text-rose-400 font-mono">
              {totalBalanceDue.toLocaleString()}
            </span>
            <span className="text-xs text-slate-400 font-sans">ر.ي</span>
          </div>

          <button
            onClick={() => setShowSupplyInvoiceModal(true)}
            className="min-h-[46px] px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 text-white font-bold rounded-2xl text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-900/30 transition cursor-pointer active:scale-95"
          >
            <PackageCheck className="w-4 h-4 stroke-[2.5]" />
            <span>فاتورة توريد</span>
          </button>

          {onOpenNewLabOrder && (
            <button
              onClick={onOpenNewLabOrder}
              className="min-h-[46px] px-3.5 py-2 bg-gradient-to-r from-amber-600 to-orange-500 hover:from-amber-500 text-white font-bold rounded-2xl text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-amber-900/30 transition cursor-pointer active:scale-95"
              title="إصدار طلبية تصنيع عدسات أو أجهزة سمعية خارجية"
            >
              <span>🔬</span>
              <span>+ طلبية معمل خارجية</span>
            </button>
          )}

          <button
            onClick={() => setShowAddSupplierModal(true)}
            className="min-h-[46px] px-3.5 py-2 bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-500 text-white font-bold rounded-2xl text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-sky-900/30 transition cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>إضافة مورد جديد</span>
          </button>
        </div>
      </div>

      {/* Main Tabs (الموردون / الطلبيات الخارجية للموردين / فواتير التوريد) */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto">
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
          {overdueCount > 0 && (
            <span className="w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-mono font-bold flex items-center justify-center animate-pulse">
              {overdueCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('invoices')}
          className={`min-h-[44px] px-4 py-2 rounded-2xl font-bold text-xs sm:text-sm transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'invoices'
              ? 'bg-sky-600 text-white shadow-md'
              : 'bg-slate-900/60 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>فواتير التوريد والمشتريات ({supplyInvoices.length})</span>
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
            {(
              [
                'all',
                'عدسات طبية ورقمية',
                'إطارات ونظارات شمسية',
                'سماعات رقمية وملحقات',
                'أجهزة فحص ومعدات ورشة'
              ] as const
            ).map((cat) => (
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

      {/* TAB 1: SUPPLIERS GRID */}
      {activeTab === 'suppliers' && (
        <>
          {filteredSuppliers.length === 0 ? (
            <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-12 text-center text-slate-400 space-y-3">
              <Truck className="w-12 h-12 text-slate-600 mx-auto" />
              <h4 className="text-sm font-bold text-white">لا يوجد موردون مسجلون في هذا التصنيف</h4>
              <p className="text-xs text-slate-500">
                أضف موردي العدسات والإطارات والسماعات لتتبع المشتريات والأرصدة المستحقة.
              </p>
              <button
                onClick={() => setShowAddSupplierModal(true)}
                className="mt-2 min-h-[44px] py-2 px-5 rounded-2xl bg-sky-600 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة مورد الآن</span>
              </button>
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

      {/* TAB 2: SUPPLY INVOICES / PURCHASES LIST */}
      {activeTab === 'invoices' && (
        <div className="space-y-3">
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

                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60 text-xs">
                  <span className="text-slate-400 block mb-1 font-bold">الأصناف والشحنة:</span>
                  <p className="text-slate-200">{inv.itemsDescription}</p>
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
                  {inv.notes ? (
                    <p className="text-xs text-slate-400">
                      <strong>ملاحظات:</strong> {inv.notes}
                    </p>
                  ) : <span />}

                  <button
                    type="button"
                    onClick={() => handleExportSupplyInvToSheets(inv)}
                    className="min-h-[36px] py-1 px-3 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer self-end sm:self-auto"
                    title="تصدير فوري إلى Google Sheets"
                  >
                    <span>📊</span>
                    <span>تصدير لـ Google Sheets</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: EXTERNAL LAB & SUPPLIER ORDERS (الطلبيات الخارجية للموردين) */}
      {activeTab === 'external_orders' && (
        <div className="space-y-4">
          {/* External Orders Status Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-bold scrollbar-none pb-1">
            {[
              { id: 'all', label: 'كافة الطلبيات', count: labOrders.length },
              { id: 'overdue', label: '⚠️ متأخرة عن الموعد', count: overdueCount, alert: true },
              { id: 'due_today', label: '⏰ تسليم اليوم', count: dueTodayCount, warning: true },
              { id: 'in_lab', label: '⚙️ قيد التصنيع بالمعمل', count: labOrders.filter((o) => o.status === 'قيد التصنيع والقص بالمعمل' || o.status === 'مرسلة للمعمل الخارجي').length },
              { id: 'ready', label: '📦 جاهزة للتسليم', count: labOrders.filter((o) => o.status === 'جاهزة للتسليم للعميل' || o.status === 'وصلت من المعمل وفحص الجودة').length },
              { id: 'delivered', label: '✅ تم التسليم للعميل', count: labOrders.filter((o) => o.status === 'تم التسليم للعميل').length }
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setLabStatusFilter(st.id)}
                className={`min-h-[40px] py-1.5 px-3 rounded-xl transition cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  labStatusFilter === st.id
                    ? st.alert ? 'bg-rose-600 text-white shadow-md' : 'bg-sky-600 text-white shadow-md'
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

          {/* Orders Cards Grid */}
          {filteredLabOrders.length === 0 ? (
            <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-12 text-center text-slate-400 space-y-3">
              <span className="text-4xl block">🔬</span>
              <h4 className="text-sm font-bold text-white">لا توجد طلبيات مطابقة للفلتر المحدد</h4>
              <p className="text-xs text-slate-500">
                سجل طلبيات تصنيع العدسات الخاصة أو مواصفات الأجهزة السمعية الخارجية لتتبع الموردين وتفادي أي تأخير.
              </p>
              {onOpenNewLabOrder && (
                <button
                  type="button"
                  onClick={onOpenNewLabOrder}
                  className="mt-2 min-h-[44px] py-2 px-5 rounded-2xl bg-sky-600 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>إصدار طلبية معمل جديدة الآن</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
              {filteredLabOrders.map((order) => {
                const deliveryStatus = getOrderDeliveryStatus(order);
                return (
                  <div
                    key={order.id}
                    className={`bg-slate-900/90 border rounded-2xl p-4 sm:p-5 transition shadow-md flex flex-col justify-between space-y-3 text-right ${
                      deliveryStatus.status === 'overdue'
                        ? 'border-rose-500/50 bg-rose-950/10'
                        : deliveryStatus.status === 'due_today'
                        ? 'border-amber-500/50 bg-amber-950/10'
                        : 'border-slate-800/80 hover:border-sky-500/30'
                    }`}
                  >
                    <div>
                      {/* Top Bar: Order Number & Delivery Badge */}
                      <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-slate-800/80">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-sky-400 text-xs sm:text-sm">
                            {order.orderNumber}
                          </span>
                          {order.isUrgent && (
                            <span className="text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2 py-0.5 rounded-full font-bold animate-pulse">
                              🔥 مستعجل VIP
                            </span>
                          )}
                        </div>
                        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-xl border flex items-center gap-1 ${deliveryStatus.color}`}>
                          {deliveryStatus.label}
                        </span>
                      </div>

                      {/* Supplier/Lab and Patient Header */}
                      <div className="space-y-1 mb-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-slate-400">المعمل / المورد:</span>
                          <span className="text-xs font-bold text-amber-300 font-sans">
                            {order.labName}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-slate-400">العميل / المريض:</span>
                          <span className="text-xs font-bold text-white font-sans flex items-center gap-1">
                            <span>{order.patientName}</span>
                            <span className="text-slate-500 text-[11px] font-mono">({order.patientPhone})</span>
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-slate-400">الصنف والمواصفات:</span>
                          <span className="text-xs text-sky-300 font-semibold truncate max-w-[240px]">
                            {order.lensType}
                          </span>
                        </div>
                      </div>

                      {/* Rx Refraction Measurements Table (تفاصيل المقاسات الخاصة) */}
                      {order.refractionDetails && (
                        <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 mb-2.5 text-[11px] space-y-1.5">
                          <span className="text-[10px] font-bold text-slate-400 block border-b border-slate-800/80 pb-1">
                            📐 تفاصيل مقاسات العدسات الخاصة (Rx Refraction):
                          </span>
                          <div className="grid grid-cols-2 gap-2 text-center font-mono">
                            <div className="bg-slate-900/80 p-1.5 rounded-lg border border-slate-800">
                              <span className="text-[10px] text-sky-400 font-bold block mb-0.5">العين اليمنى (OD)</span>
                              <span className="text-white text-xs block">
                                SPH: {order.refractionDetails.rightEyeSphere} | CYL: {order.refractionDetails.rightEyeCylinder}
                              </span>
                              <span className="text-slate-400 text-[10px] block">
                                AXIS: {order.refractionDetails.rightEyeAxis}
                              </span>
                            </div>

                            <div className="bg-slate-900/80 p-1.5 rounded-lg border border-slate-800">
                              <span className="text-[10px] text-teal-400 font-bold block mb-0.5">العين اليسرى (OS)</span>
                              <span className="text-white text-xs block">
                                SPH: {order.refractionDetails.leftEyeSphere} | CYL: {order.refractionDetails.leftEyeCylinder}
                              </span>
                              <span className="text-slate-400 text-[10px] block">
                                AXIS: {order.refractionDetails.leftEyeAxis}
                              </span>
                            </div>
                          </div>
                          {(order.refractionDetails.pd || order.refractionDetails.addition) && (
                            <div className="flex items-center justify-between pt-1 text-slate-400 text-[10px]">
                              <span>مسافة البؤبؤ (PD): <strong className="text-white font-mono">{order.refractionDetails.pd}</strong></span>
                              {order.refractionDetails.addition && (
                                <span>إضافة القراءة (ADD): <strong className="text-amber-400 font-mono">{order.refractionDetails.addition}</strong></span>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Financial Summary Card (المبلغ الإجمالي، الواصل، المتبقي) */}
                      <div className="grid grid-cols-3 gap-2 p-2.5 bg-slate-950/80 rounded-xl border border-slate-800 text-center font-mono text-xs">
                        <div>
                          <span className="text-[10px] text-slate-400 block font-sans">المبلغ الإجمالي</span>
                          <span className="font-black text-white">{order.priceYER.toLocaleString()}</span>
                          <span className="text-[9px] text-slate-500 font-sans block">ر.ي</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-emerald-400 font-bold block font-sans">المبلغ الواصل</span>
                          <span className="font-black text-emerald-300">{order.paidYER.toLocaleString()}</span>
                          <span className="text-[9px] text-emerald-500/80 font-sans block">ر.ي</span>
                        </div>
                        <div>
                          <span className={`text-[10px] font-bold block font-sans ${order.remainingYER > 0 ? 'text-amber-400' : 'text-slate-400'}`}>
                            المبلغ المتبقي
                          </span>
                          <span className={`font-black ${order.remainingYER > 0 ? 'text-amber-300' : 'text-slate-400'}`}>
                            {order.remainingYER.toLocaleString()}
                          </span>
                          <span className="text-[9px] text-slate-500 font-sans block">ر.ي</span>
                        </div>
                      </div>

                      {/* Expected Delivery Date & Notes */}
                      <div className="flex items-center justify-between text-xs pt-2">
                        <span className="text-slate-400 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-500" />
                          <span>موعد التسليم: <strong className="text-white font-mono">{order.expectedDeliveryDate}</strong></span>
                        </span>
                        <span className="text-slate-400 text-[11px]">
                          الفرع: {order.branchName}
                        </span>
                      </div>
                      {order.notes && (
                        <p className="text-[11px] text-slate-400 pt-1 border-t border-slate-800/60 mt-1">
                          {order.notes}
                        </p>
                      )}
                    </div>

                    {/* Action Buttons: Status Change, WhatsApp Notification, Print */}
                    <div className="space-y-2 pt-2 border-t border-slate-800/80">
                      {/* One-touch Status Progression */}
                      <div className="flex items-center justify-between gap-1 text-[11px]">
                        <span className="text-slate-400 whitespace-nowrap">الحالة:</span>
                        <select
                          value={order.status}
                          onChange={(e) => {
                            if (onUpdateLabOrderStatus) {
                              onUpdateLabOrderStatus(order.id, e.target.value as LabOrderStatus);
                            }
                          }}
                          className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-white font-bold cursor-pointer focus:border-sky-500 text-xs"
                        >
                          <option value="مرسلة للمعمل الخارجي">📤 مرسلة للمعمل الخارجي</option>
                          <option value="قيد التصنيع والقص بالمعمل">⚙️ قيد التصنيع والقص بالمعمل</option>
                          <option value="وصلت من المعمل وفحص الجودة">🔍 وصلت من المعمل وفحص الجودة</option>
                          <option value="جاهزة للتسليم للعميل">📦 جاهزة للتسليم للعميل</option>
                          <option value="تم التسليم للعميل">✅ تم التسليم للعميل</option>
                          <option value="ملغاة">❌ ملغاة</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* WhatsApp Notify Button */}
                        <button
                          type="button"
                          onClick={() => handleSendLabOrderWhatsApp(order)}
                          className="flex-1 min-h-[40px] px-3 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 rounded-xl font-bold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                          title="إرسال إشعار متابعة جاهزية الطلبية عبر واتساب لتجنب التأخير"
                        >
                          <span>💬</span>
                          <span>إشعار العميل عبر واتساب</span>
                        </button>

                        {/* Print Job Order Button */}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedLabOrderForPrint(order);
                            setTimeout(() => window.print(), 100);
                          }}
                          className="min-h-[40px] px-3 bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700 rounded-xl font-bold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                          title="طباعة أمر تشغيل المعمل وتفاصيل المقاسات"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>أمر الشغل</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: ADD SUPPLIER */}
      <Modal
        isOpen={showAddSupplierModal}
        onClose={() => setShowAddSupplierModal(false)}
        title="إضافة مورد / معمل جديد"
        subtitle="تسجيل بيانات مورد العدسات أو الإطارات أو السماعات"
        icon={<Truck className="w-4 h-4 text-sky-400" />}
        maxWidth="md"
      >
        <form onSubmit={handleCreateSupplier} className="space-y-3.5 text-right text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">اسم المسؤول / المندوب:</label>
            <input
              type="text"
              required
              value={supName}
              onChange={(e) => setSupName(e.target.value)}
              placeholder="مثال: فؤاد الشامي"
              className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">اسم المؤسسة أو الشركة أو المعمل:</label>
            <input
              type="text"
              required
              value={supCompany}
              onChange={(e) => setSupCompany(e.target.value)}
              placeholder="مثال: معمل صنعاء الرقمي لقص وتصليب العدسات"
              className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">صنف البضاعة / التوريد:</label>
              <select
                value={supCategory}
                onChange={(e) => setSupCategory(e.target.value as any)}
                className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white cursor-pointer text-sm"
              >
                <option value="عدسات طبية ورقمية">عدسات طبية ورقمية</option>
                <option value="إطارات ونظارات شمسية">إطارات ونظارات شمسية</option>
                <option value="سماعات رقمية وملحقات">سماعات رقمية وملحقات</option>
                <option value="أجهزة فحص ومعدات ورشة">أجهزة فحص ومعدات ورشة</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">رقم الهاتف:</label>
              <input
                type="tel"
                value={supPhone}
                onChange={(e) => setSupPhone(e.target.value)}
                placeholder="770000000"
                className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-sky-500 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">المدينة / المقر:</label>
              <input
                type="text"
                value={supCity}
                onChange={(e) => setSupCity(e.target.value)}
                placeholder="صنعاء - التحرير"
                className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">الرصيد الافتتاحي المستحق (ر.ي):</label>
              <NumericInput
                min={0}
                value={supBalance}
                onValueChange={setSupBalance}
                placeholder="0"
                className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-sky-500 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">ملاحظات وشروط الدفع:</label>
            <textarea
              rows={2}
              value={supNotes}
              onChange={(e) => setSupNotes(e.target.value)}
              placeholder="شروط السداد، مدة التسليم، كفالة البضاعة..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-sm"
            />
          </div>

          <div className="flex gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setShowAddSupplierModal(false)}
              className="min-h-[46px] py-2.5 px-5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-2xl transition cursor-pointer text-xs"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[46px] py-2.5 bg-gradient-to-r from-sky-600 to-teal-500 text-white font-bold rounded-2xl shadow-lg transition hover:from-sky-500 cursor-pointer text-xs sm:text-sm active:scale-98"
            >
              حفظ المورد
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: NEW SUPPLY INVOICE (تسجيل فاتورة توريد / مشتريات) */}
      <Modal
        isOpen={showSupplyInvoiceModal}
        onClose={() => setShowSupplyInvoiceModal(false)}
        title="تسجيل فاتورة توريد / مشتريات بضاعة"
        subtitle="توثيق شحنة عدسات أو إطارات أو سماعات طبية وتحديث الذمة المالية"
        icon={<PackageCheck className="w-4 h-4 text-emerald-400" />}
        maxWidth="lg"
      >
        <form onSubmit={handleCreateSupplyInvoice} className="space-y-4 text-right text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">المورد / المعمل المصدر *</label>
              <select
                value={invSupplierId}
                onChange={(e) => setInvSupplierId(e.target.value)}
                className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-sm"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.company}) - رصيد: {s.balanceDueYER.toLocaleString()} ر.ي
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">تاريخ فاتورة التوريد *</label>
              <input
                type="date"
                required
                value={invDate}
                onChange={(e) => setInvDate(e.target.value)}
                className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-sm font-mono focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">تصنيف المشتريات *</label>
              <select
                value={invCategory}
                onChange={(e) => setInvCategory(e.target.value as SupplierItem['category'])}
                className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-sm"
              >
                <option value="عدسات طبية ورقمية">عدسات طبية ورقمية</option>
                <option value="إطارات ونظارات شمسية">إطارات ونظارات شمسية</option>
                <option value="سماعات رقمية وملحقات">سماعات رقمية وملحقات</option>
                <option value="أجهزة فحص ومعدات ورشة">أجهزة فحص ومعدات ورشة</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">تفاصيل ومحتويات الشحنة / الفاتورة *</label>
            <textarea
              rows={3}
              required
              value={invItemsDesc}
              onChange={(e) => setInvItemsDesc(e.target.value)}
              placeholder="مثال: شحنة 50 زوج عدسات ألمانية Blue-Cut + 20 إطار تيتانيوم مرن كوري..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white text-sm"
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
              <label className="block text-slate-300 font-semibold mb-1">اسم الصندوق أو الحساب:</label>
              <input
                type="text"
                value={invChannelName}
                onChange={(e) => setInvChannelName(e.target.value)}
                placeholder="صندوق كاشير المبيعات الرئيسي"
                className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-sm"
              />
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

      {/* MODAL 3: RECORD SUPPLIER PAYMENT */}
      {selectedSupplier && (
        <Modal
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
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
          style={{ touchAction: 'pan-y' }}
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
              className="flex-1 overflow-y-auto touch-pan-y overscroll-contain p-4 sm:p-6 space-y-4"
              style={{ touchAction: 'pan-y pinch-zoom', WebkitOverflowScrolling: 'touch' }}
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
            onDeleteSupplier(supplierToDelete.id);
            onShowToast(`تم حذف المورد ${supplierToDelete.name}`, 'info');
            setSupplierToDelete(null);
          }
        }}
        onClose={() => setSupplierToDelete(null)}
      />
    </div>
  );
};
