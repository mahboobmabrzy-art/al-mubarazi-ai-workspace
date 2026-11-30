import React, { useState, useMemo } from 'react';
import {
  ExternalLabOrder,
  LabOrderStatus,
  SupplierOrderChatMessage,
  CenterInfo,
  SupplierItem,
  CurrencyConfig,
  UserRole
} from '../../types';
import { DocumentCaptureField } from '../ui/DocumentCaptureField';

interface SupplierOrderChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: ExternalLabOrder | null;
  onSaveOrder: (order: ExternalLabOrder) => void;
  centerInfo: CenterInfo;
  suppliers?: SupplierItem[];
  currencies?: CurrencyConfig[];
  currentUserRole?: UserRole;
  currentUserName?: string;
}

const QUICK_FOLLOWUP_CHIPS = [
  'يرجى تأكيد استلام الطلبية وبدء التصنيع',
  'متى موعد التجهيز والتسليم؟',
  'مرفق صورة الفاتورة والقياسات المعتمدة',
  'تم استلام الطلبية ومطابقة القياسات بالفرع ✅'
];

function dataUrlToFile(dataUrl: string, filename: string): File | null {
  try {
    const arr = dataUrl.split(',');
    if (arr.length < 2) return null;
    const mimeMatch = arr[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, { type: mime });
  } catch {
    return null;
  }
}

export function buildSupplierOrderMessageText(
  order: ExternalLabOrder,
  supplierName: string,
  centerInfo: CenterInfo,
  priceSAR: number
): string {
  const rx = order.refractionDetails;
  const hasRx =
    rx &&
    (rx.rightEyeSphere ||
      rx.rightEyeCylinder ||
      rx.rightEyeAxis ||
      rx.rightEyeAdd ||
      rx.leftEyeSphere ||
      rx.leftEyeCylinder ||
      rx.leftEyeAxis ||
      rx.leftEyeAdd ||
      rx.pd);

  const rxText = hasRx
    ? `\n\n👁️ *جدول قياسات العدسات:*\n• *اليمين (OD):* ضعف ${rx?.rightEyeSphere || '0.00'} | انحراف ${rx?.rightEyeCylinder || '0.00'} | محور ${rx?.rightEyeAxis || '—'}${rx?.rightEyeAdd ? ` | إضافة ${rx.rightEyeAdd}` : ''}\n• *اليسار (OS):* ضعف ${rx?.leftEyeSphere || '0.00'} | انحراف ${rx?.leftEyeCylinder || '0.00'} | محور ${rx?.leftEyeAxis || '—'}${rx?.leftEyeAdd ? ` | إضافة ${rx.leftEyeAdd}` : ''}\n• *IPD (البعد البؤري):* ${rx?.pd || '—'}`
    : '';

  return `السلام عليكم الأخوة في *${supplierName}* 🌙
طلبية خارجية من *${centerInfo.name || 'المبرزي للبصريات والسمعيات'}*
🏢 الفرع: *${order.branchName}*
📌 رقم الطلبية: *${order.orderNumber}*
📅 تاريخ الطلب: *${order.orderDate}*
👤 العميل / لمن طُلبت: *${order.requestedFor || order.patientName}*${order.customerGroupName ? ` (${order.customerGroupName})` : ''}
🛡️ اعتماد الإدارة: ${order.departmentApproval || 'إدارة البصريات'} (${order.isApproved !== false ? 'معتمدة ✅' : 'بانتظار الاعتماد ⏳'})
📦 المواصفات: ${order.lensType}${rxText}
💰 السعر (ر.س): *${priceSAR.toLocaleString()} ر.س*${order.isUrgent ? '\n⚡ *طلبية مستعجلة*' : ''}${order.notes ? `\n📝 ملاحظات: ${order.notes}` : ''}

يرجى تأكيد الاستلام والتنفيذ.`;
}

export const SupplierOrderChatModal: React.FC<SupplierOrderChatModalProps> = ({
  isOpen,
  onClose,
  order,
  onSaveOrder,
  centerInfo,
  suppliers = [],
  currencies = [],
  currentUserRole = 'admin',
  currentUserName
}) => {
  const [messageText, setMessageText] = useState('');
  const [senderTag, setSenderTag] = useState<'admin' | 'branch' | 'supplier'>(
    currentUserRole === 'admin' ? 'admin' : 'branch'
  );
  const [chatPhotoUrl, setChatPhotoUrl] = useState<string | null>(null);
  const [nextStatus, setNextStatus] = useState<LabOrderStatus | ''>('');
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [zoomPhotoUrl, setZoomPhotoUrl] = useState<string | null>(null);

  const sarRateToYER = useMemo(() => {
    const sar = currencies.find((c) => c.code === 'SAR');
    return sar?.rateToYER && sar.rateToYER > 0 ? sar.rateToYER : 140;
  }, [currencies]);

  if (!isOpen || !order) return null;

  const isAdmin = currentUserRole === 'admin';
  const matchedSup =
    (order.supplierId ? suppliers.find((s) => s.id === order.supplierId) : undefined) ||
    suppliers.find(
      (s) => s.name === order.labName || s.company === order.labName || order.labName.includes(s.name)
    );
  const supplierName = order.labName || matchedSup?.name || 'مورد خارجي';
  const supplierPhone = order.supplierPhone || matchedSup?.phone || '';
  const priceSAR =
    typeof order.priceSAR === 'number' && order.priceSAR > 0
      ? order.priceSAR
      : order.priceYER > 0
      ? Math.round((order.priceYER / sarRateToYER) * 10) / 10
      : 0;

  const messages = order.supplierChatMessages || [];
  const rx = order.refractionDetails;
  const hasRx = Boolean(
    rx &&
      (rx.rightEyeSphere ||
        rx.rightEyeCylinder ||
        rx.rightEyeAxis ||
        rx.rightEyeAdd ||
        rx.leftEyeSphere ||
        rx.leftEyeCylinder ||
        rx.leftEyeAxis ||
        rx.leftEyeAdd ||
        rx.pd)
  );

  const handleSendChatMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = messageText.trim();
    if (!trimmed && !chatPhotoUrl && !nextStatus) {
      setActionFeedback('⚠️ اكتب رسالة متابعة أو أرفق صورة أو حدد حالة أولاً');
      return;
    }

    const nowText = new Date().toLocaleString('ar-YE', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });

    const resolvedName =
      senderTag === 'supplier'
        ? supplierName
        : senderTag === 'branch'
        ? `${currentUserName || 'موظف الفرع'} (${order.branchName})`
        : currentUserName || 'الإدارة المختصة';

    const newMsg: SupplierOrderChatMessage = {
      id: `msg-${Date.now()}`,
      senderName: resolvedName,
      senderRole: senderTag,
      text: trimmed || (nextStatus ? `تم تحديث حالة الطلبية إلى: ${nextStatus}` : 'مرفق صورة متابعة'),
      statusTag: nextStatus || undefined,
      attachmentImageUrl: chatPhotoUrl || undefined,
      createdAt: nowText
    };

    const updatedOrder: ExternalLabOrder = {
      ...order,
      status: nextStatus || order.status,
      invoiceAttachmentUrl: order.invoiceAttachmentUrl || chatPhotoUrl || undefined,
      supplierChatMessages: [...messages, newMsg],
      updatedAt: new Date().toISOString()
    };

    onSaveOrder(updatedOrder);
    setMessageText('');
    setChatPhotoUrl(null);
    setNextStatus('');
    setActionFeedback('✅ تم حفظ رسالة المتابعة وتحديث الطلبية بنجاح');
  };

  const handleAttachOrUpdateInvoicePhoto = (dataUrl: string | null) => {
    onSaveOrder({
      ...order,
      invoiceAttachmentUrl: dataUrl || undefined,
      updatedAt: new Date().toISOString()
    });
    setActionFeedback(dataUrl ? '✅ تم حفظ صورة الفاتورة للطلبية' : '🗑️ تم إزالة صورة الفاتورة');
  };

  const handleToggleApproval = () => {
    if (!isAdmin) return;
    const nextApproved = !(order.isApproved !== false);
    onSaveOrder({
      ...order,
      isApproved: nextApproved,
      approvedBy: nextApproved
        ? `معتمد — ${order.departmentApproval || 'الإدارة المختصة'}`
        : 'بانتظار اعتماد الإدارة',
      updatedAt: new Date().toISOString()
    });
    setActionFeedback(
      nextApproved
        ? `✅ تم اعتماد الطلبية (${order.orderNumber}) من ${order.departmentApproval || 'الإدارة'}`
        : `⏳ تم إرجاع الطلبية للمراجعة الإدارية`
    );
  };

  const handleShareToExternalSupplier = async () => {
    const shareText = buildSupplierOrderMessageText(order, supplierName, centerInfo, priceSAR);
    const activeImage = order.invoiceAttachmentUrl || chatPhotoUrl;

    if (activeImage && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      const file = dataUrlToFile(activeImage, `invoice-${order.orderNumber}.jpg`);
      if (file) {
        try {
          const shareData: ShareData = {
            title: `طلبية ${order.orderNumber} - ${supplierName}`,
            text: shareText,
            files: [file]
          };
          if (!navigator.canShare || navigator.canShare({ files: [file] })) {
            await navigator.share(shareData);
            setActionFeedback('✅ تمت مشاركة تفاصيل الطلبية وصورة الفاتورة مباشرة');
            return;
          }
        } catch {
          // Fallback cleanly to WhatsApp text + automatic image download
        }
      }
    }

    if (activeImage && typeof document !== 'undefined') {
      const dl = document.createElement('a');
      dl.href = activeImage;
      dl.download = `invoice-${order.orderNumber}.jpg`;
      dl.style.display = 'none';
      document.body.appendChild(dl);
      dl.click();
      document.body.removeChild(dl);
    }

    const digits = supplierPhone.replace(/\D/g, '');
    const intlPhone =
      digits.length >= 9
        ? digits.startsWith('967')
          ? digits
          : `967${digits.replace(/^0+/, '')}`
        : '';
    const waUrl = intlPhone
      ? `https://wa.me/${intlPhone}?text=${encodeURIComponent(shareText)}`
      : `https://wa.me/?text=${encodeURIComponent(shareText)}`;

    if (typeof document !== 'undefined') {
      const a = document.createElement('a');
      a.href = waUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }

    setActionFeedback(
      activeImage
        ? '✅ تم فتح محادثة المورد وتنزيل صورة الفاتورة لإرفاقها مباشرة في الواتساب'
        : '✅ تم فتح محادثة المورد مع تفاصيل الطلبية والقياسات'
    );
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      style={{ touchAction: 'auto' }}
    >
      <div className="relative bg-slate-900 text-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[94vh] flex flex-col overflow-hidden border border-slate-700">
        {/* Sticky Top Header */}
        <div className="shrink-0 sticky top-0 z-30 bg-slate-900/95 border-b border-slate-800 px-3 sm:px-5 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold cursor-pointer shrink-0 active:scale-95"
            >
              ← رجوع
            </button>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black text-white truncate">
                💬 متابعة وشات المورد — {order.orderNumber}
              </h3>
              <p className="text-[11px] text-teal-300 truncate">
                🏭 {supplierName} • 🏢 {order.branchName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-8 h-8 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 font-black text-base flex items-center justify-center cursor-pointer shrink-0 active:scale-95"
          >
            ×
          </button>
        </div>

        {actionFeedback && (
          <div className="shrink-0 bg-emerald-950/80 border-b border-emerald-500/40 px-4 py-2 text-xs font-bold text-emerald-200 flex items-center justify-between gap-2">
            <span>{actionFeedback}</span>
            <button
              type="button"
              onClick={() => setActionFeedback(null)}
              className="text-emerald-300 hover:text-white px-2 cursor-pointer"
            >
              ×
            </button>
          </div>
        )}

        {/* Scrollable Content */}
        <div
          className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-4"
          style={{ touchAction: 'auto', WebkitOverflowScrolling: 'touch' }}
        >
          {/* Order Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-slate-950/90 border border-slate-800 rounded-2xl p-3">
            <div>
              <span className="text-[10px] text-slate-400 block">لمن طُلبت / العميل:</span>
              <strong className="text-white block truncate">{order.requestedFor || order.patientName}</strong>
              {order.customerGroupName && (
                <span className="text-[10px] text-teal-400 block truncate">👥 {order.customerGroupName}</span>
              )}
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block">تاريخ الطلب والحالة:</span>
              <strong className="font-mono text-sky-300 block">{order.orderDate}</strong>
              <span className="text-[10px] text-amber-300 font-bold block truncate">{order.status}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block">السعر (ر.س) والمواصفات:</span>
              <strong className="font-mono text-emerald-400 text-sm block">
                🇸🇦 {priceSAR.toLocaleString()} ر.س
              </strong>
              <span className="text-[10px] text-slate-300 block truncate">{order.lensType}</span>
            </div>
            <div className="flex flex-col justify-between gap-1">
              <span className="text-[10px] text-slate-400 block">اعتماد الإدارة المختصة:</span>
              {isAdmin ? (
                <button
                  type="button"
                  onClick={handleToggleApproval}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer transition ${
                    order.isApproved !== false
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  }`}
                >
                  {order.isApproved !== false ? '✅ معتمدة من الإدارة' : '⏳ اضغط للاعتماد'}
                </button>
              ) : (
                <span
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border text-center ${
                    order.isApproved !== false
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                  }`}
                >
                  {order.isApproved !== false ? '✅ معتمدة' : '⏳ بانتظار الاعتماد'}
                </span>
              )}
            </div>
          </div>

          {/* Lens Prescription Table */}
          {hasRx && (
            <div className="bg-slate-950 border border-sky-500/30 rounded-2xl overflow-hidden">
              <div className="px-3 py-2 bg-sky-950/40 border-b border-sky-500/25 flex items-center justify-between text-xs">
                <span className="font-bold text-sky-300">👁️ جدول قياسات العدسات المعتمدة</span>
                <span className="font-mono text-[11px] text-amber-300 font-bold">
                  IPD: {rx?.pd || '—'}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-center text-xs border-collapse font-mono" dir="ltr">
                  <thead>
                    <tr className="bg-slate-900 text-slate-400 border-b border-slate-800 text-[11px]">
                      <th className="py-2 px-2">العين</th>
                      <th className="py-2 px-2">الضعف (SPH)</th>
                      <th className="py-2 px-2">الانحراف (CYL)</th>
                      <th className="py-2 px-2">المحور (AXIS)</th>
                      <th className="py-2 px-2">الإضافة (ADD)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    <tr>
                      <td className="py-2 px-2 font-sans font-bold text-sky-300">اليمين (OD)</td>
                      <td className="py-2 px-2 text-white font-bold">{rx?.rightEyeSphere || '0.00'}</td>
                      <td className="py-2 px-2 text-white">{rx?.rightEyeCylinder || '0.00'}</td>
                      <td className="py-2 px-2 text-slate-300">{rx?.rightEyeAxis || '—'}</td>
                      <td className="py-2 px-2 text-amber-300">{rx?.rightEyeAdd || rx?.addition || '—'}</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-2 font-sans font-bold text-teal-300">اليسار (OS)</td>
                      <td className="py-2 px-2 text-white font-bold">{rx?.leftEyeSphere || '0.00'}</td>
                      <td className="py-2 px-2 text-white">{rx?.leftEyeCylinder || '0.00'}</td>
                      <td className="py-2 px-2 text-slate-300">{rx?.leftEyeAxis || '—'}</td>
                      <td className="py-2 px-2 text-amber-300">{rx?.leftEyeAdd || rx?.addition || '—'}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Attached Branch / Order Invoice Image + Direct Supplier Share */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <DocumentCaptureField
              label="🧾 صورة فاتورة الطلبية المرفوعة للإدارة / المورد"
              helperText="يمكن للفرع تصوير الفاتورة لرفعها للإدارة، كما يمكن للإدارة إرسالها مباشرة للمورد الخارجي"
              imageUrl={order.invoiceAttachmentUrl || null}
              onImageChange={(dataUrl) => handleAttachOrUpdateInvoicePhoto(dataUrl)}
              onError={(msg) => setActionFeedback(`⚠️ ${msg}`)}
              accentColor="emerald"
              compact
            />

            <div className="p-3.5 rounded-2xl bg-emerald-950/30 border border-emerald-500/35 flex flex-col justify-between gap-2.5">
              <div className="space-y-1">
                <h4 className="text-xs font-black text-emerald-300 flex items-center gap-1.5">
                  <span>📤</span>
                  <span>إرسال الطلبية للمورد الخارجي</span>
                </h4>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  إرسال تفاصيل الطلبية وجدول القياسات والمواصفات
                  {order.invoiceAttachmentUrl ? ' مع صورة الفاتورة المرفقة' : ''} إلى ({supplierName}).
                </p>
              </div>
              <button
                type="button"
                onClick={handleShareToExternalSupplier}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-95 transition"
              >
                <span>📲</span>
                <span>
                  {order.invoiceAttachmentUrl
                    ? 'إرسال التفاصيل + صورة الفاتورة للمورد'
                    : 'إرسال تفاصيل الطلبية والقياسات للمورد'}
                </span>
              </button>
            </div>
          </div>

          {/* Chat Thread */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-white">💬 سجل المحادثة والمتابعة ({messages.length})</span>
              <span className="text-[10px] text-slate-400">محفوظ مع الطلبية في النظام</span>
            </div>

            {messages.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-500">
                لا توجد رسائل متابعة بعد — ابدأ بكتابة رسالة أو تحديد تحديث للحالة بالأسفل.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {messages.map((msg) => {
                  const roleBadge =
                    msg.senderRole === 'supplier'
                      ? { label: '🏭 المورد الخارجي', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' }
                      : msg.senderRole === 'branch'
                      ? { label: '🏢 الفرع', cls: 'bg-sky-500/15 text-sky-300 border-sky-500/30' }
                      : { label: '🛡️ الإدارة المختصة', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' };

                  return (
                    <div
                      key={msg.id}
                      className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${roleBadge.cls}`}>
                            {roleBadge.label}
                          </span>
                          <span className="font-bold text-white">{msg.senderName}</span>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono">{msg.createdAt}</span>
                      </div>
                      <p className="text-slate-200 leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                      {msg.statusTag && (
                        <span className="inline-block px-2 py-0.5 rounded-lg bg-slate-950 border border-slate-700 text-[10px] text-sky-300 font-bold">
                          📌 تحديث الحالة: {msg.statusTag}
                        </span>
                      )}
                      {msg.attachmentImageUrl && (
                        <div>
                          <button
                            type="button"
                            onClick={() => setZoomPhotoUrl(msg.attachmentImageUrl!)}
                            className="mt-1 inline-flex items-center gap-2 px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-700 hover:border-sky-500 text-sky-300 text-[11px] font-bold cursor-pointer"
                          >
                            <img
                              src={msg.attachmentImageUrl}
                              alt="مرفق المحادثة"
                              className="w-8 h-8 rounded object-cover"
                            />
                            <span>👁️ عرض الصورة المرفقة</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Quick Chips */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {QUICK_FOLLOWUP_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setMessageText(chip)}
                  className="px-2.5 py-1 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] text-slate-300 cursor-pointer transition"
                >
                  + {chip}
                </button>
              ))}
            </div>

            {/* New Follow-up Message Form */}
            <form onSubmit={handleSendChatMessage} className="space-y-2.5 pt-2 border-t border-slate-800">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="block text-[11px] text-slate-400 font-bold mb-1">المرسل / الطرف:</label>
                  <select
                    value={senderTag}
                    onChange={(e) => setSenderTag(e.target.value as 'admin' | 'branch' | 'supplier')}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white font-bold cursor-pointer"
                  >
                    {isAdmin && <option value="admin">🛡️ الإدارة المختصة</option>}
                    <option value="branch">🏢 موظف / إدارة الفرع</option>
                    {isAdmin && <option value="supplier">🏭 رد من المورد الخارجي</option>}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 font-bold mb-1">
                    تحديث حالة الطلبية (اختياري):
                  </label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as LabOrderStatus | '')}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white font-bold cursor-pointer"
                  >
                    <option value="">— الإبقاء على الحالة الحالية —</option>
                    <option value="مرسلة للمعمل الخارجي">📤 مرسلة للمورد</option>
                    <option value="قيد التصنيع والقص بالمعمل">⚙️ قيد التصنيع</option>
                    <option value="وصلت من المعمل وفحص الجودة">🔍 وصلت للفرع</option>
                    <option value="جاهزة للتسليم للعميل">📦 جاهزة للتسليم</option>
                    <option value="تم التسليم للعميل">✅ تم التسليم</option>
                  </select>
                </div>
              </div>

              <textarea
                rows={2}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="اكتب رسالة المتابعة مع المورد أو ملاحظات الفرع والإدارة..."
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:border-teal-500 outline-none resize-none"
              />

              <DocumentCaptureField
                label="📎 إرفاق صورة متابعة / إيصال / فاتورة داخل المحادثة (اختياري)"
                imageUrl={chatPhotoUrl}
                onImageChange={setChatPhotoUrl}
                onError={(msg) => setActionFeedback(`⚠️ ${msg}`)}
                accentColor="sky"
                compact
              />

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                >
                  إغلاق
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-black cursor-pointer shadow-md"
                >
                  💾 إرسال وحفظ في المتابعة
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Lightbox for Chat Image Preview */}
      {zoomPhotoUrl && (
        <div
          className="fixed inset-0 z-[90] bg-slate-950/95 flex flex-col"
          style={{ touchAction: 'auto' }}
          onClick={() => setZoomPhotoUrl(null)}
        >
          <div
            className="sticky top-0 z-20 bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomPhotoUrl(null)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 text-white text-xs font-bold cursor-pointer"
            >
              ← رجوع
            </button>
            <span className="text-xs font-bold text-white">🖼️ معاينة المرفق</span>
            <button
              type="button"
              onClick={() => setZoomPhotoUrl(null)}
              className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-200 font-black cursor-pointer"
            >
              ×
            </button>
          </div>
          <div className="flex-1 overflow-auto p-4 flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
            <img src={zoomPhotoUrl} alt="مرفق" className="max-w-full max-h-[82vh] rounded-2xl object-contain bg-white" />
          </div>
        </div>
      )}
    </div>
  );
};
