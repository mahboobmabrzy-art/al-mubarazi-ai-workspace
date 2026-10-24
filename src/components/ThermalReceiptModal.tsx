import React, { useEffect, useState } from 'react';
import {
  Printer,
  MessageCircle,
  X,
  ShieldCheck,
  Link2,
  Copy,
  CheckCircle2,
  Wrench,
  AlertCircle
} from 'lucide-react';
import { InvoiceRecord, CenterInfo } from '../types';
import {
  buildWhatsAppLink,
  whatsappTemplates,
  copyTrackingLinkToClipboard,
  OFFICIAL_STORE_WHATSAPP
} from '../services/whatsappService';

interface ThermalReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: InvoiceRecord | null;
  center: CenterInfo;
}

export const ThermalReceiptModal: React.FC<ThermalReceiptModalProps> = ({
  isOpen,
  onClose,
  invoice,
  center
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const originalStyle = window.getComputedStyle(document.body).overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalStyle;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsAppSend = () => {
    const msg =
      invoice.status === 'قيد التجهيز في الورشة'
        ? whatsappTemplates.orderInWorkshop(invoice, center)
        : whatsappTemplates.orderReady(invoice, center);
    const link = buildWhatsAppLink(invoice.customerPhone, msg);
    window.open(link, '_blank');
  };

  const handleCopyTracking = async () => {
    await copyTrackingLinkToClipboard(invoice.invoiceNumber, invoice.customerName, invoice.remainingYER);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/85 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm max-h-[92vh] flex flex-col bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden text-right"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header with Prominent Close Button */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div>
            <h3 className="font-black text-white text-base">فاتورة وسند حراري</h3>
            <p className="text-[11px] text-sky-400 font-mono">{invoice.invoiceNumber}</p>
          </div>

          {/* Prominent Close Button (×) */}
          <button
            onClick={onClose}
            aria-label="إغلاق النافذة"
            title="إغلاق النافذة والعودة"
            className="modal-close-button"
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>

        {/* Scrollable Printable Thermal Paper Preview */}
        <div className="p-4 overflow-y-auto flex-1 bg-slate-950/40">
          <div
            id="thermal-receipt-printable"
            className="bg-white text-slate-900 p-4 rounded-xl shadow-lg border border-slate-300 font-mono text-xs leading-relaxed max-w-[340px] mx-auto"
          >
            {/* Thermal Header */}
            <div className="text-center pb-3 border-b-2 border-dashed border-slate-400 mb-3 space-y-1">
              <h2 className="font-black text-base text-slate-900 tracking-wide">
                {center.name || 'المبرزي للبصريات والسمعيات'}
              </h2>
              <p className="text-[11px] text-sky-800 font-bold">النظام المؤسسي VIP - بصريات وسمعيات</p>
              <p className="text-[10px] text-slate-600 font-sans">النظام المحاسبي المركزي الموحد</p>
              <div className="text-[10px] text-slate-800 pt-1 font-sans flex justify-center gap-3 font-bold">
                <span>هاتف: 733367588</span>
                <span>خدمة العملاء: 770375650</span>
              </div>
            </div>

            {/* Invoice Meta */}
            <div className="text-[11px] space-y-1 pb-2 border-b border-slate-300 mb-2">
              <div className="flex justify-between">
                <span className="text-slate-600">رقم الفاتورة:</span>
                <span className="font-bold">{invoice.invoiceNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">الفرع:</span>
                <span className="font-bold text-slate-800">{invoice.branchName || 'فرع الزبيري الرئيسي'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">التاريخ:</span>
                <span>{invoice.createdAt}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">العميل:</span>
                <span className="font-bold">{invoice.customerName}</span>
              </div>
              {invoice.customerGroupName && (
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-600">المجموعة:</span>
                  <span className="text-slate-700 font-sans">{invoice.customerGroupName}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-600">طبيعة الفاتورة:</span>
                <span className="font-black text-slate-900">
                  {invoice.paymentTerm === 'أقساط'
                    ? 'مبيعات بالأقساط'
                    : invoice.paymentTerm === 'آجل'
                    ? 'مبيعات آجلة'
                    : 'مبيعات نقدية'}
                </span>
              </div>
              {invoice.paidYER > 0 && (
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-600">جهة استلام الواصل:</span>
                  <span className="text-slate-800 font-semibold truncate max-w-[180px]">
                    {invoice.paymentChannelType === 'صندوق_نقدي'
                      ? invoice.cashTillName || 'صندوق الفرع'
                      : invoice.bankAccountName || 'حساب بنكي'}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-600">حالة التجهيز:</span>
                <span className={`font-bold ${invoice.status === 'قيد التجهيز في الورشة' ? 'text-amber-700' : 'text-emerald-700'}`}>
                  {invoice.status}
                </span>
              </div>
            </div>

            {/* Items Table */}
            <div className="mb-3">
              <div className="border-b border-slate-400 pb-1 mb-1 font-bold flex justify-between text-[11px]">
                <span>الصنف / البيان</span>
                <span>المجموع</span>
              </div>
              <div className="space-y-1.5">
                {invoice.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-start text-[10px] leading-tight">
                    <div className="flex-1 pl-2">
                      <p className="font-bold">{item.productName}</p>
                      <p className="text-slate-500 font-sans">
                        {item.quantity} × {item.unitPriceYER.toLocaleString()} ر.ي
                      </p>
                    </div>
                    <span className="font-bold whitespace-nowrap">
                      {item.totalYER.toLocaleString()} ر.ي
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals Calculation */}
            <div className="border-t-2 border-dashed border-slate-400 pt-2 mb-3 space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-600">المجموع الفرعي:</span>
                <span>{invoice.subtotalYER.toLocaleString()} ر.ي</span>
              </div>
              {invoice.discountYER > 0 && (
                <div className="flex justify-between text-red-600">
                  <span>الخصم الممنوح:</span>
                  <span>- {invoice.discountYER.toLocaleString()} ر.ي</span>
                </div>
              )}
              <div className="flex justify-between text-xs font-black border-t border-slate-300 pt-1">
                <span>المبلغ الكلي:</span>
                <span className="text-slate-900">{invoice.totalYER.toLocaleString()} ر.ي</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded">
                <span>المبلغ الواصل (المدفوع):</span>
                <span>{invoice.paidYER.toLocaleString()} ر.ي</span>
              </div>
              
              {/* Highlighted Remaining Balance */}
              <div
                className={`flex justify-between font-black px-2 py-1 rounded-lg border ${
                  invoice.remainingYER > 0
                    ? 'text-red-700 bg-red-50 border-red-200'
                    : 'text-emerald-800 bg-emerald-50 border-emerald-200'
                }`}
              >
                <span>المبلغ الباقي (المتبقي):</span>
                <span className="text-sm font-bold">{invoice.remainingYER.toLocaleString()} ر.ي</span>
              </div>

              {/* Installments Breakdown if Applicable */}
              {invoice.paymentTerm === 'أقساط' && invoice.installmentDetails && invoice.remainingYER > 0 && (
                <div className="p-2 bg-amber-50 rounded border border-amber-200 text-[10px] space-y-0.5 text-amber-900 mt-1">
                  <div className="flex justify-between font-bold">
                    <span>عدد الأقساط:</span>
                    <span>{invoice.installmentDetails.installmentsCount} أقساط ({invoice.installmentDetails.frequency})</span>
                  </div>
                  <div className="flex justify-between font-bold">
                    <span>قيمة كل قسط:</span>
                    <span>{invoice.installmentDetails.installmentAmountYER.toLocaleString()} ر.ي</span>
                  </div>
                  {invoice.installmentDetails.nextDueDate && (
                    <div className="flex justify-between text-slate-700">
                      <span>تاريخ استحقاق أول قسط:</span>
                      <span>{invoice.installmentDetails.nextDueDate}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Deferred / Credit Due Date if Applicable */}
              {invoice.paymentTerm === 'آجل' && invoice.dueDate && invoice.remainingYER > 0 && (
                <div className="p-1.5 bg-purple-50 rounded border border-purple-200 text-[10px] text-purple-900 flex justify-between font-bold">
                  <span>تاريخ سداد المبلغ الآجل:</span>
                  <span>{invoice.dueDate}</span>
                </div>
              )}
            </div>

            {/* Direct WhatsApp Tracking Notification Info */}
            <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-center space-y-1 mb-2 font-sans">
              <span className="text-[10px] text-slate-700 font-bold block">
                📲 تتبع حالة طلبك بالورشة الفنية مباشرة عبر الواتساب:
              </span>
              <span className="text-[11px] font-black text-emerald-800 font-mono block dir-ltr">
                wa.me/{OFFICIAL_STORE_WHATSAPP}
              </span>
            </div>

            {/* Footer QR / Barcode & Terms */}
            <div className="text-center pt-2 border-t border-slate-300 space-y-1.5">
              <div className="flex justify-center my-1">
                {/* SVG QR Code Simulation */}
                <div className="w-20 h-20 bg-slate-100 border border-slate-300 p-1 rounded flex items-center justify-center">
                  <svg viewBox="0 0 100 100" className="w-full h-full text-slate-800">
                    <rect x="10" y="10" width="25" height="25" fill="currentColor"/>
                    <rect x="15" y="15" width="15" height="15" fill="white"/>
                    <rect x="18" y="18" width="9" height="9" fill="currentColor"/>
                    
                    <rect x="65" y="10" width="25" height="25" fill="currentColor"/>
                    <rect x="70" y="15" width="15" height="15" fill="white"/>
                    <rect x="73" y="18" width="9" height="9" fill="currentColor"/>
                    
                    <rect x="10" y="65" width="25" height="25" fill="currentColor"/>
                    <rect x="15" y="70" width="15" height="15" fill="white"/>
                    <rect x="18" y="73" width="9" height="9" fill="currentColor"/>

                    <rect x="45" y="20" width="10" height="20" fill="currentColor"/>
                    <rect x="40" y="50" width="20" height="10" fill="currentColor"/>
                    <rect x="65" y="65" width="15" height="15" fill="currentColor"/>
                    <rect x="85" y="45" width="8" height="30" fill="currentColor"/>
                  </svg>
                </div>
              </div>
              <p className="text-[9px] text-slate-500 font-sans">
                الضمان سارٍ بموجب هذه الفاتورة • شكراً لاختياركم المبرزي للبصريات والسمعيات
              </p>
              <p className="text-[8px] text-slate-400 font-sans">
                صنعاء - شارع الزبيري | 733367588 - 770375650
              </p>
            </div>
          </div>
        </div>

        {/* Modal Action Controls */}
        <div className="p-3 bg-slate-900 border-t border-slate-800 space-y-2">
          <div className="flex gap-2">
            <button
              onClick={handlePrint}
              className="flex-1 py-2 px-3 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition flex items-center justify-center gap-1.5 text-xs cursor-pointer border border-slate-700"
            >
              <Printer className="w-4 h-4 text-sky-400" />
              <span>طباعة 80mm</span>
            </button>

            <button
              onClick={handleWhatsAppSend}
              className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition flex items-center justify-center gap-1.5 text-xs cursor-pointer shadow-lg shadow-emerald-600/20"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{invoice.status === 'قيد التجهيز في الورشة' ? 'إشعار الورشة' : 'إشعار جاهز'}</span>
            </button>
          </div>

          {/* Copy Direct Tracking Link for Customer */}
          <button
            onClick={handleCopyTracking}
            className="w-full py-2 px-3 bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold rounded-xl transition flex items-center justify-center gap-1.5 text-xs cursor-pointer border border-sky-800/60"
          >
            {copied ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-300">تم نسخ رابط تتبع الطلب لواتساب 967770375650 بنجاح!</span>
              </>
            ) : (
              <>
                <Link2 className="w-4 h-4 text-sky-400" />
                <span>توليد ونسخ رابط المتابعة المباشر عبر الواتساب (967770375650)</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
