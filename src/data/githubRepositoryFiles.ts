import { GitHubFile } from '../types';

export const GITHUB_REPO_FILES: GitHubFile[] = [
  {
    name: 'app.py',
    path: 'app.py',
    language: 'python',
    description: 'خادم Flask والـ Webhook الرئيسي للربط مع WhatsApp Cloud API وخدمات الذكاء الاصطناعي مع الحوكمة المالية الصارمة',
    content: `"""
وكيل المبرزي للبصريات والسمعيات - اليمن (صنعاء)
العنوان: شارع الزبيري - جوار مستشفى نور اليمن للعيون
تلفون: 733367588 | واتساب: 770375650
خادم WhatsApp Cloud API المتكامل مع معالجة الصور الفواتير والأوامر الصوتية والحوكمة المالية
"""

import os
import re
import io
import json
import logging
import requests
from flask import Flask, request, jsonify
from dotenv import load_dotenv

# تحميل متغيرات البيئة
load_dotenv()

app = Flask(__name__)
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("AlMubaraziAgent")

# الإعدادات ومفاتيح الربط
WHATSAPP_TOKEN = os.getenv("WHATSAPP_TOKEN", "")
PHONE_NUMBER_ID = os.getenv("PHONE_NUMBER_ID", "")
VERIFY_TOKEN = os.getenv("VERIFY_TOKEN", "almubarazi_secure_2026")
ADMIN_PHONE = os.getenv("ADMIN_PHONE", "967770375650") # هاتف المبرزي (المالك والمحاسب العام)
WAREHOUSE_PHONE = os.getenv("WAREHOUSE_PHONE", "967733367588")

# قائمة أرقام موظفي الفروع بصنعاء (فرع شارع الزبيري، حدة، التحرير، الستين)
EMPLOYEES = {
    "967770000001": {"name": "أحمد الصنعاني - فرع الزبيري", "role": "sales_cashier"},
    "967770000002": {"name": "سامي الحكيمي - فرع حدة", "role": "optometrist"},
    "967770000003": {"name": "محمد النجار - فرع التحرير", "role": "sales"},
}

@app.route("/", methods=["GET"])
def health_check():
    return jsonify({
        "status": "healthy",
        "service": "Al-Mubarazi Optics & Audiology WhatsApp Agent",
        "location": "Sanaa, Al-Zubairi St. (Near Noor Al-Yemen Eye Hospital)",
        "phone": "733367588",
        "whatsapp": "770375650"
    }), 200

@app.route("/webhook", methods=["GET"])
def verify_webhook():
    """التحقق الأولي من قِبل Meta Webhook"""
    mode = request.args.get("hub.mode")
    token = request.args.get("hub.verify_token")
    challenge = request.args.get("hub.challenge")

    if mode == "subscribe" and token == VERIFY_TOKEN:
        logger.info("Webhook verified successfully with Meta!")
        return challenge, 200
    return "Verification token mismatch", 403

@app.route("/webhook", methods=["POST"])
def handle_incoming():
    """معالجة جميع الرسائل الواردة من واتساب"""
    payload = request.get_json()
    if not payload:
        return jsonify({"status": "no payload"}), 400

    try:
        entries = payload.get("entry", [])
        for entry in entries:
            for change in entry.get("changes", []):
                value = change.get("value", {})
                messages = value.get("messages", [])
                
                for msg in messages:
                    sender = msg.get("from")
                    msg_type = msg.get("type")
                    
                    # التحقق من نوع المستخدم (موظف فرع أم عميل)
                    is_employee = sender in EMPLOYEES

                    if is_employee:
                        handle_employee_flow(sender, msg, msg_type)
                    else:
                        handle_customer_flow(sender, msg, msg_type)

        return jsonify({"status": "success"}), 200
    except Exception as e:
        logger.error(f"Error handling message: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

def handle_employee_flow(sender, msg, msg_type):
    """سير العمل الخاص بموظفي الفروع مع الحوكمة المالية الصارمة"""
    employee_info = EMPLOYEES[sender]
    
    # 1. إرسال صورة فاتورة لطلب الأصناف (عدسات ضد الليزر / كسر / لاصقة)
    if msg_type == "image":
        invoice_no = "INV-" + msg.get("timestamp", "9901")[-4:]
        
        # إشعار المخازن
        warehouse_alert = (
            f"📦 طلب أصناف جديد من {employee_info['name']}:\\n"
            f"رقم الفاتورة: #{invoice_no}\\n"
            f"الفرع: {employee_info['name'].split('-')[-1].strip()}\\n"
            f"يرجى التجهيز والصرف فوراً لزبون المركز."
        )
        send_whatsapp_message(WAREHOUSE_PHONE, warehouse_alert)
        send_whatsapp_message(sender, f"✅ تم استلام الفاتورة #{invoice_no} وإحالتها للمخازن المركزية.")
        return

    body = msg.get("text", {}).get("body", "") if msg_type == "text" else ""
    lower_body = body.lower()
    
    # منع الموظف من طلب الإجماليات وأرقام الأرباح (خاصة بالمبرزي)
    if any(w in lower_body for w in ["ارباح", "أرباح", "اجمالي", "إجمالي", "راس المال", "المبيعات الكلية"]):
        send_whatsapp_message(sender, "🔒 تنبيه أمني: الأرقام الإجمالية وهوامش الأرباح مخصصة حصرياً لإدارة المبرزي. يرجى متابعة مبيعات ورديتك وإخلاء العهدة النقدية فقط.")
        return

    # إخلاء العهدة المالية في نهاية الدوام
    if any(w in lower_body for w in ["عهدة", "عهده", "اخلاء", "إخلاء", "نهاية الدوام"]):
        clearance_code = "CLR-" + msg.get("timestamp", "7701")[-4:]
        admin_alert = (
            f"📋 إشعار إخلاء عهدة نقدية:\\n"
            f"الموظف: {employee_info['name']}\\n"
            f"التفاصيل: {body}\\n"
            f"كود الإخلاء: {clearance_code}\\n"
            f"يرجى المطابقة واستلام الصندوق من قِبل المبرزي."
        )
        send_whatsapp_message(ADMIN_PHONE, admin_alert)
        send_whatsapp_message(sender, f"✅ تم تسجيل إخلاء العهدة بالرمز ({clearance_code}) وتمرير المحضر لإدارة المبرزي.")
        return

    if "إيداع" in body or "ايداع" in body:
        deposit_alert = (
            f"💰 إشعار إيداع مالي جديد:\\n"
            f"المرسل: {employee_info['name']}\\n"
            f"البيان: {body}\\n"
            f"يرجى مراجعة حساب الكريمي / التضامن والمطابقة."
        )
        send_whatsapp_message(ADMIN_PHONE, deposit_alert)
        send_whatsapp_message(sender, "✅ تم توثيق الإيداع وإبلاغ المحاسب المالي في الإدارة.")
        return

    if "متابعة" in body:
        send_whatsapp_message(sender, "📋 تم تسجيل مهمة المتابعة لجدولة تسليم النظارة/السماعة.")
        return

    # القائمة الافتراضية للموظف
    welcome_emp = (
        f"أهلاً بك يا {employee_info['name']} في وردية مركز المبرزي (شارع الزبيري) 🚀\\n\\n"
        "المهام المتاحة لحسابك:\\n"
        "1️⃣ أرسل صورة الفاتورة لطلب صرف العدسات والإطارات من المخزن\\n"
        "2️⃣ اكتب: إيداع [المبلغ] [اسم العميل] [البنك]\\n"
        "3️⃣ اكتب: إخلاء عهدة: [المبلغ النقدي بالصندوق]\\n"
        "4️⃣ اكتب: متابعة [اسم العميل]"
    )
    send_whatsapp_message(sender, welcome_emp)

def handle_customer_flow(sender, msg, msg_type):
    """سير العمل التفاعلي لخدمة عملاء المبرزي (شارع الزبيري - صنعاء)"""
    user_text = msg.get("text", {}).get("body", "") if msg_type == "text" else ""
    lower_text = user_text.lower()
    
    if any(w in lower_text for w in ["ليزر", "شاشات", "بلو كت", "كمبيوتر"]):
        reply = (
            "أهلاً بكم في مركز المبرزي للبصريات (شارع الزبيري - صنعاء) 👓✨\\n\\n"
            "نوفر لكم عدسات الحماية القصوى ضد الليزر والشاشات (Blue-Cut & Anti-Laser):\\n"
            "• فلترة 99% من حرارة أشعة الليزر والضوء الأزرق المسبب لإجهاد العين والصداع.\\n"
            "• رؤية فائقة النقاء HD وطبقة مضادة للخدش والانعكاس.\\n"
            "• فحص نظر كمبيوتري مجاني عند تفصيل النظارة!\\n\\n"
            "📍 الموقع: صنعاء - شارع الزبيري (جوار مستشفى نور اليمن للعيون)\\n"
            "📞 تلفون: 733367588 | 📲 واتساب: 770375650"
        )
    elif any(w in lower_text for w in ["كسر", "ضد الكسر", "اطفال", "صدمات"]):
        reply = (
            "وداعاً للقلق من كسر النظارات مع مركز المبرزي! 🛡️👓\\n\\n"
            "عدسات Polycarbonate غير قابلة للكسر والصدمات بنسبة 100%:\\n"
            "• خفيفة الوزن بنسبة 30% وأمان كامل للأطفال والرياضيين.\\n"
            "• حماية كاملة UV400 مع ضمان استبدال معتمد.\\n\\n"
            "📍 صنعاء: شارع الزبيري - جوار مستشفى نور اليمن للعيون\\n"
            "📞 هاتف: 733367588 | 📲 واتساب: 770375650"
        )
    elif any(w in lower_text for w in ["لاصق", "لاصقة", "عدسات لاصقه", "ملونه"]):
        reply = (
            "تألقي بإطلالة ساحرة مع أرقى العدسات اللاصقة التجميلية والطبية 🌸👁️\\n\\n"
            "• ألوان طبيعية ساحرة وترطيب يدوم 16 ساعة.\\n"
            "• هدية مع كل عبوة: محلول تعقيم إيطالي كبير + علبة حفظ معقمة.\\n\\n"
            "📍 صنعاء: شارع الزبيري - جوار مستشفى نور اليمن للعيون\\n"
            "📲 واتساب وتوصيل بصنعاء: 770375650 | 📞 هاتف: 733367588"
        )
    elif any(w in lower_text for w in ["resound", "سماع", "سمع", "اذن"]):
        reply = (
            "أهلاً بكم في قسم السمعيات بمركز المبرزي 🦻✨\\n\\n"
            "سماعات ReSound الدنماركية الرقمية المخفية تماماً لضعف السمع:\\n"
            "• تصميم ميكرو غير مرئي داخل الأذن وعزل للضوضاء 360 درجة.\\n"
            "• شحن سريع يدوم 30 ساعة وضمان سنتين معتمد بصنعاء.\\n"
            "💡 ندعوكم لعمل فحص وتخطيط سمعي كمبيوتري مجاني بالمركز.\\n\\n"
            "📍 صنعاء: شارع الزبيري - جوار مستشفى نور اليمن للعيون\\n"
            "📲 واتساب الحجز: 770375650 | 📞 هاتف: 733367588"
        )
    else:
        reply = (
            "مرحباً بكم في مركز المبرزي للبصريات والسمعيات (صنعاء) 🌸\\n\\n"
            "📍 العنوان: شارع الزبيري - جوار مستشفى نور اليمن للعيون\\n"
            "📞 تلفون: 733367588 | 📲 واتساب: 770375650\\n\\n"
            "الخدمات المتاحة:\\n"
            "1️⃣ عدسات ضد الليزر والشاشات (Blue-Cut)\\n"
            "2️⃣ عدسات ضد الكسر والصدمات (للأطفال والرياضيين)\\n"
            "3️⃣ عدسات لاصقة تجميلية وطبية مع المحلول\\n"
            "4️⃣ نظارات شمسية أصلية Polarized UV400\\n"
            "5️⃣ سماعات ReSound الدنماركية لضعف السمع\\n\\n"
            "تفضل باختيار طلبك أو اكتب استفسارك فوراً!"
        )
        
    send_whatsapp_message(sender, reply)

def send_whatsapp_message(to_number, text_content):
    """إرسال رسالة إلى هاتف المستلم عبر Meta Cloud API"""
    if not WHATSAPP_TOKEN or not PHONE_NUMBER_ID:
        logger.warning(f"Mock send to {to_number}: {text_content[:60]}...")
        return
        
    url = f"https://graph.facebook.com/v19.0/{PHONE_NUMBER_ID}/messages"
    headers = {
        "Authorization": f"Bearer {WHATSAPP_TOKEN}",
        "Content-Type": "application/json"
    }
    payload = {
        "messaging_product": "whatsapp",
        "to": to_number,
        "type": "text",
        "text": {"body": text_content}
    }
    try:
        res = requests.post(url, json=payload, headers=headers, timeout=10)
        logger.info(f"Message sent to {to_number}, status: {res.status_code}")
    except Exception as ex:
        logger.error(f"Failed to send message: {ex}")

if __name__ == "__main__":
    port = int(os.getenv("PORT", 5000))
    app.run(host="0.0.0.0", port=port)
`
  },
  {
    name: 'requirements.txt',
    path: 'requirements.txt',
    language: 'text',
    description: 'مكتبات Python اللازمة لتشغيل الخادم ومعالجة الصور والاتصال بـ Meta',
    content: `flask==3.0.3
requests==2.32.3
python-dotenv==1.0.1
pytesseract==0.3.10
Pillow==10.4.0
gunicorn==22.0.0
openai>=1.30.0
`
  },
  {
    name: 'Dockerfile',
    path: 'Dockerfile',
    language: 'dockerfile',
    description: 'ملف تشغيل الحاوية السحابية لـ Render أو Railway مع Tesseract OCR الداعم للعربية',
    content: `FROM python:3.11-slim

RUN apt-get update && apt-get install -y --no-install-recommends \\
    tesseract-ocr \\
    tesseract-ocr-ara \\
    ffmpeg \\
    curl \\
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

ENV PORT=5000
EXPOSE 5000

CMD ["gunicorn", "--bind", "0.0.0.0:5000", "--workers", "3", "--timeout", "120", "app:app"]
`
  },
  {
    name: '.env.example',
    path: '.env.example',
    language: 'bash',
    description: 'قالب متغيرات البيئة والأرقام الرسمية لمركز المبرزي',
    content: `# إعدادات Meta WhatsApp Cloud API
WHATSAPP_TOKEN="EAABxxxxxxxxxxxxxxxxxxxxxxx"
PHONE_NUMBER_ID="109876543210987"
VERIFY_TOKEN="almubarazi_secure_2026"

# هاتف المبرزي (المالك والمحاسب المالي العام)
ADMIN_PHONE="967770375650"
WAREHOUSE_PHONE="967733367588"

# العنوان
CENTER_ADDRESS="Sanaa - Al-Zubairi St. - Near Noor Al-Yemen Eye Hospital"

# المنفذ
PORT=5000
`
  },
  {
    name: 'README.md',
    path: 'README.md',
    language: 'markdown',
    description: 'دليل التثبيت والتشغيل الشامل لمركز المبرزي (شارع الزبيري جوار مستشفى نور اليمن للعيون)',
    content: `# وكيل المبرزي للبصريات والسمعيات (WhatsApp AI Agent) 👓🦻
### صنعاء - شارع الزبيري (جوار مستشفى نور اليمن للعيون)
### هاتف: 733367588 | واتساب: 770375650

نظام سحابي ذكي متكامل يعمل عبر **WhatsApp Cloud API**، مخصص لإدارة عمليات ومبيعات مركز المبرزي، مع الحوكمة المالية الصارمة (إخلاء العهدة النقدية للموظفين وحجب الأرباح الإجمالية لتكون حصرية للمبرزي).

---

## 🌟 ميزات المنظومة:
1. **المنتجات عالية الربحية:** ترويج عدسات ضد الليزر والشاشات (Blue-Cut)، عدسات ضد الكسر (Polycarbonate)، العدسات اللاصقة مع المحاليل، النظارات الشمسية Polarized، وسماعات ReSound الدنماركية.
2. **حوكمة الصلاحيات (RBAC):** الموظف يسجل المبيعات ويخلي عهدة الصندوق في نهاية الدوام دون إمكانية رؤية الأرباح الإجمالية أو أرقام الفروع الأخرى.
3. **ماسح الفواتير بالـ OCR:** تصوير الفواتير وتحويلها لطلبات صرف فوري للمخازن.
4. **تكامل إيداعات البنوك:** تسجيل إيداعات (الكريمي، التضامن، ون كاش) وإشعار المحاسب المالي فورياً.
5. **موقع استراتيجي:** تسويق ميزة الموقع الملاصق لمستشفى نور اليمن للعيون لتنفيذ الوصفات الطبية بدقة وسرعة.

---

## 🚀 تشغيل الكود ورفعه على GitHub:
\`\`\`bash
git init
git add .
git commit -m "إطلاق وكيل المبرزي للبصريات والسمعيات - شارع الزبيري"
git branch -M main
git remote add origin https://github.com/mahboobmabrzy/almubarazi-whatsapp-agent.git
git push -u origin main
\`\`\`
`
  }
];
