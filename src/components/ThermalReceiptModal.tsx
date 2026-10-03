import React, { useState } from 'react';
import { BranchOrder } from '../types';
import {
  Printer,
  X,
  Share2,
  MessageCircle,
  FileSpreadsheet,
  CheckCircle2,
  ShieldCheck,
  Building2,
  Phone,
  MapPin,
  QrCode,
  Sparkles,
  Download,
  Copy,
  Check
} from 'lucide-react';

interface ThermalReceiptModalProps {
  order: BranchOrder;
  onClose: () => void;
  onSyncGoogleSheets?: (order: BranchOrder) => void;
}

export const ThermalReceiptModal: React.FC<ThermalReceiptModalProps> = ({
  order,
  onClose,
  onSyncGoogleSheets
}) => {
  const [copied, setCopied] = useState(false);
  const [synced, setSynced] = useState(order.syncedToGoogleSheets || false);

  const handlePrint = () => {
    window.print();
  };

  const handleShareWhatsApp = () => {
    let insuranceText = '';
    if (order.customerGroup === 'تأمين صحي' && order.insuranceDetails) {
      const ins = order.insuranceDetails;
      insuranceText = `\n📋 بيانات التأمين الصحي:\n- الشركة: ${ins.insuranceCompanyName}\n- رقم البطاقة: ${ins.insuranceCardNumber}\n- رقم الموافقة: ${ins.approvalReferenceNo}\n- تاريخ الموافقة: ${ins.approvalDate}\n- كود الإجراء: ${ins.procedureCode}\n- نسبة التحمل (${ins.patientCopayPercent}%): ${ins.patientCopayAmountYER.toLocaleString()} ريال\n- المطالبة التأمينية: ${ins.insuranceClaimAmountYER.toLocaleString()} ريال`;
    }

    const message = encodeURIComponent(
      `🧾 فاتورة مبيعات مركز المبرزي للبصريات والسمعيات\n📍 صنعاء - شارع الزبيري جوار مستشفى نور اليمن للعيون\n📞 تلفون: 733367588 | واتساب: 770375650\n--------------------------------\nرقم الفاتورة: ${order.invoiceNo}\nالعميل: ${order.customerName}\nالهاتف: ${order.customerPhone}\nفئة العميل: ${order.customerGroup}\nالفرع: ${order.branch}\nالصنف: ${order.items}\nالإجمالي: ${order.amountYER.toLocaleString()} ريال يمني\nطريقة السداد: ${order.paymentMethod}${insuranceText}\n\nشكراً لثقتكم بمركز المبرزي.`
    );
    window.open(`https://wa.me/967${order.customerPhone.replace(/^0+/, '')}?text=${message}`, '_blank');
  };

  const handleCopyText = () => {
    const text = `فاتورة رقم: ${order.invoiceNo} | العميل: ${order.customerName} | الهاتف: ${order.customerPhone} | المبلغ: ${order.amountYER.toLocaleString()} ريال | مركز المبرزي للبصريات والسمعيات (شارع الزبيري)`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSyncSheets = () => {
    setSynced(true);
    if (onSyncGoogleSheets) {
      onSyncGoogleSheets(order);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden animate-scaleUp my-8 flex flex-col">
        
        {/* Modal Action Bar (Not visible during print) */}
        <div className="p-4 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">معاينة وطباعة فاتورة الكاشير الحرارية</h3>
              <p className="text-[11px] text-slate-400">طابعة حرارية 80mm أو قياس A4 رسمي</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Buttons Toolbar */}
        <div className="p-3 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs print:hidden">
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold flex items-center gap-1.5 transition-all shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة كاشير</span>
            </button>

            <button
              onClick={handleShareWhatsApp}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-semibold flex items-center gap-1.5 transition-all border border-emerald-500/30"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>إرسال واتساب</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSyncSheets}
              className={`px-3 py-1.5 rounded-xl font-semibold flex items-center gap-1.5 transition-all border ${
                synced
                  ? 'bg-green-500/10 text-green-400 border-green-500/30'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-green-400" />
              <span>{synced ? 'مرحل لجداول Google' : 'ترحيل إلى Google Sheets'}</span>
            </button>

            <button
              onClick={handleCopyText}
              className="p-1.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white border border-slate-700"
              title="نسخ ملخص الفاتورة"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* THERMAL SLIP BODY (Target for print) */}
        <div className="p-6 bg-white text-slate-900 font-mono text-xs overflow-y-auto max-h-[70vh] selection:bg-slate-200">
          
          {/* Header */}
          <div className="text-center pb-4 border-b-2 border-dashed border-slate-400 space-y-1">
            <div className="font-black text-base text-slate-950 font-display">
              مركز المبرزي للبصريات والسمعيات
            </div>
            <div className="text-[11px] font-semibold text-slate-700">
              AL-MUBARAZI OPTICS & AUDIOLOGY CENTER
            </div>
            <div className="text-[10px] text-slate-600 flex items-center justify-center gap-1 mt-1">
              <MapPin className="w-3 h-3 text-slate-800 inline" />
              <span>صنعاء - شارع الزبيري - جوار مستشفى نور اليمن للعيون</span>
            </div>
            <div className="text-[10px] text-slate-700 font-bold flex items-center justify-center gap-3">
              <span>تلفون: 733367588</span>
              <span>•</span>
              <span>واتس: 770375650</span>
            </div>
            <div className="text-[9px] text-slate-500">
              قسم فحص النظر الكمبيوتري والعدسات والسماعات الرقمية
            </div>
          </div>

          {/* Invoice Meta */}
          <div className="py-3 border-b border-dashed border-slate-300 space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span className="font-bold">رقم الفاتورة:</span>
              <span className="font-bold text-slate-950">{order.invoiceNo}</span>
            </div>
            <div className="flex justify-between">
              <span>التاريخ والوقت:</span>
              <span>{order.timestamp} - 2026/09/29</span>
            </div>
            <div className="flex justify-between">
              <span>اسم العميل:</span>
              <span className="font-bold text-slate-950">{order.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span>هاتف العميل:</span>
              <span className="font-bold">{order.customerPhone}</span>
            </div>
            <div className="flex justify-between">
              <span>فئة العميل:</span>
              <span className="font-bold px-1.5 py-0.2 bg-slate-100 rounded border border-slate-300">
                {order.customerGroup}
              </span>
            </div>
            <div className="flex justify-between">
              <span>الفرع / الكاشير:</span>
              <span>{order.branch} ({order.employeeName})</span>
            </div>
          </div>

          {/* SPECIAL SECTION: HEALTH INSURANCE DETAILS IF APPLICABLE */}
          {order.customerGroup === 'تأمين صحي' && order.insuranceDetails && (
            <div className="py-3 border-b-2 border-dashed border-slate-400 bg-slate-50 p-2.5 rounded-lg my-2 space-y-1 text-[10.5px]">
              <div className="font-bold text-center border-b border-slate-300 pb-1 text-slate-900 flex items-center justify-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-700 inline" />
                <span>بيانات وثيقة التأمين الصحي المعتمدة</span>
              </div>
              <div className="flex justify-between pt-1">
                <span>الشركة المؤمنة:</span>
                <span className="font-bold text-slate-950">{order.insuranceDetails.insuranceCompanyName}</span>
              </div>
              <div className="flex justify-between">
                <span>الرقم التأميني (ID):</span>
                <span className="font-bold">{order.insuranceDetails.insuranceCardNumber}</span>
              </div>
              <div className="flex justify-between">
                <span>رقم وتاريخ الموافقة:</span>
                <span>{order.insuranceDetails.approvalReferenceNo} ({order.insuranceDetails.approvalDate})</span>
              </div>
              <div className="flex justify-between">
                <span>كود الإجراء / التشخيص:</span>
                <span className="font-mono">{order.insuranceDetails.procedureCode}</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>نسبة التحمل على المؤمن:</span>
                <span className="font-bold">{order.insuranceDetails.patientCopayPercent}%</span>
              </div>
              <div className="flex justify-between font-bold text-teal-800 border-t border-slate-200 pt-1">
                <span>مبلغ التحمل الواجب دفعه نقداً:</span>
                <span>{order.insuranceDetails.patientCopayAmountYER.toLocaleString()} ريال</span>
              </div>
              <div className="flex justify-between font-bold text-slate-700">
                <span>صافي مطالبة شركة التأمين:</span>
                <span>{order.insuranceDetails.insuranceClaimAmountYER.toLocaleString()} ريال</span>
              </div>
            </div>
          )}

          {/* Items Breakdown Table */}
          <div className="py-3 border-b-2 border-dashed border-slate-400">
            <div className="font-bold border-b border-slate-300 pb-1 flex justify-between text-[11px]">
              <span>الصنف والمواصفات الفنية</span>
              <span>المبلغ</span>
            </div>
            
            <div className="pt-2 pb-1 flex justify-between items-start text-[11px]">
              <div className="pr-1">
                <div className="font-bold text-slate-950">{order.type}</div>
                <div className="text-[10px] text-slate-600">{order.items}</div>
              </div>
              <div className="font-bold text-slate-950 whitespace-nowrap">
                {(order.grossAmountYER || order.amountYER).toLocaleString()} ر.ي
              </div>
            </div>

            {order.customerGroup === 'تأمين صحي' && order.insuranceDetails && (
              <div className="text-[10px] text-slate-600 space-y-0.5 pt-1 border-t border-slate-200">
                <div className="flex justify-between">
                  <span>خصم التأمين المتفق عليه ({order.insuranceDetails.discountPercent}%):</span>
                  <span>- {order.insuranceDetails.discountAmountYER.toLocaleString()} ر.ي</span>
                </div>
              </div>
            )}
          </div>

          {/* Totals Section */}
          <div className="py-3 border-b-2 border-dashed border-slate-400 space-y-1.5 text-[11px]">
            <div className="flex justify-between text-slate-700">
              <span className="font-bold">المبلغ الإجمالي الكلي:</span>
              <span className="font-bold text-slate-950 font-mono">{(order.grossAmountYER || order.amountYER).toLocaleString()} ريال يمني</span>
            </div>
            
            <div className="flex justify-between text-slate-700">
              <span>طريقة السداد:</span>
              <span className="font-bold">{order.paymentMethod}</span>
            </div>

            <div className="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-1">
              <span>المبلغ الواصل (المسدد):</span>
              <span className="text-emerald-700 font-mono">
                {(order.paidAmountYER !== undefined
                  ? order.paidAmountYER
                  : order.customerGroup === 'تأمين صحي' && order.insuranceDetails
                  ? order.insuranceDetails.patientCopayAmountYER
                  : order.amountYER
                ).toLocaleString()} ريال
              </span>
            </div>

            <div className="flex justify-between font-bold text-slate-900">
              <span>المبلغ المتبقي (الآجل):</span>
              <span className={`font-mono ${
                (order.remainingAmountYER || 0) > 0 ? 'text-amber-700 font-black' : 'text-slate-600'
              }`}>
                {(order.remainingAmountYER !== undefined
                  ? order.remainingAmountYER
                  : 0
                ).toLocaleString()} ريال
              </span>
            </div>

            <div className="flex justify-between font-black text-sm text-slate-950 border-t-2 border-slate-400 pt-1.5">
              <span>صافي الفاتورة النهائي:</span>
              <span className="font-mono">
                {order.amountYER.toLocaleString()} ريال يمني
              </span>
            </div>
          </div>

          {/* Accounting Journal Entry / QR Code */}
          <div className="pt-4 pb-2 text-center space-y-2">
            <div className="flex items-center justify-center gap-2 text-[10px] text-slate-500">
              <span>سند قيد محاسبي رقم:</span>
              <span className="font-bold text-slate-800">{order.accountingVoucherNo || `VCH-2026-${order.invoiceNo.replace(/\D/g, '')}`}</span>
            </div>

            <div className="inline-block p-2 border border-slate-300 rounded-lg bg-slate-50">
              <div className="w-24 h-24 mx-auto bg-slate-900 text-white flex flex-col items-center justify-center rounded p-1 text-[8px] text-center">
                <QrCode className="w-12 h-12 text-teal-400 mb-1" />
                <span>MUBARAZI-VERIFIED</span>
              </div>
            </div>

            <div className="text-[9.5px] text-slate-600 leading-tight">
              * الضمان يسري بموجب الفاتورة الأصلية.
              <br />
              * فحص النظر الكمبيوتري وتخطيط السمع متاح في المركز مجاناً مع التجهيز.
              <br />
              شكراً لزيارتكم مركز المبرزي للبصريات والسمعيات
            </div>
          </div>

        </div>

        {/* Bottom Close Action */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 flex justify-end print:hidden">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
          >
            إغلاق
          </button>
        </div>

      </div>
    </div>
  );
};
