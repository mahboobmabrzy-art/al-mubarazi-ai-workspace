import { InvoiceRecord, CenterInfo } from '../types';
import { storageService } from './storageService';

export const OFFICIAL_STORE_WHATSAPP = '967770375650';
export const OFFICIAL_STORE_PHONE = '733367588';

export function formatYemenPhone(phone: string): string {
  const liveCenter = storageService.getCenterInfo();
  const fallbackWa = (liveCenter.whatsapp || liveCenter.phone || OFFICIAL_STORE_WHATSAPP).replace(/\D/g, '');
  const fullFallback = fallbackWa.startsWith('967') ? fallbackWa : `967${fallbackWa}`;
  if (!phone) return fullFallback;
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('967')) {
    return cleaned;
  }
  if (cleaned.startsWith('00967')) {
    return cleaned.slice(2);
  }
  if (cleaned.startsWith('0')) {
    return `967${cleaned.slice(1)}`;
  }
  if (cleaned.length === 9) {
    return `967${cleaned}`;
  }
  return cleaned ? `967${cleaned}` : fullFallback;
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const formattedPhone = formatYemenPhone(phone);
  const encodedText = encodeURIComponent(message);
  return `https://wa.me/${formattedPhone}?text=${encodedText}`;
}

export function buildWorkshopTrackingLink(invoiceNumber: string, customerName?: string, remainingYER?: number): string {
  const liveCenter = storageService.getCenterInfo();
  const centerLabel = liveCenter.name || liveCenter.shortName || 'المركز';
  const waTarget = formatYemenPhone(liveCenter.whatsapp || liveCenter.phone);
  const remainingText = remainingYER !== undefined && remainingYER > 0
    ? ` - المبلغ المتبقي: ${remainingYER.toLocaleString()} ريال`
    : '';
  const query = customerName
    ? `السلام عليكم ورحمة الله، أود متابعة حالة طلبي بالورشة رقم (${invoiceNumber}) للعميل: ${customerName}${remainingText} - ${centerLabel} (${liveCenter.city || 'صنعاء'})`
    : `السلام عليكم ورحمة الله، أود متابعة حالة طلبي بالورشة رقم (${invoiceNumber})${remainingText} - ${centerLabel} (${liveCenter.city || 'صنعاء'})`;
  return `https://wa.me/${waTarget}?text=${encodeURIComponent(query)}`;
}

export async function copyTrackingLinkToClipboard(
  invoiceNumber: string,
  customerName?: string,
  remainingYER?: number
): Promise<string> {
  const link = buildWorkshopTrackingLink(invoiceNumber, customerName, remainingYER);
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(link);
    }
  } catch (err) {
    console.warn('Clipboard write failed, link returned directly', err);
  }
  return link;
}

export const whatsappTemplates = {
  electronicInvoiceShare(invoice: InvoiceRecord, center: CenterInfo): string {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://mabarzi-optics.ye';
    const invoiceUrl = `${origin}/?invoice=${encodeURIComponent(invoice.invoiceNumber)}`;
    const itemsList = invoice.items
      .map((it) => `▫️ *${it.productName}* (${it.quantity} × ${it.unitPriceYER.toLocaleString()} ر.ي)`)
      .join('\n');

    const remainingText = invoice.remainingYER > 0
      ? `• المبلغ المتبقي: *${invoice.remainingYER.toLocaleString()} ر.ي*`
      : '• حالة الحساب: *خالص ومسدد بالكامل ✅*';

    const installmentDetailsText =
      (invoice.paymentTerm === 'أقساط' || invoice.paymentTerm === 'دفعات مجدولة') && invoice.installmentDetails
        ? `\n📅 تفاصيل الأقساط: ${invoice.installmentDetails.installmentsCount} أقساط (${invoice.installmentDetails.installmentAmountYER.toLocaleString()} ر.ي للقسط)`
        : '';

    const centerLabel = center.name || center.shortName || 'المركز';
    const waDisplay = formatYemenPhone(center.whatsapp || center.phone);

    return `مرحباً عميلنا الكريم / *${invoice.customerName}* 🌸
تحية طيبة من *${centerLabel}* (${center.city || 'صنعاء'}) 👓👂

يسرنا إرفاق الفاتورة الإلكترونية الرسمية لطلبكم:
📄 رقم الفاتورة: *[${invoice.invoiceNumber}]*
📍 الفرع: ${invoice.branchName || 'المركز الرئيسي'}
📅 التاريخ: ${invoice.createdAt}

📦 تفاصيل الأصناف والمشتريات:
${itemsList}

💰 الحساب المالي:
• إجمالي الفاتورة: ${invoice.totalYER.toLocaleString()} ر.ي
• المبلغ الواصل: ${invoice.paidYER.toLocaleString()} ر.ي
${remainingText}${installmentDetailsText}
⚙️ حالة التجهيز: *${invoice.status}*

🌐 للاطلاع على تفاصيل الفاتورة الإلكترونية الأصلية والضمان الرسمي عبر الرابط:
${invoiceUrl}

📞 للاستفسار: ${center.phone}
📲 واتساب المتابعة وخدمة العملاء: ${waDisplay}
شكراً لثقتكم واختياركم ${centerLabel}.`;
  },

  newInvoice(invoice: InvoiceRecord, center: CenterInfo): string {
    const centerLabel = center.name || center.shortName || 'المركز';
    const waDisplay = formatYemenPhone(center.whatsapp || center.phone);
    const itemsList = invoice.items
      .map((it) => `• ${it.productName} (الكمية: ${it.quantity} × ${it.unitPriceYER.toLocaleString()} ر.ي)`)
      .join('\n');

    const installmentNote =
      (invoice.paymentTerm === 'دفعات مجدولة' || invoice.paymentTerm === 'أقساط') && invoice.installmentDetails
        ? `\n📅 جدول الأقساط: ${invoice.installmentDetails.installmentsCount} أقساط (${invoice.installmentDetails.installmentAmountYER.toLocaleString()} ر.ي للقسط) | الاستحقاق القادم: ${invoice.installmentDetails.nextDueDate || invoice.dueDate || 'قريباً'}`
        : invoice.dueDate && invoice.remainingYER > 0
        ? `\n📅 تاريخ استحقاق الرصيد المتبقي: ${invoice.dueDate}`
        : '';

    return `السلام عليكم ورحمة الله وبركاته عميلنا الكريم / ${invoice.customerName} 🌸
شاكرين ثقتكم الغالية بـ *${centerLabel}* (النظام المؤسسي VIP)

تم بحمد الله إصدار فاتورتكم رقم: *[${invoice.invoiceNumber}]*
📍 الفرع المنفذ: ${invoice.branchName || 'المركز الرئيسي'}
📅 التاريخ: ${invoice.createdAt}

📦 تفاصيل المشتريات:
${itemsList}

💰 الحساب المالي:
• إجمالي الفاتورة: ${invoice.totalYER.toLocaleString()} ر.ي
• المبلغ الواصل: ${invoice.paidYER.toLocaleString()} ر.ي
• المبلغ المتبقي: *${invoice.remainingYER.toLocaleString()} ر.ي*
• نظام السداد: ${invoice.paymentTerm}${installmentNote}

⚙️ حالة الطلب: *${invoice.status}*

🔗 رابط المتابعة المباشرة لطلبكم عبر واتساب:
${buildWorkshopTrackingLink(invoice.invoiceNumber, invoice.customerName, invoice.remainingYER)}

📞 هاتف المحل: ${center.phone}
📲 واتساب خدمة العملاء والمتابعة: ${waDisplay}`;
  },

  orderInWorkshop(invoice: InvoiceRecord, center: CenterInfo): string {
    const centerLabel = center.name || center.shortName || 'المركز';
    const waDisplay = formatYemenPhone(center.whatsapp || center.phone);
    const trackingLink = buildWorkshopTrackingLink(invoice.invoiceNumber, invoice.customerName);
    const termLabel =
      invoice.paymentTerm === 'أقساط' || invoice.paymentTerm === 'دفعات مجدولة'
        ? 'أقساط ودفعات مجدولة'
        : invoice.paymentTerm === 'آجل' || invoice.paymentTerm === 'أجل'
        ? 'حساب آجل'
        : 'سداد نقدي';

    return `السلام عليكم ورحمة الله وبركاته أخي الكريم / ${invoice.customerName}،
تحية طيبة من *${centerLabel}* (${center.city || 'صنعاء'}) 👓👂

نود إحاطتكم علماً بأن طلبكم رقم (*${invoice.invoiceNumber}*) أصبح الآن:
⚙️ *[قيد التجهيز الفني والمخبري في الورشة]* 
حيث يجري فحص وقص العدسات وضبط البرمجة بأحدث الأجهزة لضمان الدقة والراحة التامة.

📊 ملخص الحساب المالي:
- طبيعة الفاتورة: ${termLabel}
- المبلغ الإجمالي: ${invoice.totalYER.toLocaleString()} ر.ي
- المبلغ الواصل: ${invoice.paidYER.toLocaleString()} ر.ي
- المبلغ المتبقي عند الاستلام: *${invoice.remainingYER.toLocaleString()} ر.ي*
${(invoice.paymentTerm === 'أقساط' || invoice.paymentTerm === 'دفعات مجدولة') && invoice.installmentDetails ? `- أقساط مجدولة: ${invoice.installmentDetails.installmentsCount} أقساط (${invoice.installmentDetails.installmentAmountYER.toLocaleString()} ر.ي للقسط)\n` : ''}${invoice.dueDate ? `- موعد الاستحقاق: ${invoice.dueDate}\n` : ''}
🔗 رابط المتابعة المباشرة لطلبك عبر واتساب المركز:
${trackingLink}

📍 الفرع: ${invoice.branchName || center.address}
📞 هاتف المحل: ${center.phone}
📲 واتساب المتابعة الفورية: ${waDisplay}

نسعد دائماً بخدمتكم في ${centerLabel} 🌸`;
  },

  orderReady(invoice: InvoiceRecord, center: CenterInfo): string {
    const centerLabel = center.name || center.shortName || 'المركز';
    const waDisplay = formatYemenPhone(center.whatsapp || center.phone);
    const termLabel =
      invoice.paymentTerm === 'أقساط' || invoice.paymentTerm === 'دفعات مجدولة'
        ? 'أقساط ودفعات مجدولة'
        : invoice.paymentTerm === 'آجل' || invoice.paymentTerm === 'أجل'
        ? 'حساب آجل'
        : 'سداد نقدي';

    let extraNote = '';
    if (invoice.remainingYER > 0) {
      if ((invoice.paymentTerm === 'أقساط' || invoice.paymentTerm === 'دفعات مجدولة') && invoice.installmentDetails) {
        extraNote = `\n- نظام السداد: ${invoice.installmentDetails.installmentsCount} أقساط (${invoice.installmentDetails.installmentAmountYER.toLocaleString()} ر.ي للقسط)`;
      } else if (invoice.dueDate) {
        extraNote = `\n- تاريخ استحقاق الآجل: ${invoice.dueDate}`;
      }
    }

    return `السلام عليكم ورحمة الله وبركاته أخي الكريم / ${invoice.customerName}،
تحية طيبة من *${centerLabel}* (${invoice.branchName || center.city || 'صنعاء'}) 🌸

يسرنا إبلاغكم بأن طلبكم رقم (*${invoice.invoiceNumber}*) قد اكتمل تجهيزه وفحصه الفني في ورشتنا وهو الآن *جاهز للاستلام والتسليم الفوري*.

📄 تفاصيل الحساب:
- طبيعة الفاتورة: ${termLabel}
- المبلغ الكلي: ${invoice.totalYER.toLocaleString()} ر.ي
- المبلغ الواصل: ${invoice.paidYER.toLocaleString()} ر.ي
- المبلغ الباقي: *${invoice.remainingYER.toLocaleString()} ر.ي*${extraNote}

📍 الفرع: ${invoice.branchName || center.address}
📞 هاتف المحل: ${center.phone}
📲 واتساب المتابعة: ${waDisplay}

نسعد دائماً بخدمتكم وتوفير أعلى معايير الدقة والراحة البصرية والسمعية.`;
  },

  paymentReceipt(invoice: InvoiceRecord, amountPaid: number, center: CenterInfo): string {
    const centerLabel = center.name || center.shortName || 'المركز';
    const waDisplay = formatYemenPhone(center.whatsapp || center.phone);
    return `سند قبض إلكتروني - *${centerLabel}*
${center.city || 'صنعاء'} - النظام المؤسسي VIP 🌿

وصلنا من: ${invoice.customerName}
مبلغ وقدره: *${amountPaid.toLocaleString()} ريال يمني*
وذلك عن: فاتورة رقم (${invoice.invoiceNumber})
المبلغ المتبقي: ${invoice.remainingYER.toLocaleString()} ر.ي

شاكرين ثقتكم الغالية بـ ${centerLabel}.
📞 للاستفسار: ${center.phone} | واتساب: ${waDisplay}`;
  },

  examFollowup(customerName: string, serviceType: 'نظارات' | 'سماعات', center: CenterInfo): string {
    const centerLabel = center.name || center.shortName || 'المركز';
    const waDisplay = formatYemenPhone(center.whatsapp || center.phone);
    return `السلام عليكم ورحمة الله أستاذ / ${customerName}،
من *${centerLabel}* (${center.city || 'صنعاء'}) 🌿

نأمل أن تكون بأتم الصحة والعافية. نود الاطمئنان على راحتك التامة مع استخدامك لـ (${serviceType}) ومدى وضوح الرؤية/السمع.

نذكرك بأن الضمان الفني والصيانة والتعديل متاح مجاناً في مركزنا بأي وقت.
📞 هاتف: ${center.phone} | واتساب: ${waDisplay}`;
  },

  dueReminder(invoice: InvoiceRecord, center: CenterInfo, daysRemaining?: number): string {
    const centerLabel = center.name || center.shortName || 'المركز';
    const waDisplay = formatYemenPhone(center.whatsapp || center.phone);
    const isInstallment = invoice.paymentTerm === 'أقساط' || invoice.paymentTerm === 'دفعات مجدولة';
    const urgencyText =
      daysRemaining !== undefined
        ? daysRemaining === 0
          ? '⚠️ تذكير عاجل: القسط مستحق اليوم'
          : daysRemaining > 0
          ? `⏳ موعد الاستحقاق خلال ${daysRemaining} أيام (${invoice.dueDate})`
          : `⚠️ تنبيه: تأخر عن موعد الاستحقاق المحدد (${invoice.dueDate})`
        : invoice.dueDate
        ? `📅 موعد الاستحقاق: ${invoice.dueDate}`
        : '';

    const installmentAmountText =
      invoice.installmentDetails?.installmentAmountYER
        ? `\n• قيمة القسط المستحق: *${invoice.installmentDetails.installmentAmountYER.toLocaleString()} ر.ي*`
        : '';

    return `السلام عليكم ورحمة الله وبركاته عميلنا العزيز / ${invoice.customerName} 🌸
تحية طيبة وخالصة من *${centerLabel}* (${invoice.branchName || center.city || 'صنعاء'}) 🌿

نود تذكيركم بلطف بشأن ${isInstallment ? 'استحقاق القسط المالي' : 'الرصيد المتبقي'} لفاتورتكم رقم: *[${invoice.invoiceNumber}]*

${urgencyText}
${installmentAmountText}
• إجمالي الفاتورة: ${invoice.totalYER.toLocaleString()} ر.ي
• المبلغ الواصل سابقاً: ${invoice.paidYER.toLocaleString()} ر.ي
• إجمالي الرصيد المتبقي: *${invoice.remainingYER.toLocaleString()} ر.ي*

💳 خيارات السداد المريحة:
1. التوريد نقداً في صندوق الفرع: (${invoice.branchName || centerLabel})
2. الإيداع أو التحويل عبر بنك الكريمي / محفظة جيب الإلكترونية وإرسال الإشعار لتسجيل سند القبض.

شاكرين وممتنين لتعاونكم وثقتكم الدائمة بنا 🌸
📞 هاتف: ${center.phone} | واتساب تأكيد السداد: ${waDisplay}`;
  },

  dailyBranchReportShare(params: {
    branchName: string;
    date: string;
    center: CenterInfo;
    totalSalesYER: number;
    cashSalesYER: number;
    creditRemainingYER: number;
    receiptsInYER: number;
    expensesYER: number;
    vouchersOutYER: number;
    netCashFlowYER: number;
    tillsBalanceYER: number;
    banksBalanceYER: number;
    invoicesCount: number;
  }): string {
    const centerLabel = params.center.name || params.center.shortName || 'المبرزي للبصريات والسمعيات';
    return `📊 *تقرير حركة اليوم الكاملة للفرع - ${centerLabel}*
📍 *الفرع:* ${params.branchName}
📅 *التاريخ:* ${params.date === 'all' ? 'كافة الفترات' : params.date}

━━━━━━━━━━━━━━━━━
🧾 *المبيعات والإيرادات:*
• إجمالي المبيعات (${params.invoicesCount} فاتورة): *${params.totalSalesYER.toLocaleString()} ر.ي*
• المتحصلات النقدية والبنكية: *${params.cashSalesYER.toLocaleString()} ر.ي*
• المتبقي الآجل والذمم: ${params.creditRemainingYER.toLocaleString()} ر.ي
• سندات القبض المحصلة: ${params.receiptsInYER.toLocaleString()} ر.ي

━━━━━━━━━━━━━━━━━
💸 *المصروفات والصرف:*
• المصروفات التشغيلية: ${params.expensesYER.toLocaleString()} ر.ي
• سندات الصرف: ${params.vouchersOutYER.toLocaleString()} ر.ي

━━━━━━━━━━━━━━━━━
💰 *ملخص السيولة والأرصدة:*
• صافي الحركة النقدية لليوم: *${params.netCashFlowYER.toLocaleString()} ر.ي*
• إجمالي رصيد الصناديق: ${params.tillsBalanceYER.toLocaleString()} ر.ي
• إجمالي رصيد البنوك: ${params.banksBalanceYER.toLocaleString()} ر.ي

✅ صادر من النظام المحاسبي المركزي - ${centerLabel}`;
  },

  adminAlertsDigest(params: {
    center: CenterInfo;
    branchName: string;
    totalAlerts: number;
    overdueDebts: number;
    pendingDeposits: number;
    overdueLabOrders: number;
    pendingClaims: number;
  }): string {
    const centerLabel = params.center.name || params.center.shortName || 'المبرزي للبصريات والسمعيات';
    return `🔔 *تنبيهات الرقابة والمتابعة الإدارية - ${centerLabel}*
📍 *النطاق:* ${params.branchName}
📅 *التاريخ:* ${new Date().toLocaleDateString('ar-YE')}

• إجمالي التنبيهات النشطة: *${params.totalAlerts}*
• ذمم وفواتير آجلة مستحقة: ${params.overdueDebts}
• إيداعات بنكية بانتظار المطابقة: ${params.pendingDeposits}
• طلبيات معامل عدسات متأخرة: ${params.overdueLabOrders}
• مطالبات تأمين بانتظار الرفع: ${params.pendingClaims}

يرجى المراجعة والاعتماد عبر لوحة التحكم المركزية.`;
  },

  voucherShare(params: {
    voucherNumber: string;
    date: string;
    type: 'قبض' | 'صرف';
    partyName: string;
    amountYER: number;
    category: string;
    channelDestination?: string;
    branchName?: string;
    notes?: string;
    center: CenterInfo;
  }): string {
    const centerLabel = params.center.name || params.center.shortName || 'المبرزي للبصريات والسمعيات';
    return `${params.type === 'قبض' ? '💵' : '🏦'} *سند ${params.type} إلكتروني - ${centerLabel}*
🔢 *رقم السند:* ${params.voucherNumber}
📅 *التاريخ:* ${params.date}
📍 *الفرع:* ${params.branchName || 'المركز الرئيسي'}
👤 *الطرف:* ${params.partyName}
🏷️ *التصنيف / البند:* ${params.category}
💳 *القناة المالية:* ${params.channelDestination || 'صندوق الفرع'}
💰 *المبلغ:* *${params.amountYER.toLocaleString()} ر.ي*${params.notes ? `\n📝 *ملاحظات:* ${params.notes}` : ''}

📞 ${params.center.phone} | ${centerLabel}`;
  }
};

/**
 * فتح رابط الواتساب بطريقة آمنة متوافقة مع قيود الإطارات (بدون window.open)
 */
export function openWhatsAppSafe(phone: string, message: string): string {
  const url = buildWhatsAppLink(phone, message);
  if (typeof document !== 'undefined') {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  }
  return url;
}

