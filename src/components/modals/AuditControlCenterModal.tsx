import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  Clock,
  Landmark,
  Wallet,
  CheckCircle2,
  X,
  MessageCircle,
  ExternalLink,
  Filter,
  UserCheck,
  Building2,
  Calendar,
  Sparkles,
  PackageCheck
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import {
  AuditAlert,
  InvoiceRecord,
  StaffMember,
  StaffAdvanceRecord,
  BankDepositConfirmation,
  CashTillItem,
  CenterInfo,
  UserRole,
  ExternalLabOrder,
  LabOrderStatus,
  InsuranceClaimRecord,
  BranchItem,
  CustomerItem
} from '../../types';
import {
  resolveBranchAlerts,
  resolveBranchBankDeposits,
  resolveBranchCustomers,
  resolveBranchInsuranceClaims,
  resolveBranchInvoices,
  resolveBranchLabOrders
} from '../../utils/branchIsolation';
import { whatsappTemplates, openWhatsAppSafe } from '../../services/whatsappService';

interface AuditControlCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  alerts: AuditAlert[];
  invoices: InvoiceRecord[];
  staff: StaffMember[];
  advances: StaffAdvanceRecord[];
  bankDeposits: BankDepositConfirmation[];
  cashTills: CashTillItem[];
  labOrders?: ExternalLabOrder[];
  insuranceClaims?: InsuranceClaimRecord[];
  branches?: BranchItem[];
  activeBranchId?: string;
  customers?: CustomerItem[];
  center: CenterInfo;
  currentUserRole: UserRole;
  onResolveAlert: (id: string) => void;
  onMarkAlertRead?: (id: string) => void;
  onMarkAllAlertsRead?: (branchId?: string) => void;
  onCreateReminder?: (reminder: AuditAlert) => void;
  onConfirmDeposit: (id: string) => void;
  onUpdateLabOrderStatus?: (orderId: string, newStatus: LabOrderStatus) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  initialFilter?: 'all' | 'resolved';
}

export const AuditControlCenterModal: React.FC<AuditControlCenterModalProps> = ({
  isOpen,
  onClose,
  alerts,
  invoices,
  staff,
  bankDeposits,
  labOrders = [],
  insuranceClaims = [],
  branches = [],
  activeBranchId = 'all',
  customers = [],
  center,
  currentUserRole,
  onResolveAlert,
  onMarkAlertRead,
  onMarkAllAlertsRead,
  onCreateReminder,
  onConfirmDeposit,
  onUpdateLabOrderStatus,
  onShowToast,
  initialFilter = 'all'
}) => {
  const isAdmin = currentUserRole === 'admin';
  const isBranchRestricted = !isAdmin;
  const activeBranchObj = branches.find((b) => b.id === activeBranchId);

  const [filterType, setFilterType] = useState<
    | 'all'
    | 'unread'
    | 'reminders'
    | 'lab_overdue'
    | 'deposits_approvals'
    | 'overdue_debt'
    | 'bank_unconfirmed'
    | 'insurance_pending'
    | 'limit_exceeded'
    | 'till_variance'
    | 'resolved'
  >(initialFilter);

  useEffect(() => {
    if (isOpen) {
      setFilterType(initialFilter || 'all');
    } else {
      setFilterType('all');
    }
  }, [isOpen, initialFilter]);

  // Create Important Reminder / Admin Notice State
  const [showReminderForm, setShowReminderForm] = useState(false);
  const [remTargetBranchId, setRemTargetBranchId] = useState<string>(
    isBranchRestricted ? activeBranchId : activeBranchId || 'all'
  );
  const [remCustomerId, setRemCustomerId] = useState<string>('');
  const [remLabOrderId, setRemLabOrderId] = useState<string>('');
  const [remTitle, setRemTitle] = useState<string>('');
  const [remDesc, setRemDesc] = useState<string>('');
  const [remAt, setRemAt] = useState<string>(() => {
    const d = new Date();
    d.setHours(d.getHours() + 2);
    return d.toISOString().slice(0, 16);
  });
  const [remSeverity, setRemSeverity] = useState<AuditAlert['severity']>('warning');
  const [remKind, setRemKind] = useState<'branch_reminder' | 'accounting_approval'>('branch_reminder');
  const [draftLabStatusMap, setDraftLabStatusMap] = useState<Record<string, LabOrderStatus>>({});

  const hasUnsavedChanges =
    Object.keys(draftLabStatusMap).length > 0 ||
    (showReminderForm && Boolean(remTitle.trim() || remDesc.trim()));

  // Strict Branch-Scoped Data
  const scopedAlerts = resolveBranchAlerts(activeBranchId, branches, alerts, isBranchRestricted);
  const scopedInvoices = resolveBranchInvoices(activeBranchId, branches, invoices, isBranchRestricted);
  const scopedDeposits = resolveBranchBankDeposits(activeBranchId, branches, bankDeposits, isBranchRestricted);
  const scopedLabOrders = resolveBranchLabOrders(activeBranchId, branches, labOrders, isBranchRestricted);
  const scopedClaims = resolveBranchInsuranceClaims(activeBranchId, branches, insuranceClaims, isBranchRestricted);
  const scopedCustomersForReminder = resolveBranchCustomers(
    isBranchRestricted ? activeBranchId : remTargetBranchId,
    customers,
    isBranchRestricted || (remTargetBranchId !== 'all' && Boolean(remTargetBranchId))
  );
  const scopedOrdersForReminder = resolveBranchLabOrders(
    isBranchRestricted ? activeBranchId : remTargetBranchId,
    branches,
    labOrders,
    isBranchRestricted || (remTargetBranchId !== 'all' && Boolean(remTargetBranchId))
  );

  // Compute live smart alerts
  const todayStr = new Date().toISOString().slice(0, 10);

  // 1. Live overdue invoices (branch-scoped)
  const liveOverdueInvoices = scopedInvoices.filter((inv) => {
    if (inv.remainingYER <= 0) return false;
    if (inv.paymentTerm === 'نقداً') return false;
    if (!inv.dueDate) return false;
    return inv.dueDate <= todayStr;
  });

  // 2. Live unconfirmed bank deposits (branch-scoped)
  const liveUnconfirmedDeposits = scopedDeposits.filter((d) => d.status === 'بانتظار التأكيد');

  // 3. Live overdue, due-today & ready-for-delivery external lab orders (branch-scoped)
  const liveOverdueLabOrders = scopedLabOrders.filter(
    (o) => o.status !== 'تم التسليم للعميل' && o.status !== 'ملغاة' && o.expectedDeliveryDate < todayStr
  );
  const liveDueTodayLabOrders = scopedLabOrders.filter(
    (o) => o.status !== 'تم التسليم للعميل' && o.status !== 'ملغاة' && o.expectedDeliveryDate === todayStr
  );
  const liveReadyLabOrders = scopedLabOrders.filter(
    (o) =>
      (o.status === 'جاهزة للتسليم للعميل' || o.status === 'وصلت من المعمل وفحص الجودة') &&
      o.expectedDeliveryDate > todayStr
  );

  // 4. Live pending insurance claims (branch-scoped)
  const livePendingInsuranceClaims = scopedClaims.filter(
    (c) => c.claimStatus === 'جديدة - بانتظار الرفع'
  );

  // 5. Unread, Active, Resolved & Reminder counters
  const activeScopedAlerts = scopedAlerts.filter((a) => !a.isResolved);
  const resolvedAlertsCount = scopedAlerts.filter((a) => Boolean(a.isResolved)).length;
  const unreadAlertsCount = activeScopedAlerts.filter((a) => a.isRead !== true).length;
  const activeRemindersCount = activeScopedAlerts.filter(
    (a) => a.isReminder || a.type === 'branch_reminder'
  ).length;

  // Filter alerts
  const filteredAlerts = scopedAlerts.filter((a) => {
    if (filterType === 'resolved') return Boolean(a.isResolved);
    if (filterType === 'all') return !a.isResolved;
    if (filterType === 'unread') return !a.isResolved && a.isRead !== true;
    if (filterType === 'reminders') return !a.isResolved && Boolean(a.isReminder || a.type === 'branch_reminder');
    if (filterType === 'deposits_approvals') {
      return (
        !a.isResolved &&
        (a.type === 'deposit_confirmed' ||
          a.type === 'bank_unconfirmed' ||
          a.type === 'accounting_approval')
      );
    }
    if (filterType === 'lab_overdue') {
      return !a.isResolved && (a.type === 'lab_order_overdue' || a.type === 'lab_order_update');
    }
    return !a.isResolved && a.type === filterType;
  });

  const handleSubmitReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim() || !onCreateReminder) {
      onShowToast('يرجى إدخال عنوان التذكير أولاً', 'error');
      return;
    }
    const targetBId = isBranchRestricted ? activeBranchId : remTargetBranchId || 'all';
    const targetB = branches.find((b) => b.id === targetBId);
    const linkedCustomer = scopedCustomersForReminder.find((c) => c.id === remCustomerId);
    const linkedOrder = scopedOrdersForReminder.find((o) => o.id === remLabOrderId);
    const nowIso = new Date().toISOString();

    const newReminder: AuditAlert = {
      id: `rem-${Date.now()}`,
      type: isAdmin ? remKind : 'branch_reminder',
      title: remTitle.trim(),
      description:
        remDesc.trim() ||
        `${remKind === 'accounting_approval' ? 'ملاحظة / مصادقة إدارية' : 'تذكير مهم'}${
          linkedCustomer ? ` للعميل ${linkedCustomer.name}` : ''
        }${linkedOrder ? ` على طلبية #${linkedOrder.orderNumber}` : ''}`,
      severity: remSeverity,
      date: remAt ? remAt.slice(0, 10) : nowIso.slice(0, 10),
      referenceId: linkedOrder?.orderNumber || undefined,
      isResolved: false,
      isRead: false,
      isReminder: remKind === 'branch_reminder',
      reminderAt: remAt ? remAt.replace('T', ' ') : nowIso.slice(0, 16).replace('T', ' '),
      branchId: targetBId,
      branchName: targetBId === 'all' ? 'كافة الفروع' : targetB?.name || activeBranchObj?.name || center.shortName,
      customerId: linkedCustomer?.id,
      customerName: linkedCustomer?.name || linkedOrder?.patientName,
      labOrderId: linkedOrder?.id,
      actorName: isAdmin ? 'المدير العام / المحاسب' : `موظف (${activeBranchObj?.name || 'الفرع'})`,
      actorRole: currentUserRole,
      actionCategory: remKind === 'accounting_approval' ? 'accounting_approval' : 'reminder',
      timestamp: nowIso
    };

    onCreateReminder(newReminder);
    setRemTitle('');
    setRemDesc('');
    setRemCustomerId('');
    setRemLabOrderId('');
    setShowReminderForm(false);
  };

  // Send WhatsApp notification for lab order
  const handleSendLabOrderNotification = (order: ExternalLabOrder) => {
    const rawPhone = order.patientPhone?.replace(/\D/g, '') || '';
    const centerRaw = (center.whatsapp || center.phone || '').replace(/\D/g, '');
    const centerWa = centerRaw.startsWith('967') ? centerRaw : centerRaw ? `967${centerRaw}` : '';
    const targetPhone = rawPhone.length >= 9 ? (rawPhone.startsWith('967') ? rawPhone : `967${rawPhone}`) : centerWa;
    if (!targetPhone) {
      onShowToast('لا يوجد رقم واتساب مسجل للعميل أو للمركز في الإعدادات', 'error');
      return;
    }

    const msg = `مرحباً أستاذ/ة: ${order.patientName} الكريم 🌸
نود إبلاغكم من *${center.name}* (${center.address || 'صنعاء'}) بخصوص طلبيتكم رقم *${order.orderNumber}* لتصنيع (*${order.lensType}*):

📌 الحالة الحالية: *${order.status}*
📅 موعد التسليم المقرر: *${order.expectedDeliveryDate}*
💰 الحساب المالي: الإجمالي ${order.priceYER.toLocaleString()} ر.ي (الواصل: ${order.paidYER.toLocaleString()} ر.ي - المتبقي: ${order.remainingYER.toLocaleString()} ر.ي).

نحرص على تسليمكم في الموعد بأعلى درجات الدقة. للاستفسار: ${center.phone}`;

    openWhatsAppSafe(targetPhone, msg);
    onShowToast(`تم فتح واتساب للتواصل مع العميل: ${order.patientName}`, 'info');
  };

  // Direct WhatsApp Reminder for Overdue Customer
  const handleSendReminder = (inv: InvoiceRecord) => {
    const rawPhone = inv.customerPhone?.replace(/\D/g, '') || '';
    const centerRaw = (center.whatsapp || center.phone || '').replace(/\D/g, '');
    const centerWa = centerRaw.startsWith('967') ? centerRaw : centerRaw ? `967${centerRaw}` : '';
    const targetPhone = rawPhone.length >= 9 ? (rawPhone.startsWith('967') ? rawPhone : `967${rawPhone}`) : centerWa;
    if (!targetPhone) {
      onShowToast('لا يوجد رقم واتساب مسجل للعميل أو للمركز في الإعدادات', 'error');
      return;
    }

    const msg = `الأخ/الأخت: ${inv.customerName} المحترم/ة 🌸
تحية طيبة من إدارة *${center.name}* (${center.address || 'صنعاء'}).

نود تذكيركم بلطف بموعد استحقاق الدفعة المتبقية عن فاتورة رقم *${inv.invoiceNumber}*:
• إجمالي الفاتورة: ${inv.totalYER.toLocaleString()} ر.ي
• المبلغ المتبقي المستحق: *${inv.remainingYER.toLocaleString()} ر.ي*
• تاريخ الاستحقاق: ${inv.dueDate || 'مستحق حالياً'}

نقدر دوماً تعاونكم وثقتكم بنا. لأي استفسار أو تحويل بنكي/كريمي يرجى التواصل معنا على الرقم ${center.whatsapp || center.phone}.`;

    openWhatsAppSafe(targetPhone, msg);
    onShowToast(`تم تجهيز رسالة التذكير بالواتساب للعميل: ${inv.customerName}`, 'info');
  };

  const handleShareAlertsDigestWhatsApp = () => {
    const msg = whatsappTemplates.adminAlertsDigest({
      center,
      branchName: activeBranchObj?.name || 'كافة الفروع',
      totalAlerts:
        liveOverdueInvoices.length +
        liveUnconfirmedDeposits.length +
        liveOverdueLabOrders.length +
        livePendingInsuranceClaims.length +
        activeScopedAlerts.length,
      overdueDebts: liveOverdueInvoices.length,
      pendingDeposits: liveUnconfirmedDeposits.length,
      overdueLabOrders: liveOverdueLabOrders.length,
      pendingClaims: livePendingInsuranceClaims.length
    });
    openWhatsAppSafe(center.whatsapp || center.phone, msg);
    onShowToast('تم إرسال ملخص التنبيهات والإشعارات الإدارية عبر واتساب', 'success');
  };

  const getSeverityBadge = (severity: AuditAlert['severity']) => {
    switch (severity) {
      case 'critical':
        return <Badge variant="rose">تنبيه حرج</Badge>;
      case 'warning':
        return <Badge variant="amber">تحذير رقابي</Badge>;
      default:
        return <Badge variant="sky">للمتابعة</Badge>;
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        setDraftLabStatusMap({});
        onClose();
      }}
      hasUnsavedChanges={hasUnsavedChanges}
      title={
        isAdmin
          ? 'الآلية الرقابية الذكية وإشعارات الفروع'
          : `إشعارات وتذكيرات فرع (${activeBranchObj?.name || center.shortName})`
      }
      subtitle={
        isAdmin
          ? activeBranchObj
            ? `مفلترة حالياً لفرع: ${activeBranchObj.name} — طلبيات العملاء، الإيداعات، والتذكيرات`
            : 'طلبيات الفروع، تأكيد الإيداعات المصرفية، التذكيرات المهمة، والرقابة المالية'
          : 'إشعارات طلبيات عملاء الفرع، التذكيرات المهمة، وتأكيد الإيداعات المصرفية للفرع فقط'
      }
      icon={<span className="text-lg">🔔</span>}
      maxWidth="lg"
    >
      <div className="space-y-4 text-right">
        {/* Top Action & Unread Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/80 border border-slate-800 rounded-2xl px-3.5 py-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-200 font-bold">
              🏢 {activeBranchObj ? activeBranchObj.name : 'كافة الفروع'}
            </span>
            <span className="px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-200 font-bold font-mono">
              🔔 غير مقروء: {unreadAlertsCount}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {onCreateReminder && (
              <button
                type="button"
                onClick={() => setShowReminderForm((prev) => !prev)}
                className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer active:scale-95 transition"
              >
                <span>⏰</span>
                <span>{showReminderForm ? 'إخفاء نموذج التذكير' : '+ تذكير مهم'}</span>
              </button>
            )}

            {onMarkAllAlertsRead && unreadAlertsCount > 0 && (
              <button
                type="button"
                onClick={() => onMarkAllAlertsRead(activeBranchId)}
                className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-200 border border-emerald-500/40 text-xs font-bold flex items-center gap-1 cursor-pointer active:scale-95 transition"
              >
                <span>✓</span>
                <span>تحديد الكل كمقروء</span>
              </button>
            )}

            {isAdmin && (
              <button
                type="button"
                onClick={handleShareAlertsDigestWhatsApp}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 transition"
              >
                <span>📲</span>
                <span>مشاركة واتساب</span>
              </button>
            )}
          </div>
        </div>

        {/* Create Important Reminder / Notice Form */}
        {showReminderForm && onCreateReminder && (
          <form
            onSubmit={handleSubmitReminder}
            className="bg-slate-950/90 border border-sky-500/35 rounded-2xl p-3.5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="font-bold text-sky-300 flex items-center gap-1.5">
                <span>⏰</span>
                <span>إنشاء تذكير مهم أو ملاحظة موجّهة للفرع</span>
              </span>
              <span className="text-[10px] text-slate-400">يصل مباشرة لمركز إشعارات الفرع المستهدف</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-slate-300 font-bold mb-1">الفرع المستهدف:</label>
                <select
                  value={isBranchRestricted ? activeBranchId : remTargetBranchId}
                  disabled={isBranchRestricted}
                  onChange={(e) => {
                    setRemTargetBranchId(e.target.value);
                    setRemCustomerId('');
                    setRemLabOrderId('');
                  }}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white font-bold cursor-pointer disabled:opacity-65"
                >
                  {!isBranchRestricted && <option value="all">🏢 جميع الفروع</option>}
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">ربط بعميل (اختياري):</label>
                <select
                  value={remCustomerId}
                  onChange={(e) => setRemCustomerId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white cursor-pointer"
                >
                  <option value="">-- بدون عميل محدد --</option>
                  {scopedCustomersForReminder.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">ربط بطلبية معمل (اختياري):</label>
                <select
                  value={remLabOrderId}
                  onChange={(e) => setRemLabOrderId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white cursor-pointer"
                >
                  <option value="">-- بدون طلبية محددة --</option>
                  {scopedOrdersForReminder.map((o) => (
                    <option key={o.id} value={o.id}>
                      #{o.orderNumber}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-slate-300 font-bold mb-1">عنوان التذكير / الإشعار:</label>
                <input
                  type="text"
                  required
                  value={remTitle}
                  onChange={(e) => setRemTitle(e.target.value)}
                  placeholder="مثال: تسليم نظارة العميل مساءً أو متابعة إيداع شميله"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">تاريخ ووقت التنبيه:</label>
                <input
                  type="datetime-local"
                  value={remAt}
                  onChange={(e) => setRemAt(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-slate-300 font-bold mb-1">التفاصيل:</label>
                <input
                  type="text"
                  value={remDesc}
                  onChange={(e) => setRemDesc(e.target.value)}
                  placeholder="تفاصيل إضافية تظهر لموظفي الفرع..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="flex items-end gap-2">
                <select
                  value={remSeverity}
                  onChange={(e) => setRemSeverity(e.target.value as AuditAlert['severity'])}
                  className="bg-slate-900 border border-slate-700 rounded-xl px-2 py-2 text-white font-bold cursor-pointer"
                >
                  <option value="info">🔵 عادي</option>
                  <option value="warning">🟡 مهم</option>
                  <option value="critical">🔴 عاجل جداً</option>
                </select>
                {isAdmin && (
                  <select
                    value={remKind}
                    onChange={(e) =>
                      setRemKind(e.target.value as 'branch_reminder' | 'accounting_approval')
                    }
                    className="bg-slate-900 border border-slate-700 rounded-xl px-2 py-2 text-white font-bold cursor-pointer"
                  >
                    <option value="branch_reminder">⏰ تذكير</option>
                    <option value="accounting_approval">📝 مصادقة</option>
                  </select>
                )}
                <button
                  type="submit"
                  className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                >
                  💾 حفظ
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Top KPI Audit Grid - Comprehensive Smart Alerts (التنبيهات الذكية الفورية) */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-2.5">
          {/* 1. Overdue Debt */}
          <div
            onClick={() => setFilterType('overdue_debt')}
            className={`border rounded-2xl p-2.5 transition cursor-pointer flex flex-col justify-between ${
              filterType === 'overdue_debt'
                ? 'bg-rose-900/40 border-rose-500 ring-2 ring-rose-400'
                : 'bg-rose-950/20 border-rose-800/40 hover:bg-rose-950/40'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] text-rose-300 font-bold">دفعات آجلة متأخرة</span>
              <Clock className="w-3.5 h-3.5 text-rose-400" />
            </div>
            <span className="text-lg sm:text-xl font-black text-rose-400 font-mono">
              {liveOverdueInvoices.length} فواتير
            </span>
          </div>

          {/* 2. Overdue Lab Orders */}
          <div
            onClick={() => setFilterType('lab_overdue')}
            className={`border rounded-2xl p-2.5 transition cursor-pointer flex flex-col justify-between ${
              filterType === 'lab_overdue'
                ? 'bg-rose-900/40 border-rose-500 ring-2 ring-rose-400'
                : liveOverdueLabOrders.length > 0
                ? 'bg-rose-950/20 border-rose-500/50'
                : 'bg-slate-900/60 border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] text-rose-300 font-bold">معامل متأخرة</span>
              <span className="text-sm">🔬</span>
            </div>
            <span className="text-lg sm:text-xl font-black text-rose-400 font-mono">
              {liveOverdueLabOrders.length} طلبيات
            </span>
          </div>

          {/* 3. Due Today Lab Orders */}
          <div
            onClick={() => setFilterType('lab_overdue')}
            className={`border rounded-2xl p-2.5 transition cursor-pointer flex flex-col justify-between ${
              filterType === 'lab_overdue'
                ? 'bg-amber-900/40 border-amber-500 ring-2 ring-amber-400'
                : 'bg-amber-950/20 border-amber-800/40 hover:bg-amber-950/40'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] text-amber-300 font-bold">تسليم اليوم</span>
              <span className="text-sm">⏰</span>
            </div>
            <span className="text-lg sm:text-xl font-black text-amber-400 font-mono">
              {liveDueTodayLabOrders.length} طلبيات
            </span>
          </div>

          {/* 4. Unconfirmed Deposits */}
          <div
            onClick={() => setFilterType('bank_unconfirmed')}
            className={`border rounded-2xl p-2.5 transition cursor-pointer flex flex-col justify-between ${
              filterType === 'bank_unconfirmed'
                ? 'bg-purple-900/40 border-purple-500 ring-2 ring-purple-400'
                : 'bg-purple-950/20 border-purple-800/40 hover:bg-purple-950/40'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] text-purple-300 font-bold">تحويلات بنكية</span>
              <Landmark className="w-3.5 h-3.5 text-purple-400" />
            </div>
            <span className="text-lg sm:text-xl font-black text-purple-400 font-mono">
              {liveUnconfirmedDeposits.length} تحويلات
            </span>
          </div>

          {/* 5. Pending Insurance Claims */}
          <div
            onClick={() => setFilterType('insurance_pending')}
            className={`border rounded-2xl p-2.5 transition cursor-pointer flex flex-col justify-between col-span-2 sm:col-span-1 ${
              filterType === 'insurance_pending'
                ? 'bg-teal-900/40 border-teal-500 ring-2 ring-teal-400'
                : 'bg-teal-950/20 border-teal-800/40 hover:bg-teal-950/40'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] text-teal-300 font-bold">مطالبات التأمين</span>
              <span className="text-sm">🛡️</span>
            </div>
            <span className="text-lg sm:text-xl font-black text-teal-400 font-mono">
              {livePendingInsuranceClaims.length} معلقة
            </span>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-950/60 rounded-2xl border border-slate-800 text-xs overflow-x-auto">
          <button
            type="button"
            onClick={() => setFilterType('all')}
            className={`py-1.5 px-3 rounded-xl transition cursor-pointer font-bold whitespace-nowrap ${
              filterType === 'all' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            النشطة ({activeScopedAlerts.length + liveOverdueLabOrders.length + liveDueTodayLabOrders.length + liveReadyLabOrders.length + liveUnconfirmedDeposits.length + (isAdmin ? liveOverdueInvoices.length + livePendingInsuranceClaims.length : 0)})
          </button>
          <button
            type="button"
            onClick={() => setFilterType('unread')}
            className={`py-1.5 px-3 rounded-xl transition cursor-pointer font-bold whitespace-nowrap flex items-center gap-1 ${
              filterType === 'unread' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>🔵 غير مقروء</span>
            <span className="font-mono">({unreadAlertsCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setFilterType('reminders')}
            className={`py-1.5 px-3 rounded-xl transition cursor-pointer font-bold whitespace-nowrap flex items-center gap-1 ${
              filterType === 'reminders' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>⏰ التذكيرات</span>
            <span className="font-mono">({activeRemindersCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setFilterType('lab_overdue')}
            className={`py-1.5 px-3 rounded-xl transition cursor-pointer font-bold whitespace-nowrap flex items-center gap-1 ${
              filterType === 'lab_overdue' ? 'bg-rose-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>🔬 طلبيات الفرع</span>
            <span className="font-mono">({liveOverdueLabOrders.length + liveDueTodayLabOrders.length + liveReadyLabOrders.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setFilterType('deposits_approvals')}
            className={`py-1.5 px-3 rounded-xl transition cursor-pointer font-bold whitespace-nowrap flex items-center gap-1 ${
              filterType === 'deposits_approvals' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>🏦 الإيداعات والمصادقات</span>
            <span className="font-mono">
              ({activeScopedAlerts.filter((a) => a.type === 'deposit_confirmed' || a.type === 'accounting_approval' || a.type === 'bank_unconfirmed').length + liveUnconfirmedDeposits.length})
            </span>
          </button>
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => setFilterType('overdue_debt')}
                className={`py-1.5 px-3 rounded-xl transition cursor-pointer font-bold whitespace-nowrap flex items-center gap-1 ${
                  filterType === 'overdue_debt' ? 'bg-rose-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>⏳ دفعات الآجل</span>
                <span className="font-mono">({liveOverdueInvoices.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setFilterType('insurance_pending')}
                className={`py-1.5 px-3 rounded-xl transition cursor-pointer font-bold whitespace-nowrap flex items-center gap-1 ${
                  filterType === 'insurance_pending' ? 'bg-teal-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>🛡️ التأمين</span>
                <span className="font-mono">({livePendingInsuranceClaims.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setFilterType('till_variance')}
                className={`py-1.5 px-3 rounded-xl transition cursor-pointer font-bold whitespace-nowrap flex items-center gap-1 ${
                  filterType === 'till_variance' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>💵 الصناديق</span>
                <span className="font-mono">({activeScopedAlerts.filter((a) => a.type === 'till_variance').length})</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setFilterType('resolved')}
            className={`py-1.5 px-3 rounded-xl transition cursor-pointer font-bold whitespace-nowrap flex items-center gap-1 ${
              filterType === 'resolved' ? 'bg-emerald-700 text-white shadow' : 'text-emerald-300/80 hover:text-emerald-200'
            }`}
          >
            <span>✅ المسوّاة (سجل المراجعة)</span>
            <span className="font-mono">({resolvedAlertsCount})</span>
          </button>
        </div>

        {/* 1. Live Overdue, Due-Today & Ready Lab Orders Section (طلبيات المعامل الخارجية للفرع) */}
        {(filterType === 'all' || filterType === 'lab_overdue') &&
          (liveOverdueLabOrders.length > 0 || liveDueTodayLabOrders.length > 0 || liveReadyLabOrders.length > 0) && (
          <div className="bg-rose-950/25 border border-rose-800/50 rounded-2xl p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-rose-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>طلبيات عملاء الفرع بالمعامل الخارجية (متأخرة / تسليم اليوم / جاهزة):</span>
              </h4>
              <div className="flex items-center gap-1.5">
                {liveOverdueLabOrders.length > 0 && (
                  <span className="text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/40 px-2 py-0.5 rounded-full font-bold">
                    {liveOverdueLabOrders.length} متأخرة
                  </span>
                )}
                {liveDueTodayLabOrders.length > 0 && (
                  <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-full font-bold">
                    {liveDueTodayLabOrders.length} تسليم اليوم
                  </span>
                )}
                {liveReadyLabOrders.length > 0 && (
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full font-bold">
                    {liveReadyLabOrders.length} جاهزة للتسليم
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              {[...liveOverdueLabOrders, ...liveDueTodayLabOrders, ...liveReadyLabOrders].map((order) => {
                const isOverdue = order.expectedDeliveryDate < todayStr;
                const isReady = order.status === 'جاهزة للتسليم للعميل' || order.status === 'وصلت من المعمل وفحص الجودة';
                return (
                  <div
                    key={order.id}
                    className={`rounded-xl p-3 border text-xs space-y-2 transition ${
                      isOverdue
                        ? 'bg-rose-950/40 border-rose-700/60'
                        : 'bg-amber-950/30 border-amber-700/50'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-sm">{order.patientName}</span>
                          <span className="text-[10px] text-slate-400 font-mono">#{order.orderNumber}</span>
                          {order.branchName && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 font-bold">
                              🏢 {order.branchName}
                            </span>
                          )}
                          <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold ${
                            isOverdue ? 'bg-rose-600 text-white' : isReady ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'
                          }`}>
                            {isOverdue ? '⚠️ متأخرة عن الموعد' : isReady ? '✅ جاهزة للتسليم' : '⏰ موعد التسليم اليوم'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-300 flex flex-wrap items-center gap-2 pt-0.5">
                          <span>المعمل: <strong className="text-sky-300">{order.labName}</strong></span>
                          <span>•</span>
                          <span>النوع: <strong className="text-teal-300">{order.lensType}</strong></span>
                          <span>•</span>
                          <span>الموعد المحدد: <strong className="font-mono text-white">{order.expectedDeliveryDate}</strong></span>
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-2 pt-0.5">
                          <span>الإجمالي: <strong className="text-slate-200 font-mono">{order.priceYER.toLocaleString()} ر.ي</strong></span>
                          <span>(الواصل: <strong className="text-emerald-400 font-mono">{order.paidYER.toLocaleString()}</strong> - المتبقي: <strong className="text-rose-400 font-mono">{order.remainingYER.toLocaleString()} ر.ي</strong>)</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                        {/* Status progression select (Draft + Explicit Save) */}
                        {onUpdateLabOrderStatus && (() => {
                          const draftStatus = draftLabStatusMap[order.id] ?? order.status;
                          const isStatusDirty = draftStatus !== order.status;
                          return (
                            <div className="flex items-center gap-1">
                              <select
                                value={draftStatus}
                                onChange={(e) => {
                                  const nextVal = e.target.value as LabOrderStatus;
                                  setDraftLabStatusMap((prev) => {
                                    const next = { ...prev };
                                    if (nextVal === order.status) {
                                      delete next[order.id];
                                    } else {
                                      next[order.id] = nextVal;
                                    }
                                    return next;
                                  });
                                }}
                                className={`border text-white text-xs rounded-lg py-1 px-2 focus:ring-1 focus:ring-sky-500 cursor-pointer ${
                                  isStatusDirty ? 'bg-amber-950/60 border-amber-500' : 'bg-slate-900 border-slate-700'
                                }`}
                              >
                                <option value="مرسلة للمعمل الخارجي">مرسلة للمعمل الخارجي</option>
                                <option value="قيد التصنيع والقص بالمعمل">قيد التصنيع والقص بالمعمل</option>
                                <option value="وصلت من المعمل وفحص الجودة">وصلت من المعمل وفحص الجودة</option>
                                <option value="جاهزة للتسليم للعميل">جاهزة للتسليم للعميل</option>
                                <option value="تم التسليم للعميل">تم التسليم للعميل</option>
                                <option value="ملغاة">ملغاة</option>
                              </select>
                              {isStatusDirty && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onUpdateLabOrderStatus(order.id, draftStatus);
                                    setDraftLabStatusMap((prev) => {
                                      const next = { ...prev };
                                      delete next[order.id];
                                      return next;
                                    });
                                    onShowToast('تم حفظ حالة طلبية المعمل بنجاح', 'success');
                                  }}
                                  className="py-1 px-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap"
                                >
                                  💾 حفظ
                                </button>
                              )}
                            </div>
                          );
                        })()}

                        {/* Direct WhatsApp button */}
                        <button
                          type="button"
                          onClick={() => handleSendLabOrderNotification(order)}
                          className="py-1 px-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center gap-1 transition cursor-pointer active:scale-95"
                          title="إرسال إشعار للعميل عبر الواتساب"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>إشعار واتساب</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 2. Live Overdue Invoices Quick Actions Section (Admin only) */}
        {isAdmin && (filterType === 'all' || filterType === 'overdue_debt') && liveOverdueInvoices.length > 0 && (
          <div className="bg-rose-950/20 border border-rose-800/40 rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-rose-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>فواتير آجلة متأخرة عن موعد السداد المحدد:</span>
              </h4>
              <span className="text-[10px] text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-full font-mono font-bold">
                {liveOverdueInvoices.length} فواتير
              </span>
            </div>

            <div className="space-y-2">
              {liveOverdueInvoices.map((inv) => (
                <div
                  key={inv.id}
                  className="bg-slate-900/90 border border-slate-800/80 rounded-xl p-2.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">{inv.customerName}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{inv.invoiceNumber}</span>
                      <span className="text-[10px] text-slate-400">({inv.branchName})</span>
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-2">
                      <span>المتبقي المستحق: <strong className="text-rose-400 font-mono">{inv.remainingYER.toLocaleString()} ر.ي</strong></span>
                      <span>•</span>
                      <span>تاريخ الاستحقاق: <strong className="text-slate-300 font-mono">{inv.dueDate}</strong></span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleSendReminder(inv)}
                    className="py-1 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer active:scale-95 shrink-0"
                    title="إرسال تذكير بالسداد عبر الواتساب"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>تذكير واتساب</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. Live Unconfirmed Bank Transfers Actions Section */}
        {(filterType === 'all' || filterType === 'bank_unconfirmed' || filterType === 'deposits_approvals') && liveUnconfirmedDeposits.length > 0 && (
          <div className="bg-purple-950/20 border border-purple-800/40 rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                <Landmark className="w-4 h-4 text-purple-400 shrink-0" />
                <span>إيداعات وتحويلات بنكية بانتظار التأكيد والمطابقة:</span>
              </h4>
              <span className="text-[10px] text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-full font-mono font-bold">
                {liveUnconfirmedDeposits.length} تحويلات
              </span>
            </div>

            <div className="space-y-2">
              {liveUnconfirmedDeposits.map((dep) => (
                <div
                  key={dep.id}
                  className="bg-slate-900/90 border border-slate-800/80 rounded-xl p-2.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-white">{dep.branchManagerName || dep.depositorName}</span>
                      <span className="text-[10px] text-sky-400 font-semibold">{dep.bankName}</span>
                      <span className="text-[10px] text-slate-400 font-mono">مرجع: {dep.referenceNumber}</span>
                      {dep.branchName && (
                        <span className="text-[10px] text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded font-bold">
                          🏢 {dep.branchName}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-2">
                      <span>
                        المبلغ:{' '}
                        <strong className="text-amber-400 font-mono">
                          {dep.currency && dep.currency !== 'YER' && typeof dep.amountInCurrency === 'number'
                            ? `${dep.amountInCurrency.toLocaleString()} ${dep.currency} (≈ ${dep.amountYER.toLocaleString()} ر.ي)`
                            : `${dep.amountYER.toLocaleString()} ر.ي`}
                        </strong>
                      </span>
                      <span>•</span>
                      <span>التاريخ: <strong className="text-slate-300 font-mono">{dep.remittanceDate || dep.date}</strong></span>
                    </div>
                  </div>

                  {isAdmin ? (
                    <button
                      type="button"
                      onClick={() => onConfirmDeposit(dep.id)}
                      className="py-1 px-3 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer active:scale-95 shrink-0"
                      title="تأكيد ومطابقة الإيداع في كشف الحساب البنكي"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>تأكيد الإيداع الآن</span>
                    </button>
                  ) : (
                    <span className="text-[10px] px-2 py-1 rounded-lg bg-purple-500/15 text-purple-200 border border-purple-500/30 font-bold shrink-0">
                      ⏳ بانتظار تأكيد المحاسب
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. Live Pending Medical Insurance Claims Section (Admin only) */}
        {isAdmin && (filterType === 'all' || filterType === 'insurance_pending') && livePendingInsuranceClaims.length > 0 && (
          <div className="bg-teal-950/20 border border-teal-800/40 rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-teal-300 flex items-center gap-1.5">
                <span className="text-sm">🛡️</span>
                <span>مطالبات التأمين الطبي بانتظار الرفع والاعتماد:</span>
              </h4>
              <span className="text-[10px] text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded-full font-mono font-bold">
                {livePendingInsuranceClaims.length} مطالبات
              </span>
            </div>

            <div className="space-y-2">
              {livePendingInsuranceClaims.map((claim) => (
                <div
                  key={claim.id}
                  className="bg-slate-900/90 border border-slate-800/80 rounded-xl p-2.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">{claim.patientName}</span>
                      <span className="text-[10px] text-teal-300 font-semibold">{claim.insuranceCompanyName}</span>
                      <span className="text-[10px] text-slate-400 font-mono">رقم المطالبة: #{claim.claimNumber}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-2">
                      <span>كود الموافقة: <strong className="text-slate-300 font-mono">{claim.approvalNumber || 'قيد الاعتماد'}</strong></span>
                      <span>•</span>
                      <span>صافي المطالبة: <strong className="text-teal-400 font-mono">{claim.insuranceNetClaimYER.toLocaleString()} ر.ي</strong></span>
                      <span>•</span>
                      <span>التاريخ: <strong className="text-slate-300 font-mono">{claim.approvalDate}</strong></span>
                    </div>
                  </div>

                  <span className="text-[11px] text-teal-300 bg-teal-900/40 border border-teal-700/50 px-2.5 py-1 rounded-lg shrink-0">
                    بانتظار الرفع للشركة
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Audit Alerts, Branch Reminders & Deposit Confirmations List */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-300">
              {isAdmin ? 'سجل الإشعارات والتنبيهات المسجلة:' : 'سجل إشعارات وتذكيرات الفرع:'}
            </h4>
            <span className="text-[10px] text-slate-400 font-mono">
              ({filteredAlerts.length} سجل)
            </span>
          </div>
          {filteredAlerts.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-xs bg-slate-950/40 rounded-2xl border border-dashed border-slate-800">
              لا توجد إشعارات أو تذكيرات مسجلة في هذا التصنيف حالياً.
            </div>
          ) : (
            filteredAlerts.map((alert) => {
              const isUnread = !alert.isResolved && alert.isRead !== true;
              return (
                <div
                  key={alert.id}
                  className={`p-3.5 rounded-2xl border transition text-xs space-y-2 ${
                    alert.isResolved
                      ? 'bg-emerald-950/15 border-emerald-800/45'
                      : alert.type === 'deposit_confirmed' || alert.type === 'accounting_approval'
                      ? 'bg-emerald-950/25 border-emerald-700/45'
                      : alert.severity === 'critical'
                      ? 'bg-rose-950/30 border-rose-800/50'
                      : alert.severity === 'warning'
                      ? 'bg-amber-950/30 border-amber-800/50'
                      : 'bg-slate-900/90 border-slate-800'
                  } ${isUnread ? 'ring-1 ring-sky-400/35' : ''}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isUnread && (
                        <span className="px-1.5 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-200 text-[10px] font-bold">
                          🔵 جديد
                        </span>
                      )}
                      <span className="font-bold text-white text-sm">{alert.title}</span>
                      {getSeverityBadge(alert.severity)}
                      {alert.branchName && (
                        <span className="px-1.5 py-0.5 rounded-md bg-slate-800 text-sky-300 border border-slate-700 text-[10px] font-bold">
                          🏢 {alert.branchName}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">{alert.reminderAt || alert.date}</span>
                  </div>

                  <p className="text-slate-300 text-xs leading-relaxed">{alert.description}</p>

                  {(alert.customerName || alert.depositRef || alert.reminderAt || alert.isResolved) && (
                    <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-300">
                      {alert.customerName && (
                        <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800">
                          👤 العميل: <strong className="text-white">{alert.customerName}</strong>
                        </span>
                      )}
                      {alert.depositRef && (
                        <span className="px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-800/50 font-mono text-emerald-300">
                          🏦 مرجع الإيداع: {alert.depositRef}
                        </span>
                      )}
                      {alert.reminderAt && (
                        <span className="px-2 py-0.5 rounded bg-sky-950/60 border border-sky-800/50 font-mono text-sky-300">
                          ⏰ موعد التذكير: {alert.reminderAt}
                        </span>
                      )}
                      {alert.isResolved && (
                        <span className="px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-700/50 text-emerald-300">
                          ✅ سُوِّي بواسطة: <strong className="text-white">{alert.resolvedBy || 'المشرف'}</strong>
                          {alert.resolvedAt ? ` · ${alert.resolvedAt.slice(0, 16).replace('T', ' ')}` : ''}
                          {alert.resolutionNote ? ` — ${alert.resolutionNote}` : ''}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/60">
                    <span className="text-[11px] text-slate-400">
                      {alert.referenceId ? `المرجع: ${alert.referenceId}` : alert.actorName ? `بواسطة: ${alert.actorName}` : 'إشعار تلقائي'}
                    </span>

                    <div className="flex items-center gap-2">
                      {isUnread && onMarkAlertRead && (
                        <button
                          type="button"
                          onClick={() => onMarkAlertRead(alert.id)}
                          className="text-[11px] px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold cursor-pointer transition"
                        >
                          ✓ تحديد كمقروء
                        </button>
                      )}
                      {!alert.isResolved ? (
                        <button
                          type="button"
                          onClick={() => onResolveAlert(alert.id)}
                          className="text-xs text-sky-400 hover:text-sky-300 font-semibold flex items-center gap-1 cursor-pointer transition"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>تسوية</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          تمت التسوية (محفوظ للمراجعة)
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </Modal>
  );
};
