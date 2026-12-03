import React, { useState, useEffect, useMemo } from 'react';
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
  Activity,
  Wallet,
  Receipt,
  DollarSign,
  Clock,
  Landmark,
  CreditCard,
  ShoppingBag
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { NumericInput } from '../ui/NumericInput';
import { PhoneContactInput } from '../ui/PhoneContactInput';
import {
  CustomerItem,
  PatientExamRecord,
  InvoiceRecord,
  BranchItem,
  CustomerGroupItem,
  CenterInfo,
  UserRole,
  ProductItem,
  CashTillItem,
  BankAccountItem,
  ReceiptVoucher,
  PaymentChannelType,
  PaymentTerm,
  ProductCategory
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
  products?: ProductItem[];
  cashTills?: CashTillItem[];
  bankAccounts?: BankAccountItem[];
  receipts?: ReceiptVoucher[];
  onAddCustomer: (cust: CustomerItem) => void;
  onAddExam: (exam: PatientExamRecord) => void;
  onAddInvoice?: (inv: InvoiceRecord) => void;
  onPayInvoiceInstallment?: (
    invoiceId: string,
    amountYER: number,
    channelType: 'صندوق_كاش' | 'حساب_مصرفي',
    tillId?: string,
    bankId?: string,
    notes?: string
  ) => void;
  onOpenReceipt?: (inv: InvoiceRecord) => void;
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
  products = [],
  cashTills = [],
  bankAccounts = [],
  receipts = [],
  onAddCustomer,
  onAddExam,
  onAddInvoice,
  onPayInvoiceInstallment,
  onOpenReceipt,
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
  const [custBranchId, setCustBranchId] = useState(branches[0]?.id || 'br-mabarzi-main');
  const [custReferredBy, setCustReferredBy] = useState('');
  const [custNotes, setCustNotes] = useState('');

  // Self-contained Customer Invoice issuance state (إصدار الفاتورة مباشرة من شاشة العملاء)
  const [showCustomerInvoiceModal, setShowCustomerInvoiceModal] = useState(false);
  const [invoiceTargetCustomer, setInvoiceTargetCustomer] = useState<CustomerItem | null>(null);
  const [invCategory, setInvCategory] = useState<ProductCategory>('optics');
  const [invIsCustom, setInvIsCustom] = useState(true);
  const [invCustomName, setInvCustomName] = useState('نظارة طبية كاملة (إطار + عدسات)');
  const [invCustomPrice, setInvCustomPrice] = useState<number>(18000);
  const [invQuantity, setInvQuantity] = useState<number>(1);
  const [invDiscount, setInvDiscount] = useState<number>(0);
  const [invPaid, setInvPaid] = useState<number>(18000);
  const [invPaymentTerm, setInvPaymentTerm] = useState<PaymentTerm>('نقداً');
  const [invChannel, setInvChannel] = useState<'صندوق_نقدي' | 'حساب_مصرفي'>('صندوق_نقدي');
  const activeBankAccounts = useMemo(
    () => bankAccounts.filter((b) => b.active !== false),
    [bankAccounts]
  );

  const [invTillId, setInvTillId] = useState(cashTills[0]?.id || '');
  const [invBankId, setInvBankId] = useState(activeBankAccounts[0]?.id || '');
  const [invNotes, setInvNotes] = useState('');

  // Self-contained Installment delivery state linking original invoice (توصيل قسط مع ذكر رقم الفاتورة الأصلية)
  const [selectedInvoiceForInstallment, setSelectedInvoiceForInstallment] = useState<InvoiceRecord | null>(null);
  const [installmentPayAmount, setInstallmentPayAmount] = useState<number>(0);
  const [installmentPayChannel, setInstallmentPayChannel] = useState<'صندوق_كاش' | 'حساب_مصرفي'>('صندوق_كاش');
  const [installmentTillId, setInstallmentTillId] = useState(cashTills[0]?.id || '');
  const [installmentBankId, setInstallmentBankId] = useState(activeBankAccounts[0]?.id || '');
  const [installmentNotes, setInstallmentNotes] = useState('');

  useEffect(() => {
    const firstActiveBankId = activeBankAccounts[0]?.id || '';
    if (!activeBankAccounts.some((b) => b.id === invBankId) && invBankId !== firstActiveBankId) {
      setInvBankId(firstActiveBankId);
    }
    if (!activeBankAccounts.some((b) => b.id === installmentBankId) && installmentBankId !== firstActiveBankId) {
      setInstallmentBankId(firstActiveBankId);
    }
  }, [activeBankAccounts, invBankId, installmentBankId]);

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
      phone: custPhone.trim() || center.phone,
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

    setCustName('');
    setCustPhone('');
    setCustReferredBy('');
    setCustNotes('');
    setShowAddCustomerModal(false);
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

  const linkedReceipts = selectedCustomer
    ? receipts.filter(
        (r) =>
          r.partyName.includes(selectedCustomer.name) ||
          (r.referenceInvoiceId && linkedInvoices.some((inv) => inv.invoiceNumber === r.referenceInvoiceId))
      )
    : [];

  // Open Direct New Invoice for a customer
  const handleOpenNewInvoiceForCustomer = (c: CustomerItem) => {
    setInvoiceTargetCustomer(c);
    setInvCustomName('نظارة طبية كاملة (إطار + عدسات)');
    setInvCustomPrice(18000);
    setInvQuantity(1);
    setInvDiscount(0);
    setInvPaid(18000);
    setInvPaymentTerm('نقداً');
    setInvNotes(`فاتورة مبيعات مباشرة للعميل (${c.name})`);
    setInvTillId(cashTills[0]?.id || '');
    setInvBankId(activeBankAccounts[0]?.id || '');
    setShowCustomerInvoiceModal(true);
  };

  // Submit Direct Customer Invoice
  const handleCreateCustomerInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceTargetCustomer || !onAddInvoice) return;

    const totalBefore = invCustomPrice * invQuantity;
    const finalTotal = Math.max(0, totalBefore - invDiscount);
    const finalPaid = Math.min(invPaid, finalTotal);
    const remaining = Math.max(0, finalTotal - finalPaid);
    const invoiceNum = `INV-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const branch = branches.find((b) => b.id === invoiceTargetCustomer.branchId) || branches[0];
    const till = cashTills.find((t) => t.id === invTillId) || cashTills[0];
    const bank = activeBankAccounts.find((b) => b.id === invBankId) || activeBankAccounts[0];

    const newInvoice: InvoiceRecord = {
      id: `inv-${Date.now()}`,
      invoiceNumber: invoiceNum,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      branchId: branch?.id || 'br-mabarzi-main',
      branchName: branch?.name || 'المركز الرئيسي - شارع الزبيري',
      customerName: invoiceTargetCustomer.name,
      customerPhone: invoiceTargetCustomer.phone,
      customerGroupId: invoiceTargetCustomer.groupId,
      customerGroupName: invoiceTargetCustomer.groupName,
      items: [
        {
          productId: `prod-${Date.now()}`,
          productName: invCustomName,
          category: invCategory,
          quantity: invQuantity,
          unitPriceYER: invCustomPrice,
          costPriceYER: Math.round(invCustomPrice * 0.5),
          totalYER: totalBefore
        }
      ],
      subtotalYER: totalBefore,
      discountYER: invDiscount,
      totalYER: finalTotal,
      paidYER: finalPaid,
      remainingYER: remaining,
      paymentTerm: invPaymentTerm,
      paymentChannelType: invChannel,
      cashTillId: invChannel === 'صندوق_نقدي' ? till?.id : undefined,
      cashTillName: invChannel === 'صندوق_نقدي' ? till?.name : undefined,
      bankAccountId: invChannel === 'حساب_مصرفي' ? bank?.id : undefined,
      bankAccountName: invChannel === 'حساب_مصرفي' ? bank?.bankName : undefined,
      paymentMethod: invChannel === 'حساب_مصرفي' ? 'كريمي/حوالة' : 'نقداً',
      status: 'قيد التجهيز في الورشة',
      notes: invNotes,
      isOpticsOrder: invCategory === 'optics',
      isAudiologyOrder: invCategory === 'audiology'
    };

    onAddInvoice(newInvoice);
    onShowToast(`تم إصدار الفاتورة رقم ${invoiceNum} للعميل ${invoiceTargetCustomer.name} بنجاح`, 'success');
    setInvNotes('');
    setShowCustomerInvoiceModal(false);
  };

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
      notes: examNotes || `فحص دوري مسجل لدى ${center.name}`,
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
    setExamNotes('');
    setShowNewExamModal(false);
  };

  // Share Clinical Report via WhatsApp
  const handleShareClinicalReport = (c: CustomerItem) => {
    const custExams = exams.filter((e) => e.patientName.includes(c.name) || e.phone === c.phone);
    const latestOptics = custExams.find((e) => e.optics);
    const latestAudio = custExams.find((e) => e.audiology);

    const rawPhone = c.phone?.replace(/\D/g, '') || '';
    const fallbackWa = (center.whatsapp || center.phone).replace(/\D/g, '') || '967770375650';
    const fullFallbackWa = fallbackWa.startsWith('967') ? fallbackWa : `967${fallbackWa}`;
    const targetPhone = rawPhone.length >= 9 ? (rawPhone.startsWith('967') ? rawPhone : `967${rawPhone}`) : fullFallbackWa;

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
      clinicalBody = `سجل العميل معتمد ومسجل لدى *${center.name}* (${center.address}).\nفئة العميل: ${c.groupName}\n`;
    }

    const message = `السلام عليكم ورحمة الله وبركاته 🌹
الأخ/ت الفاضل/ة: *${c.name}* المحترم

مرفق لكم التقرير الطبي الفني الصادر من:
*${center.name}* - ${center.address}
هاتف: ${center.phone} | واتساب: ${center.whatsapp || center.phone}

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
    <div className="space-y-4 pb-32 sm:pb-14 overflow-visible" style={{ touchAction: 'auto' }}>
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
            const totalPurchases = custInvoices.reduce((a, b) => a + (b.totalYER || 0), 0);
            const totalRemaining = custInvoices.reduce((a, b) => a + (b.remainingYER || 0), 0);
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

                  <div className="text-xs text-slate-400 space-y-1.5 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60">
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

                    {/* Financial Summary per Customer */}
                    <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-800/60 font-mono">
                      <span className="font-sans text-slate-400">إجمالي المشتريات:</span>
                      <span className="font-bold text-white">{totalPurchases.toLocaleString()} ر.ي</span>
                    </div>

                    {totalRemaining > 0 ? (
                      <div className="flex items-center justify-between text-[11px] font-mono bg-rose-950/40 p-1.5 rounded-lg border border-rose-500/30">
                        <span className="font-sans font-bold text-rose-300">متبقي دين (أقساط/آجل):</span>
                        <span className="font-black text-rose-300">{totalRemaining.toLocaleString()} ر.ي</span>
                      </div>
                    ) : custInvoices.length > 0 ? (
                      <div className="flex items-center justify-between text-[11px] text-emerald-400 font-sans">
                        <span>حالة الحساب:</span>
                        <span className="font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>خالص الحساب</span>
                        </span>
                      </div>
                    ) : null}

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

                {/* Footer Action Buttons: Direct Invoice, Installment, Clinical Profile */}
                <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                  <div className="grid grid-cols-2 gap-1.5">
                    {/* Direct New Invoice Button */}
                    <button
                      onClick={() => handleOpenNewInvoiceForCustomer(cust)}
                      className="min-h-[40px] px-2.5 bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-500 hover:to-teal-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1 shadow-md shadow-sky-950 transition cursor-pointer active:scale-95"
                      title="إصدار فاتورة جديدة للعميل مباشرة"
                    >
                      <Plus className="w-3.5 h-3.5 stroke-[3]" />
                      <span>🧾 إصدار فاتورة</span>
                    </button>

                    {/* Direct Installment Delivery Button if customer has pending balance */}
                    {totalRemaining > 0 ? (
                      <button
                        onClick={() => {
                          const invWithRemaining = custInvoices.find((i) => i.remainingYER > 0) || custInvoices[0];
                          if (invWithRemaining) {
                            setSelectedInvoiceForInstallment(invWithRemaining);
                            setInstallmentPayAmount((invWithRemaining as any).installmentPlan?.amountPerPaymentYER || invWithRemaining.remainingYER);
                            setInstallmentNotes(`سداد قسط عن الفاتورة الأصلية (${invWithRemaining.invoiceNumber})`);
                            setInstallmentTillId(invWithRemaining.cashTillId || cashTills[0]?.id || '');
                            setInstallmentBankId(
                              invWithRemaining.bankAccountId && activeBankAccounts.some((b) => b.id === invWithRemaining.bankAccountId)
                                ? invWithRemaining.bankAccountId
                                : (activeBankAccounts[0]?.id || '')
                            );
                          }
                        }}
                        className="min-h-[40px] px-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1 shadow-md shadow-emerald-950 transition cursor-pointer active:scale-95"
                        title="توصيل قسط وتسجيل سند قبض رسمي يذكر الفاتورة الأصلية"
                      >
                        <Wallet className="w-3.5 h-3.5 text-emerald-200" />
                        <span>💵 توصيل قسط</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => handleOpenClinicalProfile(cust)}
                        className="min-h-[40px] px-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs flex items-center justify-center gap-1 transition cursor-pointer active:scale-95"
                        title="عرض الملف الطبي والسريري"
                      >
                        <Stethoscope className="w-3.5 h-3.5 text-sky-400" />
                        <span>الملف السريري</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {totalRemaining > 0 && (
                      <button
                        onClick={() => handleOpenClinicalProfile(cust)}
                        className="flex-1 min-h-[38px] px-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs flex items-center justify-center gap-1 transition cursor-pointer active:scale-95"
                        title="عرض الملف الطبي والسريري"
                      >
                        <Stethoscope className="w-3.5 h-3.5 text-sky-400" />
                        <span>الملف الطبي</span>
                      </button>
                    )}

                    <button
                      onClick={() => handleShareClinicalReport(cust)}
                      className="min-h-[38px] px-3 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 rounded-xl transition cursor-pointer active:scale-95 flex items-center justify-center"
                      title="مشاركة التقرير عبر واتساب"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handlePrintClinicalReport(cust)}
                      className="min-h-[38px] px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-xl transition cursor-pointer active:scale-95 flex items-center justify-center"
                      title="طباعة التقرير الطبي"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                  </div>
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
        hasUnsavedChanges={Boolean(
          custName.trim() || custPhone.trim() || custReferredBy.trim() || custNotes.trim()
        )}
        title="إضافة عميل جديد للمركز"
        subtitle="تسجيل بيانات المريض وربطه بفرعه والمجموعة الإدارية"
        icon={<Users className="w-4 h-4 text-sky-400" />}
        maxWidth="md"
      >
        <form onSubmit={handleCreateCustomer} className="space-y-4 text-right text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1 text-xs">اسم العميل / المريض الكامل:</label>
            <input
              type="text"
              required
              value={custName}
              onChange={(e) => setCustName(e.target.value)}
              placeholder="مثال: يحيى صالح الحيمي"
              className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:border-sky-500 font-bold"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-slate-300 font-semibold mb-1 text-xs">رقم الهاتف / الواتساب:</label>
              <PhoneContactInput
                value={custPhone}
                onChange={setCustPhone}
                onSelectContact={(c) => {
                  setCustPhone(c.phone);
                  if (!custName.trim() && c.name) {
                    setCustName(c.name);
                  }
                }}
                onToast={onShowToast}
                placeholder="770000000"
                className="min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-sky-500 font-bold"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1 text-xs">فئة ومجموعة العميل:</label>
              <select
                value={custGroupId}
                onChange={(e) => setCustGroupId(e.target.value)}
                className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-bold cursor-pointer"
              >
                {customerGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-slate-300 font-semibold mb-1 text-xs">الفرع التابع له:</label>
              <select
                value={custBranchId}
                onChange={(e) => setCustBranchId(e.target.value)}
                className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-bold cursor-pointer"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1 text-xs">المنسوب / الطبيب المحول:</label>
              <input
                type="text"
                value={custReferredBy}
                onChange={(e) => setCustReferredBy(e.target.value)}
                placeholder="مثال: د. خالد - استشاري عيون أو نقابة المعلمين"
                className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1 text-xs">ملاحظات سريرية أو تفضيلات:</label>
            <textarea
              rows={2}
              value={custNotes}
              onChange={(e) => setCustNotes(e.target.value)}
              placeholder="تاريخ مرضي، حساسية الضوء، شكوى ضعف السمع في المجالس..."
              className="w-full min-h-[46px] bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="flex gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setShowAddCustomerModal(false)}
              className="min-h-[46px] px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-2xl transition cursor-pointer text-xs"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[46px] bg-gradient-to-r from-sky-600 to-teal-500 text-white font-bold rounded-2xl shadow-lg transition hover:from-sky-500 cursor-pointer text-xs active:scale-98"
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

            {/* Tab 3: Customer Invoices & Paid Receipts (شامل الفواتير وتوصيل الأقساط وسندات القبض) */}
            {clinicalActiveTab === 'invoices' && (
              <div className="space-y-4">
                {/* Customer Account Summary Header */}
                <div className="p-3 bg-gradient-to-r from-slate-900 to-slate-950 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                  <div className="grid grid-cols-3 gap-2 flex-1 text-center font-mono text-xs">
                    <div className="p-2 bg-slate-950/80 rounded-xl border border-slate-800">
                      <span className="text-[10px] text-slate-400 block font-sans">إجمالي الفواتير</span>
                      <span className="font-bold text-white text-xs">
                        {linkedInvoices.reduce((a, b) => a + (b.totalYER || 0), 0).toLocaleString()} ر.ي
                      </span>
                    </div>
                    <div className="p-2 bg-emerald-950/30 rounded-xl border border-emerald-500/30">
                      <span className="text-[10px] text-emerald-400 block font-sans">إجمالي الواصل</span>
                      <span className="font-bold text-emerald-300 text-xs">
                        {linkedInvoices.reduce((a, b) => a + (b.paidYER || 0), 0).toLocaleString()} ر.ي
                      </span>
                    </div>
                    <div className="p-2 bg-rose-950/30 rounded-xl border border-rose-500/30">
                      <span className="text-[10px] text-rose-300 block font-sans font-bold">المتبقي (ذمة)</span>
                      <span className="font-black text-rose-300 text-xs">
                        {linkedInvoices.reduce((a, b) => a + (b.remainingYER || 0), 0).toLocaleString()} ر.ي
                      </span>
                    </div>
                  </div>

                  {selectedCustomer && (
                    <button
                      type="button"
                      onClick={() => handleOpenNewInvoiceForCustomer(selectedCustomer)}
                      className="min-h-[42px] px-3.5 bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md shadow-sky-600/30 transition cursor-pointer active:scale-95 shrink-0"
                    >
                      <Plus className="w-4 h-4 stroke-[3]" />
                      <span>إصدار فاتورة جديدة للعميل</span>
                    </button>
                  )}
                </div>

                {/* Invoices List */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-white text-xs flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-sky-400" />
                      <span>فواتير ومشتريات العميل:</span>
                    </h4>
                    <span className="text-[10px] text-slate-400">({linkedInvoices.length} فاتورة)</span>
                  </div>

                  {linkedInvoices.length === 0 ? (
                    <div className="p-6 text-center bg-slate-950/60 rounded-2xl border border-slate-800 text-slate-500 text-xs">
                      لا توجد فواتير سابقة لهذا العميل. يمكنك إصدار فاتورة الآن مباشرة.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {linkedInvoices.map((inv) => (
                        <div
                          key={inv.id}
                          className="p-3 bg-slate-950/90 rounded-2xl border border-slate-800 hover:border-slate-700 transition space-y-2 text-xs"
                        >
                          <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                            <div className="flex items-center gap-2">
                              <span className="font-bold font-mono text-white text-sm">{inv.invoiceNumber}</span>
                              <span className="text-[10px] text-slate-400 font-sans">{inv.createdAt || ''}</span>
                              <Badge variant={inv.remainingYER === 0 ? 'emerald' : 'amber'}>
                                {inv.remainingYER === 0 ? 'خالص' : inv.paymentTerm}
                              </Badge>
                            </div>
                            <span className="text-[10px] text-sky-400 font-semibold">{inv.status}</span>
                          </div>

                          {/* Items summary */}
                          <div className="text-[11px] text-slate-300">
                            {inv.items.map((it, idx) => (
                              <span key={idx} className="block truncate">
                                • {it.productName} (الكمية: {it.quantity})
                              </span>
                            ))}
                          </div>

                          {/* Financials & Actions */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-slate-800/60 font-mono">
                            <div className="flex items-center gap-3 text-xs">
                              <div>
                                <span className="text-[10px] text-slate-400 block font-sans">الإجمالي:</span>
                                <span className="font-bold text-white">{inv.totalYER.toLocaleString()} ر.ي</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-emerald-400 block font-sans">الواصل:</span>
                                <span className="font-bold text-emerald-300">{inv.paidYER.toLocaleString()} ر.ي</span>
                              </div>
                              {inv.remainingYER > 0 && (
                                <div>
                                  <span className="text-[10px] text-rose-400 block font-sans font-bold">المتبقي:</span>
                                  <span className="font-black text-rose-300">{inv.remainingYER.toLocaleString()} ر.ي</span>
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 self-end sm:self-auto">
                              {inv.remainingYER > 0 && onPayInvoiceInstallment && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedInvoiceForInstallment(inv);
                                    setInstallmentPayAmount((inv as any).installmentPlan?.amountPerPaymentYER || inv.remainingYER);
                                    setInstallmentNotes(`سداد قسط عن الفاتورة الأصلية (${inv.invoiceNumber})`);
                                    setInstallmentTillId(inv.cashTillId || cashTills[0]?.id || '');
                                    setInstallmentBankId(
                                      inv.bankAccountId && activeBankAccounts.some((b) => b.id === inv.bankAccountId)
                                        ? inv.bankAccountId
                                        : (activeBankAccounts[0]?.id || '')
                                    );
                                  }}
                                  className="min-h-[36px] px-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1 cursor-pointer active:scale-95 shadow-md shadow-emerald-950"
                                  title="توصيل قسط وتوليد سند قبض رسمي"
                                >
                                  <Wallet className="w-3.5 h-3.5" />
                                  <span>💵 توصيل قسط</span>
                                </button>
                              )}

                              {onOpenReceipt && (
                                <button
                                  type="button"
                                  onClick={() => onOpenReceipt(inv)}
                                  className="min-h-[36px] px-2.5 bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700 rounded-xl font-bold text-xs flex items-center gap-1 cursor-pointer active:scale-95"
                                  title="معاينة وطباعة الفاتورة الحرارية"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                  <span>السند الحراري</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Paid Receipt Vouchers Linked to Invoices */}
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-white text-xs flex items-center gap-1.5">
                      <Receipt className="w-4 h-4 text-emerald-400" />
                      <span>سندات القبض المسددة للعميل (سندات رسمية مربوطة بالفواتير الأصلية):</span>
                    </h4>
                    <span className="text-[10px] text-slate-400">({linkedReceipts.length} سند)</span>
                  </div>

                  {linkedReceipts.length === 0 ? (
                    <div className="p-4 text-center bg-slate-950/40 rounded-2xl border border-slate-800/80 text-slate-500 text-xs">
                      لا توجد سندات قبض مسجلة لهذا العميل حتى الآن.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {linkedReceipts.map((rcv) => (
                        <div
                          key={rcv.id}
                          className="p-3 bg-slate-950/80 rounded-2xl border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold font-mono text-emerald-300">{rcv.voucherNumber}</span>
                              <span className="text-[10px] text-slate-400 font-sans">{rcv.date}</span>
                              <Badge variant="emerald">سند قبض رسمي</Badge>
                            </div>

                            {/* Explicit reference to original invoice number */}
                            {rcv.referenceInvoiceId && (
                              <div className="flex items-center gap-1.5 text-[11px] text-amber-300 font-mono">
                                <span className="font-sans text-slate-400">رقم الفاتورة الأصلية (مرجع السداد):</span>
                                <span className="font-bold bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                                  {rcv.referenceInvoiceId}
                                </span>
                              </div>
                            )}

                            {rcv.notes && (
                              <p className="text-[11px] text-slate-400">{rcv.notes}</p>
                            )}
                          </div>

                          <div className="text-left font-mono self-end sm:self-auto shrink-0">
                            <span className="font-black text-emerald-300 text-sm block">
                              {rcv.amountYER.toLocaleString()} ر.ي
                            </span>
                            <span className="text-[10px] text-slate-500 font-sans block">
                              {rcv.channelDestination || 'صندوق الفرع'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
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
          hasUnsavedChanges={Boolean(examNotes.trim())}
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

      {/* Modal 4: Direct New Invoice Form for Customer (إصدار فاتورة مباشرة للعميل) */}
      {showCustomerInvoiceModal && invoiceTargetCustomer && (
        <Modal
          isOpen={showCustomerInvoiceModal}
          onClose={() => setShowCustomerInvoiceModal(false)}
          hasUnsavedChanges={Boolean(
            invDiscount > 0 || (invCustomName && invCustomName !== 'نظارة طبية كاملة (إطار + عدسات)')
          )}
          title={`إصدار فاتورة جديدة للعميل: ${invoiceTargetCustomer.name}`}
          subtitle={`هاتف: ${invoiceTargetCustomer.phone} | الفرع: ${invoiceTargetCustomer.branchName}`}
          icon={<ShoppingBag className="w-5 h-5 text-sky-400" />}
          maxWidth="lg"
        >
          <form onSubmit={handleCreateCustomerInvoice} className="space-y-4 text-right select-none" dir="rtl">
            {/* Customer Identification Box */}
            <div className="p-3 bg-slate-950 rounded-2xl border border-sky-500/30 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center font-bold">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-white block">{invoiceTargetCustomer.name}</span>
                  <span className="text-[10px] text-slate-400 font-mono">{invoiceTargetCustomer.phone}</span>
                </div>
              </div>
              <Badge variant="purple">{invoiceTargetCustomer.groupName}</Badge>
            </div>

            {/* Category Toggle */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-300">تصنيف الصنف:</label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'optics', label: 'بصريات ونظارات', icon: '👓' },
                    { id: 'audiology', label: 'سمعيات وسماعات', icon: '🦻' },
                    { id: 'services', label: 'فحوصات وخدمات', icon: '🔬' }
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setInvCategory(cat.id as ProductCategory);
                      if (cat.id === 'optics') {
                        setInvCustomName('نظارة طبية كاملة (إطار + عدسات)');
                        setInvCustomPrice(18000);
                        setInvPaid(18000);
                      } else if (cat.id === 'audiology') {
                        setInvCustomName('سماعة رقمية داخل الأذن CIC');
                        setInvCustomPrice(75000);
                        setInvPaid(75000);
                      } else {
                        setInvCustomName('فحص نظر كمبيوتري شامل');
                        setInvCustomPrice(3000);
                        setInvPaid(3000);
                      }
                    }}
                    className={`min-h-[46px] p-2 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer ${
                      invCategory === cat.id
                        ? 'bg-sky-600/30 border-sky-500 text-sky-300 shadow-md'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <span>{cat.icon}</span>
                    <span>{cat.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Item description & Price */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <div className="sm:col-span-2">
                <label className="block text-slate-300 font-semibold mb-1">اسم الصنف أو الخدمة:</label>
                <input
                  type="text"
                  required
                  value={invCustomName}
                  onChange={(e) => setInvCustomName(e.target.value)}
                  className="w-full min-h-[46px] bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-xs focus:outline-none focus:border-sky-500 font-bold"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">سعر الوحدة (ر.ي):</label>
                <NumericInput
                  min={0}
                  required
                  value={invCustomPrice}
                  onValueChange={(price) => {
                    setInvCustomPrice(price);
                    setInvPaid(price * invQuantity - invDiscount);
                  }}
                  className="w-full min-h-[46px] bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-mono text-sm font-bold focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            {/* Quantity, Discount, Total Calculation */}
            <div className="grid grid-cols-3 gap-2 text-xs font-mono">
              <div>
                <label className="block text-slate-300 font-sans font-semibold mb-1">الكمية:</label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      const q = Math.max(1, invQuantity - 1);
                      setInvQuantity(q);
                      setInvPaid(Math.max(0, invCustomPrice * q - invDiscount));
                    }}
                    className="w-11 h-11 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-white font-bold text-lg flex items-center justify-center cursor-pointer active:scale-95"
                  >
                    -
                  </button>
                  <NumericInput
                    min={1}
                    emptyValue={1}
                    value={invQuantity}
                    onValueChange={(val) => {
                      const q = Math.max(1, val || 1);
                      setInvQuantity(q);
                      setInvPaid(Math.max(0, invCustomPrice * q - invDiscount));
                    }}
                    className="w-full h-11 bg-slate-900 border border-slate-800 rounded-xl text-center text-white text-sm font-bold focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const q = invQuantity + 1;
                      setInvQuantity(q);
                      setInvPaid(Math.max(0, invCustomPrice * q - invDiscount));
                    }}
                    className="w-11 h-11 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-white font-bold text-lg flex items-center justify-center cursor-pointer active:scale-95"
                  >
                    +
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-sans font-semibold mb-1">الخصم (ر.ي):</label>
                <NumericInput
                  min={0}
                  value={invDiscount}
                  onValueChange={(disc) => {
                    setInvDiscount(disc);
                    setInvPaid(Math.max(0, invCustomPrice * invQuantity - disc));
                  }}
                  placeholder="0"
                  className="w-full min-h-[44px] bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white text-sm font-bold focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-sans font-semibold mb-1">صافي الإجمالي:</label>
                <div className="w-full min-h-[44px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sky-400 text-sm font-black flex items-center justify-center">
                  {Math.max(0, invCustomPrice * invQuantity - invDiscount).toLocaleString()} ر.ي
                </div>
              </div>
            </div>

            {/* Payment Terms & Paid Amount */}
            <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-2xl space-y-2.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">شروط السداد:</label>
                  <div className="grid grid-cols-3 gap-1">
                    {(['نقداً', 'أجل', 'دفعات مجدولة'] as const).map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => {
                          setInvPaymentTerm(term);
                          if (term === 'نقداً') {
                            setInvPaid(Math.max(0, invCustomPrice * invQuantity - invDiscount));
                          } else if (term === 'أجل') {
                            setInvPaid(0);
                          } else {
                            setInvPaid(Math.round((invCustomPrice * invQuantity - invDiscount) / 2));
                          }
                        }}
                        className={`min-h-[42px] px-2 rounded-xl border text-center font-bold text-xs transition cursor-pointer active:scale-95 ${
                          invPaymentTerm === term
                            ? 'bg-sky-600/30 border-sky-500 text-sky-300 shadow-sm'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">المبلغ الواصل مقدماً (ر.ي):</label>
                  <NumericInput
                    min={0}
                    max={Math.max(0, invCustomPrice * invQuantity - invDiscount)}
                    value={invPaid}
                    onValueChange={(val) => setInvPaid(val)}
                    className="w-full min-h-[42px] bg-slate-900 border border-emerald-500/40 rounded-xl px-3 py-2 text-emerald-300 font-mono text-sm font-bold focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Payment Channel: Cash Till or Bank Account */}
              <div className="pt-1 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">جهة القبض المالي:</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setInvChannel('صندوق_نقدي')}
                      className={`min-h-[42px] px-2 rounded-xl border font-bold text-xs flex items-center justify-center gap-1 cursor-pointer transition active:scale-95 ${
                        invChannel === 'صندوق_نقدي'
                          ? 'bg-emerald-600/30 border-emerald-500 text-emerald-300 shadow-sm'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      <Wallet className="w-3.5 h-3.5" />
                      <span>صندوق نقدي</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setInvChannel('حساب_مصرفي')}
                      className={`min-h-[42px] px-2 rounded-xl border font-bold text-xs flex items-center justify-center gap-1 cursor-pointer transition active:scale-95 ${
                        invChannel === 'حساب_مصرفي'
                          ? 'bg-sky-600/30 border-sky-500 text-sky-300 shadow-sm'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      <Landmark className="w-3.5 h-3.5" />
                      <span>حساب بنكي</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    {invChannel === 'صندوق_نقدي' ? 'اختر صندوق الفرع:' : 'اختر الحساب البنكي:'}
                  </label>
                  {invChannel === 'صندوق_نقدي' ? (
                    <select
                      value={invTillId}
                      onChange={(e) => setInvTillId(e.target.value)}
                      className="w-full min-h-[42px] bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs font-bold cursor-pointer"
                    >
                      {cashTills.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <select
                      value={invBankId}
                      onChange={(e) => setInvBankId(e.target.value)}
                      className="w-full min-h-[42px] bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs font-bold cursor-pointer"
                    >
                      {activeBankAccounts.length === 0 ? (
                        <option value="">لا توجد حسابات مصرفية مفعّلة حالياً</option>
                      ) : (
                        activeBankAccounts.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.bankName}
                          </option>
                        ))
                      )}
                    </select>
                  )}
                </div>
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-slate-300 font-semibold mb-1 text-xs">ملاحظات الفاتورة:</label>
              <input
                type="text"
                value={invNotes}
                onChange={(e) => setInvNotes(e.target.value)}
                placeholder="ملاحظات تسليم، مواصفات طبية..."
                className="w-full min-h-[46px] bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-white text-xs focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* Submit & Cancel */}
            <div className="pt-2 flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 min-h-[48px] bg-gradient-to-r from-sky-600 via-teal-600 to-emerald-600 hover:from-sky-500 text-white font-black rounded-2xl text-sm shadow-lg shadow-sky-950 flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition"
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>حفظ وإصدار الفاتورة للعميل</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCustomerInvoiceModal(false)}
                className="min-h-[48px] px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-2xl text-xs cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal 5: Touch-Optimized Installment Delivery Modal (توصيل قسط مع ذكر الفاتورة الأصلية) */}
      {selectedInvoiceForInstallment && (
        <Modal
          isOpen={!!selectedInvoiceForInstallment}
          onClose={() => setSelectedInvoiceForInstallment(null)}
          hasUnsavedChanges={Boolean(installmentNotes.trim())}
          title={`توصيل قسط: ${selectedInvoiceForInstallment.customerName}`}
          subtitle={`رقم الفاتورة الأصلية: ${selectedInvoiceForInstallment.invoiceNumber}`}
          icon={<Wallet className="w-5 h-5 text-emerald-400" />}
          maxWidth="md"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!selectedInvoiceForInstallment || !onPayInvoiceInstallment) return;
              if (installmentPayAmount <= 0) {
                onShowToast('يرجى تحديد مبلغ سداد صحيح أكبر من الصفر', 'error');
                return;
              }
              onPayInvoiceInstallment(
                selectedInvoiceForInstallment.id,
                installmentPayAmount,
                installmentPayChannel,
                installmentPayChannel === 'صندوق_كاش' ? installmentTillId : undefined,
                installmentPayChannel === 'حساب_مصرفي' ? installmentBankId : undefined,
                installmentNotes
              );
              const nextPaid = selectedInvoiceForInstallment.paidYER + installmentPayAmount;
              const nextRemaining = Math.max(0, selectedInvoiceForInstallment.totalYER - nextPaid);
              setSelectedInvoiceForInstallment({
                ...selectedInvoiceForInstallment,
                paidYER: nextPaid,
                remainingYER: nextRemaining
              });
              setInstallmentPayAmount(nextRemaining);
              setInstallmentNotes('');
            }}
            className="space-y-4 text-right select-none"
            dir="rtl"
          >
            {/* Prominent High-Contrast Original Invoice Callout Box */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-950/60 to-slate-900 border-2 border-emerald-500/40 shadow-inner space-y-2">
              <div className="flex items-center justify-between border-b border-emerald-500/30 pb-2">
                <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-emerald-400" />
                  <span>بيانات الفاتورة الأصلية (مرجع السداد):</span>
                </span>
                <span className="font-mono font-black text-sm text-amber-300 bg-amber-500/10 px-2.5 py-0.5 rounded-lg border border-amber-500/30">
                  {selectedInvoiceForInstallment.invoiceNumber}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center font-mono tabular-nums text-xs">
                <div className="p-2 bg-slate-950/80 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block font-sans">إجمالي الفاتورة</span>
                  <span className="font-bold text-white text-xs">{selectedInvoiceForInstallment.totalYER.toLocaleString()}</span>
                  <span className="text-[9px] text-slate-500 font-sans block">ر.ي</span>
                </div>
                <div className="p-2 bg-slate-950/80 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-emerald-400 block font-sans">الواصل سابقاً</span>
                  <span className="font-bold text-emerald-300 text-xs">{selectedInvoiceForInstallment.paidYER.toLocaleString()}</span>
                  <span className="text-[9px] text-slate-500 font-sans block">ر.ي</span>
                </div>
                <div className="p-2 bg-rose-950/40 rounded-xl border border-rose-500/30">
                  <span className="text-[10px] text-rose-300 block font-sans font-bold">المتبقي حالياً</span>
                  <span className="font-black text-rose-300 text-xs">{selectedInvoiceForInstallment.remainingYER.toLocaleString()}</span>
                  <span className="text-[9px] text-rose-400 font-sans block">ر.ي</span>
                </div>
              </div>
            </div>

            {/* Quick-Touch Payment Amount Chips */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-200">
                مبلغ القسط المسدد حالياً (ر.ي):
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => setInstallmentPayAmount(selectedInvoiceForInstallment.remainingYER)}
                  className="min-h-[42px] px-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1 active:scale-95 cursor-pointer"
                >
                  <span>سداد كامل (100%)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInstallmentPayAmount(Math.round(selectedInvoiceForInstallment.remainingYER / 2))}
                  className="min-h-[42px] px-2 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-sky-300 font-bold text-xs flex items-center justify-center gap-1 active:scale-95 cursor-pointer"
                >
                  <span>نصف المبلغ (50%)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInstallmentPayAmount(Math.min(selectedInvoiceForInstallment.remainingYER, 10000))}
                  className="min-h-[42px] px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold font-mono text-xs flex items-center justify-center active:scale-95 cursor-pointer"
                >
                  <span>10,000 ر.ي</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInstallmentPayAmount(Math.min(selectedInvoiceForInstallment.remainingYER, 20000))}
                  className="min-h-[42px] px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold font-mono text-xs flex items-center justify-center active:scale-95 cursor-pointer"
                >
                  <span>20,000 ر.ي</span>
                </button>
              </div>

              {/* Large Touch Input for Mobile Numpad */}
              <div className="relative mt-2">
                <NumericInput
                  min={1}
                  max={selectedInvoiceForInstallment.remainingYER}
                  value={installmentPayAmount}
                  onValueChange={(val) => setInstallmentPayAmount(Math.min(selectedInvoiceForInstallment.remainingYER, val))}
                  placeholder="0"
                  className="w-full min-h-[50px] bg-slate-900 border-2 border-emerald-500/50 rounded-2xl px-4 py-2.5 text-white font-mono text-lg font-black text-center focus:outline-none focus:ring-4 focus:ring-emerald-500/30"
                />
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-400">
                  ريال يمني
                </span>
              </div>

              {/* Balance after payment preview */}
              <div className="flex items-center justify-between text-xs px-2 pt-1 text-slate-400 font-mono">
                <span>المتبقي في ذمة العميل بعد هذا السداد:</span>
                <span className="font-bold text-white">
                  {Math.max(0, selectedInvoiceForInstallment.remainingYER - installmentPayAmount).toLocaleString()} ر.ي
                </span>
              </div>
            </div>

            {/* Payment Destination Channel: Cash Till or Bank Account */}
            <div className="space-y-2 pt-1">
              <label className="block text-xs font-bold text-slate-200">جهة التوريد المالية:</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setInstallmentPayChannel('صندوق_كاش')}
                  className={`min-h-[46px] p-2.5 rounded-xl border flex items-center justify-center gap-2 font-bold text-xs transition active:scale-95 cursor-pointer ${
                    installmentPayChannel === 'صندوق_كاش'
                      ? 'bg-emerald-600/30 border-emerald-500 text-emerald-300 shadow-md'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <Wallet className="w-4 h-4" />
                  <span>صندوق نقدي (كاش)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setInstallmentPayChannel('حساب_مصرفي')}
                  className={`min-h-[46px] p-2.5 rounded-xl border flex items-center justify-center gap-2 font-bold text-xs transition active:scale-95 cursor-pointer ${
                    installmentPayChannel === 'حساب_مصرفي'
                      ? 'bg-sky-600/30 border-sky-500 text-sky-300 shadow-md'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <Landmark className="w-4 h-4" />
                  <span>حساب مصرفي / كريمي</span>
                </button>
              </div>

              {installmentPayChannel === 'صندوق_كاش' ? (
                <select
                  value={installmentTillId}
                  onChange={(e) => setInstallmentTillId(e.target.value)}
                  className="w-full min-h-[46px] bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs font-bold cursor-pointer"
                >
                  {cashTills.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  value={installmentBankId}
                  onChange={(e) => setInstallmentBankId(e.target.value)}
                  className="w-full min-h-[46px] bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs font-bold cursor-pointer"
                >
                  {activeBankAccounts.length === 0 ? (
                    <option value="">لا توجد حسابات مصرفية مفعّلة حالياً</option>
                  ) : (
                    activeBankAccounts.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.bankName}
                      </option>
                    ))
                  )}
                </select>
              )}
            </div>

            {/* Notes with Original Invoice number clearly stated */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                ملاحظات سند القبض الرسمي:
              </label>
              <input
                type="text"
                value={installmentNotes}
                onChange={(e) => setInstallmentNotes(e.target.value)}
                placeholder="سداد قسط..."
                className="w-full min-h-[46px] bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-white text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Confirm & Generate Receipt Button */}
            <div className="pt-2 flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 min-h-[48px] bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-500 text-white font-black rounded-2xl text-sm shadow-lg shadow-emerald-950 flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-200" />
                <span>تأكيد سداد القسط وتوليد سند القبض 🖨️</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedInvoiceForInstallment(null)}
                className="min-h-[48px] px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-2xl text-xs cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
