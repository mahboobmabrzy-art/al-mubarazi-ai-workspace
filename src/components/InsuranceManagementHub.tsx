import React, { useState } from 'react';
import {
  InsuranceCompany,
  PatientMedicalRecord,
  OpticsEyeExam,
  AudiologyExam,
  SystemUserRole,
  BranchInfo,
  ROLE_PERMISSIONS_CONFIG
} from '../types';
import {
  ShieldCheck,
  Building2,
  User,
  Phone,
  Search,
  Plus,
  FileText,
  Calculator,
  Printer,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Percent,
  DollarSign,
  FileSpreadsheet,
  Share2,
  Sparkles,
  Eye,
  Volume2,
  Stethoscope,
  Activity,
  HeartPulse,
  Send,
  X,
  Layers,
  ChevronDown,
  Filter,
  Check,
  Calendar,
  CreditCard,
  Building,
  MessageCircle
} from 'lucide-react';

interface InsuranceManagementHubProps {
  currentUserType: SystemUserRole;
  branches: BranchInfo[];
  onNavigateToPOS?: () => void;
}

export const InsuranceManagementHub: React.FC<InsuranceManagementHubProps> = ({
  currentUserType,
  branches,
  onNavigateToPOS
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'patients' | 'companies' | 'calculator' | 'claims'>('patients');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCompanyFilter, setSelectedCompanyFilter] = useState<string>('الكل');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('الكل');

  // Initial Insurance Companies
  const [companies, setCompanies] = useState<InsuranceCompany[]>([
    {
      id: 'ins-01',
      name: 'الشركة المتحدة للتأمين (UIC)',
      code: 'UIC-YEMEN',
      defaultDiscountPercent: 15,
      defaultCopayPercent: 20,
      contactPerson: 'د. خالد الريمي (مسؤول الموافقات)',
      phone: '777123456',
      activeClaimsCount: 14,
      accountCode: '110401-INS-UNITED',
      policyNotes: 'تغطية شاملة لفحص النظر الكمبيوتري والعدسات ضد الكسر وسماعات ReSound بنسبة تحمل 20%',
      status: 'نشط'
    },
    {
      id: 'ins-02',
      name: 'شركة التأمين اليمنية (YIC)',
      code: 'YIC-SANAA',
      defaultDiscountPercent: 10,
      defaultCopayPercent: 25,
      contactPerson: 'أ. طارق الأكوع',
      phone: '771987654',
      activeClaimsCount: 8,
      accountCode: '110402-INS-YEMENIA',
      policyNotes: 'تغطية العدسات الطبية والنظارات الشمسية الطبية بحد أقصى 60,000 ريال',
      status: 'نشط'
    },
    {
      id: 'ins-03',
      name: 'شركة التأمين الإسلامية (Trust)',
      code: 'TIIC-ISLAMIC',
      defaultDiscountPercent: 12,
      defaultCopayPercent: 15,
      contactPerson: 'م. عصام الحاشدي',
      phone: '775554433',
      activeClaimsCount: 6,
      accountCode: '110403-INS-ISLAMIC',
      policyNotes: 'تغطية متميزة لخدمات السمعيات وتخطيط السمع وسماعات الأذن الرقمية بنسبة تحمل 15%',
      status: 'نشط'
    },
    {
      id: 'ins-04',
      name: 'صندوق التأمين الصحي لنقابة الأطباء',
      code: 'MED-UNION',
      defaultDiscountPercent: 20,
      defaultCopayPercent: 10,
      contactPerson: 'د. نجيب الصبري',
      phone: '733221100',
      activeClaimsCount: 5,
      accountCode: '110404-INS-DOCTORS',
      policyNotes: 'خصم خاص 20% وتحمل رمزي 10% للأطباء ومنتسبي نقابة المهن الطبية',
      status: 'نشط'
    }
  ]);

  // Initial Patients Medical Records
  const [patients, setPatients] = useState<PatientMedicalRecord[]>([
    {
      id: 'rec-01',
      recordNumber: 'MRN-2026-0412',
      patientName: 'د. مروان الشامي',
      patientPhone: '771234567',
      age: 42,
      gender: 'ذكر',
      insuranceCompanyId: 'ins-01',
      insuranceCompanyName: 'الشركة المتحدة للتأمين (UIC)',
      insuranceCardNumber: 'UIC-889102-A',
      approvalReferenceNo: 'APR-2026-7781',
      approvalDate: '2026/09/29',
      approvalExpiryDate: '2026/10/29',
      deliveryDate: '2026/09/30',
      deliveryStatus: 'جاهز للتسليم بالفرع',
      deliveryNotes: 'تم تجهيز العدسات النانوية وقصها بالمعمل الآلي وجاهزة للاستلام في فرع الزبيري',
      procedureCode: 'OPT-LNS-PREMIUM',
      recordType: 'بصريات (كشف نظر)',
      opticsExam: {
        sphRight: '-2.25',
        cylRight: '-0.75',
        axisRight: '90°',
        sphLeft: '-2.50',
        cylLeft: '-1.00',
        axisLeft: '85°',
        addPower: '+1.50',
        pupillaryDistance: '64mm',
        recommendedLens: 'عدسات حماية شاشات Blue-Cut نانوية ضد الخدش'
      },
      clinicalNotes: 'إجهاد عيني متكرر أمام شاشات الحاسوب، تم وصف عدسات حماية ليزر نانوية مع طبقة AR مزدوجة.',
      diagnosingSpecialist: 'د. وليد المبرزي (استشاري بصريات)',
      date: '2026/09/29',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      grossAmountYER: 45000,
      discountPercent: 15,
      discountAmountYER: 6750,
      copayPercent: 20,
      patientCopayYER: 7650,
      insuranceClaimYER: 30600,
      approvalStatus: 'معتمد',
      claimPaymentStatus: 'قيد التحصيل',
      invoiceLinkedNo: 'INV-2026-0891',
      syncedToGoogleSheets: true
    },
    {
      id: 'rec-02',
      recordNumber: 'MRN-2026-0413',
      patientName: 'الحاجة / فاطمة عبدالملك',
      patientPhone: '770987654',
      age: 68,
      gender: 'أنثى',
      insuranceCompanyId: 'ins-03',
      insuranceCompanyName: 'شركة التأمين الإسلامية (Trust)',
      insuranceCardNumber: 'TR-554219-B',
      approvalReferenceNo: 'APR-2026-9024',
      approvalDate: '2026/09/28',
      approvalExpiryDate: '2026/10/28',
      deliveryDate: '2026/09/29',
      deliveryStatus: 'تم التسليم للمريض',
      deliveryNotes: 'تم تسليم سماعة ReSound ONE مع الشاحن السريع وبرمجتها على أذني المريضة بنجاح',
      procedureCode: 'AUD-RESOUND-DIG',
      recordType: 'سمعيات (تخطيط سمع)',
      audiologyExam: {
        rightEarLossDB: 55,
        leftEarLossDB: 60,
        hearingLossType: 'شديد (56-70 dB)',
        recommendedAid: 'سماعة ReSound LiNX Quattro الرقمية الدنماركية المخفية',
        earMoldType: 'قالب سيليكون طبي مخصص'
      },
      clinicalNotes: 'فقدان سمع حسي عصبي ثنائي، تم إجراء تخطيط سمعي نقي، وتركيب وبرمجة سماعة ReSound رقمية مع فلترة الضوضاء.',
      diagnosingSpecialist: 'أ. كمال الرازحي (أخصائي السمعيات)',
      date: '2026/09/28',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      grossAmountYER: 160000,
      discountPercent: 12,
      discountAmountYER: 19200,
      copayPercent: 15,
      patientCopayYER: 21120,
      insuranceClaimYER: 119680,
      approvalStatus: 'معتمد',
      claimPaymentStatus: 'تم السداد',
      invoiceLinkedNo: 'INV-2026-0885',
      syncedToGoogleSheets: true
    },
    {
      id: 'rec-03',
      recordNumber: 'MRN-2026-0414',
      patientName: 'المهندس / عبدالكريم المؤيد',
      patientPhone: '733445566',
      age: 35,
      gender: 'ذكر',
      insuranceCompanyId: 'ins-02',
      insuranceCompanyName: 'شركة التأمين اليمنية (YIC)',
      insuranceCardNumber: 'YIC-110294-C',
      approvalReferenceNo: 'APR-2026-6612',
      approvalDate: '2026/09/30',
      approvalExpiryDate: '2026/10/30',
      deliveryDate: '2026/10/02',
      deliveryStatus: 'بانتظار التجهيز والمعمل',
      deliveryNotes: 'الطلب قيد القص والتجهيز في معمل الصنعاني للعدسات',
      procedureCode: 'OPT-SHATTER-PROOF',
      recordType: 'بصريات (كشف نظر)',
      opticsExam: {
        sphRight: '+1.00',
        cylRight: '-0.50',
        axisRight: '180°',
        sphLeft: '+1.25',
        cylLeft: '-0.50',
        axisLeft: '175°',
        addPower: '+1.00',
        pupillaryDistance: '62mm',
        recommendedLens: 'عدسات بولي كربونايت ضد الكسر والصدمات'
      },
      clinicalNotes: 'مهندس مواقع ميدانية، تم صرف عدسات بولي كربونات فائقة التحمل ضد الصدمات مع حماية 100% UV.',
      diagnosingSpecialist: 'د. أسامة الفقيه (فاحص بصريات)',
      date: '2026/09/30',
      branch: 'فرع حدة',
      grossAmountYER: 32000,
      discountPercent: 10,
      discountAmountYER: 3200,
      copayPercent: 25,
      patientCopayYER: 7200,
      insuranceClaimYER: 21600,
      approvalStatus: 'بانتظار الموافقة',
      claimPaymentStatus: 'بانتظار المطالبة',
      syncedToGoogleSheets: false
    }
  ]);

  // Modals state
  const [showAddPatientModal, setShowAddPatientModal] = useState(false);
  const [showAddCompanyModal, setShowAddCompanyModal] = useState(false);
  const [selectedPatientForView, setSelectedPatientForView] = useState<PatientMedicalRecord | null>(null);

  // New Patient Form State
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientAge, setPatientAge] = useState<number>(30);
  const [patientGender, setPatientGender] = useState<'ذكر' | 'أنثى'>('ذكر');
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(companies[0].id);
  const [insuranceCardNo, setInsuranceCardNo] = useState('');
  const [approvalRef, setApprovalRef] = useState('');
  const [procedureCode, setProcedureCode] = useState('OPT-LNS-01');
  const [recordType, setRecordType] = useState<'بصريات (كشف نظر)' | 'سمعيات (تخطيط سمع)' | 'شامل بصريات وسمعيات'>('بصريات (كشف نظر)');
  const [branchName, setBranchName] = useState(branches[0]?.name || 'الفرع الرئيسي (شارع الزبيري)');
  const [grossCost, setGrossCost] = useState<number>(35000);
  const [customDiscount, setCustomDiscount] = useState<number>(15);
  const [customCopay, setCustomCopay] = useState<number>(20);
  const [clinicalNotes, setClinicalNotes] = useState('فحص دوري معتمد وتفصيل عدسات طبية');
  const [specialistName, setSpecialistName] = useState('د. وليد المبرزي (استشاري البصريات)');
  const [formApprovalDate, setFormApprovalDate] = useState('2026/09/30');
  const [formApprovalExpiryDate, setFormApprovalExpiryDate] = useState('2026/10/30');
  const [formDeliveryDate, setFormDeliveryDate] = useState('2026/10/02');
  const [formDeliveryStatus, setFormDeliveryStatus] = useState<PatientMedicalRecord['deliveryStatus']>('جاهز للتسليم بالفرع');
  const [formDeliveryNotes, setFormDeliveryNotes] = useState('تم فحص القياسات وتجهيز الطلب');
  const [selectedDeliveryFilter, setSelectedDeliveryFilter] = useState<string>('الكل');

  // Optics Exam state
  const [sphR, setSphR] = useState('-1.50');
  const [cylR, setCylR] = useState('-0.50');
  const [axisR, setAxisR] = useState('90°');
  const [sphL, setSphL] = useState('-1.75');
  const [cylL, setCylL] = useState('-0.50');
  const [axisL, setAxisL] = useState('95°');
  const [addPower, setAddPower] = useState('+1.00');
  const [pdValue, setPdValue] = useState('63mm');
  const [recommendedLens, setRecommendedLens] = useState('عدسات حماية شاشات Blue-Cut نانوية');

  // Audiology Exam state
  const [rightLoss, setRightLoss] = useState<number>(45);
  const [leftLoss, setLeftLoss] = useState<number>(50);
  const [hearingAidModel, setHearingAidModel] = useState('سماعة ReSound LiNX Quattro الرقمية الدنماركية');

  // Add Company Form State
  const [newCompanyName, setNewCompanyName] = useState('');
  const [newCompanyCode, setNewCompanyCode] = useState('');
  const [newCompanyDiscount, setNewCompanyDiscount] = useState(15);
  const [newCompanyCopay, setNewCompanyCopay] = useState(20);
  const [newCompanyContact, setNewCompanyContact] = useState('');
  const [newCompanyPhone, setNewCompanyPhone] = useState('770000000');
  const [newCompanyNotes, setNewCompanyNotes] = useState('');

  // Live Calculator State
  const [calcGrossAmount, setCalcGrossAmount] = useState<number>(50000);
  const [calcSelectedCompany, setCalcSelectedCompany] = useState<string>(companies[0].id);
  const [calcDiscountPercent, setCalcDiscountPercent] = useState<number>(15);
  const [calcCopayPercent, setCalcCopayPercent] = useState<number>(20);

  // Update form copay/discount when company changes
  const handleCompanySelectChange = (companyId: string) => {
    setSelectedCompanyId(companyId);
    const comp = companies.find((c) => c.id === companyId);
    if (comp) {
      setCustomDiscount(comp.defaultDiscountPercent);
      setCustomCopay(comp.defaultCopayPercent);
    }
  };

  const handleCalcCompanyChange = (companyId: string) => {
    setCalcSelectedCompany(companyId);
    const comp = companies.find((c) => c.id === companyId);
    if (comp) {
      setCalcDiscountPercent(comp.defaultDiscountPercent);
      setCalcCopayPercent(comp.defaultCopayPercent);
    }
  };

  // Calculations for Add Patient Form
  const selectedCompObj = companies.find((c) => c.id === selectedCompanyId) || companies[0];
  const discountAmount = Math.round((grossCost * customDiscount) / 100);
  const netAfterDiscount = grossCost - discountAmount;
  const patientCopayAmount = Math.round((netAfterDiscount * customCopay) / 100);
  const insuranceClaimAmount = netAfterDiscount - patientCopayAmount;

  // Calculations for Calculator Subtab
  const calcCompObj = companies.find((c) => c.id === calcSelectedCompany) || companies[0];
  const calcDiscountAmount = Math.round((calcGrossAmount * calcDiscountPercent) / 100);
  const calcNetAfterDiscount = calcGrossAmount - calcDiscountAmount;
  const calcPatientCopayAmount = Math.round((calcNetAfterDiscount * calcCopayPercent) / 100);
  const calcInsuranceClaimAmount = calcNetAfterDiscount - calcPatientCopayAmount;

  // Submit new Patient Record
  const handleAddPatientSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim()) return;

    const newRecord: PatientMedicalRecord = {
      id: `rec-${Date.now()}`,
      recordNumber: `MRN-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      patientName: patientName.trim(),
      patientPhone: patientPhone.trim() || '770000000',
      age: Number(patientAge) || 30,
      gender: patientGender,
      insuranceCompanyId: selectedCompanyId,
      insuranceCompanyName: selectedCompObj.name,
      insuranceCardNumber: insuranceCardNo.trim() || `INS-${Math.floor(100000 + Math.random() * 900000)}`,
      approvalReferenceNo: approvalRef.trim() || `APR-${Date.now().toString().slice(-4)}`,
      approvalDate: formApprovalDate || '2026/09/30',
      approvalExpiryDate: formApprovalExpiryDate || '2026/10/30',
      deliveryDate: formDeliveryDate || '2026/10/02',
      deliveryStatus: formDeliveryStatus || 'جاهز للتسليم بالفرع',
      deliveryNotes: formDeliveryNotes || 'تم استلام الفحص وتجهيز الطلب',
      procedureCode: procedureCode,
      recordType: recordType,
      opticsExam:
        recordType === 'بصريات (كشف نظر)' || recordType === 'شامل بصريات وسمعيات'
          ? {
              sphRight: sphR,
              cylRight: cylR,
              axisRight: axisR,
              sphLeft: sphL,
              cylLeft: cylL,
              axisLeft: axisL,
              addPower: addPower,
              pupillaryDistance: pdValue,
              recommendedLens: recommendedLens
            }
          : undefined,
      audiologyExam:
        recordType === 'سمعيات (تخطيط سمع)' || recordType === 'شامل بصريات وسمعيات'
          ? {
              rightEarLossDB: rightLoss,
              leftEarLossDB: leftLoss,
              hearingLossType:
                rightLoss > 70 || leftLoss > 70
                  ? 'عميق (+71 dB)'
                  : rightLoss > 55 || leftLoss > 55
                  ? 'شديد (56-70 dB)'
                  : rightLoss > 40 || leftLoss > 40
                  ? 'متوسط (41-55 dB)'
                  : 'بسيط (26-40 dB)',
              recommendedAid: hearingAidModel,
              earMoldType: 'قالب طبي معالج نانوياً'
            }
          : undefined,
      clinicalNotes: clinicalNotes,
      diagnosingSpecialist: specialistName,
      date: new Date().toLocaleDateString('ar-YE'),
      branch: branchName,
      grossAmountYER: grossCost,
      discountPercent: customDiscount,
      discountAmountYER: discountAmount,
      copayPercent: customCopay,
      patientCopayYER: patientCopayAmount,
      insuranceClaimYER: insuranceClaimAmount,
      approvalStatus: 'معتمد',
      claimPaymentStatus: 'قيد التحصيل',
      invoiceLinkedNo: `INV-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      syncedToGoogleSheets: true
    };

    setPatients((prev) => [newRecord, ...prev]);

    // Update active claims count for company
    setCompanies((prev) =>
      prev.map((c) =>
        c.id === selectedCompanyId ? { ...c, activeClaimsCount: c.activeClaimsCount + 1 } : c
      )
    );

    setShowAddPatientModal(false);

    // Reset Form
    setPatientName('');
    setPatientPhone('');
    setInsuranceCardNo('');
    setApprovalRef('');
  };

  // Submit new Company
  const handleAddCompanySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompanyName.trim()) return;

    const newComp: InsuranceCompany = {
      id: `ins-${Date.now()}`,
      name: newCompanyName.trim(),
      code: newCompanyCode.trim() || `INS-${Date.now().toString().slice(-4)}`,
      defaultDiscountPercent: Number(newCompanyDiscount) || 15,
      defaultCopayPercent: Number(newCompanyCopay) || 20,
      contactPerson: newCompanyContact.trim() || 'مسؤول الموافقات',
      phone: newCompanyPhone.trim() || '770000000',
      activeClaimsCount: 0,
      accountCode: `11040${companies.length + 1}-INS-NEW`,
      policyNotes: newCompanyNotes.trim() || 'عقد تأمين طبي معتمد لمركز المبرزي',
      status: 'نشط'
    };

    setCompanies((prev) => [...prev, newComp]);
    setShowAddCompanyModal(false);
    setNewCompanyName('');
    setNewCompanyCode('');
    setNewCompanyContact('');
    setNewCompanyNotes('');
  };

  // Filtered Patients List
  const filteredPatients = patients.filter((p) => {
    const matchesSearch =
      p.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.patientPhone.includes(searchTerm) ||
      p.insuranceCardNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.recordNumber.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCompany =
      selectedCompanyFilter === 'الكل' || p.insuranceCompanyName.includes(selectedCompanyFilter);

    const matchesType = selectedTypeFilter === 'الكل' || p.recordType === selectedTypeFilter;

    const matchesDelivery =
      selectedDeliveryFilter === 'الكل' || p.deliveryStatus === selectedDeliveryFilter;

    return matchesSearch && matchesCompany && matchesType && matchesDelivery;
  });

  const handleUpdateDeliveryStatus = (patientId: string, newStatus: PatientMedicalRecord['deliveryStatus']) => {
    setPatients((prev) =>
      prev.map((p) => (p.id === patientId ? { ...p, deliveryStatus: newStatus } : p))
    );
  };

  // KPIs
  const totalGrossClaims = patients.reduce((acc, p) => acc + p.grossAmountYER, 0);
  const totalCopayCollected = patients.reduce((acc, p) => acc + p.patientCopayYER, 0);
  const totalNetClaimsDue = patients.reduce((acc, p) => acc + p.insuranceClaimYER, 0);

  return (
    <div className="py-6 px-4 max-w-7xl mx-auto space-y-8">
      
      {/* Hub Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-teal-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <HeartPulse className="w-4 h-4" />
            <span>إدارة التأمين الصحي والسجلات الطبية التخصصية (بصريات وسمعيات)</span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-white tracking-tight">
            بوابة التأمين الصحي، كشف النظر الكمبيوتري وتخطيط السمع
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            إدارة عقود شركات التأمين، أتمتة حساب نسب التحمل والمطالبات، تسجيل الكشوفات الطبية للبصريات والسمعيات وإصدار بطاقات الوصفات المعتمدة لمركز المبرزي (صنعاء).
          </p>
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddCompanyModal(true)}
            className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-teal-500/50 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Building2 className="w-4 h-4 text-teal-400" />
            <span>إضافة شركة تأمين</span>
          </button>

          <button
            onClick={() => setShowAddPatientModal(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-400 hover:from-teal-400 hover:to-emerald-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-teal-950/40 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>تسجيل مريض / سجل طبي</span>
          </button>
        </div>
      </div>

      {/* Financial KPIs Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-slate-900/90 rounded-2xl border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>إجمالي مطالبات التأمين النشطة:</span>
            <Building className="w-4 h-4 text-teal-400" />
          </div>
          <div className="text-xl font-bold text-white font-mono-numbers">
            {totalNetClaimsDue.toLocaleString()}{' '}
            <span className="text-xs font-sans text-teal-300">ريال يمني</span>
          </div>
          <div className="text-[11px] text-slate-500 font-mono-numbers">
            مستحقة لدى {companies.length} شركات تأمين معتمدة
          </div>
        </div>

        <div className="p-4 bg-slate-900/90 rounded-2xl border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>تحمل المرضى المسدد نقداً:</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-xl font-bold text-emerald-400 font-mono-numbers">
            {totalCopayCollected.toLocaleString()}{' '}
            <span className="text-xs font-sans text-emerald-300">ريال يمني</span>
          </div>
          <div className="text-[11px] text-emerald-400/80 font-mono-numbers">
            تم تحصيله فحصاً وصرفاً في الصناديق
          </div>
        </div>

        <div className="p-4 bg-slate-900/90 rounded-2xl border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>السجلات الطبية والكشوفات:</span>
            <FileText className="w-4 h-4 text-teal-400" />
          </div>
          <div className="text-xl font-bold text-white font-mono-numbers">
            {patients.length}{' '}
            <span className="text-xs font-sans text-slate-400">سجل معتمد</span>
          </div>
          <div className="text-[11px] text-slate-500 font-mono-numbers">
            بصريات نانوية وسمعيات ReSound
          </div>
        </div>

        <div className="p-4 bg-slate-900/90 rounded-2xl border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>متوسط نسبة التحمل المعتمدة:</span>
            <Percent className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-xl font-bold text-amber-300 font-mono-numbers">
            18.5%{' '}
            <span className="text-xs font-sans text-slate-400">تحمل مريض</span>
          </div>
          <div className="text-[11px] text-slate-500 font-mono-numbers">
            وفق العقود الرسمية للمركز
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto bg-slate-900/80 p-1.5 rounded-2xl border border-slate-800 text-xs">
        <button
          onClick={() => setActiveSubTab('patients')}
          className={`px-4 py-2 rounded-xl font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
            activeSubTab === 'patients'
              ? 'bg-teal-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <User className="w-4 h-4" />
          <span>سجلات المرضى والمطالبات ({patients.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('companies')}
          className={`px-4 py-2 rounded-xl font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
            activeSubTab === 'companies'
              ? 'bg-teal-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>شركات التأمين وسياسات التحمل ({companies.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('calculator')}
          className={`px-4 py-2 rounded-xl font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
            activeSubTab === 'calculator'
              ? 'bg-teal-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Calculator className="w-4 h-4" />
          <span>حاسبة نسب التحمل الفورية (Copay Simulator)</span>
        </button>

        <button
          onClick={() => setActiveSubTab('claims')}
          className={`px-4 py-2 rounded-xl font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
            activeSubTab === 'claims'
              ? 'bg-teal-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>كشوفات المطالبات والتحصيل المحاسبي</span>
        </button>
      </div>

      {/* SUBTAB 1: PATIENTS & MEDICAL RECORDS LIST */}
      {activeSubTab === 'patients' && (
        <div className="space-y-4">
          
          {/* LIVE NOTIFICATIONS & DELIVERY ALERTS RIBBON */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-teal-950/60 via-slate-900 to-indigo-950/60 border border-teal-500/30 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-teal-500/20 pb-2.5">
              <div className="flex items-center gap-2 text-teal-300 font-bold text-xs">
                <Clock className="w-4 h-4 text-teal-400 animate-pulse" />
                <span>إشعارات وتنبيهات مواعيد التسليم وسريان الموافقات الطبية:</span>
              </div>
              <span className="text-[11px] text-slate-400 font-mono-numbers">
                جاهز للتسليم: <strong className="text-emerald-400">{patients.filter(p => p.deliveryStatus === 'جاهز للتسليم بالفرع').length}</strong> | بالمعمل: <strong className="text-amber-400">{patients.filter(p => p.deliveryStatus === 'بانتظار التجهيز والمعمل').length}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
              {patients.filter(p => p.deliveryStatus === 'جاهز للتسليم بالفرع').map(p => (
                <div key={p.id} className="p-2.5 rounded-xl bg-slate-950/80 border border-emerald-500/30 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-white flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                      <span>{p.patientName}</span>
                      <span className="text-[10px] text-teal-400 font-mono">({p.recordNumber})</span>
                    </div>
                    <div className="text-[10.5px] text-slate-400 mt-0.5">
                      📅 موعد التسليم: <strong className="text-emerald-300 font-mono">{p.deliveryDate}</strong> · الفرع: <span className="text-slate-300">{p.branch}</span>
                    </div>
                  </div>

                  <a
                    href={`https://wa.me/967${p.patientPhone}?text=${encodeURIComponent(
                      `أهلاً بك عميلنا العزيز ${p.patientName} من مركز المبرزي للبصريات والسمعيات.\nنود إشعاركم بأن طلبكم (${p.procedureCode}) جاهز للاستلام في ${p.branch}.\nنسبة التحمل المسددة: ${p.patientCopayYER.toLocaleString()} ريال.\nأهلاً بكم في أي وقت!`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] flex items-center gap-1 transition-all shrink-0 shadow-sm"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>إشعار جاهزية الاستلام</span>
                  </a>
                </div>
              ))}
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="p-4 bg-slate-900/90 rounded-2xl border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="البحث باسم المريض، رقم الهاتف، الرقم التأميني، أو رقم السجل الطبي..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-4 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto shrink-0 overflow-x-auto">
              <select
                value={selectedCompanyFilter}
                onChange={(e) => setSelectedCompanyFilter(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
              >
                <option value="الكل">كافة شركات التأمين</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>

              <select
                value={selectedDeliveryFilter}
                onChange={(e) => setSelectedDeliveryFilter(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500 font-semibold"
              >
                <option value="الكل">كافة حالات التسليم</option>
                <option value="جاهز للتسليم بالفرع">🟢 جاهز للتسليم بالفرع</option>
                <option value="بانتظار التجهيز والمعمل">🟡 بانتظار التجهيز والمعمل</option>
                <option value="تم التسليم للمريض">🔵 تم التسليم للمريض</option>
              </select>

              <select
                value={selectedTypeFilter}
                onChange={(e) => setSelectedTypeFilter(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
              >
                <option value="الكل">كافة أنواع الكشوفات</option>
                <option value="بصريات (كشف نظر)">بصريات (كشف نظر)</option>
                <option value="سمعيات (تخطيط سمع)">سمعيات (تخطيط سمع)</option>
                <option value="شامل بصريات وسمعيات">شامل بصريات وسمعيات</option>
              </select>
            </div>
          </div>

          {/* Patients Records Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPatients.map((patient) => (
              <div
                key={patient.id}
                className="p-5 bg-slate-900/90 rounded-2xl border border-slate-800 hover:border-teal-500/50 transition-all space-y-3.5 shadow-lg flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                    <div>
                      <h3 className="font-bold text-sm text-white flex items-center gap-1.5">
                        <User className="w-4 h-4 text-teal-400 shrink-0" />
                        <span>{patient.patientName}</span>
                      </h3>
                      <span className="text-[11px] text-slate-400 font-mono-numbers block mt-0.5">
                        {patient.recordNumber} · {patient.age} سنة · {patient.gender}
                      </span>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                        patient.approvalStatus === 'معتمد'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : 'bg-amber-950 text-amber-300 border border-amber-800'
                      }`}>
                        موافقة: {patient.approvalStatus}
                      </span>

                      <span className={`text-[9.5px] px-2 py-0.5 rounded-md font-semibold ${
                        patient.deliveryStatus === 'جاهز للتسليم بالفرع'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : patient.deliveryStatus === 'تم التسليم للمريض'
                          ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      }`}>
                        {patient.deliveryStatus}
                      </span>
                    </div>
                  </div>

                  {/* Dates & Approval Timeline */}
                  <div className="grid grid-cols-2 gap-2 text-[11px] font-mono-numbers bg-slate-950 p-2.5 rounded-xl border border-slate-800/80 mt-2">
                    <div>
                      <span className="text-slate-500 font-sans block text-[10px]">تاريخ الموافقة:</span>
                      <span className="text-teal-300 font-bold">{patient.approvalDate}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 font-sans block text-[10px]">تاريخ التسليم:</span>
                      <span className="text-emerald-400 font-bold">{patient.deliveryDate}</span>
                    </div>
                  </div>

                  {/* Insurance Info */}
                  <div className="text-xs space-y-1 pt-2 font-mono-numbers">
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans">شركة التأمين:</span>
                      <span className="font-semibold text-teal-300 font-sans">{patient.insuranceCompanyName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans">الرقم التأميني:</span>
                      <span className="font-mono text-white">{patient.insuranceCardNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans">رقم الموافقة:</span>
                      <span className="font-mono text-teal-400">{patient.approvalReferenceNo}</span>
                    </div>
                  </div>

                  {/* Medical Exam Summary Preview */}
                  <div className="mt-2 p-2.5 bg-slate-950 rounded-xl border border-slate-800/80 text-[11px] space-y-1">
                    <div className="flex items-center justify-between font-semibold text-white">
                      <span className="flex items-center gap-1 text-teal-400">
                        {patient.recordType.includes('بصريات') ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" />
                        )}
                        <span>{patient.recordType}</span>
                      </span>
                      <span className="text-slate-500 font-mono-numbers">{patient.date}</span>
                    </div>

                    {patient.opticsExam && (
                      <p className="text-slate-300 text-[10px] leading-relaxed">
                        👓 <strong>يمين:</strong> SPH {patient.opticsExam.sphRight} / CYL {patient.opticsExam.cylRight} · <strong>يسار:</strong> SPH {patient.opticsExam.sphLeft} / CYL {patient.opticsExam.cylLeft}
                      </p>
                    )}

                    {patient.audiologyExam && (
                      <p className="text-teal-300/90 text-[10px] leading-relaxed">
                        🎧 <strong>فقدان السمع:</strong> يمين {patient.audiologyExam.rightEarLossDB}dB / يسار {patient.audiologyExam.leftEarLossDB}dB · {patient.audiologyExam.hearingLossType}
                      </p>
                    )}
                  </div>

                  {/* 4 Financial Key Pillars: Gross, Copay, Discount, Net Claim */}
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-mono-numbers bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                    <div>
                      <span className="text-[10px] text-slate-500 font-sans block">المبلغ الكلي:</span>
                      <span className="font-bold text-white">
                        {patient.grossAmountYER.toLocaleString()} ر.ي
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 font-sans block">الخصم ({patient.discountPercent}%):</span>
                      <span className="font-bold text-amber-400">
                        -{patient.discountAmountYER.toLocaleString()} ر.ي
                      </span>
                    </div>
                    <div className="border-t border-slate-800/80 pt-1">
                      <span className="text-[10px] text-slate-500 font-sans block">تحمل المريض ({patient.copayPercent}%):</span>
                      <span className="font-bold text-emerald-400">
                        {patient.patientCopayYER.toLocaleString()} ر.ي
                      </span>
                    </div>
                    <div className="border-t border-slate-800/80 pt-1">
                      <span className="text-[10px] text-slate-500 font-sans block">الصافي (مطالبة التأمين):</span>
                      <span className="font-black text-teal-300">
                        {patient.insuranceClaimYER.toLocaleString()} ر.ي
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Actions & Delivery Status Toggle */}
                <div className="pt-2 border-t border-slate-800/80 space-y-2">
                  <div className="flex items-center justify-between gap-1 text-[11px]">
                    <span className="text-slate-400">تحديث حالة التسليم:</span>
                    <select
                      value={patient.deliveryStatus}
                      onChange={(e) => handleUpdateDeliveryStatus(patient.id, e.target.value as PatientMedicalRecord['deliveryStatus'])}
                      className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-teal-300 font-semibold text-[11px] focus:outline-none focus:border-teal-400"
                    >
                      <option value="بانتظار التجهيز والمعمل">بانتظار المعمل</option>
                      <option value="جاهز للتسليم بالفرع">جاهز للتسليم</option>
                      <option value="تم التسليم للمريض">تم التسليم</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <a
                      href={`https://wa.me/967${patient.patientPhone}?text=${encodeURIComponent(
                        `مرحباً ${patient.patientName}، مرفق إشعار كشف وتركيب مركز المبرزي للبصريات والسمعيات (صنعاء - الزبيري).\nرقم السجل: ${patient.recordNumber}\nالمبلغ الكلي: ${patient.grossAmountYER.toLocaleString()} ريال\nتحمل المريض: ${patient.patientCopayYER.toLocaleString()} ريال\nتاريخ التسليم: ${patient.deliveryDate}\nحالة الطلب: ${patient.deliveryStatus}.`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 transition-colors"
                      title="إرسال عبر الواتساب"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </a>

                    <button
                      onClick={() => setSelectedPatientForView(patient)}
                      className="flex-1 py-1.5 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 font-semibold border border-teal-500/30 flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>عرض وطباعة التقرير الطبي</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 2: INSURANCE COMPANIES & POLICIES */}
      {activeSubTab === 'companies' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {companies.map((company) => (
              <div
                key={company.id}
                className="p-5 bg-slate-900/90 rounded-2xl border border-slate-800 space-y-4 shadow-lg"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-base text-white">{company.name}</h3>
                    <span className="text-xs text-teal-400 font-mono">{company.code} · {company.accountCode}</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800 text-[10px] font-semibold">
                    {company.status}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono-numbers bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div>
                    <span className="text-slate-500 block text-[10px] font-sans">خصم المركز:</span>
                    <span className="text-teal-300 font-bold text-sm">%{company.defaultDiscountPercent}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] font-sans">نسبة تحمل المريض:</span>
                    <span className="text-amber-300 font-bold text-sm">%{company.defaultCopayPercent}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] font-sans">المطالبات الجارية:</span>
                    <span className="text-white font-bold text-sm">{company.activeClaimsCount} مطالبة</span>
                  </div>
                </div>

                <p className="text-xs text-slate-300 bg-slate-950/40 p-2.5 rounded-xl border border-slate-800/60 leading-relaxed">
                  📜 <strong>شروط التغطية:</strong> {company.policyNotes}
                </p>

                <div className="flex items-center justify-between text-xs text-slate-400 pt-1 border-t border-slate-800/80">
                  <div className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-500" />
                    <span>{company.contactPerson}</span>
                  </div>
                  <a
                    href={`tel:${company.phone}`}
                    className="text-teal-300 font-mono hover:underline flex items-center gap-1"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{company.phone}</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 3: INTERACTIVE COPAY CALCULATOR */}
      {activeSubTab === 'calculator' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 lg:p-8 space-y-6 max-w-4xl mx-auto shadow-2xl">
          <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
            <div className="w-10 h-10 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-lg text-white">
                حاسبة نسب التحمل والمطالبات الفورية (Copay Simulator)
              </h3>
              <p className="text-xs text-slate-400">
                أداة كاشير ومحاسبة لحساب صافي المبلغ الواجب تحصيله نقداً من المريض والمبلغ المطالب به شركة التأمين في ثوانٍ.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            {/* Input Controls */}
            <div className="space-y-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  المبلغ الإجمالي للفحص أو النظارة أو السماعة (ريال يمني):
                </label>
                <input
                  type="number"
                  value={calcGrossAmount}
                  onChange={(e) => setCalcGrossAmount(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white font-mono text-base font-bold focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">شركة التأمين:</label>
                <select
                  value={calcSelectedCompany}
                  onChange={(e) => handleCalcCompanyChange(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-teal-500 font-semibold"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (خصم {c.defaultDiscountPercent}% - تحمل {c.defaultCopayPercent}%)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">نسبة الخصم المتفق عليها %:</label>
                  <input
                    type="number"
                    value={calcDiscountPercent}
                    onChange={(e) => setCalcDiscountPercent(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-teal-300 font-mono font-bold focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">نسبة تحمل العميل %:</label>
                  <input
                    type="number"
                    value={calcCopayPercent}
                    onChange={(e) => setCalcCopayPercent(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-amber-300 font-mono font-bold focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>
            </div>

            {/* Live Result Card */}
            <div className="bg-slate-950 p-5 rounded-2xl border border-teal-900/60 space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-bold text-white">توزيع الاستحقاقات المالية</span>
                  <span className="text-[10px] text-teal-400 font-mono">{calcCompObj.code}</span>
                </div>

                <div className="space-y-3 font-mono-numbers mt-3">
                  <div className="flex justify-between text-slate-400">
                    <span className="font-sans">المبلغ الإجمالي المبدئي:</span>
                    <span>{calcGrossAmount.toLocaleString()} ريال</span>
                  </div>

                  <div className="flex justify-between text-teal-400">
                    <span className="font-sans">قيمة الخصم ({calcDiscountPercent}%):</span>
                    <span>- {calcDiscountAmount.toLocaleString()} ريال</span>
                  </div>

                  <div className="flex justify-between text-white font-bold border-t border-slate-800/80 pt-1">
                    <span className="font-sans">صافي الفاتورة بعد الخصم:</span>
                    <span>{calcNetAfterDiscount.toLocaleString()} ريال</span>
                  </div>

                  <div className="p-3 bg-emerald-950/40 border border-emerald-700/60 rounded-xl space-y-1">
                    <div className="flex justify-between text-emerald-300 font-bold text-sm">
                      <span className="font-sans">💵 المستحق نقداً من المريض (الكاشير):</span>
                      <span>{calcPatientCopayAmount.toLocaleString()} ريال</span>
                    </div>
                    <span className="text-[10px] text-emerald-400/80 block font-sans">
                      يتم استلامه وقيده في الصندوق النقدي للفرع فوراً
                    </span>
                  </div>

                  <div className="p-3 bg-teal-950/40 border border-teal-700/60 rounded-xl space-y-1">
                    <div className="flex justify-between text-teal-300 font-bold text-sm">
                      <span className="font-sans">📑 مطالبة شركة التأمين:</span>
                      <span>{calcInsuranceClaimAmount.toLocaleString()} ريال</span>
                    </div>
                    <span className="text-[10px] text-teal-400/80 block font-sans">
                      يقيد في حـ/ ذمم {calcCompObj.name} للتحصيل الشهري
                    </span>
                  </div>
                </div>
              </div>

              {onNavigateToPOS && (
                <button
                  onClick={onNavigateToPOS}
                  className="w-full py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition-colors shadow-sm"
                >
                  نقل البيانات إلى شاشة المبيعات (POS)
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 4: CLAIMS STATEMENT & SETTLEMENT */}
      {activeSubTab === 'claims' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-teal-400" />
                <span>كشف مطالبات التأمين المفتوحة والمرحلة محاسبياً</span>
              </h3>
              <p className="text-xs text-slate-400">
                مطابقة الفواتير مع شركات التأمين وإصدار كشوفات المطالبات الشهرية
              </p>
            </div>
            <span className="text-xs font-mono text-teal-300 bg-slate-950 px-3 py-1 rounded-lg border border-slate-800">
              إجمالي المطالبات: {totalNetClaimsDue.toLocaleString()} ريال يمني
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-3 px-3">رقم السجل / الفاتورة</th>
                  <th className="py-3 px-3">اسم المريض</th>
                  <th className="py-3 px-3">شركة التأمين</th>
                  <th className="py-3 px-3">رقم الموافقة</th>
                  <th className="py-3 px-3">الإجمالي (ريال)</th>
                  <th className="py-3 px-3">تحمل كاش (ريال)</th>
                  <th className="py-3 px-3">صافي المطالبة (ريال)</th>
                  <th className="py-3 px-3 text-center">حالة التحصيل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300 font-mono-numbers">
                {patients.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-3 font-mono text-teal-400">{p.recordNumber}</td>
                    <td className="py-3 px-3 font-sans font-semibold text-white">{p.patientName}</td>
                    <td className="py-3 px-3 font-sans text-slate-300">{p.insuranceCompanyName}</td>
                    <td className="py-3 px-3 font-mono text-slate-400">{p.approvalReferenceNo}</td>
                    <td className="py-3 px-3">{p.grossAmountYER.toLocaleString()}</td>
                    <td className="py-3 px-3 text-emerald-400 font-semibold">{p.patientCopayYER.toLocaleString()}</td>
                    <td className="py-3 px-3 text-teal-300 font-bold">{p.insuranceClaimYER.toLocaleString()}</td>
                    <td className="py-3 px-3 text-center">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                        p.claimPaymentStatus === 'تم السداد'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : p.claimPaymentStatus === 'قيد التحصيل'
                          ? 'bg-blue-950 text-blue-300 border border-blue-800'
                          : 'bg-amber-950 text-amber-300 border border-amber-800'
                      }`}>
                        {p.claimPaymentStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: ADD PATIENT MEDICAL RECORD */}
      {showAddPatientModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-2xl w-full shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                <HeartPulse className="w-5 h-5 text-teal-400" />
                <span>إضافة سجل طبي ومطالبة تأمين جديدة</span>
              </h3>
              <button
                onClick={() => setShowAddPatientModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddPatientSubmit} className="space-y-4 text-xs">
              
              {/* Patient Basic Info */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-slate-400 mb-1">اسم المريض الكامل:</label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="مثال: د. مروان الشامي"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">رقم الهاتف / الواتساب:</label>
                  <input
                    type="text"
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                    placeholder="770000000"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              {/* Insurance Info */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-950/60 p-3 rounded-2xl border border-slate-800/80">
                <div>
                  <label className="block text-slate-400 mb-1">شركة التأمين:</label>
                  <select
                    value={selectedCompanyId}
                    onChange={(e) => handleCompanySelectChange(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                  >
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">الرقم التأميني (البطاقة):</label>
                  <input
                    type="text"
                    value={insuranceCardNo}
                    onChange={(e) => setInsuranceCardNo(e.target.value)}
                    placeholder="UIC-99812-A"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">رقم مرجع الموافقة:</label>
                  <input
                    type="text"
                    value={approvalRef}
                    onChange={(e) => setApprovalRef(e.target.value)}
                    placeholder="APR-2026-XXXX"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-teal-300 font-mono focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              {/* Record Type Selector */}
              <div>
                <label className="block text-slate-400 mb-1">نوع الكشف الطبي:</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['بصريات (كشف نظر)', 'سمعيات (تخطيط سمع)', 'شامل بصريات وسمعيات'] as const).map((type) => (
                    <button
                      type="button"
                      key={type}
                      onClick={() => setRecordType(type)}
                      className={`py-2 rounded-xl border text-center transition-all ${
                        recordType === type
                          ? 'bg-teal-500/20 border-teal-500 text-teal-300 font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Optics Exam Inputs */}
              {(recordType === 'بصريات (كشف نظر)' || recordType === 'شامل بصريات وسمعيات') && (
                <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
                  <div className="font-bold text-teal-400 flex items-center gap-1.5">
                    <Eye className="w-4 h-4" />
                    <span>بيانات كشف النظر الكمبيوتري (Computerized Eye Exam):</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-slate-500 text-[10px]">SPH يمين (R):</label>
                      <input
                        type="text"
                        value={sphR}
                        onChange={(e) => setSphR(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 text-[10px]">CYL يمين (R):</label>
                      <input
                        type="text"
                        value={cylR}
                        onChange={(e) => setCylR(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 text-[10px]">AXIS يمين (R):</label>
                      <input
                        type="text"
                        value={axisR}
                        onChange={(e) => setAxisR(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-slate-500 text-[10px]">SPH يسار (L):</label>
                      <input
                        type="text"
                        value={sphL}
                        onChange={(e) => setSphL(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 text-[10px]">CYL يسار (L):</label>
                      <input
                        type="text"
                        value={cylL}
                        onChange={(e) => setCylL(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 text-[10px]">AXIS يسار (L):</label>
                      <input
                        type="text"
                        value={axisL}
                        onChange={(e) => setAxisL(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-500 text-[10px]">نوع العدسات الموصى به:</label>
                    <input
                      type="text"
                      value={recommendedLens}
                      onChange={(e) => setRecommendedLens(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>
                </div>
              )}

              {/* Audiology Exam Inputs */}
              {(recordType === 'سمعيات (تخطيط سمع)' || recordType === 'شامل بصريات وسمعيات') && (
                <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
                  <div className="font-bold text-teal-400 flex items-center gap-1.5">
                    <Volume2 className="w-4 h-4" />
                    <span>نتائج تخطيط السمع والسماعات الرقمية (Audiology Exam):</span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-500 text-[10px]">فقدان السمع الأذن اليمنى (dB):</label>
                      <input
                        type="number"
                        value={rightLoss}
                        onChange={(e) => setRightLoss(Number(e.target.value))}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 text-[10px]">فقدان السمع الأذن اليسرى (dB):</label>
                      <input
                        type="number"
                        value={leftLoss}
                        onChange={(e) => setLeftLoss(Number(e.target.value))}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-500 text-[10px]">السماعة الرقمية المعتمدة:</label>
                    <input
                      type="text"
                      value={hearingAidModel}
                      onChange={(e) => setHearingAidModel(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>
                </div>
              )}

              {/* Dates & Delivery Workflow Settings */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-950/80 p-3 rounded-2xl border border-slate-800">
                <div>
                  <label className="block text-slate-400 text-[10px] mb-1">تاريخ الموافقة الطبية:</label>
                  <input
                    type="text"
                    value={formApprovalDate}
                    onChange={(e) => setFormApprovalDate(e.target.value)}
                    placeholder="2026/09/30"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-teal-400"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 text-[10px] mb-1">تاريخ التسليم المتوقع:</label>
                  <input
                    type="text"
                    value={formDeliveryDate}
                    onChange={(e) => setFormDeliveryDate(e.target.value)}
                    placeholder="2026/10/02"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-emerald-400 font-mono text-xs font-bold focus:outline-none focus:border-teal-400"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 text-[10px] mb-1">حالة التجهيز والتسليم:</label>
                  <select
                    value={formDeliveryStatus}
                    onChange={(e) => setFormDeliveryStatus(e.target.value as PatientMedicalRecord['deliveryStatus'])}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-teal-300 font-semibold text-xs focus:outline-none focus:border-teal-400"
                  >
                    <option value="بانتظار التجهيز والمعمل">بانتظار التجهيز والمعمل</option>
                    <option value="جاهز للتسليم بالفرع">جاهز للتسليم بالفرع</option>
                    <option value="تم التسليم للمريض">تم التسليم للمريض</option>
                  </select>
                </div>
              </div>

              {/* Financial Calculation Row */}
              <div className="grid grid-cols-4 gap-2 bg-teal-950/30 p-3 rounded-2xl border border-teal-800/60 font-mono-numbers">
                <div>
                  <label className="block text-slate-400 text-[10px] font-sans">المبلغ الإجمالي الكلي:</label>
                  <input
                    type="number"
                    value={grossCost}
                    onChange={(e) => setGrossCost(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-bold"
                  />
                </div>
                <div>
                  <span className="block text-amber-400 text-[10px] font-sans">الخصم ({customDiscount}%):</span>
                  <div className="text-amber-300 font-bold py-1.5 text-xs">
                    -{discountAmount.toLocaleString()} ريال
                  </div>
                </div>
                <div>
                  <span className="block text-emerald-400 text-[10px] font-sans">تحمل المريض ({customCopay}%):</span>
                  <div className="text-emerald-400 font-bold py-1.5 text-xs">
                    {patientCopayAmount.toLocaleString()} ريال
                  </div>
                </div>
                <div>
                  <span className="block text-teal-300 text-[10px] font-sans">الصافي (مطالبة التأمين):</span>
                  <div className="text-teal-300 font-black py-1.5 text-xs">
                    {insuranceClaimAmount.toLocaleString()} ريال
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition-colors shadow-sm"
                >
                  حفظ السجل الطبي والمطالبة
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddPatientModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  إلغاء
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD INSURANCE COMPANY */}
      {showAddCompanyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                <Building2 className="w-5 h-5 text-teal-400" />
                <span>إضافة شركة تأمين جديدة</span>
              </h3>
              <button
                onClick={() => setShowAddCompanyModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddCompanySubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">اسم شركة التأمين:</label>
                <input
                  type="text"
                  required
                  value={newCompanyName}
                  onChange={(e) => setNewCompanyName(e.target.value)}
                  placeholder="مثال: شركة سبأ للتأمين"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">كود الشركة:</label>
                  <input
                    type="text"
                    value={newCompanyCode}
                    onChange={(e) => setNewCompanyCode(e.target.value)}
                    placeholder="SABA-INS"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-teal-300 font-mono focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">مسؤول الموافقات:</label>
                  <input
                    type="text"
                    value={newCompanyContact}
                    onChange={(e) => setNewCompanyContact(e.target.value)}
                    placeholder="د. أحمد..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">نسبة خصم المركز %:</label>
                  <input
                    type="number"
                    value={newCompanyDiscount}
                    onChange={(e) => setNewCompanyDiscount(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-teal-300 font-mono font-bold focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">نسبة تحمل المريض %:</label>
                  <input
                    type="number"
                    value={newCompanyCopay}
                    onChange={(e) => setNewCompanyCopay(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-amber-300 font-mono font-bold focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">ملاحظات العقد والسياسة:</label>
                <textarea
                  value={newCompanyNotes}
                  onChange={(e) => setNewCompanyNotes(e.target.value)}
                  rows={2}
                  placeholder="شروط التغطية والحدود القصوى..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition-colors shadow-sm"
                >
                  حفظ شركة التأمين
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddCompanyModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: VIEW & PRINT PRESCRIPTION & CLAIM */}
      {selectedPatientForView && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 lg:p-8 max-w-xl w-full shadow-2xl space-y-5 my-8">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-teal-400" />
                <span className="font-bold text-base text-white">بطاقة الكشف الطبي ومطالبة التأمين</span>
              </div>
              <button
                onClick={() => setSelectedPatientForView(null)}
                className="text-slate-400 hover:text-white text-lg"
              >
                ✕
              </button>
            </div>

            {/* Printable Prescription Card Preview */}
            <div className="p-5 bg-slate-950 rounded-2xl border border-slate-800 text-xs space-y-4">
              
              {/* Official Header */}
              <div className="text-center border-b border-slate-800 pb-3">
                <h2 className="font-display font-black text-base text-white">
                  مركز المبرزي للبصريات والسمعيات
                </h2>
                <span className="text-[10px] text-teal-400 block font-normal">
                  صنعاء · شارع الزبيري (جوار مستشفى نور اليمن للعيون) · هاتف: 733367588
                </span>
                <span className="text-[10px] text-slate-400 font-mono mt-1 inline-block">
                  رقم السجل: {selectedPatientForView.recordNumber} · التاريخ: {selectedPatientForView.date}
                </span>
              </div>

              {/* Patient and Insurance Meta */}
              <div className="grid grid-cols-2 gap-2 text-[11px] font-mono-numbers">
                <div>
                  <span className="text-slate-500 font-sans">المريض: </span>
                  <span className="font-bold text-white font-sans">{selectedPatientForView.patientName}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-sans">شركة التأمين: </span>
                  <span className="text-teal-300 font-sans">{selectedPatientForView.insuranceCompanyName}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-sans">الرقم التأميني: </span>
                  <span className="text-white font-mono">{selectedPatientForView.insuranceCardNumber}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-sans">رقم الموافقة: </span>
                  <span className="text-teal-400 font-mono">{selectedPatientForView.approvalReferenceNo}</span>
                </div>
              </div>

              {/* Optics Exam Table */}
              {selectedPatientForView.opticsExam && (
                <div className="space-y-1.5 pt-2 border-t border-slate-800">
                  <span className="font-bold text-teal-400 block text-[11px]">👓 مقاسات كشف النظر:</span>
                  <div className="overflow-x-auto">
                    <table className="w-full text-center text-[10px] font-mono border border-slate-800">
                      <thead className="bg-slate-900 text-slate-400">
                        <tr>
                          <th className="py-1">العين</th>
                          <th className="py-1">SPH</th>
                          <th className="py-1">CYL</th>
                          <th className="py-1">AXIS</th>
                          <th className="py-1">ADD</th>
                          <th className="py-1">PD</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800 text-white">
                        <tr>
                          <td className="py-1 font-bold text-teal-400">اليمين (R)</td>
                          <td>{selectedPatientForView.opticsExam.sphRight}</td>
                          <td>{selectedPatientForView.opticsExam.cylRight}</td>
                          <td>{selectedPatientForView.opticsExam.axisRight}</td>
                          <td>{selectedPatientForView.opticsExam.addPower || '-'}</td>
                          <td>{selectedPatientForView.opticsExam.pupillaryDistance || '-'}</td>
                        </tr>
                        <tr>
                          <td className="py-1 font-bold text-teal-400">اليسار (L)</td>
                          <td>{selectedPatientForView.opticsExam.sphLeft}</td>
                          <td>{selectedPatientForView.opticsExam.cylLeft}</td>
                          <td>{selectedPatientForView.opticsExam.axisLeft}</td>
                          <td>{selectedPatientForView.opticsExam.addPower || '-'}</td>
                          <td>{selectedPatientForView.opticsExam.pupillaryDistance || '-'}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <span className="text-[10px] text-slate-300 block">
                    العدسات المعتمدة: {selectedPatientForView.opticsExam.recommendedLens}
                  </span>
                </div>
              )}

              {/* Audiology Exam Box */}
              {selectedPatientForView.audiologyExam && (
                <div className="space-y-1 pt-2 border-t border-slate-800 text-[10px]">
                  <span className="font-bold text-teal-400 block text-[11px]">🎧 تقرير السمعيات المعتمد:</span>
                  <p className="text-slate-300">
                    الأذن اليمنى: {selectedPatientForView.audiologyExam.rightEarLossDB} dB · الأذن اليسرى: {selectedPatientForView.audiologyExam.leftEarLossDB} dB ({selectedPatientForView.audiologyExam.hearingLossType})
                  </p>
                  <p className="text-teal-300">
                    السماعة الموصوفة: {selectedPatientForView.audiologyExam.recommendedAid}
                  </p>
                </div>
              )}

              {/* Financial Summary */}
              <div className="pt-2 border-t border-slate-800 text-[11px] grid grid-cols-2 gap-2 font-mono-numbers">
                <div className="bg-slate-900 p-2 rounded-lg">
                  <span className="text-slate-500 font-sans block text-[10px]">مسدد نقداً من المريض:</span>
                  <span className="text-emerald-400 font-bold">{selectedPatientForView.patientCopayYER.toLocaleString()} ريال</span>
                </div>
                <div className="bg-slate-900 p-2 rounded-lg">
                  <span className="text-slate-500 font-sans block text-[10px]">مطالبة شركة التأمين:</span>
                  <span className="text-teal-300 font-bold">{selectedPatientForView.insuranceClaimYER.toLocaleString()} ريال</span>
                </div>
              </div>

              <div className="text-[10px] text-slate-500 text-center pt-2">
                الفاحص المعتمد: {selectedPatientForView.diagnosingSpecialist} · مركز المبرزي للبصريات والسمعيات
              </div>
            </div>

            {/* Print & Share Actions */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة التقرير الطبي ومطالبة التأمين</span>
              </button>

              <button
                onClick={() => setSelectedPatientForView(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                إغلاق
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
