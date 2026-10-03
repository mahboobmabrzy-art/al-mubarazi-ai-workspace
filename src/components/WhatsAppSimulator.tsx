import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, UserRole } from '../types';
import { generateAgentResponse, AL_MUBARAZI_KNOWLEDGE } from '../services/aiService';
import {
  Send,
  Mic,
  Camera,
  Paperclip,
  CheckCheck,
  User,
  ShieldCheck,
  Sparkles,
  PhoneCall,
  Volume2,
  FileText,
  DollarSign,
  AlertTriangle,
  RotateCcw,
  CheckCircle2,
  ArrowRight,
  ShieldAlert,
  Receipt,
  MessageCircle
} from 'lucide-react';

interface WhatsAppSimulatorProps {
  isMobileView: boolean;
  onNavigateToOperations?: () => void;
  onNavigateToPermissions?: () => void;
}

export const WhatsAppSimulator: React.FC<WhatsAppSimulatorProps> = ({
  isMobileView,
  onNavigateToOperations,
  onNavigateToPermissions
}) => {
  const [role, setRole] = useState<UserRole>('customer');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      sender: 'agent',
      role: 'customer',
      text: `مرحباً بكم في مركز المبرزي للبصريات والسمعيات 🌸
📍 العنوان: صنعاء - شارع الزبيري (جوار مستشفى نور اليمن للعيون)
📞 هاتف: 733367588 | 📲 واتساب: 770375650

أنا وكيلكم الذكي لخدمتكم الفورية:
🛡️ عدسات حماية متطورة ضد الليزر والشاشات (Blue-Cut)
👓 عدسات مقاومة للكسر والصدمات (للأطفال والرياضيين)
👁️ أرقى تشكيلة عدسات لاصقة تجميلية وطبية
🕶️ نظارات شمسية أصلية مستقطبة (Polarized UV400)
🦻 أحدث سماعات ReSound الدنماركية لضعف السمع (المخفية تماماً)

كيف يمكنني مساعدتكم اليوم؟`,
      timestamp: '10:45 ص'
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [showOcrModal, setShowOcrModal] = useState(false);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [depositAmount, setDepositAmount] = useState('48,000');
  const [depositClient, setDepositClient] = useState('مختار محمد الهمداني');
  const [depositBank, setDepositBank] = useState('بنك الكريمي للتمويل الأصغر');
  
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Voice recording timer simulation
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isRecording) {
      timer = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      setRecordingSeconds(0);
    }
    return () => clearInterval(timer);
  }, [isRecording]);

  // Handle switching role
  const handleRoleChange = (newRole: UserRole) => {
    setRole(newRole);
    if (newRole === 'employee') {
      const empWelcome: ChatMessage = {
        id: `emp-init-${Date.now()}`,
        sender: 'agent',
        role: 'employee',
        text: `أهلاً بك يا زميلنا في وردية عمل مركز المبرزي (فرع شارع الزبيري) 🚀
تم تفعيل وضع الموظف الميداني:
• أرسل صورة الفاتورة لطلب صرف الأصناف (عدسات ضد الليزر / كسر / لاصقة / إطارات).
• اكتب: "إيداع [المبلغ] [اسم العميل]" لتوثيق التحويلات.
• اكتب: "إخلاء عهدة: [المبلغ]" لتسليم الصندوق في نهاية الدوام.
🔒 تنبيه أمني: إجماليات الأرباح ورأس المال محجوزة حصرياً لإدارة المبرزي.`,
        timestamp: new Date().toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' })
      };
      setMessages((prev) => [...prev, empWelcome]);
    } else {
      const custWelcome: ChatMessage = {
        id: `cust-init-${Date.now()}`,
        sender: 'agent',
        role: 'customer',
        text: `أهلاً بكم في خدمة عملاء مركز المبرزي (شارع الزبيري جوار مستشفى نور اليمن للعيون)! تفضل باختيار استفسارك عن النظارات والعدسات أو سماعات ReSound.`,
        timestamp: new Date().toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' })
      };
      setMessages((prev) => [...prev, custWelcome]);
    }
  };

  const handleSendMessage = (customText?: string) => {
    const textToSend = customText || inputText;
    if (!textToSend.trim()) return;

    const currentTime = new Date().toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      role,
      text: textToSend,
      timestamp: currentTime
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    // Realistic typing delay
    setTimeout(() => {
      const { reply, meta } = generateAgentResponse(textToSend, role, messages);
      const agentMsg: ChatMessage = {
        id: `agent-${Date.now()}`,
        sender: 'agent',
        role,
        text: reply,
        timestamp: new Date().toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' }),
        meta
      };
      setMessages((prev) => [...prev, agentMsg]);
      setIsTyping(false);
    }, 800);
  };

  // Simulating Voice command transcription & execution
  const handleVoiceCommand = () => {
    if (isRecording) {
      setIsRecording(false);
      const commandText = role === 'employee' 
        ? 'أمر صوتي: إخلاء عهدة وردية المساء بمبلغ 145,000 ريال نقدية بالصندوق مع 14 فاتورة بفرع الزبيري'
        : 'استفسار صوتي: هل لديكم عدسات ضد الليزر والشاشات تناسب العمل المكتبي الطويل وكم سعرها بالزبيري؟';

      const currentTime = new Date().toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' });
      const voiceMsg: ChatMessage = {
        id: `voice-${Date.now()}`,
        sender: 'user',
        role,
        text: commandText,
        type: 'voice',
        timestamp: currentTime,
        meta: { audioDuration: `0:${recordingSeconds.toString().padStart(2, '0')}` }
      };

      setMessages((prev) => [...prev, voiceMsg]);
      setIsTyping(true);

      setTimeout(() => {
        const { reply, meta } = generateAgentResponse(commandText, role, messages);
        const agentMsg: ChatMessage = {
          id: `agent-voice-${Date.now()}`,
          sender: 'agent',
          role,
          text: reply,
          timestamp: new Date().toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' }),
          meta
        };
        setMessages((prev) => [...prev, agentMsg]);
        setIsTyping(false);
      }, 900);
    } else {
      setIsRecording(true);
      setRecordingSeconds(0);
    }
  };

  // Simulating OCR invoice submission
  const handleOcrSubmit = () => {
    setShowOcrModal(false);
    const invoiceNum = 'INV-2026-' + Math.floor(1000 + Math.random() * 9000);
    const currentTime = new Date().toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' });

    const invoiceMsg: ChatMessage = {
      id: `ocr-upload-${Date.now()}`,
      sender: 'user',
      role: 'employee',
      text: `📷 [صورة الفاتورة] - طلب صرف أصناف (عدسات ضد الليزر + إطار تيتانيوم)`,
      type: 'image',
      mediaUrl: '/src/assets/images/hero_optics_display_1790721572590.jpg',
      timestamp: currentTime,
      meta: {
        invoiceNo: invoiceNum,
        amount: '24,000 ريال',
        branch: 'الفرع الرئيسي (شارع الزبيري)'
      }
    };

    setMessages((prev) => [...prev, invoiceMsg]);
    setIsTyping(true);

    setTimeout(() => {
      const responseMsg: ChatMessage = {
        id: `ocr-response-${Date.now()}`,
        sender: 'agent',
        role: 'employee',
        text: `🔍 تم مسح الفاتورة عبر محرك OCR بنجاح:
📄 رقم الفاتورة: #${invoiceNum}
👓 الأصناف: عدسات Anti-Laser & Blue-Cut نانوية + إطار أسود تيتانيوم
💰 القيمة: 24,000 ريال يمني
📦 تم إرسال أمر التجهيز الفوري للمخازن المركزية لتجهيزها لزبون فرع الزبيري.`,
        type: 'logistics_alert',
        timestamp: new Date().toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' }),
        meta: {
          invoiceNo: invoiceNum
        }
      };
      setMessages((prev) => [...prev, responseMsg]);
      setIsTyping(false);
    }, 1000);
  };

  // Simulating Financial deposit submission
  const handleDepositSubmit = () => {
    setShowDepositModal(false);
    const currentTime = new Date().toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' });
    const depositText = `إيداع مالي: مبلغ ${depositAmount} ريال يمني باسم العميل (${depositClient}) عبر ${depositBank} - الفرع الرئيسي بشارع الزبيري`;
    
    const depositMsg: ChatMessage = {
      id: `dep-${Date.now()}`,
      sender: 'user',
      role: 'employee',
      text: depositText,
      type: 'financial_alert',
      timestamp: currentTime
    };

    setMessages((prev) => [...prev, depositMsg]);
    setIsTyping(true);

    setTimeout(() => {
      const ackMsg: ChatMessage = {
        id: `dep-ack-${Date.now()}`,
        sender: 'agent',
        role: 'employee',
        text: `💰 تم توثيق الإيداع وإشعار إدارة المبرزي:
• المبلغ: ${depositAmount} ريال
• العميل: ${depositClient}
• الحساب: ${depositBank}
• الحالة: تم القيد في صندوق الوردية وتمرير الإشعار للمحاسب العام للمطابقة البنكية.`,
        timestamp: new Date().toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' }),
        meta: { intent: 'deposit_verified' }
      };
      setMessages((prev) => [...prev, ackMsg]);
      setIsTyping(false);
    }, 700);
  };

  const resetChat = () => {
    setMessages([
      {
        id: 'reset-welcome',
        sender: 'agent',
        role,
        text: role === 'customer'
          ? `مرحباً بكم في مركز المبرزي للبصريات والسمعيات (صنعاء - شارع الزبيري جوار مستشفى نور اليمن للعيون) 🌸\n📞 هاتف: 733367588 | 📲 واتساب: 770375650\nتفضل باختيار استفسارك.`
          : 'أهلاً بك زميلنا في الفرع. جاهز لتسجيل المبيعات، إخلاء العهدة، ومسح الفواتير بالـ OCR.',
        timestamp: 'الآن'
      }
    ]);
  };

  return (
    <div className="py-6 px-4 max-w-7xl mx-auto">
      {/* Contextual Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-teal-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse"></span>
            وكيل واتساب السحابي المعتمد · مركز المبرزي (صنعاء - شارع الزبيري)
          </div>
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-white tracking-tight">
            وكيل واتساب الذكي للبصريات والسمعيات والعمليات
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            العنوان المعتمد: <strong>صنعاء - شارع الزبيري - جوار مستشفى نور اليمن للعيون</strong> · تلفون: <span className="font-mono-numbers text-teal-300">733367588</span> · واتس: <span className="font-mono-numbers text-emerald-300">770375650</span>
          </p>
        </div>

        {/* Role Segmented Selector */}
        <div className="flex items-center gap-2 bg-slate-900/90 p-1.5 rounded-xl border border-slate-800 shrink-0">
          <button
            onClick={() => handleRoleChange('customer')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 ${
              role === 'customer'
                ? 'bg-teal-500 text-slate-950 shadow-md font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <User className="w-4 h-4" />
            <span>تجربة كعميل خارجي</span>
          </button>

          <button
            onClick={() => handleRoleChange('employee')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 ${
              role === 'employee'
                ? 'bg-amber-500 text-slate-950 shadow-md font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>تجربة كموظف مبيعات (مقيد)</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Phone Simulator + Live Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Phone Frame */}
        <div className={`mx-auto ${isMobileView ? 'lg:col-span-12 max-w-md' : 'lg:col-span-7 xl:col-span-6 w-full max-w-md'}`}>
          <div className="relative rounded-[38px] p-3.5 bg-slate-900 border-4 border-slate-700/80 shadow-2xl shadow-teal-950/40">
            
            {/* Phone Notch */}
            <div className="absolute top-6 left-1/2 -translate-x-1/2 w-32 h-4 bg-slate-950 rounded-full flex items-center justify-center gap-2 z-30">
              <div className="w-10 h-1 bg-slate-800 rounded-full"></div>
              <div className="w-2.5 h-2.5 rounded-full bg-slate-900 border border-slate-800"></div>
            </div>

            {/* Inner Phone Screen */}
            <div className="rounded-[30px] overflow-hidden bg-slate-950 flex flex-col h-[660px] border border-slate-800">
              
              {/* WhatsApp Mobile Top Bar */}
              <div className="bg-emerald-900/90 text-white px-4 pt-7 pb-3 flex items-center justify-between border-b border-emerald-800/60 shadow-sm shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-teal-400 to-emerald-300 flex items-center justify-center text-slate-950 font-bold text-sm">
                      مـ
                    </div>
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-emerald-900"></span>
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-white flex items-center gap-1.5 leading-tight">
                      المبرزي للبصريات والسمعيات
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                    </h2>
                    <p className="text-[10px] text-emerald-200">
                      {isTyping ? 'يكتب الآن...' : 'صنعاء · شارع الزبيري (متصل)'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-emerald-200">
                  <button
                    onClick={resetChat}
                    className="p-1.5 hover:text-white rounded-lg transition-colors"
                    title="إعادة ضبط المحادثة"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <a
                    href="tel:+967733367588"
                    className="p-1.5 hover:text-white rounded-lg transition-colors"
                    title="اتصال: 733367588"
                  >
                    <PhoneCall className="w-4 h-4" />
                  </a>
                </div>
              </div>

              {/* Chat Messages Body */}
              <div 
                className="flex-1 p-3.5 overflow-y-auto space-y-3 bg-slate-950/95"
                style={{
                  backgroundImage: 'radial-gradient(rgba(16, 185, 129, 0.04) 1px, transparent 1px)',
                  backgroundSize: '20px 20px'
                }}
              >
                <div className="text-center my-1">
                  <span className="inline-block px-3 py-1 bg-slate-900/90 border border-slate-800 text-[10px] text-slate-400 rounded-lg">
                    🔒 صنعاء - شارع الزبيري (جوار مستشفى نور اليمن للعيون)
                  </span>
                </div>

                {messages.map((msg) => {
                  const isUser = msg.sender === 'user';
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isUser ? 'justify-start' : 'justify-end'} text-right`}
                    >
                      <div
                        className={`max-w-[88%] rounded-2xl p-3.5 text-xs sm:text-[13px] leading-relaxed relative shadow-md ${
                          isUser
                            ? 'bg-emerald-700 text-white rounded-br-xs'
                            : 'bg-slate-800/90 text-slate-100 border border-slate-700/60 rounded-bl-xs'
                        }`}
                      >
                        {/* Voice item */}
                        {msg.type === 'voice' && (
                          <div className="flex items-center gap-2 mb-2 p-2 bg-black/20 rounded-xl">
                            <Volume2 className="w-4 h-4 text-emerald-200 shrink-0" />
                            <div className="flex-1 h-1.5 bg-white/30 rounded-full overflow-hidden">
                              <div className="w-2/3 h-full bg-emerald-300"></div>
                            </div>
                            <span className="text-[10px] font-mono-numbers text-emerald-200">
                              {msg.meta?.audioDuration || '0:05'}
                            </span>
                          </div>
                        )}

                        {/* Image / OCR item */}
                        {msg.type === 'image' && msg.mediaUrl && (
                          <div className="mb-2 rounded-xl overflow-hidden border border-white/10 max-h-36">
                            <img
                              src={msg.mediaUrl}
                              alt="Invoice OCR"
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                        )}

                        {/* Text */}
                        <div className="whitespace-pre-line break-words">
                          {msg.text}
                        </div>

                        {/* Time & ticks */}
                        <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-slate-300/80 font-mono-numbers">
                          <span>{msg.timestamp}</span>
                          {isUser && <CheckCheck className="w-3.5 h-3.5 text-teal-300" />}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {isTyping && (
                  <div className="flex justify-end">
                    <div className="bg-slate-800/90 text-slate-300 px-4 py-2.5 rounded-2xl rounded-bl-xs border border-slate-700/60 flex items-center gap-1.5 shadow-sm">
                      <span className="w-2 h-2 rounded-full bg-teal-400 animate-bounce"></span>
                      <span className="w-2 h-2 rounded-full bg-teal-400 animate-bounce [animation-delay:0.2s]"></span>
                      <span className="w-2 h-2 rounded-full bg-teal-400 animate-bounce [animation-delay:0.4s]"></span>
                    </div>
                  </div>
                )}

                <div ref={chatBottomRef} />
              </div>

              {/* Quick Trigger Chips */}
              <div className="px-3 py-2 bg-slate-900/90 border-t border-slate-800 flex items-center gap-1.5 overflow-x-auto text-[11px] whitespace-nowrap">
                {role === 'customer' ? (
                  <>
                    <button
                      onClick={() => handleSendMessage('عدسات ضد الليزر وأشعة الشاشات')}
                      className="px-2.5 py-1 rounded-full bg-slate-800 text-teal-300 hover:bg-slate-700 border border-slate-700 transition-colors"
                    >
                      ⚡ ضد الليزر والشاشات
                    </button>
                    <button
                      onClick={() => handleSendMessage('عدسات مقاومة للكسر والصدمات للأطفال')}
                      className="px-2.5 py-1 rounded-full bg-slate-800 text-teal-300 hover:bg-slate-700 border border-slate-700 transition-colors"
                    >
                      🛡️ ضد الكسر
                    </button>
                    <button
                      onClick={() => handleSendMessage('العدسات اللاصقة التجميلية والطبية')}
                      className="px-2.5 py-1 rounded-full bg-slate-800 text-teal-300 hover:bg-slate-700 border border-slate-700 transition-colors"
                    >
                      👁️ عدسات لاصقة
                    </button>
                    <button
                      onClick={() => handleSendMessage('نظارات شمسية بولارايزد')}
                      className="px-2.5 py-1 rounded-full bg-slate-800 text-teal-300 hover:bg-slate-700 border border-slate-700 transition-colors"
                    >
                      🕶️ شمسية Polarized
                    </button>
                    <button
                      onClick={() => handleSendMessage('سماعات ReSound الدنماركية لضعف السمع')}
                      className="px-2.5 py-1 rounded-full bg-slate-800 text-teal-300 hover:bg-slate-700 border border-slate-700 transition-colors"
                    >
                      🦻 سماعات ReSound
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => handleSendMessage('إخلاء عهدة وردية نهاية الدوام')}
                      className="px-2.5 py-1 rounded-full bg-amber-950 text-amber-300 hover:bg-amber-900 border border-amber-800 flex items-center gap-1 transition-colors font-semibold"
                    >
                      <Receipt className="w-3 h-3" />
                      إخلاء عهدة الصندوق
                    </button>
                    <button
                      onClick={() => setShowOcrModal(true)}
                      className="px-2.5 py-1 rounded-full bg-emerald-950 text-emerald-300 hover:bg-emerald-900 border border-emerald-800 flex items-center gap-1 transition-colors"
                    >
                      <Camera className="w-3 h-3" />
                      تصوير فاتورة (OCR)
                    </button>
                    <button
                      onClick={() => setShowDepositModal(true)}
                      className="px-2.5 py-1 rounded-full bg-slate-800 text-emerald-300 hover:bg-slate-700 border border-slate-700 flex items-center gap-1 transition-colors"
                    >
                      <DollarSign className="w-3 h-3" />
                      إيداع بنكي
                    </button>
                    <button
                      onClick={() => handleSendMessage('كم اجمالي ارباح المركز اليوم؟')}
                      className="px-2.5 py-1 rounded-full bg-rose-950/60 text-rose-300 hover:bg-rose-900 border border-rose-800/80 flex items-center gap-1 transition-colors"
                      title="تجربة محاولة الموظف رؤية الأرباح (سترفض الصلاحية)"
                    >
                      <ShieldAlert className="w-3 h-3" />
                      طلب الأرباح (اختبار الحظر)
                    </button>
                  </>
                )}
              </div>

              {/* Chat Input Bar */}
              <div className="p-2.5 bg-slate-900 border-t border-slate-800/80 flex items-center gap-2">
                {role === 'employee' ? (
                  <button
                    onClick={() => setShowOcrModal(true)}
                    className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                    title="تصوير فاتورة العميل"
                  >
                    <Camera className="w-5 h-5 text-emerald-400" />
                  </button>
                ) : (
                  <a
                    href="https://wa.me/967770375650?text=حجز_فحص_نظر_وسمع_شارع_الزبيري"
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                    title="فتح واتساب الحقيقي: 770375650"
                  >
                    <MessageCircle className="w-5 h-5 text-teal-400" />
                  </a>
                )}

                <div className="flex-1 relative">
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder={
                      role === 'employee'
                        ? 'اكتب: إخلاء عهدة، إيداع، طلب صرف...'
                        : 'استفسر عن العدسات، النظارات، سماعات ReSound...'
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-teal-500 transition-colors"
                  />
                </div>

                {inputText.trim() ? (
                  <button
                    onClick={() => handleSendMessage()}
                    className="p-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold transition-all shrink-0 shadow-sm"
                  >
                    <Send className="w-4 h-4 rotate-180" />
                  </button>
                ) : (
                  <button
                    onClick={handleVoiceCommand}
                    className={`p-2 rounded-xl transition-all shrink-0 ${
                      isRecording
                        ? 'bg-rose-600 text-white animate-pulse'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                    }`}
                    title={isRecording ? 'إيقاف وإرسال التسجيل الصوتي' : 'تسجيل أمر صوتي (STT)'}
                  >
                    <Mic className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Recording indicator */}
              {isRecording && (
                <div className="bg-rose-950/90 border-t border-rose-800 px-3 py-1.5 flex items-center justify-between text-xs text-rose-200">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
                    <span>جارٍ تسجيل الأمر الصوتي... ({recordingSeconds}s)</span>
                  </div>
                  <button
                    onClick={handleVoiceCommand}
                    className="text-xs font-bold text-white bg-rose-700 px-2 py-0.5 rounded-md hover:bg-rose-600"
                  >
                    إرسال
                  </button>
                </div>
              )}

            </div>
          </div>
        </div>

        {/* Right Column: Direct Location & Contact Info + High Profit Spotlights */}
        <div className={`${isMobileView ? 'lg:col-span-12' : 'lg:col-span-5 xl:col-span-6'} space-y-6`}>
          
          {/* Location & Official Contact Card */}
          <div className="bg-slate-900/90 border border-teal-500/50 rounded-3xl p-5 shadow-lg shadow-teal-950/20 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold text-teal-400 uppercase tracking-wider block">
                  الفرع الرئيسي المعتمد بصنعاء
                </span>
                <h2 className="text-lg font-display font-bold text-white">
                  مركز المبرزي للبصريات والسمعيات
                </h2>
              </div>
              <span className="text-[10px] font-mono-numbers px-2.5 py-1 rounded-full bg-teal-950 text-teal-300 border border-teal-800 font-semibold">
                شارع الزبيري
              </span>
            </div>

            <div className="p-3.5 bg-slate-950 rounded-2xl border border-slate-800 text-xs space-y-2 font-mono-numbers">
              <div className="flex items-start justify-between gap-2 text-slate-300">
                <span className="text-slate-400 font-sans shrink-0">العنوان الدقيق:</span>
                <span className="text-white font-sans text-left font-semibold">
                  صنعاء - شارع الزبيري - جوار مستشفى نور اليمن للعيون
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-300 pt-1 border-t border-slate-800/80">
                <span className="text-slate-400 font-sans">تلفون الاتصال:</span>
                <a href="tel:+967733367588" className="text-teal-300 font-bold text-sm hover:underline">
                  733367588
                </a>
              </div>
              <div className="flex items-center justify-between text-slate-300 pt-1 border-t border-slate-800/80">
                <span className="text-slate-400 font-sans">رقم الواتساب الرسمي:</span>
                <a
                  href="https://wa.me/967770375650"
                  target="_blank"
                  rel="noreferrer"
                  className="text-emerald-400 font-bold text-sm hover:underline flex items-center gap-1"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>770375650</span>
                </a>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <a
                href="https://wa.me/967770375650?text=مرحباً_مركز_المبرزي_أريد_حجز_فحص_نظر_وسمع_شارع_الزبيري"
                target="_blank"
                rel="noreferrer"
                className="p-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-center transition-colors flex items-center justify-center gap-1.5 shadow-sm"
              >
                <MessageCircle className="w-4 h-4" />
                <span>محادثة واتساب مباشرة</span>
              </a>

              <a
                href="tel:+967733367588"
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-center transition-colors flex items-center justify-center gap-1.5 border border-slate-700"
              >
                <PhoneCall className="w-4 h-4 text-teal-400" />
                <span>اتصال هاتف فوري</span>
              </a>
            </div>
          </div>

          {/* New High-Profit Product Highlights */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5 space-y-3">
            <h3 className="font-display font-bold text-sm text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-400" />
              أحدث منتجات البصريات المتطورة والربحية العالية
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              
              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
                <span className="text-teal-400 font-bold block">⚡ عدسات ضد الليزر والشاشات</span>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  فلترة 99% لأشعة الليزر والضوء الأزرق، تمنع جفاف العين والصداع للمبرمجين والمحاسبين.
                </p>
              </div>

              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
                <span className="text-amber-400 font-bold block">🛡️ عدسات ضد الكسر والصدمات</span>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  مادة Polycarbonate غير قابلة للكسر بنسبة 100% مع ضمان استبدال معتمد للأطفال.
                </p>
              </div>

              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
                <span className="text-rose-400 font-bold block">👁️ العدسات اللاصقة مع المحلول</span>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  عدسات مسامية ملونة وطبية مع محلول إيطالي معقم لراحة تدوم 16 ساعة متواصلة.
                </p>
              </div>

              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
                <span className="text-emerald-400 font-bold block">🕶️ نظارات Polarized شمسية</span>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  حجب كامل لوهج الطرق وشمس الظهيرة في صنعاء مع حماية UV400 الأصلية.
                </p>
              </div>

            </div>
          </div>

          {/* Cash Clearance CTA for Employee */}
          {onNavigateToPermissions && (
            <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-3xl flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5">
                <Receipt className="w-5 h-5 text-teal-400" />
                <div>
                  <span className="font-bold text-white block">إدارة إخلاء العهدة المالية والصلاحيات</span>
                  <span className="text-[11px] text-slate-400">إصدار محاضر تسليم الصندوق اليومية ومطابقة الحسابات</span>
                </div>
              </div>
              <button
                onClick={onNavigateToPermissions}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-teal-300 font-bold transition-colors shrink-0"
              >
                فتح السجل
              </button>
            </div>
          )}

        </div>

      </div>

      {/* OCR Modal Simulation */}
      {showOcrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
                <Camera className="w-5 h-5 text-teal-400" />
                تصوير فاتورة العميل (محرك Tesseract OCR)
              </h3>
              <button
                onClick={() => setShowOcrModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-400 mb-4">
              الفرع: <strong>صنعاء - شارع الزبيري جوار مستشفى نور اليمن للعيون</strong>
            </p>

            <div className="rounded-2xl border border-slate-800 overflow-hidden mb-4 bg-slate-950 p-3">
              <img
                src="/src/assets/images/hero_optics_display_1790721572590.jpg"
                alt="فاتورة العميل"
                className="w-full h-32 object-cover rounded-xl mb-3"
                referrerPolicy="no-referrer"
              />
              <div className="text-xs space-y-1 font-mono-numbers">
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-500 font-sans">رقم الفاتورة:</span>
                  <span className="text-teal-300 font-bold">#INV-2026-9021</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-500 font-sans">الأصناف:</span>
                  <span className="text-white">عدسات ضد الليزر Blue-Cut + إطار تيتانيوم</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-500 font-sans">المبلغ الإجمالي:</span>
                  <span className="text-emerald-400 font-bold">24,000 ريال يمني</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={handleOcrSubmit}
                className="flex-1 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition-colors shadow-sm"
              >
                إرسال وقراءة الفاتورة للمخزن
              </button>
              <button
                onClick={() => setShowOcrModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Financial Deposit Modal */}
      {showDepositModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-emerald-400" />
                توثيق إيداع بنكي للمركز (شارع الزبيري)
              </h3>
              <button
                onClick={() => setShowDepositModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">اسم العميل:</label>
                <input
                  type="text"
                  value={depositClient}
                  onChange={(e) => setDepositClient(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">المبلغ المودع (ريال يمني):</label>
                <input
                  type="text"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono-numbers focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">البنك / المحفظة المودع بها:</label>
                <select
                  value={depositBank}
                  onChange={(e) => setDepositBank(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                >
                  <option value="بنك الكريمي للتمويل الأصغر">بنك الكريمي (حساب المركز الرسمي)</option>
                  <option value="بنك التضامن الإسلامي">بنك التضامن (حساب الإدارة)</option>
                  <option value="محفظة ون كاش OneCash">محفظة ون كاش</option>
                  <option value="شبكة النجم للحوالات">شبكة النجم للحوالات</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <button
                onClick={handleDepositSubmit}
                className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-colors shadow-sm"
              >
                تسجيل الإيداع وإبلاغ المحاسب العام
              </button>
              <button
                onClick={() => setShowDepositModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
