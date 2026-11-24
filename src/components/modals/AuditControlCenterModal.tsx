import React, { useState } from 'react';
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
  InsuranceClaimRecord
} from '../../types';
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
  center: CenterInfo;
  currentUserRole: UserRole;
  onResolveAlert: (id: string) => void;
  onConfirmDeposit: (id: string) => void;
  onUpdateLabOrderStatus?: (orderId: string, newStatus: LabOrderStatus) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const AuditControlCenterModal: React.FC<AuditControlCenterModalProps> = ({
  isOpen,
  onClose,
  alerts,
  invoices,
  staff,
  advances,
  bankDeposits,
  cashTills,
  labOrders = [],
  insuranceClaims = [],
  center,
  currentUserRole,
  onResolveAlert,
  onConfirmDeposit,
  onUpdateLabOrderStatus,
  onShowToast
}) => {
  const [filterType, setFilterType] = useState<
    'all' | 'lab_overdue' | 'overdue_debt' | 'bank_unconfirmed' | 'insurance_pending' | 'limit_exceeded' | 'till_variance'
  >('all');

  // Compute live smart alerts
  const todayStr = new Date().toISOString().slice(0, 10);

  // 1. Live overdue invoices
  const liveOverdueInvoices = invoices.filter((inv) => {
    if (inv.remainingYER <= 0) return false;
    if (inv.paymentTerm === 'نقداً') return false;
    if (!inv.dueDate) return false;
    return inv.dueDate <= todayStr;
  });

  // 2. Live unconfirmed bank deposits
  const liveUnconfirmedDeposits = bankDeposits.filter((d) => d.status === 'بانتظار التأكيد');

  // 3. Live overdue external lab orders
  const liveOverdueLabOrders = labOrders.filter(
    (o) => o.status !== 'تم التسليم للعميل' && o.expectedDeliveryDate < todayStr
  );

  // 4. Live due today lab orders
  const liveDueTodayLabOrders = labOrders.filter(
    (o) => o.status !== 'تم التسليم للعميل' && o.expectedDeliveryDate === todayStr
  );

  // 5. Live pending insurance claims
  const livePendingInsuranceClaims = insuranceClaims.filter(
    (c) => c.claimStatus === 'جديدة - بانتظار الرفع'
  );

  // 6. Live staff exceeding advance limit
  const liveStaffExceedingLimit = staff.filter((s) => s.currentAdvanceBalanceYER > s.maxAdvanceLimitYER);

  // Filter alerts
  const filteredAlerts = alerts.filter((a) => {
    if (filterType === 'all') return true;
    return a.type === filterType;
  });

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
      branchName: 'كافة الفروع',
      totalAlerts:
        liveOverdueInvoices.length +
        liveUnconfirmedDeposits.length +
        liveOverdueLabOrders.length +
        livePendingInsuranceClaims.length +
        alerts.filter((a) => !a.isResolved).length,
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
      onClose={onClose}
      title="الآلية الرقابية الذكية ونظام التنبيهات الفورية"
      subtitle="نظام رصد الالتزام بالصلاحيات، كشف فروقات الصناديق، وتتبع الدفعات المتأخرة والتحويلات المعلقة"
      icon={<ShieldAlert className="w-5 h-5 text-amber-400" />}
      maxWidth="lg"
    >
      <div className="space-y-4 text-right">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/70 border border-emerald-500/25 rounded-2xl px-3.5 py-2.5">
          <span className="text-xs font-bold text-slate-200">
            📲 إرسال ملخص التنبيهات والإشعارات الإدارية مباشرة عبر الواتساب:
          </span>
          <button
            type="button"
            onClick={handleShareAlertsDigestWhatsApp}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 transition"
          >
            <span>📲</span>
            <span>مشاركة ملخص التنبيهات واتساب</span>
          </button>
        </div>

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
            onClick={() => setFilterType('all')}
            className={`py-1.5 px-3 rounded-xl transition cursor-pointer font-bold whitespace-nowrap ${
              filterType === 'all' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            جميع التنبيهات ({alerts.length + liveOverdueInvoices.length + liveOverdueLabOrders.length + liveDueTodayLabOrders.length + liveUnconfirmedDeposits.length + livePendingInsuranceClaims.length})
          </button>
          <button
            onClick={() => setFilterType('lab_overdue')}
            className={`py-1.5 px-3 rounded-xl transition cursor-pointer font-bold whitespace-nowrap flex items-center gap-1 ${
              filterType === 'lab_overdue' ? 'bg-rose-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>🔬 طلبيات المعامل</span>
            <span className="font-mono">({liveOverdueLabOrders.length + liveDueTodayLabOrders.length})</span>
          </button>
          <button
            onClick={() => setFilterType('overdue_debt')}
            className={`py-1.5 px-3 rounded-xl transition cursor-pointer font-bold whitespace-nowrap flex items-center gap-1 ${
              filterType === 'overdue_debt' ? 'bg-rose-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>⏳ دفعات الآجل</span>
            <span className="font-mono">({liveOverdueInvoices.length})</span>
          </button>
          <button
            onClick={() => setFilterType('bank_unconfirmed')}
            className={`py-1.5 px-3 rounded-xl transition cursor-pointer font-bold whitespace-nowrap flex items-center gap-1 ${
              filterType === 'bank_unconfirmed' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>🏦 تحويلات غير مؤكدة</span>
            <span className="font-mono">({liveUnconfirmedDeposits.length})</span>
          </button>
          <button
            onClick={() => setFilterType('insurance_pending')}
            className={`py-1.5 px-3 rounded-xl transition cursor-pointer font-bold whitespace-nowrap flex items-center gap-1 ${
              filterType === 'insurance_pending' ? 'bg-teal-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>🛡️ مطالبات التأمين</span>
            <span className="font-mono">({livePendingInsuranceClaims.length})</span>
          </button>
          <button
            onClick={() => setFilterType('till_variance')}
            className={`py-1.5 px-3 rounded-xl transition cursor-pointer font-bold whitespace-nowrap flex items-center gap-1 ${
              filterType === 'till_variance' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>💵 فوارق الصناديق</span>
            <span className="font-mono">({alerts.filter((a) => a.type === 'till_variance').length})</span>
          </button>
        </div>

        {/* 1. Live Overdue & Due-Today Lab Orders Section (طلبيات المعامل الخارجية) */}
        {(filterType === 'all' || filterType === 'lab_overdue') && (liveOverdueLabOrders.length > 0 || liveDueTodayLabOrders.length > 0) && (
          <div className="bg-rose-950/25 border border-rose-800/50 rounded-2xl p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-rose-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>تنبيهات طلبيات المعامل الخارجية (عدسات مفصلة / أجهزة سمعية):</span>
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
              </div>
            </div>

            <div className="space-y-2.5">
              {[...liveOverdueLabOrders, ...liveDueTodayLabOrders].map((order) => {
                const isOverdue = order.expectedDeliveryDate < todayStr;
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
                          <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold ${
                            isOverdue ? 'bg-rose-600 text-white' : 'bg-amber-600 text-white'
                          }`}>
                            {isOverdue ? '⚠️ متأخرة عن الموعد' : '⏰ موعد التسليم اليوم'}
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
                        {/* Status progression select */}
                        {onUpdateLabOrderStatus && (
                          <select
                            value={order.status}
                            onChange={(e) => onUpdateLabOrderStatus(order.id, e.target.value as LabOrderStatus)}
                            className="bg-slate-900 border border-slate-700 text-white text-xs rounded-lg py-1 px-2 focus:ring-1 focus:ring-sky-500 cursor-pointer"
                          >
                            <option value="مرسلة للمعمل الخارجي">مرسلة للمعمل الخارجي</option>
                            <option value="قيد التصنيع والقص بالمعمل">قيد التصنيع والقص بالمعمل</option>
                            <option value="وصلت من المعمل وفحص الجودة">وصلت من المعمل وفحص الجودة</option>
                            <option value="جاهزة للتسليم للعميل">جاهزة للتسليم للعميل</option>
                            <option value="تم التسليم للعميل">تم التسليم للعميل</option>
                            <option value="ملغاة">ملغاة</option>
                          </select>
                        )}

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

        {/* 2. Live Overdue Invoices Quick Actions Section */}
        {(filterType === 'all' || filterType === 'overdue_debt') && liveOverdueInvoices.length > 0 && (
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
        {(filterType === 'all' || filterType === 'bank_unconfirmed') && liveUnconfirmedDeposits.length > 0 && (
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
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">{dep.depositorName}</span>
                      <span className="text-[10px] text-sky-400 font-semibold">{dep.bankName}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{dep.referenceNumber}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-2">
                      <span>المبلغ: <strong className="text-amber-400 font-mono">{dep.amountYER.toLocaleString()} ر.ي</strong></span>
                      <span>•</span>
                      <span>التاريخ: <strong className="text-slate-300 font-mono">{dep.date}</strong></span>
                    </div>
                  </div>

                  <button
                    onClick={() => onConfirmDeposit(dep.id)}
                    className="py-1 px-3 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer active:scale-95 shrink-0"
                    title="تأكيد ومطابقة الإيداع في كشف الحساب البنكي"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>تأكيد الإيداع الآن</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. Live Pending Medical Insurance Claims Section */}
        {(filterType === 'all' || filterType === 'insurance_pending') && livePendingInsuranceClaims.length > 0 && (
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

        {/* Audit Alerts List */}
        <div className="space-y-2.5">
          <h4 className="text-xs font-bold text-slate-300">سجل التنبيهات الرقابية المسجلة:</h4>
          {filteredAlerts.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-xs bg-slate-950/40 rounded-2xl border border-dashed border-slate-800">
              لا توجد تنبيهات رقابية مسجلة في هذا التصنيف حالياً. النظام يعمل بانضباط مالي تام.
            </div>
          ) : (
            filteredAlerts.map((alert) => (
              <div
                key={alert.id}
                className={`p-3.5 rounded-2xl border transition text-xs space-y-2 ${
                  alert.isResolved
                    ? 'bg-slate-900/40 border-slate-800/60 opacity-60'
                    : alert.severity === 'critical'
                    ? 'bg-rose-950/30 border-rose-800/50'
                    : alert.severity === 'warning'
                    ? 'bg-amber-950/30 border-amber-800/50'
                    : 'bg-slate-900/90 border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-sm">{alert.title}</span>
                    {getSeverityBadge(alert.severity)}
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">{alert.date}</span>
                </div>

                <p className="text-slate-300 text-xs leading-relaxed">{alert.description}</p>

                <div className="flex items-center justify-between pt-1 border-t border-slate-800/60">
                  <span className="text-[11px] text-slate-400">
                    {alert.referenceId ? `المرجع: ${alert.referenceId}` : 'رقابة تلقائية'}
                  </span>

                  {!alert.isResolved ? (
                    <button
                      onClick={() => onResolveAlert(alert.id)}
                      className="text-xs text-sky-400 hover:text-sky-300 font-semibold flex items-center gap-1 cursor-pointer transition"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>تسوية التنبيه (تمت المتابعة)</span>
                    </button>
                  ) : (
                    <span className="text-[11px] text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      تمت التسوية
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
};
