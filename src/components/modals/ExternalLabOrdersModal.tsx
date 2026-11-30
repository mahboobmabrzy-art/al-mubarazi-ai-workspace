import React, { useState, useMemo } from 'react';
import { NumericInput } from '../ui/NumericInput';
import { PhoneContactInput, SavedContactOption } from '../ui/PhoneContactInput';
import { DocumentCaptureField } from '../ui/DocumentCaptureField';
import { SupplierOrderChatModal } from './SupplierOrderChatModal';
import {
  ExternalLabOrder,
  LabOrderStatus,
  PatientExamRecord,
  CustomerItem,
  CustomerGroupItem,
  CenterInfo,
  BranchItem,
  UserRole,
  SupplierItem,
  CurrencyConfig
} from '../../types';

interface ExternalLabOrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: ExternalLabOrder[];
  onSaveOrder: (order: ExternalLabOrder) => void;
  onUpdateStatus: (orderId: string, newStatus: LabOrderStatus) => void;
  exams: PatientExamRecord[];
  customers: CustomerItem[];
  customerGroups?: CustomerGroupItem[];
  currencies?: CurrencyConfig[];
  centerInfo: CenterInfo;
  activeBranchName: string;
  branches?: BranchItem[];
  activeBranchId?: string;
  currentUserRole?: UserRole;
  currentUserName?: string;
  suppliers?: SupplierItem[];
}

const DEPARTMENT_OPTIONS = [
  'إدارة البصريات',
  'إدارة السمعيات',
  'الإدارة العامة والمشتريات',
  'إدارة الورشة والتجهيز'
];

const EXTERNAL_ITEM_PRESETS = [
  'عدسات طبية مضغوطة 1.67 Blue-Cut (تصنيع خاص)',
  'عدسات بروجرسيف Progressive متدرجة',
  'عدسات فوتوكروميك أوتوماتيك رمادي / بني',
  'عدسات طبية عالية الرقة 1.74 فائقة الوضوح',
  'قالب سماعة أذن مخصص ITE / CIC حسب الطبعة',
  'تجهيز وتركيب سماعة أذن رقمية مبرمجة',
  'إطار طبي أو شمسي خاص حسب الطلب'
];

export const ExternalLabOrdersModal: React.FC<ExternalLabOrdersModalProps> = ({
  isOpen,
  onClose,
  orders,
  onSaveOrder,
  onUpdateStatus,
  customers,
  customerGroups = [],
  currencies = [],
  centerInfo,
  activeBranchName,
  branches = [],
  activeBranchId = 'all',
  currentUserRole = 'admin',
  currentUserName,
  suppliers = []
}) => {
  const [activeTab, setActiveTab] = useState<'list' | 'new'>('list');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrderForPrint, setSelectedOrderForPrint] = useState<ExternalLabOrder | null>(null);
  const [activeChatOrderId, setActiveChatOrderId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [draftLabStatusMap, setDraftLabStatusMap] = useState<Record<string, LabOrderStatus>>({});
  const [statusSavedToast, setStatusSavedToast] = useState<string | null>(null);

  const sarRateToYER = useMemo(() => {
    const sar = currencies.find((c) => c.code === 'SAR');
    return sar?.rateToYER && sar.rateToYER > 0 ? sar.rateToYER : 140;
  }, [currencies]);

  const getOrderPriceSAR = (order: ExternalLabOrder): number => {
    if (typeof order.priceSAR === 'number' && order.priceSAR > 0) return order.priceSAR;
    if (order.priceYER > 0) return Math.round((order.priceYER / sarRateToYER) * 10) / 10;
    return 0;
  };

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  const getOrderAgeInfo = (order: ExternalLabOrder) => {
    const reqDate = order.orderDate || todayStr;
    const reqTime = new Date(reqDate).getTime();
    const todayTime = new Date(todayStr).getTime();
    const diffDays = Number.isFinite(reqTime)
      ? Math.max(0, Math.floor((todayTime - reqTime) / (1000 * 60 * 60 * 24)))
      : 0;

    if (order.status === 'تم التسليم للعميل') {
      return {
        isLate: false,
        badge: '✅ مكتملة',
        elapsedText: diffDays === 0 ? 'طُلبت اليوم' : `طُلبت منذ ${diffDays} يوم`,
        badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300'
      };
    }

    if (diffDays >= 4 || (order.expectedDeliveryDate && order.expectedDeliveryDate < todayStr)) {
      return {
        isLate: true,
        badge: `⚠️ متأخرة (منذ ${diffDays} أيام)`,
        elapsedText: `طُلبت بتاريخ ${reqDate}`,
        badgeColor: 'bg-rose-100 text-rose-800 border-rose-300'
      };
    }

    if (diffDays === 0) {
      return {
        isLate: false,
        badge: '🆕 طُلبت اليوم',
        elapsedText: reqDate,
        badgeColor: 'bg-sky-100 text-sky-800 border-sky-300'
      };
    }

    return {
      isLate: false,
      badge: `⏳ منذ ${diffDays} ${diffDays === 1 ? 'يوم' : 'أيام'}`,
      elapsedText: reqDate,
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-300'
    };
  };

  const activeBranchObj = useMemo(
    () => (activeBranchId && activeBranchId !== 'all' ? branches.find((b) => b.id === activeBranchId) : undefined),
    [branches, activeBranchId]
  );
  const resolvedBranchName = activeBranchObj?.name || activeBranchName || centerInfo.shortName;

  const branchScopedOrders = useMemo(() => {
    if (currentUserRole === 'admin' && (!activeBranchId || activeBranchId === 'all')) {
      return orders;
    }
    if (!activeBranchId || activeBranchId === 'all') {
      return currentUserRole === 'admin' ? orders : [];
    }
    return orders.filter(
      (o) => o.branchId === activeBranchId || (resolvedBranchName ? o.branchName === resolvedBranchName : false)
    );
  }, [orders, currentUserRole, activeBranchId, resolvedBranchName]);

  const savedCustomerContacts = useMemo<SavedContactOption[]>(
    () =>
      customers
        .filter((c) => c.phone)
        .map((c) => ({
          id: c.id,
          name: c.name,
          phone: c.phone,
          label: c.groupName ? `${c.groupName} • ${c.branchName}` : c.branchName
        })),
    [customers]
  );

  // Streamlined New Order Form State
  const defaultBranchId =
    activeBranchId && activeBranchId !== 'all' ? activeBranchId : (branches[0]?.id || 'br-mabarzi-main');
  const [selectedBranchForOrder, setSelectedBranchForOrder] = useState<string>(defaultBranchId);
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [requestedFor, setRequestedFor] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const [departmentApproval, setDepartmentApproval] = useState<string>(DEPARTMENT_OPTIONS[0]);
  const [isApprovedImmediate, setIsApprovedImmediate] = useState<boolean>(currentUserRole === 'admin');
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(suppliers[0]?.id || '');
  const [customSupplierName, setCustomSupplierName] = useState<string>('');
  const [lensType, setLensType] = useState<string>(EXTERNAL_ITEM_PRESETS[0]);
  const [customLensType, setCustomLensType] = useState<string>('');
  const [priceSAR, setPriceSAR] = useState<number>(250);
  const [orderDate, setOrderDate] = useState<string>(todayStr);
  const [isUrgent, setIsUrgent] = useState<boolean>(false);
  const [notes, setNotes] = useState<string>('');
  const [invoiceAttachmentUrl, setInvoiceAttachmentUrl] = useState<string | null>(null);
  // Lens Prescription Table (OD / OS / IPD)
  const [odSph, setOdSph] = useState<string>('0.00');
  const [odCyl, setOdCyl] = useState<string>('0.00');
  const [odAxis, setOdAxis] = useState<string>('90');
  const [odAdd, setOdAdd] = useState<string>('');
  const [osSph, setOsSph] = useState<string>('0.00');
  const [osCyl, setOsCyl] = useState<string>('0.00');
  const [osAxis, setOsAxis] = useState<string>('90');
  const [osAdd, setOsAdd] = useState<string>('');
  const [ipd, setIpd] = useState<string>('63');

  const availableGroupsForBranch = useMemo(() => {
    return customerGroups.filter(
      (g) => !selectedBranchForOrder || g.branchId === 'all' || !g.branchId || g.branchId === selectedBranchForOrder
    );
  }, [customerGroups, selectedBranchForOrder]);

  const overdueCount = useMemo(
    () => branchScopedOrders.filter((o) => getOrderAgeInfo(o).isLate).length,
    [branchScopedOrders, todayStr]
  );

  const pendingApprovalCount = useMemo(
    () => branchScopedOrders.filter((o) => o.isApproved === false && o.status !== 'تم التسليم للعميل').length,
    [branchScopedOrders]
  );

  const totalSARSum = useMemo(
    () => branchScopedOrders.reduce((acc, o) => acc + getOrderPriceSAR(o), 0),
    [branchScopedOrders, sarRateToYER]
  );

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return branchScopedOrders.filter((o) => {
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
      if (statusFilter === 'all') return true;
      if (statusFilter === 'overdue') return getOrderAgeInfo(o).isLate;
      if (statusFilter === 'pending_approval') return o.isApproved === false;
      return o.status === statusFilter;
    });
  }, [branchScopedOrders, searchQuery, statusFilter, todayStr]);

  const resolveSupplierInfo = (order: ExternalLabOrder) => {
    const matched =
      (order.supplierId ? suppliers.find((s) => s.id === order.supplierId) : undefined) ||
      suppliers.find(
        (s) => s.name === order.labName || s.company === order.labName || order.labName.includes(s.name)
      );
    return {
      name: order.labName || matched?.name || 'مورد خارجي',
      phone: order.supplierPhone || matched?.phone || ''
    };
  };

  const activeChatOrder = useMemo(
    () => (activeChatOrderId ? orders.find((o) => o.id === activeChatOrderId) || null : null),
    [orders, activeChatOrderId]
  );

  const commitDraftStatuses = () => {
    const entries = Object.entries(draftLabStatusMap);
    if (entries.length === 0) return;
    entries.forEach(([orderId, nextStatus]) => {
      onUpdateStatus(orderId, nextStatus);
    });
    setDraftLabStatusMap({});
  };

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim()) {
      setFormError('⚠️ يرجى كتابة اسم العميل قبل حفظ الطلبية');
      return;
    }
    const chosenSup = suppliers.find((s) => s.id === selectedSupplierId);
    const resolvedLabName = customSupplierName.trim() || chosenSup?.name || 'مورد خارجي معتمد';
    const resolvedSupPhone = chosenSup?.phone || '';

    const branchObj = branches.find((b) => b.id === selectedBranchForOrder) || activeBranchObj || branches[0];
    const groupObj = customerGroups.find((g) => g.id === selectedGroupId);

    const safeSAR = Math.max(0, Number(priceSAR) || 0);
    const equivYER = Math.round(safeSAR * sarRateToYER);
    const orderNum = `EXT-${new Date().getFullYear()}-${String(orders.length + 101).padStart(3, '0')}`;
    const baseDate = orderDate || todayStr;
    const expDateObj = new Date(baseDate);
    expDateObj.setDate(expDateObj.getDate() + 3);
    const expectedDateStr = Number.isFinite(expDateObj.getTime())
      ? expDateObj.toISOString().split('T')[0]
      : todayStr;

    const nowIso = new Date().toISOString();
    const resolvedApproved = currentUserRole === 'admin' ? isApprovedImmediate : false;
    const newOrder: ExternalLabOrder = {
      id: `lab-ord-${Date.now()}`,
      orderNumber: orderNum,
      patientName: patientName.trim(),
      patientPhone: patientPhone.trim(),
      requestedFor: requestedFor.trim() || patientName.trim(),
      customerGroupId: groupObj?.id,
      customerGroupName: groupObj?.name,
      orderDate: baseDate,
      expectedDeliveryDate: expectedDateStr,
      labName: resolvedLabName,
      supplierId: chosenSup?.id,
      supplierPhone: resolvedSupPhone,
      departmentApproval,
      approvedBy: resolvedApproved ? `معتمد — ${departmentApproval}` : 'بانتظار اعتماد الإدارة',
      isApproved: resolvedApproved,
      lensType: customLensType.trim() || lensType,
      refractionDetails: {
        rightEyeSphere: odSph.trim() || '0.00',
        rightEyeCylinder: odCyl.trim() || '0.00',
        rightEyeAxis: odAxis.trim() || '90',
        rightEyeAdd: odAdd.trim() || '',
        leftEyeSphere: osSph.trim() || '0.00',
        leftEyeCylinder: osCyl.trim() || '0.00',
        leftEyeAxis: osAxis.trim() || '90',
        leftEyeAdd: osAdd.trim() || '',
        pd: ipd.trim() || '63'
      },
      invoiceAttachmentUrl: invoiceAttachmentUrl || undefined,
      supplierChatMessages: [
        {
          id: `chat-init-${Date.now()}`,
          senderName: currentUserName || (currentUserRole === 'admin' ? 'الإدارة المختصة' : `موظف ${branchObj?.name || resolvedBranchName}`),
          senderRole: currentUserRole === 'admin' ? 'admin' : 'branch',
          text:
            currentUserRole === 'admin'
              ? `تم إنشاء الطلبية وإعداد القياسات (${odSph}/${osSph} • IPD: ${ipd || '63'}) لإرسالها إلى ${resolvedLabName}.`
              : `تم رفع طلبية فرع (${branchObj?.name || resolvedBranchName}) مع القياسات${invoiceAttachmentUrl ? ' وصورة الفاتورة' : ''} بانتظار اعتماد الإدارة المختصة.`,
          attachmentImageUrl: invoiceAttachmentUrl || undefined,
          createdAt: nowIso
        }
      ],
      priceSAR: safeSAR,
      costSAR: safeSAR,
      costYER: equivYER,
      priceYER: equivYER,
      paidYER: 0,
      remainingYER: equivYER,
      status: 'مرسلة للمعمل الخارجي',
      isUrgent,
      branchId: branchObj?.id || defaultBranchId,
      branchName: branchObj?.name || resolvedBranchName,
      notes: notes.trim(),
      createdAt: new Date().toLocaleString('ar-YE')
    };

    setFormError(null);
    onSaveOrder(newOrder);
    // Reset & smoothly transition right to the streamlined list table!
    setPatientName('');
    setPatientPhone('');
    setRequestedFor('');
    setCustomLensType('');
    setCustomSupplierName('');
    setNotes('');
    setInvoiceAttachmentUrl(null);
    setOdSph('0.00');
    setOdCyl('0.00');
    setOdAxis('90');
    setOdAdd('');
    setOsSph('0.00');
    setOsCyl('0.00');
    setOsAxis('90');
    setOsAdd('');
    setIpd('63');
    setIsUrgent(false);
    setActiveTab('list');
    setStatusSavedToast(
      resolvedApproved
        ? `✅ تم حفظ الطلبية (${orderNum}) بالسعر ${safeSAR.toLocaleString()} ر.س`
        : `📤 تم رفع الطلبية (${orderNum}) للإدارة المختصة للاعتماد`
    );
  };

  const handleToggleApproval = (order: ExternalLabOrder) => {
    if (currentUserRole !== 'admin') return;
    const nextApproved = !(order.isApproved !== false);
    onSaveOrder({
      ...order,
      isApproved: nextApproved,
      approvedBy: nextApproved
        ? `معتمد — ${order.departmentApproval || 'الإدارة المختصة'}`
        : 'بانتظار اعتماد الإدارة'
    });
    setStatusSavedToast(
      nextApproved
        ? `✅ تم اعتماد الطلبية (${order.orderNumber}) من ${order.departmentApproval || 'الإدارة'}`
        : `⏳ تم تعليق اعتماد الطلبية (${order.orderNumber}) للمراجعة`
    );
  };

  const handleCloseSmooth = () => {
    commitDraftStatuses();
    setFormError(null);
    onClose();
  };

  const handleTabSwitchSmooth = (nextTab: 'list' | 'new') => {
    if (nextTab === activeTab) return;
    commitDraftStatuses();
    setFormError(null);
    setActiveTab(nextTab);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      style={{ touchAction: 'auto' }}
    >
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[94vh] flex flex-col overflow-hidden border border-slate-200">
        {/* Pinned Header */}
        <div className="shrink-0 sticky top-0 z-30 bg-gradient-to-r from-teal-700 via-teal-800 to-cyan-900 text-white p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2 shadow-md">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/10 flex items-center justify-center text-lg sm:text-xl border border-white/20 shrink-0">
              🔬
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-lg font-bold tracking-tight truncate">
                  الطلبيات الخارجية حسب الفرع (ر.س)
                </h2>
                <span className="bg-teal-500/30 text-teal-100 text-xs px-2.5 py-0.5 rounded-full border border-teal-300/30 font-medium hidden sm:inline">
                  {activeBranchId && activeBranchId !== 'all' ? `فرع: ${resolvedBranchName}` : 'كافة الفروع'}
                </span>
              </div>
              <p className="text-[11px] text-teal-100/90 truncate">
                اعتماد الإدارة المختصة • ربط المورد الخارجي ومراسلته • التسعير بالريال السعودي (ر.س)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => handleTabSwitchSmooth(activeTab === 'list' ? 'new' : 'list')}
              className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1 transition shadow-sm cursor-pointer whitespace-nowrap ${
                activeTab === 'new'
                  ? 'bg-white text-teal-900 hover:bg-teal-50'
                  : 'bg-emerald-500 text-white hover:bg-emerald-600'
              }`}
            >
              {activeTab === 'new' ? '📋 جدول الطلبيات' : '➕ طلبية جديدة'}
            </button>
            <button
              type="button"
              onClick={handleCloseSmooth}
              className="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs sm:text-sm font-bold flex items-center gap-1 transition shadow-sm cursor-pointer whitespace-nowrap"
            >
              ← رجوع
            </button>
            <button
              type="button"
              onClick={handleCloseSmooth}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer font-bold text-base shrink-0"
              title="إغلاق (×)"
            >
              ×
            </button>
          </div>
        </div>

        {statusSavedToast && (
          <div className="shrink-0 bg-emerald-50 border-b border-emerald-300 px-4 py-2 text-xs font-bold text-emerald-800 flex items-center justify-between">
            <span>{statusSavedToast}</span>
            <button
              type="button"
              onClick={() => setStatusSavedToast(null)}
              className="text-emerald-700 hover:text-emerald-900 font-bold px-2 cursor-pointer"
            >
              ×
            </button>
          </div>
        )}

        {/* Modal Body */}
        <div
          className="flex-1 overflow-auto p-3.5 sm:p-5 bg-slate-50"
          style={{ touchAction: 'auto', WebkitOverflowScrolling: 'touch' }}
        >
          {activeTab === 'new' ? (
            /* STREAMLINED NEW EXTERNAL ORDER FORM */
            <form onSubmit={handleCreateOrder} className="max-w-3xl mx-auto space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs font-bold flex items-center justify-between gap-2">
                  <span>{formError}</span>
                  <button
                    type="button"
                    onClick={() => setFormError(null)}
                    className="px-2 py-0.5 rounded-lg bg-rose-100 text-rose-800 cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              )}

              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      1. اسم العميل / المريض *
                    </label>
                    <input
                      type="text"
                      required
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      placeholder="مثال: يحيى صالح الحيمي"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      2. رقم جوال العميل (مع جهات الاتصال والمحفوظة)
                    </label>
                    <PhoneContactInput
                      theme="light"
                      value={patientPhone}
                      onChange={setPatientPhone}
                      savedContacts={savedCustomerContacts}
                      onSelectContact={(contact) => {
                        if (contact.name && !patientName.trim()) {
                          setPatientName(contact.name);
                        }
                      }}
                      placeholder="77XXXXXXX"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      3. لمن طُلبت الطلبية (العميل المستفيد / الجهة)
                    </label>
                    <input
                      type="text"
                      value={requestedFor}
                      onChange={(e) => setRequestedFor(e.target.value)}
                      placeholder="يُستخدم اسم العميل تلقائياً إذا تُرك فارغاً"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      4. الفرع المرسل *
                    </label>
                    <select
                      value={selectedBranchForOrder}
                      onChange={(e) => setSelectedBranchForOrder(e.target.value)}
                      disabled={currentUserRole !== 'admin' && activeBranchId !== 'all'}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-slate-800 outline-none"
                    >
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          🏢 {b.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      5. مجموعة العميل (اختياري)
                    </label>
                    <select
                      value={selectedGroupId}
                      onChange={(e) => setSelectedGroupId(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-800 outline-none"
                    >
                      <option value="">-- بدون مجموعة محددة --</option>
                      {availableGroupsForBranch.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      6. اعتماد / طلب الإدارة المختصة *
                    </label>
                    <select
                      value={departmentApproval}
                      onChange={(e) => setDepartmentApproval(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-slate-800 outline-none"
                    >
                      {DEPARTMENT_OPTIONS.map((dep) => (
                        <option key={dep} value={dep}>
                          🛡️ {dep}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      حالة الاعتماد الإداري
                    </label>
                    {currentUserRole === 'admin' ? (
                      <button
                        type="button"
                        onClick={() => setIsApprovedImmediate((prev) => !prev)}
                        className={`w-full px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center justify-center gap-2 ${
                          isApprovedImmediate
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                            : 'bg-amber-50 border-amber-400 text-amber-800'
                        }`}
                      >
                        <span>{isApprovedImmediate ? '✅ معتمدة وجاهزة للإرسال للمورد' : '⏳ بانتظار اعتماد الإدارة'}</span>
                      </button>
                    ) : (
                      <div className="w-full px-3 py-2 rounded-xl text-xs font-bold border bg-amber-50 border-amber-300 text-amber-800 text-center">
                        📤 تُرفع تلقائياً إلى الإدارة المختصة للاعتماد
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      7. المورد الخارجي المرتبط *
                    </label>
                    <select
                      value={selectedSupplierId}
                      onChange={(e) => {
                        setSelectedSupplierId(e.target.value);
                        setCustomSupplierName('');
                      }}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-slate-800 outline-none"
                    >
                      {suppliers.map((sup) => (
                        <option key={sup.id} value={sup.id}>
                          🏭 {sup.name}
                        </option>
                      ))}
                      <option value="">✏️ مورد آخر (اكتبه يدوياً)</option>
                    </select>
                    {!selectedSupplierId && (
                      <input
                        type="text"
                        value={customSupplierName}
                        onChange={(e) => setCustomSupplierName(e.target.value)}
                        placeholder="اكتب اسم المورد أو المعمل الخارجي..."
                        className="mt-2 w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      8. متى طُلبت الطلبية (تاريخ الطلب) *
                    </label>
                    <input
                      type="date"
                      required
                      value={orderDate}
                      onChange={(e) => setOrderDate(e.target.value)}
                      className="w-full bg-slate-50 border border-teal-300 rounded-xl px-3 py-2 text-sm font-bold text-teal-800 outline-none"
                    />
                  </div>

                  {/* Lens Prescription Table (OD / OS + IPD) */}
                  <div className="md:col-span-2 bg-teal-50/70 border border-teal-200 rounded-2xl p-3 space-y-2.5">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="text-xs font-black text-teal-900">
                        👁️ 9. جدول قياسات العدسات (OD / OS / IPD)
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold text-teal-800">IPD (البعد البؤري):</span>
                        <input
                          type="text"
                          value={ipd}
                          onChange={(e) => setIpd(e.target.value)}
                          placeholder="63"
                          className="w-20 bg-white border border-teal-300 rounded-lg px-2 py-1 text-center font-mono text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-teal-500"
                        />
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-center text-xs border-collapse bg-white rounded-xl overflow-hidden border border-teal-200">
                        <thead>
                          <tr className="bg-teal-700 text-white font-bold">
                            <th className="py-2 px-2">العين</th>
                            <th className="py-2 px-2">الضعف (SPH)</th>
                            <th className="py-2 px-2">الانحراف (CYL)</th>
                            <th className="py-2 px-2">المحور (AXIS)</th>
                            <th className="py-2 px-2">الإضافة (ADD)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-teal-100">
                          <tr>
                            <td className="py-2 px-2 font-black text-teal-900 bg-teal-50/60 whitespace-nowrap">
                              اليمين (OD)
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={odSph}
                                onChange={(e) => setOdSph(e.target.value)}
                                placeholder="-1.50"
                                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-center font-mono text-xs font-bold text-slate-900"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={odCyl}
                                onChange={(e) => setOdCyl(e.target.value)}
                                placeholder="-0.50"
                                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-center font-mono text-xs font-bold text-slate-900"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={odAxis}
                                onChange={(e) => setOdAxis(e.target.value)}
                                placeholder="90"
                                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-center font-mono text-xs font-bold text-slate-900"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={odAdd}
                                onChange={(e) => setOdAdd(e.target.value)}
                                placeholder="+2.00"
                                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-center font-mono text-xs font-bold text-slate-900"
                              />
                            </td>
                          </tr>
                          <tr>
                            <td className="py-2 px-2 font-black text-sky-900 bg-sky-50/60 whitespace-nowrap">
                              اليسار (OS)
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={osSph}
                                onChange={(e) => setOsSph(e.target.value)}
                                placeholder="-1.25"
                                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-center font-mono text-xs font-bold text-slate-900"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={osCyl}
                                onChange={(e) => setOsCyl(e.target.value)}
                                placeholder="-0.75"
                                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-center font-mono text-xs font-bold text-slate-900"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={osAxis}
                                onChange={(e) => setOsAxis(e.target.value)}
                                placeholder="180"
                                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-center font-mono text-xs font-bold text-slate-900"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={osAdd}
                                onChange={(e) => setOsAdd(e.target.value)}
                                placeholder="+2.00"
                                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-center font-mono text-xs font-bold text-slate-900"
                              />
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      10. الصنف / مواصفات التصنيع *
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        value={lensType}
                        onChange={(e) => {
                          setLensType(e.target.value);
                          setCustomLensType('');
                        }}
                        className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-800 outline-none"
                      >
                        {EXTERNAL_ITEM_PRESETS.map((item, idx) => (
                          <option key={idx} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={customLensType}
                        onChange={(e) => setCustomLensType(e.target.value)}
                        placeholder="أو اكتب وصفاً مختصراً للطلبية..."
                        className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-800 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-emerald-800 mb-1">
                      11. السعر بالريال السعودي (🇸🇦 ر.س) *
                    </label>
                    <NumericInput
                      value={priceSAR}
                      onValueChange={setPriceSAR}
                      min={0}
                      className="w-full bg-emerald-50 border border-emerald-400 rounded-xl px-3 py-2 text-base font-black text-emerald-900 font-mono"
                    />
                  </div>

                  <div className="flex flex-col justify-end gap-2">
                    <label className="flex items-center gap-2 cursor-pointer select-none bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
                      <input
                        type="checkbox"
                        checked={isUrgent}
                        onChange={(e) => setIsUrgent(e.target.checked)}
                        className="w-4 h-4 text-rose-600 rounded"
                      />
                      <span className="text-xs font-bold text-rose-700">⚡ طلبية عاجلة (أولوية متابعة)</span>
                    </label>
                  </div>

                  <div className="md:col-span-2">
                    <DocumentCaptureField
                      label="🧾 تصوير / إرفاق صورة الفاتورة لإرسالها للإدارة والمورد"
                      imageUrl={invoiceAttachmentUrl}
                      onImageChange={(url) => setInvoiceAttachmentUrl(url)}
                      onError={(msg) => setFormError(msg)}
                      accentColor="emerald"
                      compact
                    />
                  </div>

                  <div className="md:col-span-2">
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="ملاحظة مختصرة للمورد أو الإدارة (اختياري)..."
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => handleTabSwitchSmooth('list')}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs sm:text-sm font-bold cursor-pointer"
                >
                  ← العودة للجدول
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-bold shadow-md flex items-center gap-2 cursor-pointer"
                >
                  <span>💾</span>
                  <span>حفظ الطلبية والانتقال للجدول</span>
                </button>
              </div>
            </form>
          ) : (
            /* STREAMLINED SALES-STYLE TABLE FOR EXTERNAL ORDERS */
            <div className="space-y-4">
              {/* Compact Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-2.5">
                  <span className="text-xl">📋</span>
                  <div>
                    <span className="text-[11px] text-slate-500 block">إجمالي الطلبيات</span>
                    <span className="text-base font-black text-slate-800 font-mono">{branchScopedOrders.length}</span>
                  </div>
                </div>
                <div
                  className={`p-3 rounded-2xl border shadow-xs flex items-center gap-2.5 ${
                    overdueCount > 0 ? 'bg-rose-50 border-rose-300' : 'bg-white border-slate-200'
                  }`}
                >
                  <span className="text-xl">⚠️</span>
                  <div>
                    <span className="text-[11px] text-rose-700 font-bold block">تنبيه تأخر</span>
                    <span className="text-base font-black text-rose-800 font-mono">{overdueCount}</span>
                  </div>
                </div>
                <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-2.5">
                  <span className="text-xl">🛡️</span>
                  <div>
                    <span className="text-[11px] text-slate-500 block">بانتظار الاعتماد</span>
                    <span className="text-base font-black text-amber-700 font-mono">{pendingApprovalCount}</span>
                  </div>
                </div>
                <div className="bg-emerald-50 p-3 rounded-2xl border border-emerald-200 shadow-xs flex items-center gap-2.5">
                  <span className="text-xl">🇸🇦</span>
                  <div>
                    <span className="text-[11px] text-emerald-800 font-bold block">إجمالي الطلبيات (ر.س)</span>
                    <span className="text-base font-black text-emerald-900 font-mono">
                      {totalSARSum.toLocaleString()} ر.س
                    </span>
                  </div>
                </div>
              </div>

              {/* Search & Filter Bar */}
              <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-2.5">
                <div className="relative w-full md:w-80">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="بحث بالعميل، الفرع، المورد، رقم الطلب..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-3 pr-8 py-2 text-xs text-slate-800 focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none"
                  />
                  <span className="absolute right-2.5 top-2 text-slate-400 text-xs">🔍</span>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
                  {[
                    { id: 'all', label: 'الكل' },
                    { id: 'overdue', label: '⚠️ متأخرة' },
                    { id: 'pending_approval', label: '⏳ بانتظار الاعتماد' },
                    { id: 'مرسلة للمعمل الخارجي', label: 'مرسلة للمورد' },
                    { id: 'قيد التصنيع والقص بالمعمل', label: 'قيد التصنيع' },
                    { id: 'جاهزة للتسليم للعميل', label: 'جاهزة' },
                    { id: 'تم التسليم للعميل', label: 'تم التسليم' }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition ${
                        statusFilter === tab.id
                          ? 'bg-teal-700 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sales-Style Structured Table */}
              {filteredOrders.length === 0 ? (
                <div className="bg-white rounded-2xl p-8 text-center border border-slate-200">
                  <span className="text-3xl block mb-2">🔬</span>
                  <p className="text-slate-600 text-sm font-bold">لا توجد طلبيات خارجية مطابقة</p>
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 font-bold">
                          <th className="py-2.5 px-3 whitespace-nowrap">متى طُلبت والتنبيه</th>
                          <th className="py-2.5 px-3 whitespace-nowrap">العميل / لمن طُلبت</th>
                          <th className="py-2.5 px-3 whitespace-nowrap">الفرع المرسل</th>
                          <th className="py-2.5 px-3 whitespace-nowrap">جدول قياسات العدسات</th>
                          <th className="py-2.5 px-3 whitespace-nowrap">اعتماد الإدارة والحالة</th>
                          <th className="py-2.5 px-3 whitespace-nowrap">المورد والشات</th>
                          <th className="py-2.5 px-3 whitespace-nowrap">السعر (ر.س)</th>
                          <th className="py-2.5 px-3 whitespace-nowrap text-center">أمر الطلب</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {filteredOrders.map((order) => {
                          const ageInfo = getOrderAgeInfo(order);
                          const supInfo = resolveSupplierInfo(order);
                          const priceSar = getOrderPriceSAR(order);
                          const draftStatus = draftLabStatusMap[order.id] ?? order.status;
                          const isStatusDirty = draftStatus !== order.status;
                          const rx = order.refractionDetails;
                          const chatCount = order.supplierChatMessages?.length || 0;

                          return (
                            <tr
                              key={order.id}
                              className={`transition ${
                                ageInfo.isLate ? 'bg-rose-50/40 hover:bg-rose-50/70' : 'hover:bg-slate-50'
                              }`}
                            >
                              {/* 1. Order Date & Alert */}
                              <td className="py-2.5 px-3 align-top whitespace-nowrap">
                                <div className="font-mono font-bold text-slate-900">
                                  {order.orderNumber}
                                  {order.isUrgent && <span className="mr-1 text-rose-600">⚡</span>}
                                </div>
                                <div className="text-[11px] text-slate-600 font-mono">
                                  📅 {order.orderDate}
                                </div>
                                <span
                                  className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${ageInfo.badgeColor}`}
                                >
                                  {ageInfo.badge}
                                </span>
                              </td>

                              {/* 2. Customer Name, Requested For & Group */}
                              <td className="py-2.5 px-3 align-top">
                                <div className="font-bold text-slate-900">{order.patientName}</div>
                                {order.requestedFor && order.requestedFor !== order.patientName && (
                                  <div className="text-[10px] text-sky-700 font-semibold">
                                    🎯 لمن طُلبت: {order.requestedFor}
                                  </div>
                                )}
                                {order.customerGroupName && (
                                  <div className="text-[10px] text-teal-700 font-semibold">
                                    👥 {order.customerGroupName}
                                  </div>
                                )}
                                {order.patientPhone && (
                                  <div className="text-[10px] text-slate-500 font-mono">📱 {order.patientPhone}</div>
                                )}
                                {order.invoiceAttachmentUrl && (
                                  <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-bold">
                                    🧾 فاتورة مرفقة
                                  </span>
                                )}
                              </td>

                              {/* 3. Sending Branch */}
                              <td className="py-2.5 px-3 align-top whitespace-nowrap">
                                <span className="px-2 py-1 rounded-lg bg-slate-100 text-slate-800 font-bold text-[11px] border border-slate-200 inline-block">
                                  🏢 {order.branchName}
                                </span>
                              </td>

                              {/* 4. Compact Lens Prescription Table (OD / OS / IPD) */}
                              <td className="py-2 px-2.5 align-top min-w-[205px]">
                                {rx ? (
                                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-[10px] font-mono space-y-1">
                                    <div className="flex items-center justify-between text-teal-900">
                                      <span className="font-sans font-bold">OD:</span>
                                      <span>
                                        {rx.rightEyeSphere || '0.00'} / {rx.rightEyeCylinder || '0.00'} × {rx.rightEyeAxis || '—'}
                                        {rx.rightEyeAdd ? ` (+${rx.rightEyeAdd.replace(/^\+/, '')})` : ''}
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between text-sky-900">
                                      <span className="font-sans font-bold">OS:</span>
                                      <span>
                                        {rx.leftEyeSphere || '0.00'} / {rx.leftEyeCylinder || '0.00'} × {rx.leftEyeAxis || '—'}
                                        {rx.leftEyeAdd ? ` (+${rx.leftEyeAdd.replace(/^\+/, '')})` : ''}
                                      </span>
                                    </div>
                                    {rx.pd && (
                                      <div className="text-[10px] text-slate-600 border-t border-slate-200 pt-0.5 text-center font-bold">
                                        IPD: {rx.pd}
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-[10px] text-slate-400">حسب الوصفة</span>
                                )}
                              </td>

                              {/* 5. Department Approval & Status */}
                              <td className="py-2.5 px-3 align-top space-y-1.5 min-w-[180px]">
                                <div className="flex items-center gap-1 flex-wrap">
                                  <span className="text-[10px] font-bold text-slate-700">
                                    🛡️ {order.departmentApproval || 'إدارة البصريات'}
                                  </span>
                                  {currentUserRole === 'admin' ? (
                                    <button
                                      type="button"
                                      onClick={() => handleToggleApproval(order)}
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${
                                        order.isApproved !== false
                                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                          : 'bg-amber-100 text-amber-800 border-amber-300'
                                      }`}
                                      title="انقر لتبديل حالة اعتماد الإدارة"
                                    >
                                      {order.isApproved !== false ? '✅ معتمد' : '⏳ اعتماد'}
                                    </button>
                                  ) : (
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                        order.isApproved !== false
                                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                          : 'bg-amber-100 text-amber-800 border-amber-300'
                                      }`}
                                    >
                                      {order.isApproved !== false ? '✅ معتمدة' : '⏳ بانتظار الإدارة'}
                                    </span>
                                  )}
                                </div>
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
                                    className={`flex-1 border rounded-lg px-2 py-1 text-[11px] font-bold outline-none ${
                                      isStatusDirty
                                        ? 'bg-amber-50 border-amber-400 text-amber-900'
                                        : 'bg-slate-50 border-slate-300 text-slate-800'
                                    }`}
                                  >
                                    <option value="مرسلة للمعمل الخارجي">📤 مرسلة للمورد</option>
                                    <option value="قيد التصنيع والقص بالمعمل">⚙️ قيد التصنيع</option>
                                    <option value="وصلت من المعمل وفحص الجودة">🔍 وصلت للفرع</option>
                                    <option value="جاهزة للتسليم للعميل">📦 جاهزة للتسليم</option>
                                    <option value="تم التسليم للعميل">✅ تم التسليم</option>
                                  </select>
                                  {isStatusDirty && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onUpdateStatus(order.id, draftStatus);
                                        setDraftLabStatusMap((prev) => {
                                          const next = { ...prev };
                                          delete next[order.id];
                                          return next;
                                        });
                                        setStatusSavedToast(`✅ تم حفظ حالة الطلبية (${order.orderNumber})`);
                                      }}
                                      className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                                    >
                                      💾 حفظ
                                    </button>
                                  )}
                                </div>
                              </td>

                              {/* 6. Linked External Supplier + Persistent Chat Modal */}
                              <td className="py-2.5 px-3 align-top space-y-1.5 min-w-[170px]">
                                <div className="font-bold text-slate-800 text-[11px] truncate max-w-[200px]">
                                  🏭 {supInfo.name}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setActiveChatOrderId(order.id)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-xs"
                                  title="فتح شات متابعة الطلبية وإرسال القياسات وصورة الفاتورة للمورد"
                                >
                                  <span>💬</span>
                                  <span>شات المورد</span>
                                  {chatCount > 0 && (
                                    <span className="bg-white/20 text-white px-1.5 rounded-full font-mono text-[10px]">
                                      {chatCount}
                                    </span>
                                  )}
                                </button>
                              </td>

                              {/* 7. Price in SAR + Spec */}
                              <td className="py-2.5 px-3 align-top">
                                <div className="font-mono font-black text-emerald-700 text-sm whitespace-nowrap">
                                  🇸🇦 {priceSar.toLocaleString()} ر.س
                                </div>
                                <div className="text-[10px] text-slate-500 truncate max-w-[170px]">
                                  {order.lensType}
                                </div>
                              </td>

                              {/* 8. Print */}
                              <td className="py-2.5 px-3 align-top text-center">
                                <button
                                  type="button"
                                  onClick={() => setSelectedOrderForPrint(order)}
                                  className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-bold rounded-lg cursor-pointer"
                                  title="طباعة أمر الطلبية"
                                >
                                  🖨️ طباعة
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
        </div>

        {/* Footer */}
        <div className="p-3 bg-white border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>الطلبيات الخارجية للفرع — {centerInfo.name || 'المبرزي للبصريات والسمعيات'}</span>
          <button
            type="button"
            onClick={handleCloseSmooth}
            className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>

      {/* PRINTABLE STREAMLINED EXTERNAL ORDER */}
      {selectedOrderForPrint && (
        <div className="fixed inset-0 z-60 bg-black/80 flex items-center justify-center p-2.5 sm:p-4" style={{ touchAction: 'auto' }}>
          <div className="bg-white rounded-2xl w-full max-w-xl shadow-2xl relative flex flex-col max-h-[92vh] overflow-hidden">
            <div className="shrink-0 sticky top-0 z-30 bg-white/95 backdrop-blur-md flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedOrderForPrint(null)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                >
                  ← رجوع
                </button>
                <span className="font-bold text-slate-800 text-sm">مستند طلبية خارجية</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderForPrint(null)}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 hover:bg-rose-100 hover:text-rose-700 flex items-center justify-center font-bold text-base cursor-pointer"
              >
                ×
              </button>
            </div>
            <div className="flex-1 overflow-auto p-4 sm:p-6">
              <div className="text-slate-900 border-2 border-slate-800 p-5 rounded-xl space-y-4">
                <div className="text-center border-b-2 border-slate-800 pb-3">
                  <h2 className="text-lg font-black">{centerInfo.name || 'المبرزي للبصريات والسمعيات'}</h2>
                  <p className="text-xs text-slate-600">الفرع المرسل: {selectedOrderForPrint.branchName}</p>
                  <div className="mt-2 inline-block bg-slate-900 text-white font-mono text-xs px-4 py-1 rounded-md font-bold">
                    طلبية خارجية ({selectedOrderForPrint.orderNumber})
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div><strong>العميل:</strong> {selectedOrderForPrint.patientName}</div>
                  <div><strong>لمن طُلبت:</strong> {selectedOrderForPrint.requestedFor || selectedOrderForPrint.patientName}</div>
                  <div><strong>المجموعة:</strong> {selectedOrderForPrint.customerGroupName || '—'}</div>
                  <div><strong>المورد الخارجي:</strong> {selectedOrderForPrint.labName}</div>
                  <div><strong>تاريخ الطلب:</strong> {selectedOrderForPrint.orderDate}</div>
                  <div><strong>اعتماد الإدارة:</strong> {selectedOrderForPrint.departmentApproval || 'إدارة البصريات'}</div>
                  <div className="col-span-2"><strong>الصنف والمواصفات:</strong> {selectedOrderForPrint.lensType}</div>
                  <div className="col-span-2 text-sm font-black text-emerald-800">
                    <strong>السعر بالريال السعودي:</strong> {getOrderPriceSAR(selectedOrderForPrint).toLocaleString()} ر.س
                  </div>
                </div>

                {selectedOrderForPrint.refractionDetails && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-center text-xs border-collapse border border-slate-300">
                      <thead>
                        <tr className="bg-slate-100 text-slate-800 font-bold">
                          <th className="py-1.5 px-2 border border-slate-300">العين</th>
                          <th className="py-1.5 px-2 border border-slate-300">الضعف (SPH)</th>
                          <th className="py-1.5 px-2 border border-slate-300">الانحراف (CYL)</th>
                          <th className="py-1.5 px-2 border border-slate-300">المحور (AXIS)</th>
                          <th className="py-1.5 px-2 border border-slate-300">الإضافة (ADD)</th>
                          <th className="py-1.5 px-2 border border-slate-300">IPD</th>
                        </tr>
                      </thead>
                      <tbody className="font-mono">
                        <tr>
                          <td className="py-1.5 px-2 border border-slate-300 font-sans font-bold">اليمين (OD)</td>
                          <td className="py-1.5 px-2 border border-slate-300">{selectedOrderForPrint.refractionDetails.rightEyeSphere || '0.00'}</td>
                          <td className="py-1.5 px-2 border border-slate-300">{selectedOrderForPrint.refractionDetails.rightEyeCylinder || '0.00'}</td>
                          <td className="py-1.5 px-2 border border-slate-300">{selectedOrderForPrint.refractionDetails.rightEyeAxis || '—'}</td>
                          <td className="py-1.5 px-2 border border-slate-300">{selectedOrderForPrint.refractionDetails.rightEyeAdd || '—'}</td>
                          <td rowSpan={2} className="py-1.5 px-2 border border-slate-300 font-bold">
                            {selectedOrderForPrint.refractionDetails.pd || '—'}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-1.5 px-2 border border-slate-300 font-sans font-bold">اليسار (OS)</td>
                          <td className="py-1.5 px-2 border border-slate-300">{selectedOrderForPrint.refractionDetails.leftEyeSphere || '0.00'}</td>
                          <td className="py-1.5 px-2 border border-slate-300">{selectedOrderForPrint.refractionDetails.leftEyeCylinder || '0.00'}</td>
                          <td className="py-1.5 px-2 border border-slate-300">{selectedOrderForPrint.refractionDetails.leftEyeAxis || '—'}</td>
                          <td className="py-1.5 px-2 border border-slate-300">{selectedOrderForPrint.refractionDetails.leftEyeAdd || '—'}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}

                {selectedOrderForPrint.notes && (
                  <div className="text-xs bg-slate-50 p-2 border border-slate-300 rounded">
                    <strong>ملاحظات:</strong> {selectedOrderForPrint.notes}
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-5 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-black cursor-pointer"
                  >
                    🖨️ طباعة
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Supplier Order Chat & Follow-Up Modal */}
      <SupplierOrderChatModal
        isOpen={!!activeChatOrder}
        onClose={() => setActiveChatOrderId(null)}
        order={activeChatOrder}
        onSaveOrder={onSaveOrder}
        centerInfo={centerInfo}
        suppliers={suppliers}
        currencies={currencies}
        currentUserRole={currentUserRole}
        currentUserName={currentUserName}
      />
    </div>
  );
};
