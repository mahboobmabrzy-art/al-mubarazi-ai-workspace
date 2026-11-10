import { InvoiceRecord, CenterInfo } from '../types';

export const OFFICIAL_STORE_WHATSAPP = '967770375650';
export const OFFICIAL_STORE_PHONE = '733367588';

export function formatYemenPhone(phone: string): string {
  if (!phone) return OFFICIAL_STORE_WHATSAPP;
  // Cleans digits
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
  // If 9-digit local Yemen number like 770375650 or 733367588
  if (cleaned.length === 9) {
    return `967${cleaned}`;
  }
  return cleaned ? `967${cleaned}` : OFFICIAL_STORE_WHATSAPP;
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const formattedPhone = formatYemenPhone(phone);
  const encodedText = encodeURIComponent(message);
  return `https://wa.me/${formattedPhone}?text=${encodedText}`;
}

export function buildWorkshopTrackingLink(invoiceNumber: string, customerName?: string, remainingYER?: number): string {
  const remainingText = remainingYER !== undefined && remainingYER > 0
    ? ` - المبلغ المتبقي: ${remainingYER.toLocaleString()} ريال`
    : '';
  const query = customerName
    ? `السلام عليكم ورحمة الله، أود متابعة حالة طلبي بالورشة رقم (${invoiceNumber}) للعميل: ${customerName}${remainingText} - مركز المبرزي للبصريات والسمعيات (صنعاء)`
    : `السلام عليكم ورحمة الله، أود متابعة حالة طلبي بالورشة رقم (${invoiceNumber})${remainingText} - مركز المبرزي للبصريات والسمعيات (صنعاء)`;
  return `https://wa.me/${OFFICIAL_STORE_WHATSAPP}?text=${encodeURIComponent(query)}`;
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

    return `مرحباً عميلنا الكريم / *${invoice.customerName}* 🌸
تحية طيبة من *${center.name || 'المبرزي للبصريات والسمعيات'}* (صنعاء) 👓👂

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

📞 للاستفسار: ${center.phone || OFFICIAL_STORE_PHONE}
📲 واتساب المتابعة وخدمة العملاء: ${OFFICIAL_STORE_WHATSAPP}
شكراً لثقتكم واختياركم المبرزي للبصريات والسمعيات.`;
  },

  newInvoice(invoice: InvoiceRecord, center: CenterInfo): string {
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
شاكرين ثقتكم الغالية بـ *${center.name || 'المبرزي للبصريات والسمعيات'}* (النظام المؤسسي VIP)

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

📞 هاتف المحل: ${center.phone || OFFICIAL_STORE_PHONE}
📲 واتساب خدمة العملاء والمتابعة: ${OFFICIAL_STORE_WHATSAPP}`;
  },

  orderInWorkshop(invoice: InvoiceRecord, center: CenterInfo): string {
    const trackingLink = buildWorkshopTrackingLink(invoice.invoiceNumber, invoice.customerName);
    const termLabel =
      invoice.paymentTerm === 'أقساط' || invoice.paymentTerm === 'دفعات مجدولة'
        ? 'أقساط ودفعات مجدولة'
        : invoice.paymentTerm === 'آجل' || invoice.paymentTerm === 'أجل'
        ? 'حساب آجل'
        : 'سداد نقدي';

    return `السلام عليكم ورحمة الله وبركاته أخي الكريم / ${invoice.customerName}،
تحية طيبة من *${center.name}* (صنعاء) 👓👂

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

📍 الفرع: ${invoice.branchName || 'المركز الرئيسي - صنعاء'}
📞 هاتف المحل: ${center.phone || OFFICIAL_STORE_PHONE}
📲 واتساب المتابعة الفورية: ${OFFICIAL_STORE_WHATSAPP}

نسعد دائماً بخدمتكم في مركز المبرزي للبصريات والسمعيات 🌸`;
  },

  orderReady(invoice: InvoiceRecord, center: CenterInfo): string {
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
تحية طيبة من *${center.name}* (${invoice.branchName || 'صنعاء'}) 🌸

يسرنا إبلاغكم بأن طلبكم رقم (*${invoice.invoiceNumber}*) قد اكتمل تجهيزه وفحصه الفني في ورشتنا وهو الآن *جاهز للاستلام والتسليم الفوري*.

📄 تفاصيل الحساب:
- طبيعة الفاتورة: ${termLabel}
- المبلغ الكلي: ${invoice.totalYER.toLocaleString()} ر.ي
- المبلغ الواصل: ${invoice.paidYER.toLocaleString()} ر.ي
- المبلغ الباقي: *${invoice.remainingYER.toLocaleString()} ر.ي*${extraNote}

📍 الفرع: ${invoice.branchName || center.address}
📞 هاتف المحل: ${center.phone || OFFICIAL_STORE_PHONE}
📲 واتساب المتابعة: ${OFFICIAL_STORE_WHATSAPP}

نسعد دائماً بخدمتكم وتوفير أعلى معايير الدقة والراحة البصرية والسمعية.`;
  },

  paymentReceipt(invoice: InvoiceRecord, amountPaid: number, center: CenterInfo): string {
    return `سند قبض إلكتروني - *${center.name}*
صنعاء - النظام المؤسسي VIP 🌿

وصلنا من: ${invoice.customerName}
مبلغ وقدره: *${amountPaid.toLocaleString()} ريال يمني*
وذلك عن: فاتورة رقم (${invoice.invoiceNumber})
المبلغ المتبقي: ${invoice.remainingYER.toLocaleString()} ر.ي

شاكرين ثقتكم الغالية بمركز المبرزي للبصريات والسمعيات.
📞 للاستفسار: ${center.phone || OFFICIAL_STORE_PHONE} | واتساب: ${OFFICIAL_STORE_WHATSAPP}`;
  },

  examFollowup(customerName: string, serviceType: 'نظارات' | 'سماعات', center: CenterInfo): string {
    return `السلام عليكم ورحمة الله أستاذ / ${customerName}،
من *${center.name}* (صنعاء) 🌿

نأمل أن تكون بأتم الصحة والعافية. نود الاطمئنان على راحتك التامة مع استخدامك لـ (${serviceType}) ومدى وضوح الرؤية/السمع.

نذكرك بأن الضمان الفني والصيانة والتعديل متاح مجاناً في مركزنا بأي وقت.
📞 هاتف: ${center.phone || OFFICIAL_STORE_PHONE} | واتساب: ${OFFICIAL_STORE_WHATSAPP}`;
  },

  dueReminder(invoice: InvoiceRecord, center: CenterInfo, daysRemaining?: number): string {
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
تحية طيبة وخالصة من *${center.name || 'المبرزي للبصريات والسمعيات'}* (${invoice.branchName || 'صنعاء'}) 🌿

نود تذكيركم بلطف بشأن ${isInstallment ? 'استحقاق القسط المالي' : 'الرصيد المتبقي'} لفاتورتكم رقم: *[${invoice.invoiceNumber}]*

${urgencyText}
${installmentAmountText}
• إجمالي الفاتورة: ${invoice.totalYER.toLocaleString()} ر.ي
• المبلغ الواصل سابقاً: ${invoice.paidYER.toLocaleString()} ر.ي
• إجمالي الرصيد المتبقي: *${invoice.remainingYER.toLocaleString()} ر.ي*

💳 خيارات السداد المريحة:
1. التوريد نقداً في صندوق الفرع: (${invoice.branchName || 'فروع المبرزي'})
2. الإيداع أو التحويل عبر بنك الكريمي / محفظة جيب الإلكترونية وإرسال الإشعار لتسجيل سند القبض.

شاكرين وممتنين لتعاونكم وثقتكم الدائمة بنا 🌸
📞 هاتف: ${center.phone || OFFICIAL_STORE_PHONE} | واتساب تأكيد السداد: ${OFFICIAL_STORE_WHATSAPP}`;
  }
};
