import React, { useState } from 'react';
import {
  Users,
  Eye,
  Ear,
  Phone,
  MessageCircle,
  Printer,
  Plus,
  Search,
  Building2,
  Tag,
  Calendar,
  FileText,
  UserCheck,
  Sparkles,
  CheckCircle2,
  ChevronLeft,
  X,
  Stethoscope,
  Activity
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import {
  CustomerItem,
  PatientExamRecord,
  InvoiceRecord,
  BranchItem,
  CustomerGroupItem,
  CenterInfo,
  UserRole
} from '../../types';

interface CustomersViewProps {
  customers: CustomerItem[];
  exams: PatientExamRecord[];
  invoices: InvoiceRecord[];
  branches: BranchItem[];
  customerGroups: CustomerGroupItem[];
  selectedBranchId: string;
  center: CenterInfo;
  currentUserRole: UserRole;
  onAddCustomer: (cust: CustomerItem) => void;
  onAddExam: (exam: PatientExamRecord) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  customers,
  exams,
  invoices,
  branches,
  customerGroups,
  selectedBranchId,
  center,
  currentUserRole,
  onAddCustomer,
  onAddExam,
  onShowToast
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGroupFilter, setSelectedGroupFilter] = useState('all');

  // Modals
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [showClinicalModal, setShowClinicalModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerItem | null>(null);
  const [clinicalActiveTab, setClinicalActiveTab] = useState<'optics' | 'audiology' | 'invoices'>('optics');

  // Sub-modal for adding an exam from profile
  const [showNewExamModal, setShowNewExamModal] = useState(false);
  const [newExamType, setNewExamType] = useState<'optics_computer' | 'audiometry_hearing'>('optics_computer');

  // New Customer Form State
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custGroupId, setCustGroupId] = useState(customerGroups[0]?.id || '');
  const [custBranchId, setCustBranchId] = useState(branches[0]?.id || 'br-zubairi');
  const [custReferredBy, setCustReferredBy] = useState('');
  const [custNotes, setCustNotes] = useState('');

  // New Exam Form State
  const [examSphR, setExamSphR] = useState('-1.50');
  const [examCylR, setExamCylR] = useState('-0.75');
  const [examAxisR, setExamAxisR] = useState('85°');
  const [examSphL, setExamSphL] = useState('-1.75');
  const [examCylL, setExamCylL] = useState('-0.50');
  const [examAxisL, setExamAxisL] = useState('90°');
  const [examPD, setExamPD] = useState('64mm');
  const [examLensRec, setExamLensRec] = useState('عدسات Blue-Cut ألمانية عالية النقاء');

  const [earLossLevel, setEarLossLevel] = useState<'طبيعي' | 'بسيط' | 'متوسط' | 'شديد' | 'شديد جداً'>('متوسط');
  const [batteryType, setBatteryType] = useState<'10' | '312' | '13' | '675'>('312');
  const [hearingAidRec, setHearingAidRec] = useState('سماعة رقمية فوناك CIC مخفية داخل القناة');
  const [examNotes, setExamNotes] = useState('');

  // Filter customers
  const filteredCustomers = customers.filter((c) => {
    const matchBranch = selectedBranchId === 'all' || c.branchId === selectedBranchId;
    const matchGroup = selectedGroupFilter === 'all' || c.groupId === selectedGroupFilter;
    const matchSearch =
      c.name.includes(searchTerm) ||
      c.phone.includes(searchTerm) ||
      (c.referredBy && c.referredBy.includes(searchTerm));
    return matchBranch && matchGroup && matchSearch;
  });

  // Handle create customer
  const handleCreateCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!custName.trim()) return;

    const branch = branches.find((b) => b.id === custBranchId) || branches[0];
    const group = customerGroups.find((g) => g.id === custGroupId) || customerGroups[0];

    const newCust: CustomerItem = {
      id: `cust-${Date.now()}`,
      name: custName.trim(),
      phone: custPhone.trim() || '770375650',
      groupId: group.id,
      groupName: group.name,
      branchId: branch.id,
      branchName: branch.name,
      referredBy: custReferredBy.trim() || undefined,
      notes: custNotes.trim() || undefined,
      createdAt: new Date().toISOString().slice(0, 10)
    };

    onAddCustomer(newCust);
    onShowToast(`تمت إضافة العميل ${newCust.name} بنجاح`, 'success');
    setShowAddCustomerModal(false);

    // Reset Form
    setCustName('');
    setCustPhone('');
    setCustReferredBy('');
    setCustNotes('');
  };

  // Handle open clinical profile
  const handleOpenClinicalProfile = (c: CustomerItem) => {
    setSelectedCustomer(c);
    setShowClinicalModal(true);
  };

  // Find linked records for active customer
  const linkedExams = selectedCustomer
    ? exams.filter((e) => e.patientName.includes(selectedCustomer.name) || e.phone === selectedCustomer.phone)
    : [];

  const linkedInvoices = selectedCustomer
    ? invoices.filter((i) => i.customerName.includes(selectedCustomer.name) || i.customerPhone === selectedCustomer.phone)
    : [];

  // Submit Exam from Clinical Profile
  const handleCreateExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;

    const newExam: PatientExamRecord = {
      id: `exam-${Date.now()}`,
      patientName: selectedCustomer.name,
      phone: selectedCustomer.phone,
      date: new Date().toISOString().slice(0, 10),
      examType: newExamType,
      notes: examNotes || 'فحص دوري مسجل لدى المبرزي للبصريات والسمعيات',
      optics:
        newExamType === 'optics_computer'
          ? {
              rightEyeSphere: examSphR,
              rightEyeCylinder: examCylR,
              rightEyeAxis: examAxisR,
              leftEyeSphere: examSphL,
              leftEyeCylinder: examCylL,
              leftEyeAxis: examAxisL,
              pd: examPD,
              lensTypeRecommended: examLensRec
            }
          : undefined,
      audiology:
        newExamType === 'audiometry_hearing'
          ? {
              rightEarLossLevel: earLossLevel,
              leftEarLossLevel: earLossLevel,
              deviceRecommended: hearingAidRec,
              batteryType,
              needsMold: true
            }
          : undefined
    };

    onAddExam(newExam);
    onShowToast(`تم تسجيل التقرير الطبي لـ ${selectedCustomer.name} بنجاح`, 'success');
    setShowNewExamModal(false);
  };

  // Share Clinical Report via WhatsApp
  const handleShareClinicalReport = (c: CustomerItem) => {
    const custExams = exams.filter((e) => e.patientName.includes(c.name) || e.phone === c.phone);
    const latestOptics = custExams.find((e) => e.optics);
    const latestAudio = custExams.find((e) => e.audiology);

    const rawPhone = c.phone?.replace(/\D/g, '') || '';
    const targetPhone = rawPhone.length >= 9 ? (rawPhone.startsWith('967') ? rawPhone : `967${rawPhone}`) : '967770375650';

    let clinicalBody = '';

    if (latestOptics?.optics) {
      clinicalBody += `👁️ *تقرير قياس النظر الكمبيوتري:*
• العين اليمنى (OD): SPH: ${latestOptics.optics.rightEyeSphere} | CYL: ${latestOptics.optics.rightEyeCylinder} | AXIS: ${latestOptics.optics.rightEyeAxis}
• العين اليسرى (OS): SPH: ${latestOptics.optics.leftEyeSphere} | CYL: ${latestOptics.optics.leftEyeCylinder} | AXIS: ${latestOptics.optics.leftEyeAxis}
• المسافة بين البؤبؤين (PD): ${latestOptics.optics.pd}
• العدسات الموصى بها: ${latestOptics.optics.lensTypeRecommended}\n\n`;
    }

    if (latestAudio?.audiology) {
      clinicalBody += `🦻 *تقرير تخطيط السمع التخصصي:*
• درجة الفقد السمعي: ${latestAudio.audiology.rightEarLossLevel}
• السماعة الموصى بها: ${latestAudio.audiology.deviceRecommended}
• قياس البطارية: قياس (${latestAudio.audiology.batteryType})\n\n`;
    }

    if (!clinicalBody) {
      clinicalBody = `سجل العميل معتمد ومسجل لدى *${center.name}* (صنعاء - شارع الزبيري).\nفئة العميل: ${c.groupName}\n`;
    }

    const message = `السلام عليكم ورحمة الله وبركاته 🌹
الأخ/ت الفاضل/ة: *${c.name}* المحترم

مرفق لكم التقرير الطبي الفني الصادر من:
*${center.name}* - صنعاء شارع الزبيري
هاتف: ${center.phone} | واتساب: 967770375650

${clinicalBody}
نسعد دوماً باستقبالكم وتقديم أفضل العناية والحلول البصرية والسمعية.`;

    const encoded = encodeURIComponent(message);
    window.open(`https://wa.me/${targetPhone}?text=${encoded}`, '_blank');
    onShowToast(`تم تجهيز التقرير الطبي للعميل ${c.name} عبر الواتساب`, 'info');
  };

  // Print Clinical Report
  const handlePrintClinicalReport = (c: CustomerItem) => {
    window.print();
    onShowToast(`جاري طباعة التقرير الطبي للعميل ${c.name}`, 'info');
  };

  return (
    <div className="space-y-4">
      {/* Header Bar with Search, Filter & Add Customer */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-3.5 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-lg">
        {/* Customer Group Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-bold scrollbar-none pb-1 sm:pb-0">
          <button
            onClick={() => setSelectedGroupFilter('all')}
            className={`py-1.5 px-3 rounded-xl transition cursor-pointer whitespace-nowrap shrink-0 ${
              selectedGroupFilter === 'all'
                ? 'bg-sky-600 text-white shadow-md shadow-sky-600/20'
                : 'text-slate-400 hover:text-white bg-slate-950/60'
            }`}
          >
            جميع الفئات ({customers.length})
          </button>
          {customerGroups.map((g) => (
            <button
              key={g.id}
              onClick={() => setSelectedGroupFilter(g.id)}
              className={`py-1.5 px-3 rounded-xl transition cursor-pointer whitespace-nowrap shrink-0 ${
                selectedGroupFilter === g.id
                  ? 'bg-sky-600 text-white shadow-md shadow-sky-600/20'
                  : 'text-slate-400 hover:text-white bg-slate-950/60'
              }`}
            >
              {g.name}
            </button>
          ))}
        </div>

        {/* Add Customer Button */}
        <button
          onClick={() => setShowAddCustomerModal(true)}
          className="py-1.5 px-3.5 bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md shadow-sky-600/20 transition cursor-pointer active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>إضافة عميل جديد</span>
        </button>
      </div>

      {/* Customers Cards Grid */}
      {filteredCustomers.length === 0 ? (
        <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-12 text-center text-slate-400 space-y-3">
          <Users className="w-12 h-12 text-slate-600 mx-auto" />
          <h4 className="text-sm font-bold text-white">لا يوجد عملاء يطابقون خيارات البحث والتصفية</h4>
          <p className="text-xs text-slate-500">
            يمكنك إضافة عميل جديد وربطه بسجلات فحص النظر وتخطيط السمع.
          </p>
          <button
            onClick={() => setShowAddCustomerModal(true)}
            className="mt-2 py-2 px-4 rounded-xl bg-sky-600 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة عميل الآن</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {filteredCustomers.map((cust) => {
            const custExams = exams.filter(
              (e) => e.patientName.includes(cust.name) || e.phone === cust.phone
            );
            const custInvoices = invoices.filter(
              (i) => i.customerName.includes(cust.name) || i.customerPhone === cust.phone
            );
            const hasOptics = custExams.some((e) => e.examType === 'optics_computer');
            const hasAudiology = custExams.some((e) => e.examType === 'audiometry_hearing');

            return (
              <div
                key={cust.id}
                className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-4 hover:border-sky-500/40 transition shadow-md flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0">
                      <h4 className="font-bold text-white text-sm sm:text-base truncate">
                        {cust.name}
                      </h4>
                      <p className="text-[11px] text-slate-400 font-mono mt-0.5 flex items-center gap-1">
                        <Phone className="w-3 h-3 text-slate-500" />
                        <span>{cust.phone}</span>
                      </p>
                    </div>

                    <Badge variant="purple">{cust.groupName?.split('/')[0] || cust.groupName}</Badge>
                  </div>

                  <div className="text-xs text-slate-400 space-y-1 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60">
                    <div className="flex items-center justify-between">
                      <span>الفرع:</span>
                      <span className="text-slate-200 font-semibold">{cust.branchName?.split('-')[0] || cust.branchName}</span>
                    </div>

                    {cust.referredBy && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span>المنسوب / الإحالة:</span>
                        <span className="text-sky-400 font-medium truncate max-w-[150px]">
                          {cust.referredBy}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-800/60">
                      <span>السجلات الطبية:</span>
                      <div className="flex items-center gap-1">
                        {hasOptics && <Badge variant="sky">فحص نظر</Badge>}
                        {hasAudiology && <Badge variant="emerald">تخطيط سمع</Badge>}
                        {!hasOptics && !hasAudiology && (
                          <span className="text-slate-500 text-[10px]">بانتظار الفحص</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer buttons */}
                <div className="flex items-center gap-1.5 pt-2 border-t border-slate-800/80">
                  <button
                    onClick={() => handleOpenClinicalProfile(cust)}
                    className="flex-1 py-1.5 px-2.5 bg-sky-600/20 hover:bg-sky-600/30 text-sky-400 border border-sky-500/30 rounded-xl font-bold text-xs transition flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                    title="فتح الملف الطبي وفحوصات النظر والسمع"
                  >
                    <Stethoscope className="w-3.5 h-3.5" />
                    <span>الملف الطبي</span>
                  </button>

                  <button
                    onClick={() => handleShareClinicalReport(cust)}
                    className="p-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 rounded-xl transition cursor-pointer active:scale-95"
                    title="مشاركة التقرير عبر واتساب"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => handlePrintClinicalReport(cust)}
                    className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-xl transition cursor-pointer active:scale-95"
                    title="طباعة التقرير الطبي"
                  >
                    <Printer className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal 1: Add New Customer */}
      <Modal
        isOpen={showAddCustomerModal}
        onClose={() => setShowAddCustomerModal(false)}
        title="إضافة عميل جديد للمركز"
        subtitle="تسجيل بيانات المريض وربطه بفرعه والمجموعة الإدارية"
        icon={<Users className="w-4 h-4 text-sky-400" />}
        maxWidth="md"
      >
        <form onSubmit={handleCreateCustomer} className="space-y-3.5 text-right text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">اسم العميل / المريض الكامل:</label>
            <input
              type="text"
              required
              value={custName}
              onChange={(e) => setCustName(e.target.value)}
              placeholder="مثال: يحيى صالح الحيمي"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder:text-slate-600 focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">رقم الهاتف / الواتساب:</label>
              <input
                type="tel"
                value={custPhone}
                onChange={(e) => setCustPhone(e.target.value)}
                placeholder="770000000"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">فئة ومجموعة العميل:</label>
              <select
                value={custGroupId}
                onChange={(e) => setCustGroupId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white cursor-pointer"
              >
                {customerGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} {g.discountPercentage ? `(خصم ${g.discountPercentage}%)` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">الفرع التابع له:</label>
              <select
                value={custBranchId}
                onChange={(e) => setCustBranchId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white cursor-pointer"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">المنسوب / الطبيب المحول:</label>
              <input
                type="text"
                value={custReferredBy}
                onChange={(e) => setCustReferredBy(e.target.value)}
                placeholder="مثال: د. خالد - استشاري عيون أو نقابة المعلمين"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder:text-slate-600 focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">ملاحظات سريرية أو تفضيلات:</label>
            <textarea
              rows={2}
              value={custNotes}
              onChange={(e) => setCustNotes(e.target.value)}
              placeholder="تاريخ مرضي، حساسية الضوء، شكوى ضعف السمع في المجالس..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder:text-slate-600 focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="flex gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setShowAddCustomerModal(false)}
              className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-2xl transition cursor-pointer text-xs"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 bg-gradient-to-r from-sky-600 to-teal-500 text-white font-bold rounded-2xl shadow-lg transition hover:from-sky-500 cursor-pointer text-xs active:scale-98"
            >
              حفظ العميل
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Customer Clinical Profile (فحوصات النظر وتخطيط السمع والفواتير) */}
      {selectedCustomer && (
        <Modal
          isOpen={showClinicalModal}
          onClose={() => setShowClinicalModal(false)}
          title={`الملف السريري: ${selectedCustomer.name}`}
          subtitle={`هاتف: ${selectedCustomer.phone} · ${selectedCustomer.groupName} · ${selectedCustomer.branchName}`}
          icon={<Stethoscope className="w-4 h-4 text-sky-400" />}
          maxWidth="xl"
        >
          <div className="space-y-4 text-right">
            {/* Customer Summary strip */}
            <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="text-slate-400">المنسوب / الإحالة: </span>
                <span className="text-sky-400 font-semibold">
                  {selectedCustomer.referredBy || 'مباشر من المركز'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleShareClinicalReport(selectedCustomer)}
                  className="py-1 px-2.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>مشاركة بالواتساب</span>
                </button>
                <button
                  onClick={() => handlePrintClinicalReport(selectedCustomer)}
                  className="py-1 px-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>طباعة</span>
                </button>
              </div>
            </div>

            {/* Profile Navigation Tabs (فحص النظر / تخطيط السمع / المبيعات) */}
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-950 rounded-2xl border border-slate-800 text-xs font-bold">
              <button
                type="button"
                onClick={() => setClinicalActiveTab('optics')}
                className={`py-2 px-1 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  clinicalActiveTab === 'optics'
                    ? 'bg-sky-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Eye className="w-4 h-4" />
                <span>فحص النظر الكمبيوتري</span>
              </button>

              <button
                type="button"
                onClick={() => setClinicalActiveTab('audiology')}
                className={`py-2 px-1 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  clinicalActiveTab === 'audiology'
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Ear className="w-4 h-4" />
                <span>تخطيط السمع</span>
              </button>

              <button
                type="button"
                onClick={() => setClinicalActiveTab('invoices')}
                className={`py-2 px-1 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  clinicalActiveTab === 'invoices'
                    ? 'bg-purple-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>الفواتير والطلبات</span>
              </button>
            </div>

            {/* Tab 1: Optics Computerized Refraction */}
            {clinicalActiveTab === 'optics' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-white text-xs flex items-center gap-1.5">
                    <Eye className="w-4 h-4 text-sky-400" />
                    <span>قياسات النظر والإنكسار (Auto-Refraction):</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setNewExamType('optics_computer');
                      setShowNewExamModal(true);
                    }}
                    className="py-1 px-2.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>تسجيل فحص نظر</span>
                  </button>
                </div>

                {linkedExams.filter((e) => e.optics).length === 0 ? (
                  <div className="p-6 text-center bg-slate-950/60 rounded-2xl border border-slate-800 text-slate-500 text-xs">
                    لا يوجد فحص نظر مسجل لهذا العميل حتى الآن.
                  </div>
                ) : (
                  linkedExams
                    .filter((e) => e.optics)
                    .map((ex) => (
                      <div
                        key={ex.id}
                        className="bg-slate-950/90 border border-slate-800 rounded-2xl p-3.5 space-y-3 text-xs"
                      >
                        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                          <span className="font-bold text-white">تاريخ الفحص: {ex.date}</span>
                          <Badge variant="sky">Auto-Refractometer</Badge>
                        </div>

                        {/* Refraction Table */}
                        <div className="overflow-x-auto">
                          <table className="w-full text-center text-xs font-mono">
                            <thead>
                              <tr className="bg-slate-900 text-slate-400 border-b border-slate-800">
                                <th className="py-1.5 px-2 font-sans">العين</th>
                                <th className="py-1.5 px-2">الانكسار الكروي (SPH)</th>
                                <th className="py-1.5 px-2">الأسطواني (CYL)</th>
                                <th className="py-1.5 px-2">المحور (AXIS)</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60">
                              <tr>
                                <td className="py-2 px-2 font-sans font-bold text-sky-400">اليمنى (OD)</td>
                                <td className="py-2 px-2 text-white font-bold">{ex.optics?.rightEyeSphere}</td>
                                <td className="py-2 px-2 text-slate-300">{ex.optics?.rightEyeCylinder}</td>
                                <td className="py-2 px-2 text-slate-300">{ex.optics?.rightEyeAxis}</td>
                              </tr>
                              <tr>
                                <td className="py-2 px-2 font-sans font-bold text-teal-400">اليسرى (OS)</td>
                                <td className="py-2 px-2 text-white font-bold">{ex.optics?.leftEyeSphere}</td>
                                <td className="py-2 px-2 text-slate-300">{ex.optics?.leftEyeCylinder}</td>
                                <td className="py-2 px-2 text-slate-300">{ex.optics?.leftEyeAxis}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                          <div className="p-2 bg-slate-900 rounded-xl border border-slate-800">
                            <span className="text-slate-400 block mb-0.5">المسافة بين الحدقتين (PD):</span>
                            <span className="font-bold text-white font-mono">{ex.optics?.pd}</span>
                          </div>
                          <div className="p-2 bg-slate-900 rounded-xl border border-slate-800">
                            <span className="text-slate-400 block mb-0.5">العدسات الموصى بها:</span>
                            <span className="font-bold text-sky-300">{ex.optics?.lensTypeRecommended}</span>
                          </div>
                        </div>

                        {ex.notes && (
                          <p className="text-[11px] text-slate-400 pt-1 border-t border-slate-800/60">
                            ملاحظات الفاحص: {ex.notes}
                          </p>
                        )}
                      </div>
                    ))
                )}
              </div>
            )}

            {/* Tab 2: Audiology & Hearing Tests */}
            {clinicalActiveTab === 'audiology' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-white text-xs flex items-center gap-1.5">
                    <Ear className="w-4 h-4 text-emerald-400" />
                    <span>تخطيط وفحص السمع (Pure Tone Audiometry):</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setNewExamType('audiometry_hearing');
                      setShowNewExamModal(true);
                    }}
                    className="py-1 px-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>تسجيل تخطيط سمع</span>
                  </button>
                </div>

                {linkedExams.filter((e) => e.audiology).length === 0 ? (
                  <div className="p-6 text-center bg-slate-950/60 rounded-2xl border border-slate-800 text-slate-500 text-xs">
                    لا يوجد تخطيط سمع مسجل لهذا العميل حتى الآن.
                  </div>
                ) : (
                  linkedExams
                    .filter((e) => e.audiology)
                    .map((ex) => (
                      <div
                        key={ex.id}
                        className="bg-slate-950/90 border border-slate-800 rounded-2xl p-3.5 space-y-3 text-xs"
                      >
                        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                          <span className="font-bold text-white">تاريخ الفحص: {ex.date}</span>
                          <Badge variant="emerald">Audiogram Clinical</Badge>
                        </div>

                        {/* Ear loss summary */}
                        <div className="grid grid-cols-2 gap-2 text-center">
                          <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800">
                            <span className="text-[10px] text-slate-400 block mb-0.5">الأذن اليمنى (Right Ear)</span>
                            <span className="font-bold text-emerald-300">
                              فقدان {ex.audiology?.rightEarLossLevel}
                            </span>
                          </div>
                          <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800">
                            <span className="text-[10px] text-slate-400 block mb-0.5">الأذن اليسرى (Left Ear)</span>
                            <span className="font-bold text-teal-300">
                              فقدان {ex.audiology?.leftEarLossLevel}
                            </span>
                          </div>
                        </div>

                        <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-1.5 text-[11px]">
                          <div className="flex justify-between">
                            <span className="text-slate-400">السماعة الموصى بها طبياً:</span>
                            <span className="font-bold text-white">{ex.audiology?.deviceRecommended}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">نوع البطارية الملائمة:</span>
                            <span className="font-bold text-amber-400 font-mono">
                              قياس {ex.audiology?.batteryType}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">حالة القالب الأذني:</span>
                            <span className="font-bold text-sky-400">
                              {ex.audiology?.needsMold ? 'يتطلب أخذ طبعة أذن مخصصة' : 'قالب فوري قياسي'}
                            </span>
                          </div>
                        </div>

                        {ex.notes && (
                          <p className="text-[11px] text-slate-400 pt-1 border-t border-slate-800/60">
                            ملاحظات الفاحص: {ex.notes}
                          </p>
                        )}
                      </div>
                    ))
                )}
              </div>
            )}

            {/* Tab 3: Customer Invoices */}
            {clinicalActiveTab === 'invoices' && (
              <div className="space-y-2">
                <h4 className="font-bold text-white text-xs">سجل فواتير ومشتريات العميل:</h4>
                {linkedInvoices.length === 0 ? (
                  <div className="p-6 text-center bg-slate-950/60 rounded-2xl border border-slate-800 text-slate-500 text-xs">
                    لا توجد فواتير سابقة لهذا العميل.
                  </div>
                ) : (
                  linkedInvoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="p-3 bg-slate-950/90 rounded-2xl border border-slate-800 flex items-center justify-between text-xs font-mono tabular-nums"
                    >
                      <div>
                        <span className="font-bold text-white block">{inv.invoiceNumber}</span>
                        <span className="text-[10px] text-slate-400 font-sans">{inv.createdAt} · {inv.status}</span>
                      </div>
                      <div className="text-left">
                        <span className="font-black text-white block">{inv.totalYER.toLocaleString()} ر.ي</span>
                        <span className="text-[10px] text-emerald-400 block font-sans">
                          واصل: {inv.paidYER.toLocaleString()} ر.ي
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            <div className="pt-2 border-t border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setShowClinicalModal(false)}
                className="py-2 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-2xl text-xs cursor-pointer"
              >
                إغلاق الملف
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal 3: Quick New Exam Form from Clinical Profile */}
      {selectedCustomer && (
        <Modal
          isOpen={showNewExamModal}
          onClose={() => setShowNewExamModal(false)}
          title={`تسجيل فحص طبي جديد: ${selectedCustomer.name}`}
          maxWidth="md"
        >
          <form onSubmit={handleCreateExam} className="space-y-3.5 text-right text-xs">
            {/* Exam Type Toggle */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setNewExamType('optics_computer')}
                className={`py-2 px-3 rounded-xl border text-center font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                  newExamType === 'optics_computer'
                    ? 'bg-sky-600/30 border-sky-500 text-sky-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <Eye className="w-4 h-4" />
                <span>فحص نظر كمبيوتري</span>
              </button>

              <button
                type="button"
                onClick={() => setNewExamType('audiometry_hearing')}
                className={`py-2 px-3 rounded-xl border text-center font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                  newExamType === 'audiometry_hearing'
                    ? 'bg-emerald-600/30 border-emerald-500 text-emerald-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <Ear className="w-4 h-4" />
                <span>تخطيط سمع تخصصي</span>
              </button>
            </div>

            {newExamType === 'optics_computer' ? (
              <div className="space-y-2.5 bg-slate-950 p-3 rounded-2xl border border-slate-800">
                <span className="font-bold text-sky-400 block mb-1">قياسات العينين:</span>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-slate-400 text-[10px] mb-1">يمين SPH:</label>
                    <input
                      type="text"
                      value={examSphR}
                      onChange={(e) => setExamSphR(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-white font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-[10px] mb-1">يمين CYL:</label>
                    <input
                      type="text"
                      value={examCylR}
                      onChange={(e) => setExamCylR(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-white font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-[10px] mb-1">يمين AXIS:</label>
                    <input
                      type="text"
                      value={examAxisR}
                      onChange={(e) => setExamAxisR(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-white font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-slate-400 text-[10px] mb-1">يسار SPH:</label>
                    <input
                      type="text"
                      value={examSphL}
                      onChange={(e) => setExamSphL(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-white font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-[10px] mb-1">يسار CYL:</label>
                    <input
                      type="text"
                      value={examCylL}
                      onChange={(e) => setExamCylL(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-white font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-[10px] mb-1">يسار AXIS:</label>
                    <input
                      type="text"
                      value={examAxisL}
                      onChange={(e) => setExamAxisL(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-white font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="block text-slate-400 text-[10px] mb-1">المسافة بين الحدقتين (PD):</label>
                    <input
                      type="text"
                      value={examPD}
                      onChange={(e) => setExamPD(e.target.value)}
                      placeholder="64mm"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-white font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-[10px] mb-1">العدسات المقترحة:</label>
                    <input
                      type="text"
                      value={examLensRec}
                      onChange={(e) => setExamLensRec(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-white text-xs"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 bg-slate-950 p-3 rounded-2xl border border-slate-800">
                <span className="font-bold text-emerald-400 block mb-1">بيانات تخطيط السمع:</span>
                <div>
                  <label className="block text-slate-400 text-[10px] mb-1">درجة الفقدان السمعي:</label>
                  <select
                    value={earLossLevel}
                    onChange={(e) => setEarLossLevel(e.target.value as any)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-white text-xs cursor-pointer"
                  >
                    <option value="طبيعي">طبيعي</option>
                    <option value="بسيط">بسيط (Mild)</option>
                    <option value="متوسط">متوسط (Moderate)</option>
                    <option value="شديد">شديد (Severe)</option>
                    <option value="شديد جداً">شديد جداً (Profound)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 text-[10px] mb-1">السماعة الموصى بها:</label>
                  <input
                    type="text"
                    value={hearingAidRec}
                    onChange={(e) => setHearingAidRec(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-white text-xs"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 text-[10px] mb-1">نوع البطارية:</label>
                  <div className="grid grid-cols-4 gap-1.5 font-mono text-xs">
                    {(['10', '312', '13', '675'] as const).map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setBatteryType(b)}
                        className={`py-1.5 rounded-lg border text-center transition cursor-pointer ${
                          batteryType === b
                            ? 'bg-amber-600 border-amber-500 text-white font-bold'
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-slate-300 font-semibold mb-1 text-xs">ملاحظات الفاحص:</label>
              <textarea
                rows={2}
                value={examNotes}
                onChange={(e) => setExamNotes(e.target.value)}
                placeholder="توصيات الاستخدام، موعد المراجعة..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs"
              />
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowNewExamModal(false)}
                className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-2xl transition cursor-pointer text-xs"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 bg-gradient-to-r from-sky-600 to-teal-500 text-white font-bold rounded-2xl shadow-lg transition hover:from-sky-500 cursor-pointer text-xs active:scale-98"
              >
                حفظ التقرير الطبي
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
