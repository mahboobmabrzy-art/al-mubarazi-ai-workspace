import React, { useState, useRef, useMemo } from 'react';
import {
  StaffChatMessage,
  StaffChatChannel,
  StaffChatCategory,
  StaffChatReply,
  BranchItem,
  AuthUserSession,
  InvoiceRecord,
  ExpenseItem,
  CashTillItem,
  BankAccountItem,
  ProductItem,
  ExternalLabOrder,
  MaintenanceTicket,
  OpticalCatalogSettings,
  CenterInfo
} from '../../types';
import brandLogoUrl from '../../assets/brandLogo';

interface StaffChatBotModalProps {
  isOpen: boolean;
  onClose: () => void;
  center: CenterInfo;
  messages: StaffChatMessage[];
  onAddMessage: (msg: StaffChatMessage) => void;
  onAddReply: (messageId: string, reply: StaffChatReply) => void;
  authSession: AuthUserSession;
  branches: BranchItem[];
  selectedBranchId: string;
  invoices: InvoiceRecord[];
  expenses: ExpenseItem[];
  cashTills: CashTillItem[];
  bankAccounts: BankAccountItem[];
  products: ProductItem[];
  opticalCatalog: OpticalCatalogSettings;
  labOrders: ExternalLabOrder[];
  tickets: MaintenanceTicket[];
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const CHANNEL_TABS: { id: StaffChatChannel | 'all'; label: string }[] = [
  { id: 'all', label: '🌐 الكل' },
  { id: 'branch', label: '💬 الفروع' },
  { id: 'instructions', label: '📢 التعليمات' },
  { id: 'frames_inquiry', label: '👓📷 الإطارات' },
  { id: 'bot', label: '🤖 البوت الذكي' }
];

const QUICK_BOT_PROMPTS = [
  '📊 ملخص مبيعات اليوم للفرع',
  '🏦 أرصدة الصناديق والحسابات',
  '💸 إجمالي المصروفات',
  '👓 أصناف وإطارات المخزون',
  '🔬 طلبيات المعامل والصيانة'
];

// Compress & resize photo on client side to prevent localStorage overflow
function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة الصورة'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('تنسيق الصورة غير مدعوم'));
      img.onload = () => {
        const MAX_DIM = 720;
        let { width, height } = img;
        if (width > MAX_DIM || height > MAX_DIM) {
          if (width >= height) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export const StaffChatBotModal: React.FC<StaffChatBotModalProps> = ({
  isOpen,
  onClose,
  center,
  messages,
  onAddMessage,
  onAddReply,
  authSession,
  branches,
  selectedBranchId,
  invoices,
  expenses,
  cashTills,
  bankAccounts,
  products,
  opticalCatalog,
  labOrders,
  tickets,
  onShowToast
}) => {
  const [activeChannel, setActiveChannel] = useState<StaffChatChannel | 'all'>('all');
  const [composerCategory, setComposerCategory] = useState<StaffChatCategory>('opinion');
  const [messageText, setMessageText] = useState('');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [activeReplyBoxId, setActiveReplyBoxId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeBranch = useMemo(
    () => branches.find((b) => b.id === selectedBranchId),
    [branches, selectedBranchId]
  );

  const filteredMessages = useMemo(() => {
    if (activeChannel === 'all') return messages;
    return messages.filter((m) => m.channel === activeChannel);
  }, [messages, activeChannel]);

  if (!isOpen) return null;

  const senderBranchName =
    activeBranch?.name ||
    (authSession.branchId !== 'all' ? authSession.branchName : branches[0]?.name || center.shortName);

  const generateBotResponse = (query: string): string => {
    const q = query.trim();
    const today = new Date().toISOString().slice(0, 10);
    const branchScope =
      selectedBranchId !== 'all'
        ? invoices.filter((i) => i.branchId === selectedBranchId)
        : invoices;
    const branchExpenses =
      selectedBranchId !== 'all'
        ? expenses.filter((e) => e.branchId === selectedBranchId)
        : expenses;
    const scopeLabel = activeBranch ? activeBranch.name : 'كافة الفروع';

    if (q.includes('مبيعات') || q.includes('فواتير') || q.includes('اليوم') || q.includes('إيراد')) {
      const todayInvs = branchScope.filter((i) => i.createdAt?.startsWith(today));
      const todayTotal = todayInvs.reduce((s, i) => s + (i.totalYER || 0), 0);
      const todayPaid = todayInvs.reduce((s, i) => s + (i.paidYER || 0), 0);
      const allPaid = branchScope.reduce((s, i) => s + (i.paidYER || 0), 0);
      const allRem = branchScope.reduce((s, i) => s + (i.remainingYER || 0), 0);
      return `📊 ملخص مبيعات (${scopeLabel}):\n• فواتير اليوم (${today}): ${todayInvs.length} فواتير بقيمة ${todayTotal.toLocaleString()} ر.ي (المحصّل اليوم: ${todayPaid.toLocaleString()} ر.ي).\n• التراكمي: ${branchScope.length} فواتير | إجمالي المحصل: ${allPaid.toLocaleString()} ر.ي | الذمم المتبقية: ${allRem.toLocaleString()} ر.ي.`;
    }

    if (q.includes('صندوق') || q.includes('بنك') || q.includes('رصيد') || q.includes('أرصدة') || q.includes('سيولة')) {
      const tills = cashTills.filter((t) => selectedBranchId === 'all' || t.branchId === selectedBranchId);
      const totalCash = tills.reduce((s, t) => s + (t.currentBalanceYER || 0), 0);
      const totalBanks = bankAccounts.reduce((s, b) => s + (b.currentBalanceYER || 0), 0);
      const tillLines = tills.map((t) => `- ${t.name}: ${t.currentBalanceYER.toLocaleString()} ر.ي`).join('\n');
      const bankLine =
        authSession.role === 'admin'
          ? `\n• إجمالي الحسابات المصرفية: ${totalBanks.toLocaleString()} ر.ي`
          : '';
      return `🏦 الأرصدة الحالية (${scopeLabel}):\n• إجمالي الصناديق النقدية: ${totalCash.toLocaleString()} ر.ي\n${tillLines}${bankLine}`;
    }

    if (q.includes('مصروف') || q.includes('صرف') || q.includes('نثريات')) {
      const todayExps = branchExpenses.filter((e) => e.date === today);
      const todayExpSum = todayExps.reduce((s, e) => s + (e.amountYER || 0), 0);
      const totalExpSum = branchExpenses.reduce((s, e) => s + (e.amountYER || 0), 0);
      return `💸 تقرير المصروفات (${scopeLabel}):\n• مصروفات اليوم: ${todayExps.length} بنود بمبلغ ${todayExpSum.toLocaleString()} ر.ي.\n• إجمالي المصروفات المسجلة: ${totalExpSum.toLocaleString()} ر.ي (${branchExpenses.length} حركة).`;
    }

    if (q.includes('إطار') || q.includes('شنبر') || q.includes('مخزون') || q.includes('صنف') || q.includes('عدس')) {
      const frames = products.filter((p) => p.category === 'optics' || p.name.includes('إطار') || p.name.includes('شمس') || p.name.includes('عدس'));
      const lowStock = products.filter((p) => p.stockQty <= 3);
      return `👓 دليل المخزون والكتالوج:\n• الأصناف المسجلة: ${products.length} صنفاً (${frames.length} نظارات/إطارات/عدسات).\n• أصناف أوشكت على النفاد (≤ 3 قطع): ${lowStock.length > 0 ? lowStock.map((p) => `${p.name} (${p.stockQty})`).join('، ') : 'المخزون متوفر بحالة ممتازة'}.\n• كتالوج الإعدادات: ${opticalCatalog.items.length} أصناف و ${opticalCatalog.types.length} أنواع و ${opticalCatalog.colors.length} ألوان.`;
    }

    if (q.includes('معمل') || q.includes('ورشة') || q.includes('صيانة') || q.includes('تأخر')) {
      const overdueLabs = labOrders.filter((o) => o.status !== 'تم التسليم للعميل' && o.expectedDeliveryDate < today);
      const activeTix = tickets.filter((t) => t.status !== 'تم التسليم للعميل');
      return `🔬 متابعة المعامل والورشة:\n• طلبيات المعامل المتأخرة: ${overdueLabs.length} من أصل ${labOrders.length}.\n• تذاكر الصيانة النشطة بالورشة: ${activeTix.length} تذاكر.`;
    }

    if (q.includes('إغلاق') || q.includes('دوام') || q.includes('ترحيل')) {
      return `🌙 دليل إغلاق وترحيل الدوام:\n1. راجع فواتير اليوم وسندات القبض.\n2. تأكد من مطابقة الصندوق النقدي الفعلي مع الدفتري.\n3. اضغط زر (🌙 إغلاق وترحيل الدوام) من الشريط العلوي لاعتماد التقرير اليومي ومزامنته.`;
    }

    return `🤖 أهلاً بك يا ${authSession.name.split(' ')[0]} في ${center.shortName || center.name}!\nيمكنني تزويدك فوراً بملخص: المبيعات اليومية، أرصدة الصناديق والمصارف، المصروفات، مخزون الإطارات، أو طلبيات المعامل المتأخرة. جرّب أحد الأزرار السريعة بالأسفل 👇`;
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressing(true);
    try {
      const compressed = await compressImageFile(file);
      setAttachedImage(compressed);
      setComposerCategory('frame_inquiry');
      onShowToast?.('تم تجهيز صورة الإطار للإرسال السريع 📷', 'info');
    } catch {
      onShowToast?.('تعذر تحميل الصورة، يرجى المحاولة بصورة أخرى', 'error');
    } finally {
      setIsCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const resolveChannelFromCategory = (cat: StaffChatCategory): StaffChatChannel => {
    switch (cat) {
      case 'instruction':
        return 'instructions';
      case 'frame_inquiry':
        return 'frames_inquiry';
      case 'bot_reply':
        return 'bot';
      default:
        return 'branch';
    }
  };

  const handleSend = (e?: React.FormEvent, overrideText?: string, forceBot?: boolean) => {
    if (e) e.preventDefault();
    const cleanText = (overrideText ?? messageText).trim();
    if (!cleanText && !attachedImage) return;

    const category: StaffChatCategory = forceBot ? 'bot_reply' : composerCategory;
    const channel: StaffChatChannel = resolveChannelFromCategory(category);
    const nowTime = new Date().toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' });
    const senderBranchId =
      activeBranch?.id ||
      (authSession.branchId !== 'all' ? authSession.branchId : branches[0]?.id || 'all');

    const newMsg: StaffChatMessage = {
      id: `chat-${Date.now()}`,
      channel,
      category,
      senderName: authSession.name || 'موظف المركز',
      senderRole: authSession.role,
      branchId: senderBranchId,
      branchName: senderBranchName,
      text: cleanText || 'استفسار عن توفر هذا الإطار / الشنبر بالصورة المرفقة',
      imageDataUrl: attachedImage || undefined,
      isBot: false,
      createdAt: `اليوم ${nowTime}`,
      replies: []
    };

    onAddMessage(newMsg);

    if (category === 'bot_reply' || forceBot) {
      const replyText = generateBotResponse(cleanText);
      const botReply: StaffChatReply = {
        id: `rep-bot-${Date.now() + 1}`,
        senderName: `🤖 بوت ${center.shortName || center.name || 'المبرزي'} التفاعلي`,
        statusBadge: '🤖 رد تلقائي',
        text: replyText,
        createdAt: nowTime
      };
      setTimeout(() => {
        onAddReply(newMsg.id, botReply);
      }, 60);
    }

    if (!overrideText) {
      setMessageText('');
      setAttachedImage(null);
    }
  };

  const handleQuickReply = (msgId: string, text: string) => {
    const nowTime = new Date().toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' });
    onAddReply(msgId, {
      id: `rep-${Date.now()}`,
      senderName: authSession.name || 'موظف الفرع',
      statusBadge: senderBranchName,
      text,
      createdAt: nowTime
    });
    setReplyDrafts((prev) => ({ ...prev, [msgId]: '' }));
    setActiveReplyBoxId(null);
  };

  const categoryBadge = (cat: StaffChatCategory) => {
    switch (cat) {
      case 'instruction':
        return { label: '📢 تعليمة إدارية', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' };
      case 'frame_inquiry':
        return { label: '👓 استفسار إطار', cls: 'bg-teal-500/15 text-teal-300 border-teal-500/30' };
      case 'bot_reply':
        return { label: '🤖 استفسار البوت', cls: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30' };
      default:
        return { label: '💬 رأي وتنسيق', cls: 'bg-sky-500/15 text-sky-300 border-sky-500/30' };
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-2 sm:p-4"
      style={{ touchAction: 'auto' }}
      dir="rtl"
    >
      <div className="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Sticky Top Header with Back & Close */}
        <div className="shrink-0 sticky top-0 z-30 bg-slate-900/98 backdrop-blur-md border-b border-slate-800 px-3 sm:px-5 py-2.5 sm:py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold border border-slate-700 cursor-pointer active:scale-95 shrink-0"
            >
              ← رجوع
            </button>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl overflow-hidden border border-sky-500/40 shrink-0 bg-slate-950">
              <img
                src={brandLogoUrl}
                alt={center.name}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-xs sm:text-base font-black text-white truncate">
                💬 دردشة الموظفين وبوت {center.shortName || center.name || 'المبرزي'}
              </h3>
              <p className="text-[10px] text-slate-400 truncate">
                تبادل الآراء، تعليمات الإدارة، وتصوير الإطارات بين الفروع
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 flex items-center justify-center font-black text-sm cursor-pointer active:scale-95 shrink-0"
            title="إغلاق"
          >
            ×
          </button>
        </div>

        {/* Channel Filter Tabs */}
        <div className="shrink-0 px-3 sm:px-5 py-2 bg-slate-950/70 border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          {CHANNEL_TABS.map((tab) => {
            const count =
              tab.id === 'all'
                ? messages.length
                : messages.filter((m) => m.channel === tab.id).length;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveChannel(tab.id);
                  if (tab.id === 'bot') setComposerCategory('bot_reply');
                  else if (tab.id === 'frames_inquiry') setComposerCategory('frame_inquiry');
                  else if (tab.id === 'instructions') setComposerCategory('instruction');
                  else if (tab.id === 'branch') setComposerCategory('opinion');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer shrink-0 flex items-center gap-1.5 ${
                  activeChannel === tab.id
                    ? 'bg-gradient-to-r from-sky-600 to-teal-500 text-white shadow'
                    : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                <span className="text-[10px] font-mono bg-black/25 px-1.5 rounded-full">{count}</span>
              </button>
            );
          })}
        </div>

        {/* Quick Bot Prompts Bar */}
        <div className="shrink-0 px-3 sm:px-5 py-2 bg-indigo-950/25 border-b border-indigo-500/20 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          <span className="text-[11px] font-bold text-indigo-300 shrink-0">🤖 أوامر البوت السريعة:</span>
          {QUICK_BOT_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => handleSend(undefined, prompt, true)}
              className="px-2.5 py-1 rounded-xl bg-slate-900 hover:bg-indigo-600/30 border border-indigo-500/30 text-[11px] text-indigo-200 font-bold whitespace-nowrap cursor-pointer active:scale-95 shrink-0"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Scrollable Messages Feed */}
        <div
          className="flex-1 overflow-auto p-3 sm:p-5 space-y-3 bg-slate-950/50"
          style={{ touchAction: 'auto', WebkitOverflowScrolling: 'touch', paddingBottom: '24px' }}
        >
          {filteredMessages.length === 0 ? (
            <div className="py-10 text-center text-slate-400 text-xs">
              لا توجد رسائل في هذا القسم بعد. ابدأ بكتابة رسالة أو التقاط صورة إطار!
            </div>
          ) : (
            filteredMessages.map((msg) => {
              const badge = categoryBadge(msg.category);
              return (
                <div
                  key={msg.id}
                  className={`p-3.5 rounded-2xl border space-y-2.5 ${
                    msg.category === 'instruction'
                      ? 'bg-amber-950/15 border-amber-500/35'
                      : msg.category === 'frame_inquiry'
                      ? 'bg-teal-950/15 border-teal-500/35'
                      : msg.category === 'bot_reply'
                      ? 'bg-indigo-950/15 border-indigo-500/35'
                      : 'bg-slate-900/90 border-slate-800'
                  }`}
                >
                  {/* Sender Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-black text-white text-xs sm:text-sm truncate">
                        {msg.senderName}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-lg bg-slate-800 text-sky-300 font-semibold">
                        🏢 {msg.branchName}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${badge.cls}`}>
                        {badge.label}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">{msg.createdAt}</span>
                    </div>
                  </div>

                  {/* Message Body */}
                  <p className="text-xs sm:text-sm text-slate-200 whitespace-pre-line leading-relaxed">
                    {msg.text}
                  </p>

                  {/* Optional Attached Frame Image */}
                  {msg.imageDataUrl && (
                    <div className="rounded-2xl overflow-hidden border border-slate-700 bg-slate-950 max-w-xs">
                      <img
                        src={msg.imageDataUrl}
                        alt="صورة إطار للاستفسار"
                        className="w-full max-h-56 object-contain bg-slate-950"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  )}

                  {/* Quick Availability Action Buttons for Frame Inquiries */}
                  {msg.category === 'frame_inquiry' && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {['متوفر بالفرع ✅', 'غير متوفر حالياً ❌', 'تم التحويل للفرع 🚚'].map((quick) => (
                        <button
                          key={quick}
                          type="button"
                          onClick={() => handleQuickReply(msg.id, quick)}
                          className="px-2.5 py-1 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-200 cursor-pointer active:scale-95"
                        >
                          {quick}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Replies Thread */}
                  {msg.replies && msg.replies.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-slate-800/80 pr-3 border-r-2 border-r-sky-500/40">
                      {msg.replies.map((rep) => {
                        const isBotReply = rep.senderName.includes('🤖') || rep.statusBadge?.includes('🤖');
                        return (
                        <div
                          key={rep.id}
                          className={`p-2.5 rounded-xl text-xs space-y-1 ${
                            isBotReply
                              ? 'bg-indigo-950/60 border border-indigo-500/35 text-indigo-100'
                              : 'bg-slate-950/80 border border-slate-800 text-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[10px]">
                            <span className={`font-bold ${isBotReply ? 'text-indigo-300' : 'text-sky-300'}`}>
                              {rep.senderName}{rep.statusBadge ? ` · ${rep.statusBadge}` : ''}
                            </span>
                            <span className="font-mono text-slate-500">{rep.createdAt}</span>
                          </div>
                          <p className="whitespace-pre-line leading-relaxed">{rep.text}</p>
                        </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Reply Toggle / Input */}
                  <div className="pt-1 flex flex-col gap-2">
                    {activeReplyBoxId === msg.id ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={replyDrafts[msg.id] || ''}
                          onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [msg.id]: e.target.value }))}
                          placeholder="اكتب ردك السريع..."
                          className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const txt = (replyDrafts[msg.id] || '').trim();
                            if (txt) handleQuickReply(msg.id, txt);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs cursor-pointer"
                        >
                          إرسال
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveReplyBoxId(null)}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-800 text-slate-300 text-xs cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveReplyBoxId(msg.id)}
                        className="self-start text-[11px] text-sky-400 hover:text-sky-300 font-bold cursor-pointer"
                      >
                        ↩️ رد على الرسالة
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Bottom Composer */}
        <form
          onSubmit={(e) => handleSend(e)}
          className="shrink-0 bg-slate-900 border-t border-slate-800 p-3 sm:p-4 space-y-2.5"
        >
          {attachedImage && (
            <div className="flex items-center gap-3 p-2 rounded-2xl bg-slate-950 border border-teal-500/40">
              <img
                src={attachedImage}
                alt="معاينة الإطار"
                className="w-14 h-14 object-cover rounded-xl border border-slate-700"
                referrerPolicy="no-referrer"
              />
              <div className="flex-1 text-xs">
                <p className="font-bold text-teal-300">📷 صورة إطار جاهزة للإرسال</p>
                <p className="text-[10px] text-slate-400">سيتم إرسالها لقناة استفسار الإطارات بين الفروع</p>
              </div>
              <button
                type="button"
                onClick={() => setAttachedImage(null)}
                className="px-2.5 py-1 rounded-xl bg-rose-500/20 text-rose-300 text-xs font-bold cursor-pointer"
              >
                حذف
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
            <select
              value={composerCategory}
              onChange={(e) => setComposerCategory(e.target.value as StaffChatCategory)}
              className="w-full sm:w-auto min-w-0 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-white font-bold focus:outline-none focus:border-sky-500"
            >
              <option value="opinion">💬 رأي / تنسيق بين الفروع</option>
              <option value="instruction">📢 تعليمة إدارية وتوجيه</option>
              <option value="frame_inquiry">👓 استفسار توفر إطار بالصورة</option>
              <option value="bot_reply">🤖 سؤال مباشر لبوت {center.shortName || 'المركز'}</option>
            </select>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleImagePick}
              className="hidden"
            />
            <button
              type="button"
              disabled={isCompressing}
              onClick={() => fileInputRef.current?.click()}
              className="w-full sm:w-auto px-3 py-2 rounded-xl bg-teal-600/20 hover:bg-teal-600/30 border border-teal-500/40 text-teal-300 text-xs font-bold cursor-pointer active:scale-95 text-center"
              title="تصوير إطار أو اختيار صورة من المعرض"
            >
              {isCompressing ? '⏳ جاري المعالجة...' : '📷 إرفاق صورة إطار'}
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 max-w-full">
            <input
              type="text"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder={
                composerCategory === 'bot_reply'
                  ? `اسأل بوت ${center.shortName || 'المركز'}: كم مبيعات اليوم؟...`
                  : composerCategory === 'frame_inquiry'
                  ? 'رقم الموديل أو الاستفسار بالفروع...'
                  : 'اكتب رسالتك أو تعليمات العمل هنا...'
              }
              className="flex-1 min-w-0 bg-slate-950 border border-slate-800 rounded-2xl px-3 py-2.5 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
            />
            <button
              type="submit"
              className="px-3 sm:px-4 py-2.5 rounded-2xl bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-500 hover:to-teal-400 text-white font-black text-xs sm:text-sm shadow-lg cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
            >
              إرسال 📤
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
