import React, { useState } from 'react';
import {
  Clock,
  MessageCircle,
  AlertTriangle,
  Search,
  CheckCircle2,
  Calendar,
  Phone,
  DollarSign,
  Send,
  X,
  Filter,
  UserCheck
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { InvoiceRecord, CenterInfo } from '../../types';
import {
  whatsappTemplates,
  formatYemenPhone,
  OFFICIAL_STORE_WHATSAPP
} from '../../services/whatsappService';

interface InstallmentsReminderCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoices: InvoiceRecord[];
  center: CenterInfo;
  onOpenWhatsAppShare: (invoice: InvoiceRecord, templateType?: 'new_invoice' | 'due_reminder') => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const InstallmentsReminderCenterModal: React.FC<InstallmentsReminderCenterModalProps> = ({
  isOpen,
  onClose,
  invoices,
  center,
  onOpenWhatsAppShare,
  onShowToast
}) => {
  const [filterType, setFilterType] = useState<'all' | 'due_today_overdue' | 'within_3_days' | 'within_7_days'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  if (!isOpen) return null;

  const todayStr = new Date().toISOString().slice(0, 10);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Invoices with pending balance and due dates or scheduled installments
  const installmentInvoices = invoices.filter(
    (inv) =>
      inv.remainingYER > 0 &&
      (inv.paymentTerm === 'دفعات مجدولة' ||
        inv.paymentTerm === 'أقساط' ||
        inv.paymentTerm === 'أجل' ||
        inv.paymentTerm === 'آجل' ||
        !!inv.dueDate)
  );

  const getDaysDiff = (dateStr?: string) => {
    if (!dateStr) return undefined;
    const due = new Date(dateStr);
    due.setHours(0, 0, 0, 0);
    const diffTime = due.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const filteredInvoices = installmentInvoices.filter((inv) => {
    const diff = getDaysDiff(inv.dueDate);
    const q = searchQuery.toLowerCase();
    const matchSearch =
      inv.customerName.includes(q) ||
      inv.customerPhone.includes(q) ||
      inv.invoiceNumber.toLowerCase().includes(q);

    if (!matchSearch) return false;

    if (filterType === 'due_today_overdue') {
      return diff !== undefined && diff <= 0;
    }
    if (filterType === 'within_3_days') {
      return diff !== undefined && diff >= 0 && diff <= 3;
    }
    if (filterType === 'within_7_days') {
      return diff !== undefined && diff >= 0 && diff <= 7;
    }
    return true;
  });

  const totalOutstandingYER = installmentInvoices.reduce((sum, i) => sum + i.remainingYER, 0);
  const overdueCount = installmentInvoices.filter((i) => {
    const d = getDaysDiff(i.dueDate);
    return d !== undefined && d < 0;
  }).length;
  const dueTodayCount = installmentInvoices.filter((i) => {
    const d = getDaysDiff(i.dueDate);
    return d !== undefined && d === 0;
  }).length;

  const handleQuickWhatsAppSend = (inv: InvoiceRecord) => {
    const diff = getDaysDiff(inv.dueDate);
    const msg = whatsappTemplates.dueReminder(inv, center, diff);
    const phone = formatYemenPhone(inv.customerPhone);
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
    onShowToast(`تم فتح واتساب لإرسال تذكير القسط للعميل (${inv.customerName})`, 'success');
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="2xl">
      <div className="p-4 sm:p-6 space-y-4 text-right select-none" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                <span>مركز تذكيرات الأقساط عبر واتساب (WhatsApp API)</span>
                <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                  متابعة التحصيل
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                متابعة مواعيد استحقاق أقساط العملاء وإرسال إشعارات التذكير التلقائية المباشرة
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition cursor-pointer active:scale-95 shadow-sm"
            >
              ← رجوع
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 flex items-center justify-center transition cursor-pointer active:scale-95"
              aria-label="إغلاق"
              title="إغلاق (×)"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Quick Stats Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
            <span className="text-[10px] text-slate-400 block">إجمالي ديون الأقساط</span>
            <span className="text-sm font-black font-mono text-amber-400">
              {totalOutstandingYER.toLocaleString()} ر.ي
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
            <span className="text-[10px] text-slate-400 block">عملاء الأقساط والآجل</span>
            <span className="text-sm font-black font-mono text-white">
              {installmentInvoices.length} عميل
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-amber-950/30 border border-amber-500/30">
            <span className="text-[10px] text-amber-400 block">مستحقة اليوم</span>
            <span className="text-sm font-black font-mono text-amber-300">
              {dueTodayCount} فاتورة
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-rose-950/30 border border-rose-500/30">
            <span className="text-[10px] text-rose-400 block">متأخرة عن السداد</span>
            <span className="text-sm font-black font-mono text-rose-300">
              {overdueCount} فاتورة
            </span>
          </div>
        </div>

        {/* Filter Bar & Search */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs font-bold scrollbar-none">
            <button
              onClick={() => setFilterType('all')}
              className={`py-1.5 px-3 rounded-xl transition cursor-pointer whitespace-nowrap ${
                filterType === 'all'
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-950 text-slate-400 hover:text-white'
              }`}
            >
              جميع الأقساط ({installmentInvoices.length})
            </button>
            <button
              onClick={() => setFilterType('due_today_overdue')}
              className={`py-1.5 px-3 rounded-xl transition cursor-pointer whitespace-nowrap ${
                filterType === 'due_today_overdue'
                  ? 'bg-amber-600 text-white'
                  : 'bg-slate-950 text-slate-400 hover:text-white'
              }`}
            >
              مستحقة اليوم ومتأخرة ({dueTodayCount + overdueCount})
            </button>
            <button
              onClick={() => setFilterType('within_3_days')}
              className={`py-1.5 px-3 rounded-xl transition cursor-pointer whitespace-nowrap ${
                filterType === 'within_3_days'
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-950 text-slate-400 hover:text-white'
              }`}
            >
              خلال 3 أيام
            </button>
            <button
              onClick={() => setFilterType('within_7_days')}
              className={`py-1.5 px-3 rounded-xl transition cursor-pointer whitespace-nowrap ${
                filterType === 'within_7_days'
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-950 text-slate-400 hover:text-white'
              }`}
            >
              خلال أسبوع
            </button>
          </div>

          <div className="relative max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث بالعميل، الهاتف، الفاتورة..."
              className="bg-slate-950 border border-slate-800 rounded-xl pr-8 pl-3 py-1.5 text-xs text-white placeholder:text-slate-500"
            />
          </div>
        </div>

        {/* Invoices List Table */}
        <div className="space-y-2 max-h-[400px] overflow-y-auto scrollbar-thin">
          {filteredInvoices.length === 0 ? (
            <div className="py-12 text-center text-slate-500 space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-500/50 mx-auto" />
              <p className="text-xs font-bold text-white">لا توجد أقساط مستحقة حالياً مطابقة للتصفية</p>
              <p className="text-[11px] text-slate-400">كافة العملاء مسددون أو لا توجد مواعيد استحقاق قريبة</p>
            </div>
          ) : (
            filteredInvoices.map((inv) => {
              const diff = getDaysDiff(inv.dueDate);
              const isOverdue = diff !== undefined && diff < 0;
              const isToday = diff !== undefined && diff === 0;
              const isSoon = diff !== undefined && diff > 0 && diff <= 3;

              return (
                <div
                  key={inv.id}
                  className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800/80 hover:border-amber-500/30 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-white text-sm">{inv.customerName}</span>
                      <span className="font-mono text-slate-400 text-xs">({inv.invoiceNumber})</span>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-300">{inv.branchName}</span>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-slate-400 flex-wrap">
                      <span className="flex items-center gap-1">
                        <Phone className="w-3 h-3 text-slate-500" />
                        <span className="font-mono">{inv.customerPhone}</span>
                      </span>
                      <span>·</span>
                      <span>طبيعة السداد: <strong className="text-sky-400">{inv.paymentTerm}</strong></span>
                      {inv.dueDate && (
                        <>
                          <span>·</span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-slate-500" />
                            <span>تاريخ الاستحقاق:</span>
                            <strong className="font-mono text-slate-200">{inv.dueDate}</strong>
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Financial amounts & Due Status Badge */}
                  <div className="flex items-center gap-3 self-end sm:self-auto shrink-0 flex-wrap">
                    <div className="text-left font-mono">
                      <div className="text-[10px] text-slate-400">المبلغ المتبقي:</div>
                      <div className="text-sm font-bold text-amber-400">
                        {inv.remainingYER.toLocaleString()} ر.ي
                      </div>
                    </div>

                    {/* Status Badge */}
                    <div>
                      {isOverdue && (
                        <span className="px-2.5 py-1 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 font-bold text-[10px] block text-center">
                          متأخر {Math.abs(diff!)} يوم
                        </span>
                      )}
                      {isToday && (
                        <span className="px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold text-[10px] block text-center animate-pulse">
                          يستحق اليوم
                        </span>
                      )}
                      {isSoon && (
                        <span className="px-2.5 py-1 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-300 font-bold text-[10px] block text-center">
                          متبقي {diff} أيام
                        </span>
                      )}
                      {diff !== undefined && diff > 3 && (
                        <span className="px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 font-bold text-[10px] block text-center">
                          بعد {diff} يوماً
                        </span>
                      )}
                    </div>

                    {/* Action: Direct WhatsApp Dispatch & Custom Share */}
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleQuickWhatsAppSend(inv)}
                        className="py-1.5 px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition active:scale-95"
                        title="إرسال تذكير مباشر بالواتساب للعميل"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>إرسال تذكير</span>
                      </button>

                      <button
                        onClick={() => onOpenWhatsAppShare(inv, 'due_reminder')}
                        className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
                        title="تخصيص ومعاينة الرسالة قبل الإرسال"
                      >
                        <MessageCircle className="w-4 h-4 text-sky-400" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Bottom Close */}
        <div className="flex justify-end pt-3 border-t border-slate-800">
          <button
            onClick={onClose}
            className="py-2 px-5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </Modal>
  );
};
