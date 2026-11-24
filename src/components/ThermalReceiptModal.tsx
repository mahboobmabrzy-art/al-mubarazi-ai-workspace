import React, { useEffect, useState, useRef } from 'react';
import {
  Printer,
  MessageCircle,
  X,
  ShieldCheck,
  Link2,
  Copy,
  CheckCircle2,
  AlertCircle,
  Eye,
  FileText,
  Sparkles
} from 'lucide-react';
import { InvoiceRecord, CenterInfo, ThermalPrinterConfig, UserRole } from '../types';
import { storageService } from '../services/storageService';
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
  printerConfig?: ThermalPrinterConfig;
  currentUserRole?: UserRole;
}

export const ThermalReceiptModal: React.FC<ThermalReceiptModalProps> = ({
  isOpen,
  onClose,
  invoice,
  center,
  printerConfig,
  currentUserRole = 'admin'
}) => {
  const canSendWhatsApp = currentUserRole !== 'sales';
  const [copiedInvoiceLink, setCopiedInvoiceLink] = useState(false);
  const [viewMode, setViewMode] = useState<'thermal' | 'simplified'>('thermal');
  const hasAutoPrintedIdRef = useRef<string | null>(null);
  const activePrinter = printerConfig || storageService.getPrinterSettings();

  useEffect(() => {
    if (!isOpen) return;
    const originalStyle = window.getComputedStyle(document.body).overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'F9' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p')) {
        e.preventDefault();
        window.print();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalStyle;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) {
      hasAutoPrintedIdRef.current = null;
      return;
    }
    if (invoice && activePrinter.autoPrintOnIssue && hasAutoPrintedIdRef.current !== invoice.id) {
      hasAutoPrintedIdRef.current = invoice.id;
      const timer = window.setTimeout(() => {
        window.print();
      }, 350);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, invoice, activePrinter.autoPrintOnIssue]);

  if (!isOpen || !invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  const getElectronicInvoiceUrl = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://mabarzi-optics.ye';
    return `${origin}/?invoice=${encodeURIComponent(invoice.invoiceNumber)}`;
  };

  const handleSendElectronicInvoiceWhatsApp = () => {
    const msg = whatsappTemplates.electronicInvoiceShare(invoice, center);
    const link = buildWhatsAppLink(invoice.customerPhone, msg);
    window.open(link, '_blank');
  };

  const handleCopyInvoiceLink = async () => {
    const url = getElectronicInvoiceUrl();
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      }
    } catch (e) {
      console.warn('Clipboard write error', e);
    }
    setCopiedInvoiceLink(true);
    setTimeout(() => setCopiedInvoiceLink(false), 2500);
  };

  const handleWhatsAppSend = () => {
    const msg =
      invoice.status === 'قيد التجهيز في الورشة'
        ? whatsappTemplates.orderInWorkshop(invoice, center)
        : whatsappTemplates.orderReady(invoice, center);
    const link = buildWhatsAppLink(invoice.customerPhone, msg);
    window.open(link, '_blank');
  };

  // Payment term label
  const paymentTermLabel =
    invoice.paymentTerm === 'أقساط' || invoice.paymentTerm === 'دفعات مجدولة'
      ? 'دفعات مجدولة / أقساط'
      : invoice.paymentTerm === 'آجل' || invoice.paymentTerm === 'أجل'
      ? 'مبيعات آجلة (ذمم)'
      : 'مبيعات نقدية فورية';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/85 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm max-h-[94vh] flex flex-col bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden text-right"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pinned Top Bar */}
        <div className="shrink-0 sticky top-0 z-30 p-3.5 sm:p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/95 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-black text-white text-sm">
                فاتورة وسند حراري {activePrinter.paperWidth}
              </h3>
              <p className="text-[11px] text-sky-400 font-mono">
                {invoice.invoiceNumber} • {activePrinter.printerLabel}
              </p>
            </div>
          </div>

          {/* Top Navigation Buttons (← رجوع and ×) */}
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              aria-label="رجوع"
              title="الرجوع وإغلاق النافذة"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition cursor-pointer active:scale-95 shadow-sm"
            >
              <span>← رجوع</span>
            </button>
            <button
              onClick={onClose}
              aria-label="إغلاق النافذة"
              title="إغلاق النافذة والعودة"
              className="modal-close-button"
            >
              <X className="w-5 h-5 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* View Mode Toggle Switcher: Thermal Receipt Roll vs. Simplified Customer Screen */}
        <div className="px-3 py-2 bg-slate-950 border-b border-slate-800">
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('thermal')}
              className={`py-1.5 px-2.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                viewMode === 'thermal'
                  ? 'bg-sky-600 text-white shadow-sm shadow-sky-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>رول حراري {activePrinter.paperWidth}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('simplified')}
              className={`py-1.5 px-2.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                viewMode === 'simplified'
                  ? 'bg-gradient-to-r from-amber-600 to-amber-500 text-white shadow-sm shadow-amber-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>معاينة مبسطة للعميل</span>
            </button>
          </div>
        </div>

        {/* Scrollable Container (Customer Preview OR Thermal Receipt) */}
        <div className="p-3 sm:p-4 overflow-y-auto flex-1 bg-slate-950/70 flex flex-col items-center">
          {/* 1. SIMPLIFIED CUSTOMER VIEW (for customer screen review before printing) */}
          {viewMode === 'simplified' && (
            <div className="w-full max-w-sm space-y-3 animate-fade-in text-right mb-3">
              {/* Header Card */}
              <div className="p-4 rounded-2xl bg-gradient-to-b from-slate-800/90 to-slate-900 border border-slate-700 shadow-xl text-center relative overflow-hidden">
                <div className="absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-amber-500 via-sky-500 to-teal-400" />
                <div className="flex justify-center mb-2">
                  <img
                    src="/src/assets/images/sada_optics_logo_1794865816235.jpg"
                    alt={center.name || 'شعار المركز'}
                    className="w-16 h-16 object-cover rounded-2xl border-2 border-sky-400/50 shadow-md bg-slate-950 p-0.5"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <h4 className="text-base font-black text-white">{center.name || 'المبرزي للبصريات والسمعيات'}</h4>
                <p className="text-[11px] text-slate-300">{center.address || 'مركز الفحص والتجهيز الدقيق'}</p>

                <div className="mt-3 pt-3 border-t border-slate-700/80 flex items-center justify-between text-xs">
                  <span className="text-slate-400">رقم الفاتورة:</span>
                  <span className="font-mono font-bold text-sky-400 bg-sky-950/50 px-2 py-0.5 rounded-lg border border-sky-800/40">
                    {invoice.invoiceNumber}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-xs">
                  <span className="text-slate-400">العميل الكريم:</span>
                  <span className="font-bold text-amber-300">{invoice.customerName}</span>
                </div>
                {invoice.customerPhone && (
                  <div className="mt-1 flex items-center justify-between text-xs">
                    <span className="text-slate-400">رقم الهاتف:</span>
                    <span className="font-mono text-slate-300" dir="ltr">{invoice.customerPhone}</span>
                  </div>
                )}
                <div className="mt-1 flex items-center justify-between text-xs">
                  <span className="text-slate-400">الفرع وتاريخ الطلب:</span>
                  <span className="text-slate-300 font-sans">
                    {invoice.branchName} • {(invoice.createdAt || '').slice(0, 10)}
                  </span>
                </div>

                {invoice.isInsuranceOrder && invoice.insuranceDetails && (
                  <div className="mt-2 p-2.5 rounded-xl bg-teal-500/10 border border-teal-500/30 text-xs space-y-1">
                    <div className="flex items-center justify-between text-teal-300 font-bold">
                      <span className="flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>جهة التأمين:</span>
                      </span>
                      <span>{invoice.insuranceDetails.insuranceCompanyName || invoice.insuranceDetails.companyName || 'شركة تأمين'}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-300 font-mono">
                      <span>رقم الموافقة:</span>
                      <span className="font-bold text-emerald-400">{invoice.insuranceDetails.approvalNumber}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-300 font-mono">
                      <span>الكود التأميني:</span>
                      <span>{invoice.insuranceDetails.insuranceCode}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-300">
                      <span>الطبيب الفاحص:</span>
                      <span>{invoice.insuranceDetails.doctorName}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-amber-300 font-mono pt-1 border-t border-teal-500/20">
                      <span>تحمل المريض ({invoice.insuranceDetails.patientCopayPercentage}%):</span>
                      <span className="font-bold">{invoice.insuranceDetails.patientCopayAmountYER.toLocaleString()} ر.ي</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-sky-300 font-mono">
                      <span>المطالبة لشركة التأمين:</span>
                      <span className="font-bold">{invoice.insuranceDetails.insuranceNetClaimYER.toLocaleString()} ر.ي</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Status and Payment Mode Badge */}
              <div className="grid grid-cols-2 gap-2 text-center text-xs">
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block mb-0.5">طريقة السداد</span>
                  <span className="font-bold text-white">{paymentTermLabel}</span>
                </div>
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block mb-0.5">حالة الطلب</span>
                  <span className="font-bold text-amber-400">{invoice.status}</span>
                </div>
              </div>

              {/* High Contrast Financial Figures */}
              <div className="p-3.5 rounded-2xl bg-slate-900 border-2 border-slate-700/90 shadow-xl space-y-2.5">
                <div className="text-[11px] font-bold text-slate-300 flex items-center justify-between border-b border-slate-800 pb-1.5">
                  <span>الملخص المالي المعتمد</span>
                  <span className="text-[10px] font-mono text-amber-400">ريال يمني (YER)</span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center font-mono">
                  <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] font-sans text-slate-400 block">الإجمالي</span>
                    <span className="text-sm font-black text-white">{invoice.totalYER.toLocaleString()}</span>
                  </div>
                  <div className="p-2 rounded-xl bg-emerald-950/60 border border-emerald-500/50">
                    <span className="text-[10px] font-sans text-emerald-400 font-bold block">المدفوع</span>
                    <span className="text-sm font-black text-emerald-300">{invoice.paidYER.toLocaleString()}</span>
                  </div>
                  <div
                    className={`p-2 rounded-xl border ${
                      invoice.remainingYER > 0
                        ? 'bg-amber-950/60 border-amber-500/50'
                        : 'bg-slate-950 border-slate-800'
                    }`}
                  >
                    <span
                      className={`text-[10px] font-sans font-bold block ${
                        invoice.remainingYER > 0 ? 'text-amber-400' : 'text-slate-400'
                      }`}
                    >
                      المتبقي
                    </span>
                    <span
                      className={`text-sm font-black ${
                        invoice.remainingYER > 0 ? 'text-amber-300' : 'text-slate-400'
                      }`}
                    >
                      {invoice.remainingYER.toLocaleString()}
                    </span>
                  </div>
                </div>

                {invoice.remainingYER === 0 ? (
                  <div className="p-2 rounded-xl bg-emerald-900/30 border border-emerald-500/30 text-emerald-300 text-xs font-bold text-center flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>تم سداد الفاتورة بالكامل نقداً ✅</span>
                  </div>
                ) : (
                  <div className="p-2 rounded-xl bg-amber-900/30 border border-amber-500/30 text-amber-300 text-xs font-bold text-center flex items-center justify-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-amber-400" />
                    <span>يتبقى سداد {invoice.remainingYER.toLocaleString()} ر.ي عند الاستلام</span>
                  </div>
                )}
              </div>

              {/* Items List */}
              <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                <span className="text-xs font-bold text-slate-300 block mb-1">الأصناف المشمولة بالفاتورة:</span>
                <div className="space-y-1.5">
                  {invoice.items.map((it, idx) => (
                    <div
                      key={idx}
                      className="p-2 rounded-xl bg-slate-950 border border-slate-800/80 flex items-center justify-between text-xs"
                    >
                      <div className="min-w-0 pr-1">
                        <p className="font-bold text-white truncate">{it.productName}</p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          {it.quantity} × {it.unitPriceYER.toLocaleString()} ر.ي
                        </p>
                      </div>
                      <span className="font-mono font-bold text-sky-400 shrink-0">
                        {it.totalYER.toLocaleString()} ر.ي
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Optical Order Details & Rx Measurements (Non-Insurance Only) */}
              {!invoice.isInsuranceOrder && invoice.opticalOrderDetails && (
                <div className="p-3 rounded-2xl bg-slate-900 border border-sky-500/30 space-y-2 text-xs">
                  <div className="font-bold text-sky-300 flex items-center justify-between">
                    <span>👓 مواصفات الطلبية والقياسات الطبية</span>
                    <span className="text-[10px] text-amber-300">{invoice.opticalOrderDetails.color}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-300">
                    <span className="bg-slate-950 px-2 py-0.5 rounded-lg border border-slate-800">{invoice.opticalOrderDetails.itemCategory}</span>
                    <span className="bg-slate-950 px-2 py-0.5 rounded-lg border border-slate-800">{invoice.opticalOrderDetails.itemType}</span>
                  </div>
                  {(invoice.opticalOrderDetails.rx.odSph ||
                    invoice.opticalOrderDetails.rx.odCyl ||
                    invoice.opticalOrderDetails.rx.osSph ||
                    invoice.opticalOrderDetails.rx.osCyl ||
                    invoice.opticalOrderDetails.rx.ipd) && (
                    <div className="overflow-x-auto bg-slate-950 p-2 rounded-xl border border-slate-800 font-mono text-[10px]" dir="ltr">
                      <table className="w-full text-center">
                        <thead>
                          <tr className="text-slate-400 border-b border-slate-800">
                            <th className="py-0.5 text-left">Eye</th>
                            <th>SPH</th>
                            <th>CYL</th>
                            <th>AXIS</th>
                            <th>ADD</th>
                          </tr>
                        </thead>
                        <tbody className="text-white">
                          <tr>
                            <td className="text-left text-sky-400 font-bold">OD</td>
                            <td>{invoice.opticalOrderDetails.rx.odSph || '-'}</td>
                            <td>{invoice.opticalOrderDetails.rx.odCyl || '-'}</td>
                            <td>{invoice.opticalOrderDetails.rx.odAxis || '-'}</td>
                            <td>{invoice.opticalOrderDetails.rx.odAdd || '-'}</td>
                          </tr>
                          <tr>
                            <td className="text-left text-teal-400 font-bold">OS</td>
                            <td>{invoice.opticalOrderDetails.rx.osSph || '-'}</td>
                            <td>{invoice.opticalOrderDetails.rx.osCyl || '-'}</td>
                            <td>{invoice.opticalOrderDetails.rx.osAxis || '-'}</td>
                            <td>{invoice.opticalOrderDetails.rx.osAdd || '-'}</td>
                          </tr>
                        </tbody>
                      </table>
                      {invoice.opticalOrderDetails.rx.ipd && (
                        <div className="text-center text-amber-300 font-bold pt-1 mt-1 border-t border-slate-800">
                          IPD: {invoice.opticalOrderDetails.rx.ipd} mm
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Optics / Workshop notes if present */}
              {invoice.notes && (
                <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-xs space-y-1">
                  <span className="text-slate-400 font-bold block">ملاحظات التجهيز:</span>
                  <p className="text-slate-200 bg-slate-950 p-2 rounded-xl border border-slate-800/60 font-sans leading-relaxed">
                    {invoice.notes}
                  </p>
                </div>
              )}

              {/* Direct Quick Actions inside Customer View */}
              <div className="p-3 rounded-2xl bg-slate-900 border border-amber-500/30 space-y-2">
                <div className="text-[11px] font-bold text-amber-300 text-center">
                  جاهز للطباعة بعد مراجعة العميل؟
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="py-2.5 px-3 bg-sky-600 hover:bg-sky-500 text-white font-black rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-md active:scale-95 transition"
                  >
                    <Printer className="w-4 h-4" />
                    <span>تأكيد والطباعة الحرارية</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSendElectronicInvoiceWhatsApp}
                    className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-md active:scale-95 transition"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>إرسال واتساب للعميل</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* THERMAL RECEIPT ROLL (Screen & Offline Direct Print Target) */}
          <div
            id="thermal-receipt-printable"
            className={`${
              viewMode === 'simplified' ? 'hidden print:block' : 'block'
            } ${activePrinter.paperWidth === '58mm' ? 'paper-58mm max-w-[250px]' : 'paper-80mm max-w-[340px]'} ${
              activePrinter.fontSize === 'compact' ? 'font-compact text-[10px]' : 'text-xs'
            } bg-white text-slate-900 p-4 rounded-xl shadow-xl border border-slate-300 font-mono leading-relaxed w-full select-text`}
          >
            {/* Header: Center Logo & Official Branding */}
            <div className="text-center pb-2.5 border-b-2 border-dashed border-slate-900 mb-2.5">
              {activePrinter.showLogo && (
                <div className="flex justify-center mb-2">
                  <img
                    src="/src/assets/images/sada_optics_logo_1794865816235.jpg"
                    alt={center.name || 'شعار المركز'}
                    className="w-16 h-16 object-cover rounded-2xl border border-slate-300 shadow-sm"
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}

              <h2 className="font-black text-base text-slate-950 tracking-tight leading-tight">
                {center.name || center.shortName || 'نظام إدارة البصريات'}
              </h2>
              <p className="text-[10px] text-slate-800 font-bold mt-0.5 font-sans">
                {center.city ? `${center.city} • ` : ''}المركز التخصصي المعتمد للبصريات الطبية والسمعيات
              </p>
              <p className="text-[9px] text-slate-600 font-sans">
                {invoice.branchName || center.address}
              </p>

              {/* Contact numbers */}
              <div className="text-[10px] text-slate-900 pt-1 font-sans flex justify-center gap-3 font-bold border-t border-dotted border-slate-300 mt-1.5">
                <span>هاتف: {center.phone}</span>
                <span>واتساب: {center.whatsapp || center.phone}</span>
              </div>
            </div>

            {/* Simulated High-Contrast Barcode */}
            <div className="text-center mb-2 pb-2 border-b border-dashed border-slate-400">
              <div className="flex justify-center items-center gap-[2px] h-9 my-1 text-slate-950">
                <div className="w-[3px] h-full bg-current"></div>
                <div className="w-[1px] h-full bg-current"></div>
                <div className="w-[4px] h-full bg-current"></div>
                <div className="w-[2px] h-full bg-current"></div>
                <div className="w-[1px] h-full bg-current"></div>
                <div className="w-[3px] h-full bg-current"></div>
                <div className="w-[5px] h-full bg-current"></div>
                <div className="w-[2px] h-full bg-current"></div>
                <div className="w-[1px] h-full bg-current"></div>
                <div className="w-[4px] h-full bg-current"></div>
                <div className="w-[2px] h-full bg-current"></div>
                <div className="w-[3px] h-full bg-current"></div>
                <div className="w-[1px] h-full bg-current"></div>
                <div className="w-[4px] h-full bg-current"></div>
                <div className="w-[2px] h-full bg-current"></div>
                <div className="w-[1px] h-full bg-current"></div>
                <div className="w-[5px] h-full bg-current"></div>
                <div className="w-[2px] h-full bg-current"></div>
                <div className="w-[3px] h-full bg-current"></div>
                <div className="w-[1px] h-full bg-current"></div>
                <div className="w-[4px] h-full bg-current"></div>
                <div className="w-[2px] h-full bg-current"></div>
                <div className="w-[3px] h-full bg-current"></div>
              </div>
              <span className="text-[11px] font-black tracking-widest text-slate-900 block font-mono">
                *{invoice.invoiceNumber}*
              </span>
            </div>

            {/* Invoice Metadata (2-Column Key/Value Grid) */}
            <div className="text-[11px] space-y-1 pb-2.5 border-b border-dashed border-slate-400 mb-2.5">
              <div className="flex justify-between items-center">
                <span className="text-slate-600 font-sans">رقم الفاتورة:</span>
                <span className="font-bold text-slate-950">{invoice.invoiceNumber}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 font-sans">التاريخ والوقت:</span>
                <span className="text-slate-800 text-[10px]">{invoice.createdAt}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 font-sans">الفرع:</span>
                <span className="font-bold text-slate-900">{invoice.branchName || 'الفرع الرئيسي'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 font-sans">اسم العميل:</span>
                <span className="font-black text-slate-950">{invoice.customerName}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 font-sans">رقم الهاتف:</span>
                <span className="font-bold text-slate-900 dir-ltr">{invoice.customerPhone}</span>
              </div>
              {invoice.customerGroupName && (
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-slate-600 font-sans">تصنيف العميل:</span>
                  <span className="text-slate-800 font-bold">{invoice.customerGroupName}</span>
                </div>
              )}
              <div className="flex justify-between items-center pt-0.5">
                <span className="text-slate-600 font-sans">طبيعة العملية:</span>
                <span className="font-black text-slate-900 bg-slate-100 px-1 rounded">
                  {paymentTermLabel}
                </span>
              </div>
              {invoice.paidYER > 0 && (
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-slate-600 font-sans">قناة الاستلام:</span>
                  <span className="text-slate-900 font-semibold truncate max-w-[190px]">
                    {invoice.paymentChannelType === 'صندوق_نقدي'
                      ? invoice.cashTillName || 'صندوق كاشير الفرع'
                      : invoice.bankAccountName || 'حساب مصرفي / محفظة'}
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center">
                <span className="text-slate-600 font-sans">حالة التجهيز:</span>
                <span className={`font-bold ${invoice.status === 'قيد التجهيز في الورشة' ? 'text-amber-800' : 'text-emerald-800'}`}>
                  {invoice.status}
                </span>
              </div>

              {invoice.isInsuranceOrder && invoice.insuranceDetails && (
                <div className="mt-1.5 pt-1.5 border-t border-dashed border-slate-400 text-[10.5px] space-y-0.5 bg-slate-50 p-1.5 rounded">
                  <div className="flex justify-between items-center font-bold text-slate-900">
                    <span>جهة التأمين:</span>
                    <span>{invoice.insuranceDetails.insuranceCompanyName || invoice.insuranceDetails.companyName || 'شركة تأمين'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600">رقم الموافقة:</span>
                    <span className="font-mono font-bold text-slate-900">{invoice.insuranceDetails.approvalNumber}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600">الكود التأميني:</span>
                    <span className="font-mono text-slate-800">{invoice.insuranceDetails.insuranceCode}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600">الطبيب الفاحص:</span>
                    <span className="text-slate-800">{invoice.insuranceDetails.doctorName}</span>
                  </div>
                  <div className="flex justify-between items-center font-bold text-slate-900 pt-0.5 border-t border-dotted border-slate-300">
                    <span>تحمل المريض ({invoice.insuranceDetails.patientCopayPercentage}%):</span>
                    <span className="font-mono">{invoice.insuranceDetails.patientCopayAmountYER.toLocaleString()} ر.ي</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-700">
                    <span>صافي مطالبة التأمين:</span>
                    <span className="font-mono font-bold">{invoice.insuranceDetails.insuranceNetClaimYER.toLocaleString()} ر.ي</span>
                  </div>
                </div>
              )}
            </div>

            {/* Items Table with 80mm Column Layout */}
            <div className="mb-2.5">
              <div className="border-b-2 border-slate-900 pb-1 mb-1 font-bold flex justify-between text-[11px] text-slate-950">
                <span className="w-1/2 text-right">الصنف / البيان</span>
                <span className="w-1/6 text-center">الكمية</span>
                <span className="w-1/3 text-left">الإجمالي</span>
              </div>
              <div className="divide-y divide-dotted divide-slate-300">
                {invoice.items.map((item, idx) => (
                  <div key={idx} className="py-1 text-[11px] leading-tight">
                    <div className="flex justify-between items-start">
                      <div className="w-1/2 text-right">
                        <p className="font-black text-slate-950">{item.productName}</p>
                        <p className="text-[10px] text-slate-600 font-sans">
                          {item.quantity} × {item.unitPriceYER.toLocaleString()} ر.ي
                        </p>
                      </div>
                      <div className="w-1/6 text-center font-bold text-slate-800">
                        {item.quantity}
                      </div>
                      <div className="w-1/3 text-left font-black text-slate-950 whitespace-nowrap">
                        {item.totalYER.toLocaleString()} ر.ي
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Optical Order Specification & Rx Grid inside Thermal Roll (Non-Insurance Only) */}
            {activePrinter.showRxMeasurements && !invoice.isInsuranceOrder && invoice.opticalOrderDetails && (
              <div className="mb-2.5 p-1.5 border border-slate-400 rounded bg-slate-50 text-[10px]">
                <div className="font-sans font-bold text-slate-900 border-b border-dotted border-slate-400 pb-0.5 mb-1 flex justify-between">
                  <span>{invoice.opticalOrderDetails.itemCategory} • {invoice.opticalOrderDetails.itemType}</span>
                  <span>اللون: {invoice.opticalOrderDetails.color}</span>
                </div>
                {(invoice.opticalOrderDetails.rx.odSph ||
                  invoice.opticalOrderDetails.rx.odCyl ||
                  invoice.opticalOrderDetails.rx.osSph ||
                  invoice.opticalOrderDetails.rx.osCyl ||
                  invoice.opticalOrderDetails.rx.ipd) && (
                  <table className="w-full text-center font-mono text-[9.5px]" dir="ltr">
                    <thead>
                      <tr className="border-b border-slate-400 text-slate-700">
                        <th className="text-left">Eye</th>
                        <th>SPH</th>
                        <th>CYL</th>
                        <th>AXIS</th>
                        <th>ADD</th>
                      </tr>
                    </thead>
                    <tbody className="font-bold text-slate-950">
                      <tr>
                        <td className="text-left">OD</td>
                        <td>{invoice.opticalOrderDetails.rx.odSph || '-'}</td>
                        <td>{invoice.opticalOrderDetails.rx.odCyl || '-'}</td>
                        <td>{invoice.opticalOrderDetails.rx.odAxis || '-'}</td>
                        <td>{invoice.opticalOrderDetails.rx.odAdd || '-'}</td>
                      </tr>
                      <tr>
                        <td className="text-left">OS</td>
                        <td>{invoice.opticalOrderDetails.rx.osSph || '-'}</td>
                        <td>{invoice.opticalOrderDetails.rx.osCyl || '-'}</td>
                        <td>{invoice.opticalOrderDetails.rx.osAxis || '-'}</td>
                        <td>{invoice.opticalOrderDetails.rx.osAdd || '-'}</td>
                      </tr>
                    </tbody>
                  </table>
                )}
                {invoice.opticalOrderDetails.rx.ipd && (
                  <div className="text-center font-mono font-black text-slate-950 pt-0.5 border-t border-dotted border-slate-400 mt-0.5" dir="ltr">
                    IPD: {invoice.opticalOrderDetails.rx.ipd} mm
                  </div>
                )}
              </div>
            )}

            {/* Financial Summary Calculation */}
            <div className="border-t-2 border-dashed border-slate-900 pt-2 mb-2.5 space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-700 font-sans">المجموع الفرعي:</span>
                <span className="font-bold">{invoice.subtotalYER.toLocaleString()} ر.ي</span>
              </div>

              {invoice.discountYER > 0 && (
                <div className="flex justify-between text-rose-700 font-bold">
                  <span className="font-sans">
                    الخصم الممنوح {invoice.discountType === 'percentage' && invoice.discountValueInput ? `(${invoice.discountValueInput}%)` : ''}:
                  </span>
                  <span>- {invoice.discountYER.toLocaleString()} ر.ي</span>
                </div>
              )}

              {/* Total Net */}
              <div className="flex justify-between text-xs font-black border-t-2 border-slate-900 pt-1.5 text-slate-950">
                <span>صافي الفاتورة الكلي:</span>
                <span className="text-sm">{invoice.totalYER.toLocaleString()} ر.ي</span>
              </div>

              {/* Paid Amount */}
              <div className="flex justify-between text-emerald-900 font-bold bg-emerald-50 px-2 py-1 rounded border border-emerald-200">
                <span className="font-sans">المبلغ الواصل (المقبوض):</span>
                <span>{invoice.paidYER.toLocaleString()} ر.ي</span>
              </div>

              {/* Highlighted Remaining Balance */}
              <div
                className={`flex justify-between font-black px-2.5 py-1.5 rounded-lg border-2 ${
                  invoice.remainingYER > 0
                    ? 'text-rose-900 bg-rose-50 border-rose-300'
                    : 'text-emerald-900 bg-emerald-50 border-emerald-300'
                }`}
              >
                <span className="font-sans">
                  {invoice.remainingYER > 0 ? 'المتبقي بذمة العميل:' : 'حالة الحساب:'}
                </span>
                <span className="text-sm font-black">
                  {invoice.remainingYER > 0
                    ? `${invoice.remainingYER.toLocaleString()} ر.ي`
                    : 'مسدد بالكامل (خالص)'}
                </span>
              </div>

              {invoice.currency && invoice.currency !== 'YER' && invoice.totalInCurrency !== undefined && (
                <div className="p-1.5 bg-slate-100 rounded border border-slate-300 text-[10px] flex justify-between font-bold text-slate-900">
                  <span className="font-sans">عملة الفاتورة ({invoice.currency}):</span>
                  <span className="font-mono">
                    الإجمالي: {invoice.totalInCurrency} {invoice.currency === 'SAR' ? 'ر.س' : '$'}
                    {invoice.paidInCurrency !== undefined ? ` | الواصل: ${invoice.paidInCurrency}` : ''}
                  </span>
                </div>
              )}

              {/* Installments Breakdown if Applicable */}
              {(invoice.paymentTerm === 'أقساط' || invoice.paymentTerm === 'دفعات مجدولة') &&
                invoice.installmentDetails &&
                invoice.remainingYER > 0 && (
                  <div className="p-2 bg-amber-50 rounded-lg border border-amber-300 text-[10px] space-y-1 text-amber-950 mt-1">
                    <div className="flex justify-between font-bold">
                      <span className="font-sans">جدولة الأقساط:</span>
                      <span>
                        {invoice.installmentDetails.installmentsCount} أقساط ({invoice.installmentDetails.frequency})
                      </span>
                    </div>
                    <div className="flex justify-between font-bold">
                      <span className="font-sans">قسط الدفعة الواحدة:</span>
                      <span>{invoice.installmentDetails.installmentAmountYER.toLocaleString()} ر.ي</span>
                    </div>
                    {invoice.installmentDetails.nextDueDate && (
                      <div className="flex justify-between text-slate-800">
                        <span className="font-sans">تاريخ أول استحقاق:</span>
                        <span className="font-bold">{invoice.installmentDetails.nextDueDate}</span>
                      </div>
                    )}
                  </div>
                )}

              {/* Credit / Deferred Due Date */}
              {(invoice.paymentTerm === 'آجل' || invoice.paymentTerm === 'أجل') &&
                invoice.dueDate &&
                invoice.remainingYER > 0 && (
                  <div className="p-1.5 bg-purple-50 rounded border border-purple-300 text-[10px] text-purple-950 flex justify-between font-bold">
                    <span className="font-sans">موعد سداد المبلغ المتبقي:</span>
                    <span>{invoice.dueDate}</span>
                  </div>
                )}
            </div>

            {/* Interactive Electronic Invoice & WhatsApp Share Block (Hidden for sales role) */}
            {canSendWhatsApp && (
              <>
                <div className="thermal-no-print my-2.5 p-3 bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-500 rounded-xl text-center space-y-2 shadow-sm">
                  <div className="flex items-center justify-center gap-1.5 text-emerald-900 font-black text-xs">
                    <MessageCircle className="w-4 h-4 text-emerald-600 fill-emerald-600" />
                    <span>إرسال الفاتورة الإلكترونية للعميل</span>
                  </div>
                  <p className="text-[10px] text-slate-700 font-sans leading-snug">
                    إرسال رسالة واتساب مجهزة تتضمن تفاصيل الفاتورة ورابط المشاهدة المباشر للعميل ({invoice.customerPhone}).
                  </p>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleSendElectronicInvoiceWhatsApp}
                      className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-black rounded-lg transition flex items-center justify-center gap-1.5 text-xs shadow-md cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4 fill-white" />
                      <span>إرسال عبر واتساب</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyInvoiceLink}
                      title="نسخ رابط الفاتورة الإلكترونية"
                      className="py-2 px-2.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer"
                    >
                      {copiedInvoiceLink ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Copy className="w-4 h-4 text-slate-600" />
                      )}
                      <span className="hidden sm:inline">{copiedInvoiceLink ? 'تم النسخ' : 'نسخ الرابط'}</span>
                    </button>
                  </div>
                </div>

                {/* Direct WhatsApp Customer Notification & Tracking */}
                <div className="p-2 bg-slate-50 border border-slate-300 rounded-lg text-center space-y-1 mb-2.5 font-sans">
                  <span className="text-[10px] text-slate-800 font-bold block">
                    📲 تتبع جاهزية طلبك مباشرة عبر واتساب {center.shortName || center.name || 'المركز'}:
                  </span>
                  <span className="text-[11px] font-black text-emerald-800 font-mono block dir-ltr">
                    wa.me/{(center.whatsapp || OFFICIAL_STORE_WHATSAPP).replace(/[^0-9]/g, '')}
                  </span>
                </div>
              </>
            )}

            {/* Terms of Guarantee and Service (شروط الضمان وسياسة المركز) */}
            <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-[9px] text-slate-700 leading-tight space-y-1 font-sans mb-2.5">
              <p className="font-bold text-slate-900 border-b border-slate-300 pb-0.5">
                🛡️ شروط وسياسة الضمان المعتمدة:
              </p>
              <ul className="list-disc list-inside space-y-0.5 text-slate-600">
                <li>الضمان سارٍ لمدة سنة ضد عيوب الصناعة بموجب أصل هذه الفاتورة.</li>
                <li>صيانة دورية، وزن الإطارات، وتنظيف العدسات مجاناً لجميع عملائنا.</li>
                <li>يُرجى إبراز هذه الفاتورة عند استلام الطلب من الورشة الفنية.</li>
              </ul>
            </div>

            {/* Footer QR Simulation & Center Slogan */}
            <div className="text-center pt-2 border-t-2 border-dashed border-slate-900 space-y-1.5">
              {activePrinter.showQR && (
                <div className="flex justify-center my-1">
                  {/* Crisp High-Contrast QR Code */}
                  <div className="w-20 h-20 bg-white border-2 border-slate-900 p-1 rounded flex items-center justify-center">
                    <svg viewBox="0 0 100 100" className="w-full h-full text-slate-950">
                      <rect x="10" y="10" width="25" height="25" fill="currentColor" />
                      <rect x="15" y="15" width="15" height="15" fill="white" />
                      <rect x="18" y="18" width="9" height="9" fill="currentColor" />

                      <rect x="65" y="10" width="25" height="25" fill="currentColor" />
                      <rect x="70" y="15" width="15" height="15" fill="white" />
                      <rect x="73" y="18" width="9" height="9" fill="currentColor" />

                      <rect x="10" y="65" width="25" height="25" fill="currentColor" />
                      <rect x="15" y="70" width="15" height="15" fill="white" />
                      <rect x="18" y="73" width="9" height="9" fill="currentColor" />

                      <rect x="42" y="12" width="6" height="15" fill="currentColor" />
                      <rect x="52" y="15" width="8" height="8" fill="currentColor" />
                      <rect x="45" y="32" width="12" height="10" fill="currentColor" />
                      <rect x="40" y="48" width="22" height="8" fill="currentColor" />
                      <rect x="68" y="42" width="8" height="18" fill="currentColor" />
                      <rect x="62" y="65" width="16" height="14" fill="currentColor" />
                      <rect x="82" y="45" width="8" height="28" fill="currentColor" />
                      <rect x="40" y="68" width="12" height="15" fill="currentColor" />
                      <rect x="54" y="80" width="15" height="8" fill="currentColor" />
                    </svg>
                  </div>
                </div>
              )}

              {activePrinter.footerNote && (
                <p className="text-[9.5px] font-bold text-slate-800 font-sans">
                  {activePrinter.footerNote}
                </p>
              )}

              <p className="text-[10px] font-bold text-slate-900 font-sans">
                شكراً لاختياركم {center.name || center.shortName || 'نظامنا'} ✨
              </p>
              <p className="text-[8px] text-slate-600 font-sans">
                {center.address} | هاتف: {center.phone} | واتساب: {center.whatsapp}
              </p>
            </div>
          </div>
        </div>

        {/* Modal Action Controls Footer */}
        <div className="p-3 bg-slate-900 border-t border-slate-800 space-y-2">
          {/* Main Action Buttons */}
          <div className={`grid ${canSendWhatsApp ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
            {canSendWhatsApp && (
              <button
                onClick={handleSendElectronicInvoiceWhatsApp}
                className="py-2.5 px-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black rounded-xl transition flex items-center justify-center gap-1.5 text-xs cursor-pointer shadow-lg shadow-emerald-600/30 active:scale-95 border border-emerald-500/40"
                title="إرسال رابط الفاتورة الإلكترونية عبر واتساب للعميل"
              >
                <MessageCircle className="w-4 h-4 fill-white" />
                <span>إرسال عبر واتساب</span>
              </button>
            )}

            <button
              onClick={handlePrint}
              className="py-2.5 px-3 bg-sky-600 hover:bg-sky-500 text-white font-black rounded-xl transition flex items-center justify-center gap-1.5 text-xs cursor-pointer shadow-lg shadow-sky-600/20 active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة فورية / حفظ PDF ({activePrinter.paperWidth}) {activePrinter.copies > 1 ? `(${activePrinter.copies} نسخ)` : ''}</span>
            </button>
          </div>

          {/* Secondary Actions */}
          <div className={`grid ${canSendWhatsApp ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
            <button
              onClick={handleCopyInvoiceLink}
              className="py-2 px-2.5 bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold rounded-xl transition flex items-center justify-center gap-1 text-xs cursor-pointer border border-sky-800/60"
            >
              {copiedInvoiceLink ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-300 text-[11px]">تم نسخ الرابط!</span>
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5 text-sky-400" />
                  <span className="text-[11px]">نسخ رابط الفاتورة</span>
                </>
              )}
            </button>

            {canSendWhatsApp && (
              <button
                onClick={handleWhatsAppSend}
                className="py-2 px-2.5 bg-slate-800 hover:bg-slate-700 text-emerald-400 font-bold rounded-xl transition flex items-center justify-center gap-1 text-xs cursor-pointer border border-slate-700"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[11px] truncate">
                  {invoice.status === 'قيد التجهيز في الورشة' ? 'إشعار الورشة' : 'إشعار الجاهزية'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
