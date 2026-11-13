import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  Plus,
  Search,
  Filter,
  Printer,
  MessageCircle,
  FileSpreadsheet,
  Building2,
  Calendar,
  User,
  Stethoscope,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  DollarSign,
  ChevronDown,
  Edit2,
  Trash2,
  Eye,
  FileText,
  Percent,
  Check,
  X,
  RefreshCw,
  Phone
} from 'lucide-react';
import { ConfirmDeleteModal } from '../ConfirmDeleteModal';
import {
  InsuranceClaimRecord,
  InsuranceCompanyItem,
  InsuranceClaimStatus,
  InsuranceServiceType,
  BranchItem,
  StaffMember,
  CenterInfo,
  UserRole
} from '../../types';

interface InsuranceClaimsViewProps {
  claims: InsuranceClaimRecord[];
  onAddClaim: (claim: InsuranceClaimRecord) => void;
  onUpdateClaim: (claim: InsuranceClaimRecord) => void;
  onDeleteClaim: (id: string) => void;
  insuranceCompanies: InsuranceCompanyItem[];
  onAddInsuranceCompany: (company: InsuranceCompanyItem) => void;
  branches: BranchItem[];
  staff: StaffMember[];
  center: CenterInfo;
  currentUserRole: UserRole;
  selectedBranchId: string;
}

export const InsuranceClaimsView: React.FC<InsuranceClaimsViewProps> = ({
  claims,
  onAddClaim,
  onUpdateClaim,
  onDeleteClaim,
  insuranceCompanies,
  onAddInsuranceCompany,
  branches,
  staff,
  center,
  currentUserRole,
  selectedBranchId
}) => {
  // Search and filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [companyFilter, setCompanyFilter] = useState<string>('all');
  const [serviceFilter, setServiceFilter] = useState<string>('all');

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isCompanyModalOpen, setIsCompanyModalOpen] = useState(false);
  const [selectedClaimForPrint, setSelectedClaimForPrint] = useState<InsuranceClaimRecord | null>(null);
  const [editingClaim, setEditingClaim] = useState<InsuranceClaimRecord | null>(null);
  const [selectedClaimForStatus, setSelectedClaimForStatus] = useState<InsuranceClaimRecord | null>(null);
  const [claimToDelete, setClaimToDelete] = useState<InsuranceClaimRecord | null>(null);

  // Form State for new/edited claim
  const [formData, setFormData] = useState<{
    id?: string;
    claimNumber: string;
    patientName: string;
    patientPhone: string;
    insuranceCompanyId: string;
    insuranceCode: string;
    approvalNumber: string;
    approvalDate: string;
    approvalExpiryDate: string;
    doctorName: string;
    serviceType: InsuranceServiceType;
    itemDescription: string;
    totalAmountYER: number;
    discountPercentage: number;
    discountAmountYER: number;
    netAfterDiscountYER: number;
    patientCopayPercentage: number;
    patientCopayAmountYER: number;
    insuranceNetClaimYER: number;
    copayPaidStatus: 'مدفوع نقداً' | 'مدفوع عبر بنك' | 'مدفوع إلكتروني' | 'بانتظار السداد' | 'آجل / ذمة';
    claimStatus: InsuranceClaimStatus;
    branchId: string;
    notes: string;
  }>({
    claimNumber: `CLM-${new Date().getFullYear()}-${String(claims.length + 84).padStart(3, '0')}`,
    patientName: '',
    patientPhone: '',
    insuranceCompanyId: insuranceCompanies[0]?.id || '',
    insuranceCode: '',
    approvalNumber: '',
    approvalDate: new Date().toISOString().split('T')[0],
    approvalExpiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    doctorName: 'د. فهد عبدالجليل العبسي',
    serviceType: 'نظارات طبية',
    itemDescription: 'نظارة طبية كاملة وإطار مع عدسات حماية',
    totalAmountYER: 40000,
    discountPercentage: insuranceCompanies[0]?.defaultDiscountPercentage || 15,
    discountAmountYER: 6000,
    netAfterDiscountYER: 34000,
    patientCopayPercentage: insuranceCompanies[0]?.defaultCopayPercentage || 20,
    patientCopayAmountYER: 6800,
    insuranceNetClaimYER: 27200,
    copayPaidStatus: 'مدفوع نقداً',
    claimStatus: 'جديدة - بانتظار الرفع',
    branchId: selectedBranchId !== 'all' ? selectedBranchId : branches[0]?.id || 'br-mabarzi-main',
    notes: ''
  });

  // New Company Form State
  const [newCompanyData, setNewCompanyData] = useState({
    name: '',
    code: '',
    defaultDiscountPercentage: 15,
    defaultCopayPercentage: 20,
    phone: '',
    email: '',
    address: 'صنعاء',
    contactPerson: '',
    notes: ''
  });

  // Doctors list (from staff + popular eye specialists in Sana'a)
  const availableDoctors = useMemo(() => {
    const list = [
      'د. فهد عبدالجليل العبسي (استشاري المركز)',
      'د. خالد عبدالملك (استشاري طب وجراحة العيون)',
      'د. أحمد القدسي (أخصائي سمعيات ونطق)',
      'د. نجيب شرف (استشاري عيون)',
      'د. ياسمين المؤيد (طبيبة معتمدة)',
      'د. نبيل الشجاع (عيادة السمع والنطق)'
    ];
    staff.forEach((s) => {
      if (!list.includes(s.name)) {
        list.push(s.name);
      }
    });
    return list;
  }, [staff]);

  // Recalculate financial breakdown
  const recalculateAmounts = (
    total: number,
    discPercent: number,
    copayPercent: number
  ) => {
    const discountVal = Math.round((total * discPercent) / 100);
    const netAfterDisc = Math.max(0, total - discountVal);
    const copayVal = Math.round((netAfterDisc * copayPercent) / 100);
    const claimVal = Math.max(0, netAfterDisc - copayVal);
    return {
      discountAmountYER: discountVal,
      netAfterDiscountYER: netAfterDisc,
      patientCopayAmountYER: copayVal,
      insuranceNetClaimYER: claimVal
    };
  };

  // Handle changing insurance company in form
  const handleCompanyChange = (companyId: string) => {
    const comp = insuranceCompanies.find((c) => c.id === companyId);
    const discPct = comp ? comp.defaultDiscountPercentage : formData.discountPercentage;
    const copayPct = comp ? comp.defaultCopayPercentage : formData.patientCopayPercentage;
    const calc = recalculateAmounts(formData.totalAmountYER, discPct, copayPct);

    setFormData((prev) => ({
      ...prev,
      insuranceCompanyId: companyId,
      discountPercentage: discPct,
      patientCopayPercentage: copayPct,
      ...calc
    }));
  };

  // Open modal for new claim
  const handleOpenAddModal = () => {
    const firstComp = insuranceCompanies[0];
    const disc = firstComp?.defaultDiscountPercentage || 15;
    const copay = firstComp?.defaultCopayPercentage || 20;
    const total = 45000;
    const calc = recalculateAmounts(total, disc, copay);

    setEditingClaim(null);
    setFormData({
      claimNumber: `CLM-${new Date().getFullYear()}-${String(claims.length + 84).padStart(3, '0')}`,
      patientName: '',
      patientPhone: '',
      insuranceCompanyId: firstComp?.id || '',
      insuranceCode: '',
      approvalNumber: '',
      approvalDate: new Date().toISOString().split('T')[0],
      approvalExpiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      doctorName: availableDoctors[0] || 'د. فهد عبدالجليل العبسي',
      serviceType: 'نظارات طبية',
      itemDescription: 'نظارة طبية كاملة (إطار تيتانيوم مرن + عدسات بلوكات)',
      totalAmountYER: total,
      discountPercentage: disc,
      patientCopayPercentage: copay,
      ...calc,
      copayPaidStatus: 'مدفوع نقداً',
      claimStatus: 'جديدة - بانتظار الرفع',
      branchId: selectedBranchId !== 'all' ? selectedBranchId : branches[0]?.id || 'br-mabarzi-main',
      notes: ''
    });
    setIsAddModalOpen(true);
  };

  // Open modal for editing claim
  const handleOpenEditModal = (claim: InsuranceClaimRecord) => {
    setEditingClaim(claim);
    const discPct =
      claim.totalAmountYER > 0
        ? Math.round((claim.discountAmountYER / claim.totalAmountYER) * 100)
        : 15;

    setFormData({
      id: claim.id,
      claimNumber: claim.claimNumber,
      patientName: claim.patientName,
      patientPhone: claim.patientPhone || '',
      insuranceCompanyId: claim.insuranceCompanyId,
      insuranceCode: claim.insuranceCode,
      approvalNumber: claim.approvalNumber,
      approvalDate: claim.approvalDate,
      approvalExpiryDate: claim.approvalExpiryDate || '',
      doctorName: claim.doctorName,
      serviceType: claim.serviceType,
      itemDescription: claim.itemDescription,
      totalAmountYER: claim.totalAmountYER,
      discountPercentage: discPct,
      discountAmountYER: claim.discountAmountYER,
      netAfterDiscountYER: claim.netAfterDiscountYER,
      patientCopayPercentage: claim.patientCopayPercentage,
      patientCopayAmountYER: claim.patientCopayAmountYER,
      insuranceNetClaimYER: claim.insuranceNetClaimYER,
      copayPaidStatus: claim.copayPaidStatus,
      claimStatus: claim.claimStatus,
      branchId: claim.branchId,
      notes: claim.notes || ''
    });
    setIsAddModalOpen(true);
  };

  // Save claim
  const handleSaveClaim = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.patientName.trim()) {
      alert('يرجى كتابة اسم المريض');
      return;
    }
    if (!formData.approvalNumber.trim()) {
      alert('يرجى كتابة رقم الموافقة الطبية');
      return;
    }
    if (!formData.insuranceCode.trim()) {
      alert('يرجى كتابة الكود التأميني للمريض');
      return;
    }

    const company = insuranceCompanies.find((c) => c.id === formData.insuranceCompanyId);
    const branch = branches.find((b) => b.id === formData.branchId);

    const record: InsuranceClaimRecord = {
      id: editingClaim ? editingClaim.id : `clm-${Date.now()}`,
      claimNumber: formData.claimNumber,
      patientName: formData.patientName.trim(),
      patientPhone: formData.patientPhone.trim() || undefined,
      insuranceCompanyId: formData.insuranceCompanyId,
      insuranceCompanyName: company ? company.name : 'شركة تأمين',
      insuranceCode: formData.insuranceCode.trim(),
      approvalNumber: formData.approvalNumber.trim(),
      approvalDate: formData.approvalDate,
      approvalExpiryDate: formData.approvalExpiryDate || undefined,
      doctorName: formData.doctorName,
      serviceType: formData.serviceType,
      itemDescription: formData.itemDescription.trim(),
      totalAmountYER: Number(formData.totalAmountYER) || 0,
      discountAmountYER: Number(formData.discountAmountYER) || 0,
      netAfterDiscountYER: Number(formData.netAfterDiscountYER) || 0,
      patientCopayPercentage: Number(formData.patientCopayPercentage) || 0,
      patientCopayAmountYER: Number(formData.patientCopayAmountYER) || 0,
      insuranceNetClaimYER: Number(formData.insuranceNetClaimYER) || 0,
      copayPaidStatus: formData.copayPaidStatus,
      claimStatus: formData.claimStatus,
      branchId: formData.branchId,
      branchName: branch ? branch.name : 'المركز الرئيسي',
      notes: formData.notes.trim() || undefined,
      createdAt: editingClaim ? editingClaim.createdAt : new Date().toLocaleString('ar-YE'),
      updatedAt: new Date().toLocaleString('ar-YE')
    };

    if (editingClaim) {
      onUpdateClaim(record);
    } else {
      onAddClaim(record);
    }

    setIsAddModalOpen(false);
  };

  // Save new company
  const handleSaveCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompanyData.name.trim()) {
      alert('يرجى كتابة اسم شركة التأمين');
      return;
    }
    const newComp: InsuranceCompanyItem = {
      id: `ins-${Date.now()}`,
      name: newCompanyData.name.trim(),
      code: newCompanyData.code.trim() || `INS-${Math.floor(100 + Math.random() * 900)}`,
      defaultDiscountPercentage: Number(newCompanyData.defaultDiscountPercentage) || 10,
      defaultCopayPercentage: Number(newCompanyData.defaultCopayPercentage) || 20,
      phone: newCompanyData.phone.trim() || undefined,
      email: newCompanyData.email.trim() || undefined,
      address: newCompanyData.address.trim() || 'صنعاء',
      contactPerson: newCompanyData.contactPerson.trim() || undefined,
      notes: newCompanyData.notes.trim() || undefined,
      active: true
    };
    onAddInsuranceCompany(newComp);
    setFormData((prev) => ({
      ...prev,
      insuranceCompanyId: newComp.id,
      discountPercentage: newComp.defaultDiscountPercentage,
      patientCopayPercentage: newComp.defaultCopayPercentage
    }));
    setIsCompanyModalOpen(false);
    setNewCompanyData({
      name: '',
      code: '',
      defaultDiscountPercentage: 15,
      defaultCopayPercentage: 20,
      phone: '',
      email: '',
      address: 'صنعاء',
      contactPerson: '',
      notes: ''
    });
  };

  // Quick WhatsApp sender for patient confirmation
  const handleSendWhatsAppToPatient = (claim: InsuranceClaimRecord) => {
    const phone = claim.patientPhone || '';
    if (!phone) {
      alert('لا يوجد رقم هاتف مسجل للمريض');
      return;
    }
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const fullPhone = cleanPhone.startsWith('967')
      ? cleanPhone
      : cleanPhone.startsWith('0')
      ? `967${cleanPhone.substring(1)}`
      : `967${cleanPhone}`;

    const text = `مرحباً بك عزيزنا: *${claim.patientName}* 🌹
من مركز *المبرزي للبصريات والسمعيات* 👓

تم اعتماد موافقة التأمين الطبي لطلبكم بنجاح:
🛡️ *شركة التأمين:* ${claim.insuranceCompanyName}
📋 *رقم الموافقة:* ${claim.approvalNumber}
🆔 *الكود التأميني:* ${claim.insuranceCode}
🩺 *الطبيب الفاحص:* ${claim.doctorName}
📦 *الخدمة:* ${claim.serviceType} - ${claim.itemDescription}

💰 *البيانات المالية:*
- المبلغ الإجمالي: ${claim.totalAmountYER.toLocaleString()} ر.ي
- نسبة التحمل المقررة: ${claim.patientCopayPercentage}%
- *مبلغ التحمل المطلوب سداده:* ${claim.patientCopayAmountYER.toLocaleString()} ر.ي
- *صافي التغطية المعتمدة على التأمين:* ${claim.insuranceNetClaimYER.toLocaleString()} ر.ي

شكراً لثقتكم بالمركز 🌹
خدمة العملاء: ${center.phone} / ${center.whatsapp}`;

    window.open(`https://wa.me/${fullPhone}?text=${encodeURIComponent(text)}`, '_blank');
  };

  // Export claims batch to CSV for insurance provider billing
  const handleExportCSV = () => {
    if (filteredClaims.length === 0) {
      alert('لا توجد مطالبات مطابقة للتصدير');
      return;
    }
    const headers = [
      'رقم المطالبة',
      'اسم المريض',
      'رقم الهاتف',
      'شركة التأمين',
      'رقم الموافقة',
      'الكود التأميني',
      'تاريخ الموافقة',
      'الطبيب الفاحص',
      'نوع الخدمة',
      'المبلغ الكلي',
      'الخصم',
      'الصافي بعد الخصم',
      'نسبة التحمل',
      'مبلغ التحمل (المريض)',
      'صافي مطالبة التأمين',
      'حالة المطالبة',
      'الفرع'
    ];

    const rows = filteredClaims.map((c) => [
      c.claimNumber,
      `"${c.patientName}"`,
      c.patientPhone || '',
      `"${c.insuranceCompanyName}"`,
      c.approvalNumber,
      c.insuranceCode,
      c.approvalDate,
      `"${c.doctorName}"`,
      `"${c.serviceType}"`,
      c.totalAmountYER,
      c.discountAmountYER,
      c.netAfterDiscountYER,
      `${c.patientCopayPercentage}%`,
      c.patientCopayAmountYER,
      c.insuranceNetClaimYER,
      `"${c.claimStatus}"`,
      `"${c.branchName}"`
    ]);

    const csvContent =
      '\uFEFF' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `كشف_مطالبات_التأمين_المبرزي_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filtered claims
  const filteredClaims = useMemo(() => {
    return claims.filter((claim) => {
      // Branch filter
      if (selectedBranchId !== 'all' && claim.branchId !== selectedBranchId) {
        return false;
      }
      // Status filter
      if (statusFilter !== 'all' && claim.claimStatus !== statusFilter) {
        return false;
      }
      // Company filter
      if (companyFilter !== 'all' && claim.insuranceCompanyId !== companyFilter) {
        return false;
      }
      // Service filter
      if (serviceFilter !== 'all' && claim.serviceType !== serviceFilter) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = claim.patientName.toLowerCase().includes(q);
        const matchApproval = claim.approvalNumber.toLowerCase().includes(q);
        const matchCode = claim.insuranceCode.toLowerCase().includes(q);
        const matchDoctor = claim.doctorName.toLowerCase().includes(q);
        const matchClaimNum = claim.claimNumber.toLowerCase().includes(q);
        const matchPhone = (claim.patientPhone || '').includes(q);
        if (!matchName && !matchApproval && !matchCode && !matchDoctor && !matchClaimNum && !matchPhone) {
          return false;
        }
      }
      return true;
    });
  }, [claims, selectedBranchId, statusFilter, companyFilter, serviceFilter, searchQuery]);

  // KPI Metrics Calculations
  const metrics = useMemo(() => {
    const list = selectedBranchId === 'all'
      ? claims
      : claims.filter((c) => c.branchId === selectedBranchId);

    const totalClaimsAmount = list.reduce((sum, c) => sum + c.totalAmountYER, 0);
    const totalDiscountAmount = list.reduce((sum, c) => sum + c.discountAmountYER, 0);
    const totalPatientCopay = list.reduce((sum, c) => sum + c.patientCopayAmountYER, 0);
    const totalInsuranceNetClaim = list.reduce((sum, c) => sum + c.insuranceNetClaimYER, 0);

    const pendingClaimsCount = list.filter(
      (c) => c.claimStatus === 'جديدة - بانتظار الرفع' || c.claimStatus === 'تم الرفع للمطالبة'
    ).length;
    const settledClaimsAmount = list
      .filter((c) => c.claimStatus === 'مسددة من التأمين')
      .reduce((sum, c) => sum + c.insuranceNetClaimYER, 0);

    return {
      count: list.length,
      totalClaimsAmount,
      totalDiscountAmount,
      totalPatientCopay,
      totalInsuranceNetClaim,
      pendingClaimsCount,
      settledClaimsAmount
    };
  }, [claims, selectedBranchId]);

  // Status Badge Helper
  const getStatusBadge = (status: InsuranceClaimStatus) => {
    switch (status) {
      case 'جديدة - بانتظار الرفع':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
            <Clock className="w-3.5 h-3.5" />
            جديدة (بانتظار الرفع)
          </span>
        );
      case 'تم الرفع للمطالبة':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-sky-500/15 text-sky-400 border border-sky-500/30">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            تم الرفع للشركة
          </span>
        );
      case 'معتمدة ومطابقة':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-teal-500/15 text-teal-300 border border-teal-500/30">
            <CheckCircle2 className="w-3.5 h-3.5" />
            معتمدة ومطابقة
          </span>
        );
      case 'مسددة من التأمين':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
            <Check className="w-3.5 h-3.5" />
            مسددة بالكامل
          </span>
        );
      case 'مرفوضة':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
            <XCircle className="w-3.5 h-3.5" />
            مرفوضة من التأمين
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 pb-28 sm:pb-12 select-none touch-pan-y">
      {/* Top Banner & KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Billed to Insurance */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex items-center justify-between shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-1.5 h-full bg-gradient-to-b from-sky-500 to-teal-400" />
          <div>
            <p className="text-xs font-bold text-slate-400">صافي مطالبات التأمين</p>
            <h3 className="text-xl sm:text-2xl font-black text-white mt-1 font-mono">
              {metrics.totalInsuranceNetClaim.toLocaleString()} <span className="text-xs font-normal text-sky-400">ر.ي</span>
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">
              مجموع {metrics.count} مطالبة معتمدة
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
        </div>

        {/* Patient Copay Collected */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex items-center justify-between shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-1.5 h-full bg-gradient-to-b from-emerald-500 to-teal-500" />
          <div>
            <p className="text-xs font-bold text-slate-400">تحمّلات المرضى المحصلة</p>
            <h3 className="text-xl sm:text-2xl font-black text-emerald-400 mt-1 font-mono">
              {metrics.totalPatientCopay.toLocaleString()} <span className="text-xs font-normal text-emerald-500">ر.ي</span>
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">
              تحصيل نقدي / دفع إلكتروني
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        {/* Settled Claims */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex items-center justify-between shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-1.5 h-full bg-gradient-to-b from-teal-500 to-sky-500" />
          <div>
            <p className="text-xs font-bold text-slate-400">المطالبات المسددة بنكياً</p>
            <h3 className="text-xl sm:text-2xl font-black text-teal-300 mt-1 font-mono">
              {metrics.settledClaimsAmount.toLocaleString()} <span className="text-xs font-normal text-teal-400">ر.ي</span>
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">
              حوالات بنكية ومطابقة بالحساب
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-300">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        {/* Pending Claims Count */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex items-center justify-between shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-1.5 h-full bg-gradient-to-b from-amber-500 to-rose-400" />
          <div>
            <p className="text-xs font-bold text-slate-400">مطالبات قيد المتابعة والرفع</p>
            <h3 className="text-xl sm:text-2xl font-black text-amber-400 mt-1 font-mono">
              {metrics.pendingClaimsCount} <span className="text-xs font-normal text-amber-300">مطالبة</span>
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">
              بانتظار دورة التحصيل من الشركات
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Clock className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Action Header & Tools Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleOpenAddModal}
              className="py-2.5 px-4 bg-gradient-to-r from-sky-600 via-teal-500 to-emerald-500 hover:from-sky-500 hover:to-emerald-400 text-white font-bold rounded-xl text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-sky-600/25 transition cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>تسجيل مطالبة تأمين جديدة</span>
            </button>

            <button
              onClick={() => setIsCompanyModalOpen(true)}
              className="py-2.5 px-3.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold rounded-xl text-xs sm:text-sm flex items-center gap-1.5 transition cursor-pointer"
            >
              <Building2 className="w-4 h-4 text-sky-400" />
              <span>دليل شركات التأمين ({insuranceCompanies.length})</span>
            </button>

            <button
              onClick={handleExportCSV}
              className="py-2.5 px-3.5 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 font-bold rounded-xl text-xs sm:text-sm flex items-center gap-1.5 transition cursor-pointer"
              title="تصدير كشف المطالبات بتنسيق Excel/CSV للمطابقة مع شركات التأمين"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span className="hidden sm:inline">تصدير كشف المطالبات (Excel)</span>
            </button>
          </div>

          {/* Quick Notice */}
          <div className="text-left text-[11px] text-slate-400 flex items-center gap-1.5 bg-slate-950/60 px-3 py-1.5 rounded-xl border border-slate-800">
            <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
            <span>نظام معتمد: حساب آلي للتحمّل والخصومات وأرشفة أرقام الموافقات الرسمية</span>
          </div>
        </div>

        {/* Filters and Search Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-3 border-t border-slate-800/80">
          {/* Search Box */}
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث باسم المريض، رقم الموافقة، الكود التأميني، أو الطبيب..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500 transition"
            />
          </div>

          {/* Company Filter */}
          <div>
            <select
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500 transition cursor-pointer appearance-none text-right"
            >
              <option value="all">جميع شركات التأمين ({insuranceCompanies.length})</option>
              {insuranceCompanies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500 transition cursor-pointer appearance-none text-right"
            >
              <option value="all">جميع الحالات</option>
              <option value="جديدة - بانتظار الرفع">جديدة - بانتظار الرفع</option>
              <option value="تم الرفع للمطالبة">تم الرفع للمطالبة</option>
              <option value="معتمدة ومطابقة">معتمدة ومطابقة</option>
              <option value="مسددة من التأمين">مسددة من التأمين</option>
              <option value="مرفوضة">مرفوضة</option>
            </select>
          </div>

          {/* Service Filter */}
          <div>
            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500 transition cursor-pointer appearance-none text-right"
            >
              <option value="all">جميع الخدمات</option>
              <option value="نظارات طبية">نظارات طبية</option>
              <option value="عدسات لاصقة">عدسات لاصقة</option>
              <option value="سماعات طبية">سماعات طبية</option>
              <option value="فحص وتخطيط سمع">فحص وتخطيط سمع</option>
              <option value="صيانة وقطع غيار">صيانة وقطع غيار</option>
            </select>
          </div>
        </div>
      </div>

      {/* Claims Table / Cards */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-sky-400" />
            <h4 className="text-sm font-bold text-white">
              سجل مطالبات التأمين الصحي
            </h4>
            <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-xs font-mono font-bold">
              {filteredClaims.length}
            </span>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            العملة المعتمدة: ريال يمني (ر.ي)
          </span>
        </div>

        {filteredClaims.length === 0 ? (
          <div className="p-12 text-center text-slate-400 space-y-3">
            <ShieldCheck className="w-12 h-12 text-slate-600 mx-auto" />
            <p className="text-sm">لا توجد مطالبات تأمين مطابقة لشروط البحث والتصفية.</p>
            <button
              onClick={handleOpenAddModal}
              className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة أول مطالبة تأمين</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-950/70 text-slate-400 border-b border-slate-800 uppercase font-bold text-[11px]">
                <tr>
                  <th className="py-3 px-4">رقم المطالبة والمريض</th>
                  <th className="py-3 px-4">رقم الموافقة والكود التأميني</th>
                  <th className="py-3 px-4">شركة التأمين والطبيب</th>
                  <th className="py-3 px-4">المبلغ الكلي والخصم</th>
                  <th className="py-3 px-4">تحمل المريض (المدفوع)</th>
                  <th className="py-3 px-4">صافي مطالبة التأمين</th>
                  <th className="py-3 px-4 text-center">الحالة</th>
                  <th className="py-3 px-4 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-200">
                {filteredClaims.map((claim) => (
                  <tr
                    key={claim.id}
                    className="hover:bg-slate-800/40 transition-colors group"
                  >
                    {/* Patient & Claim ID */}
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-white text-sm flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                        <span>{claim.patientName}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400 font-mono">
                        <span className="text-sky-300 font-bold">{claim.claimNumber}</span>
                        <span>•</span>
                        <span>{claim.serviceType}</span>
                        {claim.patientPhone && (
                          <>
                            <span>•</span>
                            <span className="text-slate-400">{claim.patientPhone}</span>
                          </>
                        )}
                      </div>
                    </td>

                    {/* Approval No & Code */}
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold text-emerald-400 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{claim.approvalNumber}</span>
                      </div>
                      <div className="text-[11px] text-slate-300 font-mono mt-0.5">
                        كود: <span className="text-slate-200 font-semibold">{claim.insuranceCode}</span>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        بتاريخ: {claim.approvalDate}
                      </div>
                    </td>

                    {/* Insurance Company & Doctor */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-sky-300 flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                        <span className="truncate max-w-[180px]">{claim.insuranceCompanyName}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-1">
                        <Stethoscope className="w-3 h-3 text-teal-400 shrink-0" />
                        <span className="truncate max-w-[180px]">{claim.doctorName}</span>
                      </div>
                    </td>

                    {/* Total & Discount */}
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold text-white">
                        {claim.totalAmountYER.toLocaleString()} ر.ي
                      </div>
                      <div className="text-[10px] text-rose-400 font-mono mt-0.5">
                        خصم: -{claim.discountAmountYER.toLocaleString()} ر.ي
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                        الصافي: {claim.netAfterDiscountYER.toLocaleString()} ر.ي
                      </div>
                    </td>

                    {/* Patient Copay */}
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold text-amber-300">
                        {claim.patientCopayAmountYER.toLocaleString()} ر.ي
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        نسبة التحمل: <span className="font-mono font-semibold text-slate-300">%{claim.patientCopayPercentage}</span>
                      </div>
                      <span className="inline-block mt-1 text-[9.5px] px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {claim.copayPaidStatus}
                      </span>
                    </td>

                    {/* Net Insurance Claim */}
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-black text-sky-400 text-sm">
                        {claim.insuranceNetClaimYER.toLocaleString()} ر.ي
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        مستحق على شركة التأمين
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4 text-center">
                      {getStatusBadge(claim.claimStatus)}
                      {claim.settledReference && (
                        <div className="text-[9px] font-mono text-slate-400 mt-1">
                          سند: {claim.settledReference}
                        </div>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {/* Print Voucher */}
                        <button
                          onClick={() => setSelectedClaimForPrint(claim)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-sky-600/30 text-sky-400 border border-slate-700 hover:border-sky-500/50 transition cursor-pointer"
                          title="طباعة كشف المطالبة وسند التحمل الرسمي"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>

                        {/* WhatsApp to Patient */}
                        {claim.patientPhone && (
                          <button
                            onClick={() => handleSendWhatsAppToPatient(claim)}
                            className="p-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 transition cursor-pointer"
                            title="إرسال إشعار بالموافقة ومبلغ التحمل عبر واتساب"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Edit Claim */}
                        <button
                          onClick={() => handleOpenEditModal(claim)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition cursor-pointer"
                          title="تعديل بيانات المطالبة"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        {/* Update Status Dropdown / Action */}
                        <button
                          onClick={() => setSelectedClaimForStatus(claim)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-teal-600/30 text-teal-300 border border-slate-700 hover:border-teal-500/40 transition cursor-pointer"
                          title="تحديث حالة المطالبة (رفع / اعتماد / تسديد)"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>

                        {/* Delete Claim */}
                        {currentUserRole === 'admin' && (
                          <button
                            type="button"
                            onClick={() => setClaimToDelete(claim)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/20 text-rose-400 border border-slate-700 hover:border-rose-500/30 transition cursor-pointer"
                            title="حذف المطالبة"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* MODAL 1: ADD / EDIT INSURANCE CLAIM                       */}
      {/* ========================================================= */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
          style={{ touchAction: 'pan-y' }}
        >
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Pinned Modal Header */}
            <div className="shrink-0 sticky top-0 z-30 bg-slate-900/98 backdrop-blur-md flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-800">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition cursor-pointer active:scale-95 shadow-sm shrink-0"
                >
                  ← رجوع
                </button>
                <div className="w-8 h-8 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-white truncate">
                    {editingClaim ? 'تعديل مطالبة تأمين طبي' : 'تسجيل مطالبة تأمين طبي جديدة'}
                  </h3>
                  <p className="text-[11px] text-slate-400 truncate">
                    رقم المطالبة: <span className="font-mono text-sky-300 font-bold">{formData.claimNumber}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 flex items-center justify-center transition cursor-pointer active:scale-95 shrink-0"
                title="إغلاق"
              >
                <X className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>
            <div
              className="flex-1 overflow-y-auto touch-pan-y overscroll-contain p-4 sm:p-5"
              style={{ touchAction: 'pan-y pinch-zoom', WebkitOverflowScrolling: 'touch' }}
            >
            <form onSubmit={handleSaveClaim} className="space-y-4">
              {/* Row 1: Patient Name & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    اسم المريض / المستفيد <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.patientName}
                    onChange={(e) => setFormData({ ...formData, patientName: e.target.value })}
                    placeholder="مثال: عبدالرحمن محمد الآنسي"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    رقم هاتف المريض (لواتساب وإشعار الموافقة)
                  </label>
                  <input
                    type="text"
                    value={formData.patientPhone}
                    onChange={(e) => setFormData({ ...formData, patientPhone: e.target.value })}
                    placeholder="77XXXXXXX"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500 font-mono text-left"
                    dir="ltr"
                  />
                </div>
              </div>

              {/* Row 2: Insurance Company & Doctor */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    شركة التأمين الصحي <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.insuranceCompanyId}
                    onChange={(e) => handleCompanyChange(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500 cursor-pointer text-right"
                  >
                    {insuranceCompanies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} (خصم {c.defaultDiscountPercentage}% - تحمّل {c.defaultCopayPercentage}%)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    الطبيب / الفاحص المعتمد <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    list="doctorsList"
                    value={formData.doctorName}
                    onChange={(e) => setFormData({ ...formData, doctorName: e.target.value })}
                    placeholder="اختر أو اكتب اسم الطبيب"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                  />
                  <datalist id="doctorsList">
                    {availableDoctors.map((doc, idx) => (
                      <option key={idx} value={doc} />
                    ))}
                  </datalist>
                </div>
              </div>

              {/* Row 3: Approval Number & Insurance Code */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    رقم الموافقة الطبية (Approval No.) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.approvalNumber}
                    onChange={(e) => setFormData({ ...formData, approvalNumber: e.target.value })}
                    placeholder="مثال: APR-2026-9041"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-emerald-400 font-mono font-bold placeholder:text-slate-500 focus:outline-none focus:border-sky-500 text-left"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    الكود التأميني / رقم البطاقة <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.insuranceCode}
                    onChange={(e) => setFormData({ ...formData, insuranceCode: e.target.value })}
                    placeholder="مثال: UII-994821-A"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-sky-400 font-mono font-bold placeholder:text-slate-500 focus:outline-none focus:border-sky-500 text-left"
                    dir="ltr"
                  />
                </div>
              </div>

              {/* Row 4: Approval Date & Expiry Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    تاريخ الموافقة <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.approvalDate}
                    onChange={(e) => setFormData({ ...formData, approvalDate: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    تاريخ انتهاء صلاحية الموافقة
                  </label>
                  <input
                    type="date"
                    value={formData.approvalExpiryDate}
                    onChange={(e) => setFormData({ ...formData, approvalExpiryDate: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              {/* Row 5: Service Type & Description */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    نوع الخدمة
                  </label>
                  <select
                    value={formData.serviceType}
                    onChange={(e) => setFormData({ ...formData, serviceType: e.target.value as InsuranceServiceType })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500 cursor-pointer text-right"
                  >
                    <option value="نظارات طبية">نظارات طبية</option>
                    <option value="عدسات لاصقة">عدسات لاصقة</option>
                    <option value="سماعات طبية">سماعات طبية</option>
                    <option value="فحص وتخطيط سمع">فحص وتخطيط سمع</option>
                    <option value="صيانة وقطع غيار">صيانة وقطع غيار</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    وصف الأصناف والخدمات المقدمة للمريض
                  </label>
                  <input
                    type="text"
                    value={formData.itemDescription}
                    onChange={(e) => setFormData({ ...formData, itemDescription: e.target.value })}
                    placeholder="مثال: إطار تيتانيوم مرن + عدسات بلوكات مضغوطة 1.61"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              {/* Financial Box: Real-Time Auto Calculation */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
                  <span className="text-xs font-bold text-sky-400 flex items-center gap-1.5">
                    <DollarSign className="w-4 h-4" />
                    الحسابات المالية وتوزيع التحمّل (ريال يمني)
                  </span>
                  <span className="text-[10px] text-slate-400">حساب آلي فوري</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Total Amount */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      المبلغ الكلي (Total)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={formData.totalAmountYER}
                      onChange={(e) => {
                        const total = Number(e.target.value) || 0;
                        const calc = recalculateAmounts(
                          total,
                          formData.discountPercentage,
                          formData.patientCopayPercentage
                        );
                        setFormData({
                          ...formData,
                          totalAmountYER: total,
                          ...calc
                        });
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono font-bold focus:outline-none focus:border-sky-500 text-left"
                    />
                  </div>

                  {/* Discount % */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      نسبة الخصم المتفق عليها %
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={formData.discountPercentage}
                      onChange={(e) => {
                        const disc = Number(e.target.value) || 0;
                        const calc = recalculateAmounts(
                          formData.totalAmountYER,
                          disc,
                          formData.patientCopayPercentage
                        );
                        setFormData({
                          ...formData,
                          discountPercentage: disc,
                          ...calc
                        });
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-rose-400 font-mono font-bold focus:outline-none focus:border-sky-500 text-left"
                    />
                    <p className="text-[10px] text-slate-400 mt-1 font-mono">
                      قيمة الخصم: {formData.discountAmountYER.toLocaleString()} ر.ي
                    </p>
                  </div>

                  {/* Patient Copay % */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      نسبة تحمّل المريض %
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={formData.patientCopayPercentage}
                      onChange={(e) => {
                        const copay = Number(e.target.value) || 0;
                        const calc = recalculateAmounts(
                          formData.totalAmountYER,
                          formData.discountPercentage,
                          copay
                        );
                        setFormData({
                          ...formData,
                          patientCopayPercentage: copay,
                          ...calc
                        });
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-amber-300 font-mono font-bold focus:outline-none focus:border-sky-500 text-left"
                    />
                    <p className="text-[10px] text-slate-400 mt-1 font-mono">
                      الصافي بعد الخصم: {formData.netAfterDiscountYER.toLocaleString()} ر.ي
                    </p>
                  </div>
                </div>

                {/* Calculation Summary Highlights */}
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-center">
                    <span className="text-[10px] text-amber-300 font-semibold block">
                      مبلغ تحمّل المريض (يدفع نقداً للكاشير):
                    </span>
                    <span className="text-base sm:text-lg font-black text-amber-300 font-mono">
                      {formData.patientCopayAmountYER.toLocaleString()} ر.ي
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-sky-500/10 border border-sky-500/20 text-center">
                    <span className="text-[10px] text-sky-300 font-semibold block">
                      صافي المطالبة لشركة التأمين (Billed):
                    </span>
                    <span className="text-base sm:text-lg font-black text-sky-400 font-mono">
                      {formData.insuranceNetClaimYER.toLocaleString()} ر.ي
                    </span>
                  </div>
                </div>
              </div>

              {/* Row 6: Copay Payment Status & Claim Lifecycle */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    حالة سداد تحمّل المريض
                  </label>
                  <select
                    value={formData.copayPaidStatus}
                    onChange={(e) => setFormData({ ...formData, copayPaidStatus: e.target.value as any })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500 cursor-pointer text-right"
                  >
                    <option value="مدفوع نقداً">مدفوع نقداً بالصندوق</option>
                    <option value="مدفوع إلكتروني">مدفوع عبر بنك/محفظة</option>
                    <option value="آجل / ذمة">آجل / ذمة على المريض</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    حالة المطالبة
                  </label>
                  <select
                    value={formData.claimStatus}
                    onChange={(e) => setFormData({ ...formData, claimStatus: e.target.value as InsuranceClaimStatus })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500 cursor-pointer text-right"
                  >
                    <option value="جديدة - بانتظار الرفع">جديدة - بانتظار الرفع</option>
                    <option value="تم الرفع للمطالبة">تم الرفع للمطالبة</option>
                    <option value="معتمدة ومطابقة">معتمدة ومطابقة</option>
                    <option value="مسددة من التأمين">مسددة من التأمين</option>
                    <option value="مرفوضة">مرفوضة</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    فرع المركز
                  </label>
                  <select
                    value={formData.branchId}
                    onChange={(e) => setFormData({ ...formData, branchId: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500 cursor-pointer text-right"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  ملاحظات إضافية على الموافقة
                </label>
                <input
                  type="text"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="مثال: تم إرفاق كرت التأمين وصورة فحص النظر الكمبيوتري"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-sky-600 via-teal-500 to-emerald-500 hover:from-sky-500 hover:to-emerald-400 text-white font-bold rounded-xl text-xs shadow-md shadow-sky-600/30 transition cursor-pointer"
                >
                  {editingClaim ? 'حفظ التعديلات' : 'اعتماد وتسجيل المطالبة'}
                </button>
              </div>
            </form>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 2: INSURANCE COMPANIES DIRECTORY                    */}
      {/* ========================================================= */}
      {isCompanyModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
          style={{ touchAction: 'pan-y' }}
        >
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="shrink-0 sticky top-0 z-30 bg-slate-900/98 backdrop-blur-md flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-800">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setIsCompanyModalOpen(false)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition cursor-pointer active:scale-95 shadow-sm shrink-0"
                >
                  ← رجوع
                </button>
                <Building2 className="w-5 h-5 text-sky-400 shrink-0" />
                <h3 className="text-sm sm:text-base font-bold text-white truncate">
                  دليل شركات وهيئات التأمين الصحي المعتمدة
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCompanyModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 flex items-center justify-center transition cursor-pointer active:scale-95 shrink-0"
                title="إغلاق"
              >
                <X className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>
            <div
              className="flex-1 overflow-y-auto touch-pan-y overscroll-contain p-4 sm:p-5"
              style={{ touchAction: 'pan-y pinch-zoom', WebkitOverflowScrolling: 'touch' }}
            >

            {/* List of existing companies */}
            <div className="space-y-2 mb-5">
              {insuranceCompanies.map((c) => (
                <div
                  key={c.id}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 flex items-center justify-between"
                >
                  <div>
                    <h5 className="font-bold text-white text-xs flex items-center gap-2">
                      <span>{c.name}</span>
                      <span className="font-mono text-[10px] text-sky-400 bg-sky-500/10 px-1.5 py-0.2 rounded border border-sky-500/20">
                        {c.code}
                      </span>
                    </h5>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      الخصم الافتراضي: <span className="font-mono text-rose-400 font-bold">{c.defaultDiscountPercentage}%</span> • تحمّل المريض: <span className="font-mono text-amber-400 font-bold">{c.defaultCopayPercentage}%</span>
                    </p>
                    {c.phone && (
                      <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                        هاتف: {c.phone} {c.contactPerson ? `• ${c.contactPerson}` : ''}
                      </p>
                    )}
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-bold border border-emerald-500/30">
                    نشط ومعتمد
                  </span>
                </div>
              ))}
            </div>

            {/* Form to Add New Company */}
            <div className="pt-3 border-t border-slate-800">
              <h4 className="text-xs font-bold text-sky-400 mb-2.5 flex items-center gap-1.5">
                <Plus className="w-4 h-4" />
                إضافة شركة تأمين جديدة للنظام
              </h4>

              <form onSubmit={handleSaveCompany} className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      اسم شركة التأمين <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={newCompanyData.name}
                      onChange={(e) => setNewCompanyData({ ...newCompanyData, name: e.target.value })}
                      placeholder="مثال: شركة التكافل للتأمين"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      كود الشركة المعتمد
                    </label>
                    <input
                      type="text"
                      value={newCompanyData.code}
                      onChange={(e) => setNewCompanyData({ ...newCompanyData, code: e.target.value })}
                      placeholder="TAKAFUL-MED"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500 font-mono text-left"
                      dir="ltr"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      الخصم الافتراضي %
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={newCompanyData.defaultDiscountPercentage}
                      onChange={(e) => setNewCompanyData({ ...newCompanyData, defaultDiscountPercentage: Number(e.target.value) || 0 })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500 font-mono text-left"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      تحمّل المريض الافتراضي %
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={newCompanyData.defaultCopayPercentage}
                      onChange={(e) => setNewCompanyData({ ...newCompanyData, defaultCopayPercentage: Number(e.target.value) || 0 })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500 font-mono text-left"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      هاتف المطالبات
                    </label>
                    <input
                      type="text"
                      value={newCompanyData.phone}
                      onChange={(e) => setNewCompanyData({ ...newCompanyData, phone: e.target.value })}
                      placeholder="01-XXXXXX"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500 font-mono text-left"
                      dir="ltr"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      مسؤول المطالبات
                    </label>
                    <input
                      type="text"
                      value={newCompanyData.contactPerson}
                      onChange={(e) => setNewCompanyData({ ...newCompanyData, contactPerson: e.target.value })}
                      placeholder="أ. طارق الشامي"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs transition cursor-pointer"
                  >
                    إضافة الشركة للدليل
                  </button>
                </div>
              </form>
            </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 3: STATUS WORKFLOW UPDATER                          */}
      {/* ========================================================= */}
      {selectedClaimForStatus && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
          style={{ touchAction: 'pan-y' }}
        >
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="shrink-0 sticky top-0 z-30 bg-slate-900/98 backdrop-blur-md flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-800">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedClaimForStatus(null)}
                  className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition cursor-pointer active:scale-95 shadow-sm shrink-0"
                >
                  ← رجوع
                </button>
                <RefreshCw className="w-4 h-4 text-sky-400 shrink-0" />
                <h4 className="text-xs sm:text-sm font-bold text-white truncate">
                  تحديث حالة المطالبة {selectedClaimForStatus.claimNumber}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setSelectedClaimForStatus(null)}
                className="w-7 h-7 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 flex items-center justify-center transition cursor-pointer active:scale-95 shrink-0"
                title="إغلاق"
              >
                <X className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto touch-pan-y overscroll-contain p-4 sm:p-5 space-y-3" style={{ touchAction: 'pan-y pinch-zoom', WebkitOverflowScrolling: 'touch' }}>
              <p className="text-xs text-slate-300">
                المريض: <strong className="text-white">{selectedClaimForStatus.patientName}</strong> •{' '}
                شركة: <strong className="text-sky-300">{selectedClaimForStatus.insuranceCompanyName}</strong>
              </p>
              <p className="text-xs text-slate-400">
                المبلغ المطالب به: <strong className="text-white font-mono">{selectedClaimForStatus.insuranceNetClaimYER.toLocaleString()} ر.ي</strong>
              </p>

              <div className="space-y-1.5 pt-2">
                {(
                  [
                    'جديدة - بانتظار الرفع',
                    'تم الرفع للمطالبة',
                    'معتمدة ومطابقة',
                    'مسددة من التأمين',
                    'مرفوضة'
                  ] as InsuranceClaimStatus[]
                ).map((status) => (
                  <button
                    key={status}
                    onClick={() => {
                      let ref = selectedClaimForStatus.settledReference;
                      if (status === 'مسددة من التأمين' && !ref) {
                        ref = 'TRF-BANK-' + Math.floor(1000 + Math.random() * 9000);
                      }
                      onUpdateClaim({
                        ...selectedClaimForStatus,
                        claimStatus: status,
                        settledReference: ref,
                        settledAt: status === 'مسددة من التأمين' ? new Date().toISOString().split('T')[0] : undefined
                      });
                      setSelectedClaimForStatus(null);
                    }}
                    className={`w-full py-2 px-3 rounded-xl border text-right text-xs font-bold transition flex items-center justify-between cursor-pointer ${
                      selectedClaimForStatus.claimStatus === status
                        ? 'bg-sky-600/20 border-sky-500 text-sky-300'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <span>{status}</span>
                    {selectedClaimForStatus.claimStatus === status && <Check className="w-4 h-4 text-sky-400" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 4: OFFICIAL PRINTABLE CLAIM VOUCHER                 */}
      {/* ========================================================= */}
      {selectedClaimForPrint && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
          style={{ touchAction: 'pan-y' }}
        >
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-3xl max-h-[94vh] flex flex-col overflow-hidden shadow-2xl text-slate-200">
            {/* Pinned Top Toolbar */}
            <div className="shrink-0 sticky top-0 z-30 bg-slate-900/98 backdrop-blur-md flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-800 print:hidden gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedClaimForPrint(null)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition cursor-pointer active:scale-95 shadow-sm shrink-0"
                >
                  ← رجوع
                </button>
                <Printer className="w-4 h-4 text-sky-400 shrink-0" />
                <span className="font-bold text-xs sm:text-sm text-white truncate">معاينة سند مطالبة التأمين الطبي</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => window.print()}
                  className="px-3 sm:px-4 py-1.5 bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-500 hover:to-teal-400 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>طباعة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedClaimForPrint(null)}
                  className="w-8 h-8 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 flex items-center justify-center transition cursor-pointer active:scale-95"
                  title="إغلاق"
                >
                  <X className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
            </div>
            <div
              className="flex-1 overflow-y-auto touch-pan-y overscroll-contain p-4 sm:p-6"
              style={{ touchAction: 'pan-y pinch-zoom', WebkitOverflowScrolling: 'touch' }}
            >

            {/* Printable Paper Area (Styled for crisp white/black print) */}
            <div
              id="printable-insurance-claim"
              className="bg-white text-slate-900 p-6 sm:p-8 rounded-xl shadow-lg border border-slate-200 text-right font-sans text-xs sm:text-sm print:m-0 print:border-none print:p-4 print:shadow-none"
            >
              {/* Header */}
              <div className="border-b-2 border-slate-900 pb-4 mb-4 flex items-center justify-between">
                <div>
                  <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
                    {center.name || 'المبرزي للبصريات والسمعيات'}
                  </h1>
                  <p className="text-xs text-slate-700 font-semibold mt-0.5">
                    المركز المتخصص الأول لفحص وتجهيز النظارات الطبية والسماعات الرقمية
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    {center.address} • هاتف: {center.phone} / واتساب: {center.whatsapp}
                  </p>
                </div>
                <div className="text-left border-r-2 border-slate-300 pr-4">
                  <div className="inline-block px-3 py-1 bg-slate-900 text-white font-bold text-xs rounded">
                    مطالبة تأمين طبي معتمدة
                  </div>
                  <div className="text-xs font-mono font-bold mt-1 text-slate-800">
                    رقم المطالبة: {selectedClaimForPrint.claimNumber}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    التاريخ: {selectedClaimForPrint.approvalDate}
                  </div>
                </div>
              </div>

              {/* Patient & Insurance Meta Grid */}
              <div className="bg-slate-50 border border-slate-300 rounded-lg p-3 mb-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 font-semibold block">اسم المريض / المستفيد:</span>
                  <span className="font-bold text-sm text-slate-900">{selectedClaimForPrint.patientName}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold block">جهة / شركة التأمين:</span>
                  <span className="font-bold text-sm text-slate-900">{selectedClaimForPrint.insuranceCompanyName}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold block">رقم الموافقة الطبية (Approval No):</span>
                  <span className="font-bold font-mono text-emerald-800 text-sm">{selectedClaimForPrint.approvalNumber}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold block">الكود التأميني / رقم البطاقة:</span>
                  <span className="font-bold font-mono text-slate-900">{selectedClaimForPrint.insuranceCode}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold block">الطبيب / الفاحص المعتمد:</span>
                  <span className="font-bold text-slate-800">{selectedClaimForPrint.doctorName}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold block">تاريخ انتهاء صلاحية الموافقة:</span>
                  <span className="font-bold font-mono text-slate-800">{selectedClaimForPrint.approvalExpiryDate || 'صالح'}</span>
                </div>
              </div>

              {/* Service & Items Table */}
              <table className="w-full border-collapse border border-slate-300 text-xs mb-4">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                    <th className="border border-slate-300 p-2 text-right">م</th>
                    <th className="border border-slate-300 p-2 text-right">نوع الخدمة والوصف</th>
                    <th className="border border-slate-300 p-2 text-center">المبلغ الإجمالي</th>
                    <th className="border border-slate-300 p-2 text-center">الخصم الممنوح</th>
                    <th className="border border-slate-300 p-2 text-center">تحمّل المريض ({selectedClaimForPrint.patientCopayPercentage}%)</th>
                    <th className="border border-slate-300 p-2 text-center">صافي مطالبة التأمين</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-slate-300 p-2.5 text-center font-bold">1</td>
                    <td className="border border-slate-300 p-2.5">
                      <div className="font-bold text-slate-900">{selectedClaimForPrint.serviceType}</div>
                      <div className="text-[11px] text-slate-600 mt-0.5">{selectedClaimForPrint.itemDescription}</div>
                    </td>
                    <td className="border border-slate-300 p-2.5 text-center font-mono font-bold">
                      {selectedClaimForPrint.totalAmountYER.toLocaleString()} ر.ي
                    </td>
                    <td className="border border-slate-300 p-2.5 text-center font-mono text-rose-700">
                      {selectedClaimForPrint.discountAmountYER.toLocaleString()} ر.ي
                    </td>
                    <td className="border border-slate-300 p-2.5 text-center font-mono font-bold text-amber-800">
                      {selectedClaimForPrint.patientCopayAmountYER.toLocaleString()} ر.ي
                    </td>
                    <td className="border border-slate-300 p-2.5 text-center font-mono font-bold text-slate-900">
                      {selectedClaimForPrint.insuranceNetClaimYER.toLocaleString()} ر.ي
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Financial Box Summary */}
              <div className="border border-slate-300 rounded-lg p-3 mb-6 bg-slate-50 flex items-center justify-between text-xs">
                <div>
                  <span className="text-slate-600 block">حالة تحمّل المريض:</span>
                  <span className="font-bold text-emerald-800">
                    {selectedClaimForPrint.copayPaidStatus} (مبلغ {selectedClaimForPrint.patientCopayAmountYER.toLocaleString()} ر.ي)
                  </span>
                </div>
                <div className="text-left font-mono">
                  <span className="text-slate-600 block text-xs">صافي المبلغ المطالب به من شركة التأمين:</span>
                  <span className="font-black text-base text-slate-900">
                    {selectedClaimForPrint.insuranceNetClaimYER.toLocaleString()} ريال يمني
                  </span>
                </div>
              </div>

              {/* Signatures & Approvals Box */}
              <div className="grid grid-cols-3 gap-4 pt-4 border-t-2 border-slate-800 text-center text-xs">
                <div>
                  <p className="font-bold text-slate-800 mb-10">توقيع المريض / المستفيد بالاستلام:</p>
                  <p className="border-t border-dashed border-slate-400 pt-1 text-slate-500 text-[10px]">
                    أقر باستلام النظارة/السماعة وسداد نسبة التحمل
                  </p>
                </div>
                <div>
                  <p className="font-bold text-slate-800 mb-10">توقيع الطبيب / الفاحص:</p>
                  <p className="border-t border-dashed border-slate-400 pt-1 text-slate-500 text-[10px]">
                    {selectedClaimForPrint.doctorName}
                  </p>
                </div>
                <div>
                  <p className="font-bold text-slate-800 mb-10">ختم المركز والمدير المالي:</p>
                  <p className="border-t border-dashed border-slate-400 pt-1 text-slate-500 text-[10px]">
                    المبرزي للبصريات والسمعيات
                  </p>
                </div>
              </div>

              {/* Footer Note */}
              <div className="mt-6 pt-2 border-t border-slate-200 text-center text-[10px] text-slate-500">
                طبع هذا الكشف آلياً بواسطة نظام المبرزي للبصريات والسمعيات الموحد • صنعاء - اليمن
              </div>
            </div>
            </div>
          </div>
        </div>
      )}
      <ConfirmDeleteModal
        isOpen={!!claimToDelete}
        title="تأكيد حذف مطالبة التأمين"
        itemName={claimToDelete ? `${claimToDelete.claimNumber} — ${claimToDelete.patientName}` : ''}
        warningText="سيتم حذف سجل المطالبة التأمينية نهائياً من النظام."
        onConfirm={() => {
          if (claimToDelete) {
            onDeleteClaim(claimToDelete.id);
            setClaimToDelete(null);
          }
        }}
        onClose={() => setClaimToDelete(null)}
      />
    </div>
  );
};
