import React, { useState, useMemo } from 'react';
import { NumericInput } from '../ui/NumericInput';
import {
  ExternalLabOrder,
  LabOrderStatus,
  PatientExamRecord,
  CustomerItem,
  CenterInfo,
  BranchItem,
  UserRole,
  SupplierItem
} from '../../types';

interface ExternalLabOrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: ExternalLabOrder[];
  onSaveOrder: (order: ExternalLabOrder) => void;
  onUpdateStatus: (orderId: string, newStatus: LabOrderStatus) => void;
  exams: PatientExamRecord[];
  customers: CustomerItem[];
  centerInfo: CenterInfo;
  activeBranchName: string;
  branches?: BranchItem[];
  activeBranchId?: string;
  currentUserRole?: UserRole;
  suppliers?: SupplierItem[];
}

const LAB_OPTIONS = [
  'معمل رخيصة الرقمي للعدسات - صنعاء',
  'معمل صنعاء الرقمي للعدسات الطبية',
  'معمل الدولية للبصريات والعدسات التخصصية',
  'معمل الرازي للعدسات الرقمية',
  'معمل الأوتو-سيرفيس لقص وتصليب العدسات'
];

const LENS_PRESETS = [
  'عدسات ألمانية بروجرسيف Progressive متدرجة مضغوطة 1.67 Blue-Cut',
  'عدسات فوتوكروميك أوتوماتيك رمادي + بلوكات عالية الصفاء',
  'عدسات طبية مضغوطة عالية الرقة 1.74 فائقة الوضوح',
  'عدسات Blue-Cut ألمانية مانعة للأشعة الزرقاء والوهج',
  'عدسات بولي كربونات ضد الكسر رياضية للأطفال',
  'عدسات ثنائية البؤرة Bifocal فلات توب مع بلوكت',
  'عدسات ملونة طبية مخصصة حسب الطلب'
];

export const ExternalLabOrdersModal: React.FC<ExternalLabOrdersModalProps> = ({
  isOpen,
  onClose,
  orders,
  onSaveOrder,
  onUpdateStatus,
  exams,
  customers,
  centerInfo,
  activeBranchName,
  branches = [],
  activeBranchId = 'all',
  currentUserRole = 'admin',
  suppliers = []
}) => {
  const [activeTab, setActiveTab] = useState<'list' | 'new'>('list');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrderForPrint, setSelectedOrderForPrint] = useState<ExternalLabOrder | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [draftLabStatusMap, setDraftLabStatusMap] = useState<Record<string, LabOrderStatus>>({});
  const [statusSavedToast, setStatusSavedToast] = useState<string | null>(null);
  const [pendingCloseConfirm, setPendingCloseConfirm] = useState(false);
  const [pendingTabSwitch, setPendingTabSwitch] = useState<'list' | 'new' | null>(null);

  const labSuppliers = useMemo(() => {
    const fromSettings = suppliers
      .filter((s) => s.category === 'عدسات طبية ورقمية')
      .map((s) => s.company || s.name);
    return Array.from(new Set([...fromSettings, ...LAB_OPTIONS].filter(Boolean)));
  }, [suppliers]);

  const activeBranchObj = useMemo(
    () => (activeBranchId && activeBranchId !== 'all' ? branches.find((b) => b.id === activeBranchId) : undefined),
    [branches, activeBranchId]
  );

  const resolvedBranchName = activeBranchObj?.name || activeBranchName || centerInfo.shortName;

  const branchScopedOrders = useMemo(() => {
    if (currentUserRole === 'admin' && (!activeBranchId || activeBranchId === 'all')) {
      return orders;
    }
    if (!activeBranchId || activeBranchId === 'all') {
      return currentUserRole === 'admin' ? orders : [];
    }
    return orders.filter(
      (o) => o.branchId === activeBranchId || (resolvedBranchName ? o.branchName === resolvedBranchName : false)
    );
  }, [orders, currentUserRole, activeBranchId, resolvedBranchName]);

  const branchScopedExams = useMemo(() => {
    if (currentUserRole === 'admin' && (!activeBranchId || activeBranchId === 'all')) {
      return exams;
    }
    const branchCustomerPhones = new Set(
      customers
        .filter((c) => !activeBranchId || activeBranchId === 'all' || c.branchId === activeBranchId)
        .map((c) => c.phone)
    );
    return exams.filter((ex) => branchCustomerPhones.size === 0 || branchCustomerPhones.has(ex.phone));
  }, [exams, customers, currentUserRole, activeBranchId]);

  // New Order Form State
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [labName, setLabName] = useState(labSuppliers[0] || LAB_OPTIONS[0]);
  const [lensType, setLensType] = useState(LENS_PRESETS[0]);
  const [customLensType, setCustomLensType] = useState('');
  const [frameDetails, setFrameDetails] = useState('إطار المريض الشخصي');
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().split('T')[0];
  });
  const [costYER, setCostYER] = useState<number>(18000);
  const [priceYER, setPriceYER] = useState<number>(35000);
  const [paidYER, setPaidYER] = useState<number>(20000);
  const [isUrgent, setIsUrgent] = useState(false);
  const [notes, setNotes] = useState('');

  // Refraction measurements
  const [odSph, setOdSph] = useState('0.00');
  const [odCyl, setOdCyl] = useState('0.00');
  const [odAxis, setOdAxis] = useState('0°');
  const [osSph, setOsSph] = useState('0.00');
  const [osCyl, setOsCyl] = useState('0.00');
  const [osAxis, setOsAxis] = useState('0°');
  const [pd, setPd] = useState('63mm');
  const [addition, setAddition] = useState('+2.00');

  // Dates comparison
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Compute status helpers
  const getOrderDeliveryStatus = (order: ExternalLabOrder) => {
    if (order.status === 'تم التسليم للعميل') {
      return { status: 'delivered', label: 'تم التسليم للعميل', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
    }
    if (order.expectedDeliveryDate < todayStr) {
      return { status: 'overdue', label: '⚠️ متأخرة عن موعد التسليم!', color: 'bg-rose-100 text-rose-800 border-rose-300' };
    }
    if (order.expectedDeliveryDate === todayStr) {
      return { status: 'due_today', label: '⏰ موعد التسليم اليوم!', color: 'bg-amber-100 text-amber-800 border-amber-400' };
    }
    return { status: 'on_track', label: 'متبقي ' + getDaysRemaining(order.expectedDeliveryDate) + ' أيام', color: 'bg-blue-100 text-blue-800 border-blue-200' };
  };

  function getDaysRemaining(targetDateStr: string): number {
    const target = new Date(targetDateStr).getTime();
    const today = new Date(todayStr).getTime();
    const diff = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  }

  // Count overdue & pending
  const overdueCount = useMemo(() => {
    return branchScopedOrders.filter(o => o.status !== 'تم التسليم للعميل' && o.expectedDeliveryDate < todayStr).length;
  }, [branchScopedOrders, todayStr]);

  const dueSoonCount = useMemo(() => {
    return branchScopedOrders.filter(o => o.status !== 'تم التسليم للعميل' && (o.expectedDeliveryDate === todayStr || getDaysRemaining(o.expectedDeliveryDate) === 1)).length;
  }, [branchScopedOrders, todayStr]);

  // Filtered orders
  const filteredOrders = useMemo(() => {
    return branchScopedOrders.filter(o => {
      const matchSearch =
        o.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        o.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        o.patientPhone.includes(searchQuery) ||
        o.labName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        o.lensType.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchSearch) return false;

      if (statusFilter === 'all') return true;
      if (statusFilter === 'overdue') return o.status !== 'تم التسليم للعميل' && o.expectedDeliveryDate < todayStr;
      if (statusFilter === 'due_soon') return o.status !== 'تم التسليم للعميل' && (o.expectedDeliveryDate === todayStr || getDaysRemaining(o.expectedDeliveryDate) === 1);
      return o.status === statusFilter;
    });
  }, [branchScopedOrders, searchQuery, statusFilter, todayStr]);

  // Fill refraction from an existing exam
  const handleSelectExam = (examId: string) => {
    const exam = exams.find(e => e.id === examId);
    if (!exam) return;
    setPatientName(exam.patientName);
    setPatientPhone(exam.phone || '');
    if (exam.optics) {
      setOdSph(exam.optics.rightEyeSphere || '0.00');
      setOdCyl(exam.optics.rightEyeCylinder || '0.00');
      setOdAxis(exam.optics.rightEyeAxis || '0°');
      setOsSph(exam.optics.leftEyeSphere || '0.00');
      setOsCyl(exam.optics.leftEyeCylinder || '0.00');
      setOsAxis(exam.optics.leftEyeAxis || '0°');
      setPd(exam.optics.pd ? `${exam.optics.pd}mm` : '63mm');
    }
  };

  // Submit new order
  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim()) {
      setFormError('⚠️ يرجى كتابة اسم المريض قبل حفظ طلبية المعمل');
      return;
    }
    setFormError(null);
    const orderNum = `LAB-${new Date().getFullYear()}-${String(orders.length + 101).padStart(3, '0')}`;
    const remaining = Math.max(0, priceYER - paidYER);

    const newOrder: ExternalLabOrder = {
      id: `lab-ord-${Date.now()}`,
      orderNumber: orderNum,
      patientName: patientName.trim(),
      patientPhone: patientPhone.trim(),
      orderDate: todayStr,
      expectedDeliveryDate,
      labName,
      lensType: customLensType.trim() ? customLensType.trim() : lensType,
      refractionDetails: {
        rightEyeSphere: odSph,
        rightEyeCylinder: odCyl,
        rightEyeAxis: odAxis,
        leftEyeSphere: osSph,
        leftEyeCylinder: osCyl,
        leftEyeAxis: osAxis,
        pd,
        addition
      },
      frameDetails,
      costYER: Number(costYER) || 0,
      priceYER: Number(priceYER) || 0,
      paidYER: Number(paidYER) || 0,
      remainingYER: remaining,
      status: 'مرسلة للمعمل الخارجي',
      isUrgent,
      branchId: activeBranchId && activeBranchId !== 'all' ? activeBranchId : (branches[0]?.id || 'br-mabarzi-main'),
      branchName: resolvedBranchName,
      notes: notes.trim(),
      createdAt: new Date().toLocaleString('ar-YE')
    };

    onSaveOrder(newOrder);
    resetForm();
    setStatusSavedToast(`✅ تم حفظ وإصدار أمر المعمل (${orderNum}) بنجاح — يمكنك متابعة الإدخال أو الضغط على ← رجوع / ×`);
  };

  const resetForm = () => {
    setPatientName('');
    setPatientPhone('');
    setCustomLensType('');
    setFrameDetails('إطار المريض الشخصي');
    setCostYER(18000);
    setPriceYER(35000);
    setPaidYER(20000);
    setIsUrgent(false);
    setNotes('');
  };

  // WhatsApp notification generators
  const sendWhatsAppNotification = (order: ExternalLabOrder, stage: 1 | 2 | 3) => {
    const cleanPhone = order.patientPhone.replace(/\D/g, '');
    const intlPhone = cleanPhone.startsWith('967') ? cleanPhone : `967${cleanPhone.replace(/^0+/, '')}`;

    let message = '';
    if (stage === 1) {
      // Sent to lab notification
      message = `أهلاً بك أخي/أختي *${order.patientName}* 👓
يسرنا إشعاركم في *${centerInfo.name}* بأنه تم إرسال طلبية تصنيع عدساتكم الطبية التخصصية (أمر تشغيل: *${order.orderNumber}*) إلى المعمل الرقمي المعتمد.
📅 *موعد التسليم المتوقع:* ${order.expectedDeliveryDate}
نوع العدسات: ${order.lensType}
نحن نتابع طلبيتكم بكل دقة لضمان أقصى درجات الراحة البصرية وتجنب أي تأخير.
للاستفسار: 📞 ${centerInfo.phone}`;
    } else if (stage === 2) {
      // Received from lab & quality passed
      message = `مرحباً بك *${order.patientName}* ✨
يسعدنا إبلاغكم بأن عدساتكم الطبية (أمر رقم: *${order.orderNumber}*) قد وصلت من المعمل الخارجي واجتازت فحص الجودة والمطابقة بنجاح.
جاري الآن تركيبها وتثبيتها بدقة على الإطار في ورشتنا الفنية. سنوافيكم بإشعار الجاهزية فور اكتمال التلميع والضبط.
*${centerInfo.name}*`;
    } else {
      // Ready for pickup!
      message = `بشرى سارة *${order.patientName}* 🌟
نظارتكم الطبية جاهزة للاستلام الآن لدى *${centerInfo.name}*!
رقم الطلبية: *${order.orderNumber}*
المتبقي عند الاستلام: *${order.remainingYER.toLocaleString()} ر.ي*
يسعدنا تشريفكم لاستلامها وتجربتها وضبط ميلان الإطار مجاناً بما يضمن راحتكم التامة.
📍 ${centerInfo.address}
📞 هاتف: ${centerInfo.phone}`;
    }

    const url = `https://wa.me/${intlPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  const isNewFormDirty =
    activeTab === 'new' &&
    Boolean(patientName.trim() || patientPhone.trim() || customLensType.trim() || notes.trim());
  const hasPendingStatusDrafts = Object.keys(draftLabStatusMap).length > 0;
  const hasUnsavedChanges = isNewFormDirty || hasPendingStatusDrafts;

  const handleAttemptClose = () => {
    if (hasUnsavedChanges) {
      setPendingCloseConfirm(true);
      return;
    }
    setPendingCloseConfirm(false);
    setPendingTabSwitch(null);
    onClose();
  };

  const handleAttemptTabSwitch = (nextTab: 'list' | 'new') => {
    if (nextTab === activeTab) return;
    if (activeTab === 'new' && isNewFormDirty) {
      setPendingTabSwitch(nextTab);
      return;
    }
    setFormError(null);
    setActiveTab(nextTab);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      style={{ touchAction: 'auto' }}
    >
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[94vh] flex flex-col overflow-hidden border border-slate-200">
        
        {/* Pinned Header */}
        <div className="shrink-0 sticky top-0 z-30 bg-gradient-to-r from-teal-700 via-teal-800 to-cyan-900 text-white p-3 sm:p-5 flex flex-wrap items-center justify-between gap-2 shadow-md">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-white/10 flex items-center justify-center text-lg sm:text-2xl border border-white/20 shadow-inner shrink-0">
              🔬
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-xl font-bold tracking-tight truncate">الطلبيات الخارجية للفروع والمعامل</h2>
                <span className="bg-teal-500/30 text-teal-100 text-xs px-2.5 py-0.5 rounded-full border border-teal-300/30 font-medium hidden sm:inline">
                  {activeBranchId && activeBranchId !== 'all' ? `فرع: ${resolvedBranchName}` : 'كافة الفروع'}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-teal-100/90 mt-0.5 truncate">
                متابعة طلبيات العدسات الخارجية وتنبيهات مواعيد التسليم المعزولة لكل فرع
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => handleAttemptTabSwitch(activeTab === 'list' ? 'new' : 'list')}
              className={`px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-sm font-bold flex items-center gap-1 transition shadow-sm cursor-pointer whitespace-nowrap ${
                activeTab === 'new'
                  ? 'bg-white text-teal-900 hover:bg-teal-50'
                  : 'bg-emerald-500 text-white hover:bg-emerald-600'
              }`}
            >
              {activeTab === 'new' ? '📋 الطلبيات' : '➕ طلبية جديدة'}
            </button>
            <button
              type="button"
              onClick={handleAttemptClose}
              className="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-white/20 hover:bg-white/30 text-white text-[11px] sm:text-sm font-bold flex items-center gap-1 transition shadow-sm cursor-pointer whitespace-nowrap"
            >
              ← رجوع
            </button>
            <button
              type="button"
              onClick={handleAttemptClose}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer font-bold text-base shrink-0"
              title="إغلاق (×)"
            >
              ×
            </button>
          </div>
        </div>

        {(pendingCloseConfirm || pendingTabSwitch) && (
          <div className="shrink-0 bg-amber-50 border-b border-amber-300 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="font-bold text-amber-900 flex items-center gap-2">
              <span>⚠️</span>
              <span>يوجد تعديلات أو حالات طلبيات غير محفوظة. هل تريد البقاء للحفظ أم تجاهل التعديلات؟</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setPendingCloseConfirm(false);
                  setPendingTabSwitch(null);
                }}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
              >
                ↩️ البقاء للحفظ
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetTab = pendingTabSwitch;
                  setPendingCloseConfirm(false);
                  setPendingTabSwitch(null);
                  setDraftLabStatusMap({});
                  if (targetTab) {
                    resetForm();
                    setFormError(null);
                    setActiveTab(targetTab);
                  } else {
                    resetForm();
                    onClose();
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
              >
                🗑️ تجاهل والخروج
              </button>
            </div>
          </div>
        )}

        {statusSavedToast && (
          <div className="shrink-0 bg-emerald-50 border-b border-emerald-300 px-4 py-2 text-xs font-bold text-emerald-800 flex items-center justify-between">
            <span>{statusSavedToast}</span>
            <button
              type="button"
              onClick={() => setStatusSavedToast(null)}
              className="text-emerald-700 hover:text-emerald-900 font-bold px-2 cursor-pointer"
            >
              ×
            </button>
          </div>
        )}

        {/* Modal Body */}
        <div
          className="flex-1 overflow-auto p-4 sm:p-6 bg-slate-50"
          style={{ touchAction: 'auto', WebkitOverflowScrolling: 'touch' }}
        >
          {activeTab === 'new' ? (
            /* NEW LAB ORDER FORM */
            <form onSubmit={handleCreateOrder} className="max-w-4xl mx-auto space-y-5">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs font-bold flex items-center justify-between gap-2">
                  <span>{formError}</span>
                  <button
                    type="button"
                    onClick={() => setFormError(null)}
                    className="px-2 py-0.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              )}
              
              {/* Quick Select Exam Refraction */}
              <div className="bg-cyan-50/70 border border-cyan-200 rounded-2xl p-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🩺</span>
                    <h3 className="text-sm font-bold text-cyan-900">ربط مباشر بفحص نظر كمبيوتري سابق للعميل</h3>
                  </div>
                  <span className="text-xs text-cyan-700">اختياري - يقوم بتعبئة المقياس ومحور الانكسار آلياً</span>
                </div>
                <select
                  onChange={(e) => handleSelectExam(e.target.value)}
                  defaultValue=""
                  className="w-full bg-white border border-cyan-300 rounded-xl px-3 py-2.5 text-xs sm:text-sm text-slate-800 focus:ring-2 focus:ring-cyan-500 outline-none"
                >
                  <option value="">-- اختر فحص المريض لجلب مقاس العدسات تلقائياً --</option>
                  {branchScopedExams.slice(0, 15).map(exam => (
                    <option key={exam.id} value={exam.id}>
                      {exam.patientName} - {exam.date} {exam.optics ? `(R: ${exam.optics.rightEyeSphere} / L: ${exam.optics.leftEyeSphere})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Patient & Lab Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">اسم المريض / العميل *</label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="مثال: يحيى صالح الحيمي"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">رقم هاتف المريض (لإرسال إشعارات الواتساب) *</label>
                  <input
                    type="tel"
                    required
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                    placeholder="77XXXXXXX"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">المعمل الخارجي المعتمد *</label>
                  <select
                    value={labName}
                    onChange={(e) => setLabName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none"
                  >
                    {labSuppliers.map(lab => (
                      <option key={lab} value={lab}>{lab}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    موعد التسليم المتوقع للعميل * <span className="text-teal-600 font-normal">(مهم لتجنب المشاكل)</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={expectedDeliveryDate}
                    onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                    className="w-full bg-slate-50 border border-teal-300 rounded-xl px-3 py-2 text-sm focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none font-bold text-teal-800"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">نوع وتوصيف العدسات المطلوبة تصنيعها *</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2">
                    <select
                      value={lensType}
                      onChange={(e) => {
                        setLensType(e.target.value);
                        setCustomLensType('');
                      }}
                      className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none"
                    >
                      {LENS_PRESETS.map((p, idx) => (
                        <option key={idx} value={p}>{p}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={customLensType}
                      onChange={(e) => setCustomLensType(e.target.value)}
                      placeholder="أو اكتب مواصفات عدسات مخصصة..."
                      className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none"
                    />
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">بيانات الإطار وحالة التركيب</label>
                  <input
                    type="text"
                    value={frameDetails}
                    onChange={(e) => setFrameDetails(e.target.value)}
                    placeholder="مثال: إطار تيتانيوم مرن تم شراؤه من المركز / أو إطار المريض الشخصي"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none"
                  />
                </div>
              </div>

              {/* Refraction Table (جدول مقاييس العدسات وفحص النظر للمعمل) */}
              <div className="bg-white p-5 rounded-2xl border border-teal-200 shadow-xs">
                <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
                  <h3 className="text-sm font-bold text-teal-900 flex items-center gap-2">
                    <span>👓</span> مقاييس الفحص وأمر القص بالمعمل (Rx Refraction)
                  </h3>
                  <span className="text-xs bg-teal-50 text-teal-700 px-2 py-0.5 rounded-md font-mono">
                    OD = العين اليمنى | OS = العين اليسرى
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Right Eye OD */}
                  <div className="bg-blue-50/50 p-3 rounded-xl border border-blue-200">
                    <span className="font-bold text-xs text-blue-900 block mb-2">العين اليمنى (OD - Right Eye)</span>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[11px] text-slate-600 mb-0.5">SPH (كروي)</label>
                        <input
                          type="text"
                          value={odSph}
                          onChange={(e) => setOdSph(e.target.value)}
                          className="w-full bg-white border border-blue-300 rounded-lg px-2 py-1.5 text-xs font-mono text-center"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 mb-0.5">CYL (أسطواني)</label>
                        <input
                          type="text"
                          value={odCyl}
                          onChange={(e) => setOdCyl(e.target.value)}
                          className="w-full bg-white border border-blue-300 rounded-lg px-2 py-1.5 text-xs font-mono text-center"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 mb-0.5">AXIS (محور)</label>
                        <input
                          type="text"
                          value={odAxis}
                          onChange={(e) => setOdAxis(e.target.value)}
                          className="w-full bg-white border border-blue-300 rounded-lg px-2 py-1.5 text-xs font-mono text-center"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Left Eye OS */}
                  <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-200">
                    <span className="font-bold text-xs text-emerald-900 block mb-2">العين اليسرى (OS - Left Eye)</span>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[11px] text-slate-600 mb-0.5">SPH (كروي)</label>
                        <input
                          type="text"
                          value={osSph}
                          onChange={(e) => setOsSph(e.target.value)}
                          className="w-full bg-white border border-emerald-300 rounded-lg px-2 py-1.5 text-xs font-mono text-center"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 mb-0.5">CYL (أسطواني)</label>
                        <input
                          type="text"
                          value={osCyl}
                          onChange={(e) => setOsCyl(e.target.value)}
                          className="w-full bg-white border border-emerald-300 rounded-lg px-2 py-1.5 text-xs font-mono text-center"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 mb-0.5">AXIS (محور)</label>
                        <input
                          type="text"
                          value={osAxis}
                          onChange={(e) => setOsAxis(e.target.value)}
                          className="w-full bg-white border border-emerald-300 rounded-lg px-2 py-1.5 text-xs font-mono text-center"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">المسافة بين الحدقتين (PD)</label>
                    <input
                      type="text"
                      value={pd}
                      onChange={(e) => setPd(e.target.value)}
                      placeholder="63mm"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-mono text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">إضافة القراءة للقريب (ADD)</label>
                    <input
                      type="text"
                      value={addition}
                      onChange={(e) => setAddition(e.target.value)}
                      placeholder="+2.00"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-mono text-center"
                    />
                  </div>
                </div>
              </div>

              {/* Financials & Urgency */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <h3 className="text-sm font-bold text-slate-800 mb-3">التكاليف وسداد العميل</h3>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">تكلفة المعمل (ر.ي)</label>
                    <NumericInput
                      value={costYER}
                      onValueChange={setCostYER}
                      min={0}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">سعر البيع للعميل (ر.ي)</label>
                    <NumericInput
                      value={priceYER}
                      onValueChange={setPriceYER}
                      min={0}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-emerald-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">المدفوع مقدماً (ر.ي)</label>
                    <NumericInput
                      value={paidYER}
                      onValueChange={setPaidYER}
                      min={0}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-blue-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">المتبقي عند التسليم (ر.ي)</label>
                    <input
                      type="text"
                      readOnly
                      value={Math.max(0, priceYER - paidYER).toLocaleString() + ' ر.ي'}
                      className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-rose-700"
                    />
                  </div>
                </div>

                <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-3 border-t border-slate-100">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={isUrgent}
                      onChange={(e) => setIsUrgent(e.target.checked)}
                      className="w-4 h-4 text-rose-600 rounded"
                    />
                    <span className="text-xs font-bold text-rose-700">طلبية عاجلة ومستعجلة (تسليم أقصى سرعة) ⚡</span>
                  </label>

                  <div className="w-full sm:flex-1 sm:max-w-sm sm:mr-4">
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="ملاحظات إضافية للمعمل والفني..."
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleAttemptTabSwitch('list')}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 text-sm font-bold transition"
                >
                  إلغاء والعودة
                </button>
                <button
                  type="submit"
                  className="px-7 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold transition shadow-md flex items-center gap-2"
                >
                  <span>💾</span>
                  <span>حفظ وإصدار أمر المعمل وإشعار المريض</span>
                </button>
              </div>
            </form>
          ) : (
            /* LAB ORDERS LIST & TRACKING DASHBOARD */
            <div className="space-y-4">
              
              {/* Summary Badges & Quick Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center text-lg">
                    📊
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">إجمالي الطلبيات</span>
                    <span className="text-lg font-bold text-slate-800">{orders.length}</span>
                  </div>
                </div>

                <div className={`p-3 rounded-2xl border shadow-xs flex items-center gap-3 ${
                  overdueCount > 0 ? 'bg-rose-50 border-rose-300' : 'bg-white border-slate-200'
                }`}>
                  <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center text-lg">
                    ⚠️
                  </div>
                  <div>
                    <span className="text-xs text-rose-700 font-bold block">متأخرة عن التسليم</span>
                    <span className="text-lg font-black text-rose-800">{overdueCount}</span>
                  </div>
                </div>

                <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center text-lg">
                    ⏰
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">تسليم اليوم أو غداً</span>
                    <span className="text-lg font-bold text-amber-700">{dueSoonCount}</span>
                  </div>
                </div>

                <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center text-lg">
                    ✅
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">مكتملة ومسلمة</span>
                    <span className="text-lg font-bold text-emerald-700">
                      {orders.filter(o => o.status === 'تم التسليم للعميل').length}
                    </span>
                  </div>
                </div>
              </div>

              {/* Filters & Search */}
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
                <div className="relative w-full md:w-80">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="بحث برقم الطلبية، اسم المريض، الهاتف، المعمل..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-3 pr-8 py-2 text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none"
                  />
                  <span className="absolute right-2.5 top-2.5 text-slate-400 text-xs">🔍</span>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
                  {[
                    { id: 'all', label: 'الكل' },
                    { id: 'overdue', label: '⚠️ متأخرة' },
                    { id: 'due_soon', label: '⏰ قريبة التسليم' },
                    { id: 'مرسلة للمعمل الخارجي', label: 'مرسلة للمعمل' },
                    { id: 'قيد التصنيع والقص بالمعمل', label: 'قيد التصنيع' },
                    { id: 'وصلت من المعمل وفحص الجودة', label: 'وصلت وفحصت' },
                    { id: 'جاهزة للتسليم للعميل', label: 'جاهزة للتسليم' },
                    { id: 'تم التسليم للعميل', label: 'تم التسليم' }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setStatusFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                        statusFilter === tab.id
                          ? 'bg-teal-700 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Orders Cards Grid */}
              <div className="space-y-3">
                {filteredOrders.length === 0 ? (
                  <div className="bg-white rounded-2xl p-8 text-center border border-slate-200">
                    <span className="text-3xl block mb-2">🔍</span>
                    <p className="text-slate-600 text-sm font-bold">لا توجد طلبيات مطابقة للفلتر المحدد</p>
                  </div>
                ) : (
                  filteredOrders.map(order => {
                    const deliveryInfo = getOrderDeliveryStatus(order);

                    return (
                      <div
                        key={order.id}
                        className={`bg-white rounded-2xl p-4 sm:p-5 border shadow-xs transition hover:shadow-md ${
                          deliveryInfo.status === 'overdue' ? 'border-rose-400 ring-2 ring-rose-200 bg-rose-50/20' : 'border-slate-200'
                        }`}
                      >
                        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                          <div className="flex items-center gap-3">
                            <span className="px-2.5 py-1 bg-slate-900 text-white font-mono font-bold text-xs rounded-lg">
                              {order.orderNumber}
                            </span>
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="font-bold text-slate-900 text-sm sm:text-base">{order.patientName}</h4>
                                {order.isUrgent && (
                                  <span className="bg-rose-100 text-rose-800 text-[11px] font-bold px-2 py-0.5 rounded-full border border-rose-300">
                                    مستعجل ⚡
                                  </span>
                                )}
                              </div>
                              <span className="text-xs text-slate-500 font-mono">📱 {order.patientPhone}</span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {/* Delivery Date countdown pill */}
                            <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${deliveryInfo.color}`}>
                              {deliveryInfo.label}
                            </span>

                            {/* Status Selector (Draft + Explicit Save Button) */}
                            {(() => {
                              const draftStatus = draftLabStatusMap[order.id] ?? order.status;
                              const isStatusDirty = draftStatus !== order.status;
                              return (
                                <div className="flex items-center gap-1.5">
                                  <select
                                    value={draftStatus}
                                    onChange={(e) => {
                                      const nextVal = e.target.value as LabOrderStatus;
                                      setDraftLabStatusMap((prev) => {
                                        const next = { ...prev };
                                        if (nextVal === order.status) {
                                          delete next[order.id];
                                        } else {
                                          next[order.id] = nextVal;
                                        }
                                        return next;
                                      });
                                    }}
                                    className={`border rounded-lg px-2.5 py-1 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-teal-500 outline-none ${
                                      isStatusDirty ? 'bg-amber-50 border-amber-400' : 'bg-slate-100 border-slate-300'
                                    }`}
                                  >
                                    <option value="مرسلة للمعمل الخارجي">1. مرسلة للمعمل الخارجي</option>
                                    <option value="قيد التصنيع والقص بالمعمل">2. قيد التصنيع والقص بالمعمل</option>
                                    <option value="وصلت من المعمل وفحص الجودة">3. وصلت وفحص الجودة</option>
                                    <option value="جاهزة للتسليم للعميل">4. جاهزة للتسليم للعميل</option>
                                    <option value="تم التسليم للعميل">5. تم التسليم للعميل</option>
                                  </select>
                                  {isStatusDirty && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onUpdateStatus(order.id, draftStatus);
                                        setDraftLabStatusMap((prev) => {
                                          const next = { ...prev };
                                          delete next[order.id];
                                          return next;
                                        });
                                        setStatusSavedToast(`✅ تم حفظ حالة الطلبية (${order.orderNumber}) بنجاح`);
                                      }}
                                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-xs cursor-pointer whitespace-nowrap"
                                    >
                                      💾 حفظ
                                    </button>
                                  )}
                                </div>
                              );
                            })()}

                            <button
                              onClick={() => setSelectedOrderForPrint(order)}
                              className="px-3 py-1 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-lg transition flex items-center gap-1 shadow-xs"
                              title="طباعة أمر تشغيل المعمل"
                            >
                              🖨️ أمر المعمل
                            </button>
                          </div>
                        </div>

                        {/* Order Body Details */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 my-3 text-xs">
                          <div className="space-y-1 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                            <span className="text-slate-500 block font-bold">مواصفات المعمل والعدسات:</span>
                            <div className="font-semibold text-slate-800">{order.lensType}</div>
                            <div className="text-teal-700">🏢 {order.labName}</div>
                            {order.frameDetails && (
                              <div className="text-slate-600">🖼️ {order.frameDetails}</div>
                            )}
                          </div>

                          <div className="space-y-1 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                            <span className="text-slate-500 block font-bold">مقاس الانكسار الطبي (Refraction):</span>
                            <div className="font-mono text-[11px] text-slate-700 space-y-0.5">
                              <div>OD: SPH {order.refractionDetails?.rightEyeSphere || '-'} | CYL {order.refractionDetails?.rightEyeCylinder || '-'} | AX {order.refractionDetails?.rightEyeAxis || '-'}</div>
                              <div>OS: SPH {order.refractionDetails?.leftEyeSphere || '-'} | CYL {order.refractionDetails?.leftEyeCylinder || '-'} | AX {order.refractionDetails?.leftEyeAxis || '-'}</div>
                              <div className="text-slate-500">PD: {order.refractionDetails?.pd || '-'} {order.refractionDetails?.addition ? `| ADD: ${order.refractionDetails.addition}` : ''}</div>
                            </div>
                          </div>

                          <div className="space-y-1 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                            <span className="text-slate-500 block font-bold">المواعيد والماليات:</span>
                            <div className="flex items-center justify-between text-slate-600">
                              <span>تاريخ الإرسال:</span>
                              <span className="font-bold">{order.orderDate}</span>
                            </div>
                            <div className="flex items-center justify-between text-teal-800 font-bold">
                              <span>موعد التسليم المتوقع:</span>
                              <span className="bg-teal-100/70 px-1.5 py-0.5 rounded text-[11px]">{order.expectedDeliveryDate}</span>
                            </div>
                            <div className="flex items-center justify-between pt-1 border-t border-slate-200">
                              <span>المتبقي على العميل:</span>
                              <span className={`font-black ${order.remainingYER > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                                {order.remainingYER.toLocaleString()} ر.ي
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* WhatsApp Automated Actions Bar */}
                        <div className="bg-emerald-50/60 border border-emerald-200/80 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                            <span className="text-base">💬</span>
                            <span>إشعارات واتساب تلقائية للعميل:</span>
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                              onClick={() => sendWhatsAppNotification(order, 1)}
                              className="px-2.5 py-1 bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-semibold transition"
                              title="إشعار بدء التصنيع وتاريخ موعد التسليم المتوقع"
                            >
                              1️⃣ إرسال للمعمل وموعد التسليم
                            </button>

                            <button
                              onClick={() => sendWhatsAppNotification(order, 2)}
                              className="px-2.5 py-1 bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-semibold transition"
                              title="إشعار وصول العدسات واجتياز فحص الجودة"
                            >
                              2️⃣ وصولها وفحص الجودة
                            </button>

                            <button
                              onClick={() => sendWhatsAppNotification(order, 3)}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition shadow-xs"
                              title="إشعار جاهزية النظارة للحضور والاستلام"
                            >
                              3️⃣ جاهزة للاستلام الفوري 🌟
                            </button>
                          </div>
                        </div>

                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-white border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>نظام إدارة طلبيات المعامل الرقمية - {centerInfo.name || 'المبرزي للبصريات والسمعيات'}</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold"
          >
            إغلاق
          </button>
        </div>

      </div>

      {/* PRINTABLE LAB WORK ORDER MODAL */}
      {selectedOrderForPrint && (
        <div className="fixed inset-0 z-60 bg-black/80 flex items-center justify-center p-2.5 sm:p-4" style={{ touchAction: 'auto' }}>
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl relative flex flex-col max-h-[92vh] overflow-hidden">
            {/* Pinned Top Bar with ← رجوع and × Buttons */}
            <div className="shrink-0 sticky top-0 z-30 bg-white/95 backdrop-blur-md flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedOrderForPrint(null)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                >
                  ← رجوع
                </button>
                <span className="font-bold text-slate-800 text-sm">أمر تشغيل معمل خارجي</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderForPrint(null)}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 hover:bg-rose-100 hover:text-rose-700 flex items-center justify-center font-bold text-base cursor-pointer"
                title="إغلاق (×)"
              >
                ×
              </button>
            </div>
            <div className="flex-1 overflow-auto p-4 sm:p-6" style={{ touchAction: 'auto', WebkitOverflowScrolling: 'touch' }}>

            {/* Printable Content */}
            <div id="printable-lab-work-order" className="text-slate-900 border-2 border-slate-800 p-5 rounded-xl space-y-4">
              <div className="text-center border-b-2 border-slate-800 pb-3">
                <h2 className="text-xl font-black">{centerInfo.name || 'المبرزي للبصريات والسمعيات'}</h2>
                <p className="text-xs text-slate-600">{centerInfo.address} - هاتف: {centerInfo.phone}</p>
                <div className="mt-2 inline-block bg-slate-900 text-white font-mono text-sm px-4 py-1 rounded-md font-bold">
                  أمر تشغيل وقص عدسات - معمل خارجي ({selectedOrderForPrint.orderNumber})
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs border-b border-slate-300 pb-3">
                <div><strong>المعمل الموجه إليه:</strong> {selectedOrderForPrint.labName}</div>
                <div><strong>تاريخ الطلب:</strong> {selectedOrderForPrint.orderDate}</div>
                <div><strong>اسم المريض:</strong> {selectedOrderForPrint.patientName}</div>
                <div><strong className="text-rose-700">موعد التسليم المطلوب:</strong> {selectedOrderForPrint.expectedDeliveryDate}</div>
                <div className="col-span-2"><strong>نوع العدسات المطلوب:</strong> {selectedOrderForPrint.lensType}</div>
                <div className="col-span-2"><strong>الإطار:</strong> {selectedOrderForPrint.frameDetails || 'حسب الإطار المرفق'}</div>
              </div>

              {/* Refraction Table */}
              <div>
                <h4 className="text-xs font-bold mb-1.5 text-center bg-slate-100 py-1 border border-slate-300">
                  مواصفات ومقاييس العدسات (Rx Optical Parameters)
                </h4>
                <table className="w-full text-xs text-center border-collapse border border-slate-400">
                  <thead>
                    <tr className="bg-slate-200">
                      <th className="border border-slate-400 p-1">العين</th>
                      <th className="border border-slate-400 p-1">SPH (كروي)</th>
                      <th className="border border-slate-400 p-1">CYL (أسطواني)</th>
                      <th className="border border-slate-400 p-1">AXIS (محور)</th>
                      <th className="border border-slate-400 p-1">PD (حدقة)</th>
                      <th className="border border-slate-400 p-1">ADD (إضافة)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-slate-400 p-1.5 font-bold">Right (OD) اليمين</td>
                      <td className="border border-slate-400 p-1.5 font-mono">{selectedOrderForPrint.refractionDetails?.rightEyeSphere || '-'}</td>
                      <td className="border border-slate-400 p-1.5 font-mono">{selectedOrderForPrint.refractionDetails?.rightEyeCylinder || '-'}</td>
                      <td className="border border-slate-400 p-1.5 font-mono">{selectedOrderForPrint.refractionDetails?.rightEyeAxis || '-'}</td>
                      <td className="border border-slate-400 p-1.5 font-mono" rowSpan={2}>{selectedOrderForPrint.refractionDetails?.pd || '-'}</td>
                      <td className="border border-slate-400 p-1.5 font-mono" rowSpan={2}>{selectedOrderForPrint.refractionDetails?.addition || '-'}</td>
                    </tr>
                    <tr>
                      <td className="border border-slate-400 p-1.5 font-bold">Left (OS) اليسار</td>
                      <td className="border border-slate-400 p-1.5 font-mono">{selectedOrderForPrint.refractionDetails?.leftEyeSphere || '-'}</td>
                      <td className="border border-slate-400 p-1.5 font-mono">{selectedOrderForPrint.refractionDetails?.leftEyeCylinder || '-'}</td>
                      <td className="border border-slate-400 p-1.5 font-mono">{selectedOrderForPrint.refractionDetails?.leftEyeAxis || '-'}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {selectedOrderForPrint.notes && (
                <div className="text-xs bg-slate-50 p-2 border border-slate-300 rounded">
                  <strong>ملاحظات فنية للمعمل:</strong> {selectedOrderForPrint.notes}
                </div>
              )}

              <div className="flex justify-between items-end pt-6 text-xs text-center">
                <div>
                  <div className="w-32 border-b border-slate-400 mb-1"></div>
                  <span>توقيع وختم المركز</span>
                </div>
                <div>
                  <div className="w-32 border-b border-slate-400 mb-1"></div>
                  <span>استلام المعمل والتأكيد</span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => window.print()}
                className="px-5 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-black transition shadow-md flex items-center gap-1.5"
              >
                🖨️ طباعة أمر التشغيل
              </button>
            </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
