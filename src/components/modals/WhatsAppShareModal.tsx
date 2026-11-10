import React, { useState, useEffect } from 'react';
import {
  MessageCircle,
  Copy,
  ExternalLink,
  Check,
  X,
  Phone,
  Clock,
  Send,
  Sparkles,
  FileText,
  Calendar,
  AlertTriangle,
  Receipt
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { InvoiceRecord, CenterInfo } from '../../types';
import {
  whatsappTemplates,
  formatYemenPhone,
  OFFICIAL_STORE_WHATSAPP
} from '../../services/whatsappService';

export type WhatsAppTemplateType = 'new_invoice' | 'due_reminder' | 'order_ready' | 'receipt';

interface WhatsAppShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: InvoiceRecord | null;
  center: CenterInfo;
  initialTemplate?: WhatsAppTemplateType;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const WhatsAppShareModal: React.FC<WhatsAppShareModalProps> = ({
  isOpen,
  onClose,
  invoice,
  center,
  initialTemplate = 'new_invoice',
  onShowToast
}) => {
  const [selectedTemplate, setSelectedTemplate] = useState<WhatsAppTemplateType>(initialTemplate);
  const [targetPhone, setTargetPhone] = useState('');
  const [customMessage, setCustomMessage] = useState('');
  const [copied, setCopied] = useState(false);

  // Sync phone & template when invoice or initialTemplate changes
  useEffect(() => {
    if (invoice) {
      setTargetPhone(invoice.customerPhone || '770375650');
      setSelectedTemplate(initialTemplate);
      generateTemplateMessage(initialTemplate, invoice);
    }
  }, [invoice, initialTemplate, isOpen]);

  if (!isOpen || !invoice) return null;

  // Calculate days remaining to due date
  const calculateDaysRemaining = (): number | undefined => {
    if (!invoice.dueDate) return undefined;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(invoice.dueDate);
    due.setHours(0, 0, 0, 0);
    const diffTime = due.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const daysRemaining = calculateDaysRemaining();

  const generateTemplateMessage = (templateType: WhatsAppTemplateType, inv: InvoiceRecord) => {
    let msg = '';
    switch (templateType) {
      case 'new_invoice':
        msg = whatsappTemplates.newInvoice(inv, center);
        break;
      case 'due_reminder':
        msg = whatsappTemplates.dueReminder(inv, center, daysRemaining);
        break;
      case 'order_ready':
        msg = whatsappTemplates.orderReady(inv, center);
        break;
      case 'receipt':
        msg = whatsappTemplates.paymentReceipt(inv, inv.paidYER, center);
        break;
      default:
        msg = whatsappTemplates.newInvoice(inv, center);
    }
    setCustomMessage(msg);
  };

  const handleTemplateChange = (templateType: WhatsAppTemplateType) => {
    setSelectedTemplate(templateType);
    generateTemplateMessage(templateType, invoice);
  };

  const handleSendViaWhatsApp = () => {
    const formattedPhone = formatYemenPhone(targetPhone);
    const encoded = encodeURIComponent(customMessage);
    const waUrl = `https://wa.me/${formattedPhone}?text=${encoded}`;
    window.open(waUrl, '_blank');
    onShowToast(`تم فتح تطبيق واتساب لمراسلة العميل (${invoice.customerName})`, 'success');
    onClose();
  };

  const handleCopyMessage = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(customMessage);
        setCopied(true);
        onShowToast('تم نسخ نص الرسالة إلى الحافظة بنجاح', 'success');
        setTimeout(() => setCopied(false), 2000);
      }
    } catch (err) {
      onShowToast('تعذر نسخ الرسالة، يرجى تحديد النص يدوياً', 'error');
    }
  };

  const isInstallment = invoice.paymentTerm === 'دفعات مجدولة' || invoice.paymentTerm === 'أقساط';
  const hasRemaining = invoice.remainingYER > 0;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg">
      <div className="p-4 sm:p-6 space-y-4 text-right select-none" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                <span>مشاركة الفاتورة عبر واتساب (WhatsApp API)</span>
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  إشعار فوري
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                إرسال إشعارات الفواتير وتذكيرات الأقساط المستحقة مباشرة للعميل بنقرة واحدة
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

        {/* Invoice Summary Strip */}
        <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between flex-wrap gap-2 text-xs">
          <div>
            <span className="text-slate-400 block text-[10px]">العميل:</span>
            <span className="font-bold text-white text-sm">{invoice.customerName}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">رقم الفاتورة:</span>
            <span className="font-mono font-bold text-sky-400">{invoice.invoiceNumber}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">الإجمالي / الواصل:</span>
            <span className="font-mono text-emerald-400 font-bold">
              {invoice.totalYER.toLocaleString()} / {invoice.paidYER.toLocaleString()} ر.ي
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">المتبقي:</span>
            <span className={`font-mono font-bold ${hasRemaining ? 'text-amber-400' : 'text-slate-500'}`}>
              {invoice.remainingYER.toLocaleString()} ر.ي
            </span>
          </div>
          {invoice.dueDate && (
            <div>
              <span className="text-slate-400 block text-[10px]">تاريخ الاستحقاق:</span>
              <span className="font-mono font-bold text-rose-400">{invoice.dueDate}</span>
            </div>
          )}
        </div>

        {/* Template Selector Tabs */}
        <div>
          <label className="text-[11px] font-bold text-slate-300 block mb-1.5">
            اختر قالب الإشعار المطلوب إرساله للعميل:
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => handleTemplateChange('new_invoice')}
              className={`p-2.5 rounded-xl text-xs font-bold border transition text-center cursor-pointer flex flex-col items-center gap-1 ${
                selectedTemplate === 'new_invoice'
                  ? 'bg-sky-600/20 border-sky-500 text-sky-300 shadow-sm shadow-sky-600/30'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>إشعار الفاتورة</span>
            </button>

            <button
              type="button"
              onClick={() => handleTemplateChange('due_reminder')}
              className={`p-2.5 rounded-xl text-xs font-bold border transition text-center cursor-pointer flex flex-col items-center gap-1 relative ${
                selectedTemplate === 'due_reminder'
                  ? 'bg-amber-600/20 border-amber-500 text-amber-300 shadow-sm shadow-amber-600/30'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Clock className="w-4 h-4 text-amber-400" />
              <span>تذكير بالقسط</span>
              {isInstallment && hasRemaining && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleTemplateChange('order_ready')}
              className={`p-2.5 rounded-xl text-xs font-bold border transition text-center cursor-pointer flex flex-col items-center gap-1 ${
                selectedTemplate === 'order_ready'
                  ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300 shadow-sm shadow-emerald-600/30'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span>جاهز للاستلام</span>
            </button>

            <button
              type="button"
              onClick={() => handleTemplateChange('receipt')}
              className={`p-2.5 rounded-xl text-xs font-bold border transition text-center cursor-pointer flex flex-col items-center gap-1 ${
                selectedTemplate === 'receipt'
                  ? 'bg-purple-600/20 border-purple-500 text-purple-300 shadow-sm shadow-purple-600/30'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Receipt className="w-4 h-4 text-purple-400" />
              <span>سند سداد دفعة</span>
            </button>
          </div>
        </div>

        {/* Due Date Alert Banner if applicable */}
        {selectedTemplate === 'due_reminder' && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
            <div>
              <span className="font-bold">تذكير استحقاق الأقساط والآجل:</span>
              <span className="mr-1 text-slate-200">
                {daysRemaining !== undefined
                  ? daysRemaining === 0
                    ? 'يستحق القسط اليوم! موعد مناسب جداً لتذكير العميل بالسداد.'
                    : daysRemaining > 0
                    ? `متبقي ${daysRemaining} أيام على موعد القسط القادم (${invoice.dueDate}).`
                    : `تأخر موعد القسط بمقدار ${Math.abs(daysRemaining)} يوماً (${invoice.dueDate}).`
                  : 'تذكير بالرصيد المتبقي وطرق السداد المتاحة.'}
              </span>
            </div>
          </div>
        )}

        {/* Target WhatsApp Phone Field */}
        <div>
          <label className="text-[11px] font-bold text-slate-400 block mb-1">
            رقم جوال العميل (واتساب):
          </label>
          <div className="relative">
            <Phone className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={targetPhone}
              onChange={(e) => setTargetPhone(e.target.value)}
              placeholder="770375650"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-3 py-2 text-xs font-mono font-bold text-white text-left focus:outline-none focus:border-emerald-500"
            />
          </div>
          <span className="text-[10px] text-slate-500 block mt-1">
            سيتم تحويل الرقم تلقائياً إلى مفتاح اليمن الدولي: +{formatYemenPhone(targetPhone)}
          </span>
        </div>

        {/* Message Preview & Customization Textarea */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-[11px] font-bold text-slate-300">
              معاينة نص الرسالة (قابلة للتعديل والإضافة):
            </label>
            <button
              type="button"
              onClick={handleCopyMessage}
              className="text-[11px] text-sky-400 hover:text-sky-300 flex items-center gap-1 cursor-pointer font-bold"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'تم النسخ!' : 'نسخ النص'}</span>
            </button>
          </div>
          <textarea
            rows={8}
            value={customMessage}
            onChange={(e) => setCustomMessage(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-3 text-xs text-slate-200 font-sans leading-relaxed focus:outline-none focus:border-emerald-500 scrollbar-thin"
          />
        </div>

        {/* Bottom Actions */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
          >
            إلغاء
          </button>

          <button
            type="button"
            onClick={handleSendViaWhatsApp}
            className="py-2.5 px-6 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-black text-xs flex items-center gap-2 shadow-lg shadow-emerald-600/30 cursor-pointer active:scale-95"
          >
            <Send className="w-4 h-4" />
            <span>مشاركة وإرسال عبر واتساب الآن</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
