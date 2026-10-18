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
  Calendar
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
  UserRole
} from '../../types';

interface AuditControlCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  alerts: AuditAlert[];
  invoices: InvoiceRecord[];
  staff: StaffMember[];
  advances: StaffAdvanceRecord[];
  bankDeposits: BankDepositConfirmation[];
  cashTills: CashTillItem[];
  center: CenterInfo;
  currentUserRole: UserRole;
  onResolveAlert: (id: string) => void;
  onConfirmDeposit: (id: string) => void;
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
  center,
  currentUserRole,
  onResolveAlert,
  onConfirmDeposit,
  onShowToast
}) => {
  const [filterType, setFilterType] = useState<'all' | 'overdue_debt' | 'limit_exceeded' | 'bank_unconfirmed' | 'till_variance'>('all');

  // Compute live overdue invoices
  const todayStr = new Date().toISOString().slice(0, 10);
  const liveOverdueInvoices = invoices.filter((inv) => {
    if (inv.remainingYER <= 0) return false;
    if (inv.paymentTerm === 'نقداً') return false;
    if (!inv.dueDate) return false;
    return inv.dueDate <= todayStr;
  });

  // Compute live unconfirmed bank deposits
  const liveUnconfirmedDeposits = bankDeposits.filter((d) => d.status === 'بانتظار التأكيد');

  // Compute live staff exceeding limit
  const liveStaffExceedingLimit = staff.filter((s) => s.currentAdvanceBalanceYER > s.maxAdvanceLimitYER);

  // Filter alerts
  const filteredAlerts = alerts.filter((a) => {
    if (filterType === 'all') return true;
    return a.type === filterType;
  });

  // Direct WhatsApp Reminder for Overdue Customer
  const handleSendReminder = (inv: InvoiceRecord) => {
    const rawPhone = inv.customerPhone?.replace(/\D/g, '') || '';
    const targetPhone = rawPhone.length >= 9 ? (rawPhone.startsWith('967') ? rawPhone : `967${rawPhone}`) : '967770375650';

    const msg = `الأخ/الأخت: ${inv.customerName} المحترم/ة 🌸
تحية طيبة من إدارة *${center.name}* (صنعاء - شارع الزبيري).

نود تذكيركم بلطف بموعد استحقاق الدفعة المتبقية عن فاتورة رقم *${inv.invoiceNumber}*:
• إجمالي الفاتورة: ${inv.totalYER.toLocaleString()} ر.ي
• المبلغ المتبقي المستحق: *${inv.remainingYER.toLocaleString()} ر.ي*
• تاريخ الاستحقاق: ${inv.dueDate || 'مستحق حالياً'}

نقدر دوماً تعاونكم وثقتكم بنا. لأي استفسار أو تحويل بنكي/كريمي يرجى التواصل معنا على الرقم 967770375650.`;

    const encoded = encodeURIComponent(msg);
    window.open(`https://wa.me/${targetPhone}?text=${encoded}`, '_blank');
    onShowToast(`تم تجهيز رسالة التذكير بالواتساب للعميل: ${inv.customerName}`, 'info');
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
        {/* Top KPI Audit Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-rose-950/20 border border-rose-800/40 rounded-2xl p-3 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-rose-300 font-semibold block">دفعات آجلة متأخرة</span>
              <span className="text-xl font-black text-rose-400 font-mono">
                {liveOverdueInvoices.length} فواتير
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-400">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-amber-950/20 border border-amber-800/40 rounded-2xl p-3 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-amber-300 font-semibold block">تحويلات بنكية غير مؤكدة</span>
              <span className="text-xl font-black text-amber-400 font-mono">
                {liveUnconfirmedDeposits.length} تحويلات
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400">
              <Landmark className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-sky-950/20 border border-sky-800/40 rounded-2xl p-3 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-sky-300 font-semibold block">سلف ومسحوبات تجاوزت السقف</span>
              <span className="text-xl font-black text-sky-400 font-mono">
                {liveStaffExceedingLimit.length} موظفين
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-sky-500/10 text-sky-400">
              <UserCheck className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-950/60 rounded-2xl border border-slate-800 text-xs">
          <button
            onClick={() => setFilterType('all')}
            className={`py-1.5 px-3 rounded-xl transition cursor-pointer font-bold ${
              filterType === 'all' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            جميع التنبيهات ({alerts.length})
          </button>
          <button
            onClick={() => setFilterType('overdue_debt')}
            className={`py-1.5 px-3 rounded-xl transition cursor-pointer font-bold ${
              filterType === 'overdue_debt' ? 'bg-rose-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            تأخر الآجل ({alerts.filter((a) => a.type === 'overdue_debt').length})
          </button>
          <button
            onClick={() => setFilterType('bank_unconfirmed')}
            className={`py-1.5 px-3 rounded-xl transition cursor-pointer font-bold ${
              filterType === 'bank_unconfirmed' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            تحويلات غير مؤكدة ({alerts.filter((a) => a.type === 'bank_unconfirmed').length})
          </button>
          <button
            onClick={() => setFilterType('limit_exceeded')}
            className={`py-1.5 px-3 rounded-xl transition cursor-pointer font-bold ${
              filterType === 'limit_exceeded' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            سقف السلف والمسحوبات ({alerts.filter((a) => a.type === 'limit_exceeded').length})
          </button>
          <button
            onClick={() => setFilterType('till_variance')}
            className={`py-1.5 px-3 rounded-xl transition cursor-pointer font-bold ${
              filterType === 'till_variance' ? 'bg-teal-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            فوارق الصناديق ({alerts.filter((a) => a.type === 'till_variance').length})
          </button>
        </div>

        {/* Live Overdue Invoices Quick Actions Section */}
        {liveOverdueInvoices.length > 0 && (
          <div className="bg-rose-950/20 border border-rose-800/40 rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-rose-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>فواتير آجلة متأخرة عن موعد السداد المحدد:</span>
              </h4>
              <span className="text-[10px] text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-full font-mono">
                {liveOverdueInvoices.length} فواتير
              </span>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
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

        {/* Live Unconfirmed Bank Transfers Actions Section */}
        {liveUnconfirmedDeposits.length > 0 && (
          <div className="bg-amber-950/20 border border-amber-800/40 rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <Landmark className="w-4 h-4 text-amber-400 shrink-0" />
                <span>إيداعات وتحويلات بنكية بانتظار التأكيد والمطابقة:</span>
              </h4>
              <span className="text-[10px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full font-mono">
                {liveUnconfirmedDeposits.length} تحويلات
              </span>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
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
