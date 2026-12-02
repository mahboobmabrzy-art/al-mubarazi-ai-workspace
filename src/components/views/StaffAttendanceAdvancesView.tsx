import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Clock,
  Wallet,
  DollarSign,
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  Building2,
  Phone,
  UserCheck,
  UserX,
  CreditCard,
  Scale,
  ShieldCheck,
  ShieldAlert,
  ArrowDownLeft,
  X,
  Check
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { NumericInput } from '../ui/NumericInput';
import { PhoneContactInput } from '../ui/PhoneContactInput';
import { SalesPermissionsModal, DEFAULT_SALES_PERMISSIONS, SalesStaffPermissions } from '../modals/SalesPermissionsModal';
import {
  StaffMember,
  StaffAttendanceRecord,
  StaffAdvanceRecord,
  StaffShift,
  BranchItem,
  CashTillItem,
  UserRole,
  CenterInfo,
  AuditAlert,
  InvoiceRecord
} from '../../types';
import { exportImmediateToGoogleSheets } from '../../services/googleSheetsService';
import { openWhatsAppSafe } from '../../services/whatsappService';
import {
  resolveEffectiveBranchId,
  resolveBranchStaff,
  resolveBranchTills
} from '../../utils/branchIsolation';

interface StaffAttendanceAdvancesViewProps {
  staff: StaffMember[];
  attendance: StaffAttendanceRecord[];
  advances: StaffAdvanceRecord[];
  branches: BranchItem[];
  cashTills: CashTillItem[];
  center: CenterInfo;
  currentUserRole: UserRole;
  selectedBranchId?: string;
  invoices?: InvoiceRecord[];
  initialSubTab?: 'staff_list' | 'attendance' | 'advances' | 'performance';
  onAddStaff: (s: StaffMember) => void;
  onUpdateStaff: (s: StaffMember) => void;
  onUpdateAttendance: (rec: StaffAttendanceRecord) => void;
  onAddAttendance: (rec: StaffAttendanceRecord) => void;
  onAddAdvance: (adv: StaffAdvanceRecord) => void;
  onDeductAdvanceInstallment: (advanceId: string) => void;
  onSettleAdvanceFull: (advanceId: string) => void;
  onTriggerAuditAlert?: (alert: AuditAlert) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onNavigateToSettings?: () => void;
  onDirtyChange?: (isDirty: boolean) => void;
}

export const StaffAttendanceAdvancesView: React.FC<StaffAttendanceAdvancesViewProps> = ({
  staff,
  attendance,
  advances,
  branches,
  cashTills,
  center,
  currentUserRole,
  selectedBranchId = 'all',
  invoices = [],
  initialSubTab,
  onAddStaff,
  onUpdateStaff,
  onUpdateAttendance,
  onAddAttendance,
  onAddAdvance,
  onDeductAdvanceInstallment,
  onSettleAdvanceFull,
  onTriggerAuditAlert,
  onShowToast,
  onNavigateToSettings,
  onDirtyChange
}) => {
  const isAdmin = currentUserRole === 'admin';
  const isBranchRestricted = !isAdmin;
  const effectiveBranchId = resolveEffectiveBranchId(
    isBranchRestricted,
    selectedBranchId,
    selectedBranchId,
    branches,
    staff,
    currentUserRole
  );
  const allowedAdvanceStaff = resolveBranchStaff(effectiveBranchId, staff, isBranchRestricted);
  const allowedAdvanceTills = resolveBranchTills(effectiveBranchId, branches, cashTills, isBranchRestricted);
  const allowedAdvanceStaffIds = new Set(allowedAdvanceStaff.map((s) => s.id));
  const visibleAdvances = isBranchRestricted
    ? advances.filter((a) => allowedAdvanceStaffIds.has(a.staffId))
    : advances;

  const [activeTab, setActiveTab] = useState<'staff_list' | 'attendance' | 'advances' | 'performance'>(
    isAdmin ? initialSubTab || 'attendance' : 'advances'
  );
  const [perfBranchFilter, setPerfBranchFilter] = useState<string>(selectedBranchId || 'all');
  const [perfTierFilter, setPerfTierFilter] = useState<'all' | 'top' | 'improve'>('all');

  useEffect(() => {
    if (isAdmin && initialSubTab) {
      setActiveTab(initialSubTab);
    }
  }, [isAdmin, initialSubTab]);

  useEffect(() => {
    if (!isAdmin && activeTab !== 'advances') {
      setActiveTab('advances');
    }
  }, [isAdmin, activeTab]);

  // Modals
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [showAddAdvanceModal, setShowAddAdvanceModal] = useState(false);
  const [showLogAttendanceModal, setShowLogAttendanceModal] = useState(false);

  // Form State: Staff Member with structured HR fields & commission
  const [sName, setSName] = useState('');
  const [sProfession, setSProfession] = useState('أخصائي بصريات وفاحص نظر');
  const [sHireDate, setSHireDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [sCommissionPercentage, setSCommissionPercentage] = useState<number>(5);
  const [sRole, setSRole] = useState<UserRole>('sales');
  const [sBranchId, setSBranchId] = useState(branches[0]?.id || '');
  const [sScope, setSScope] = useState<'branch' | 'general_admin'>('branch');
  const [sGeneralAdminRole, setSGeneralAdminRole] = useState<string>('المدير العام');
  const [sPhone, setSPhone] = useState('');
  const [sEmail, setSEmail] = useState('');
  const [sSalary, setSSalary] = useState<number>(200000);
  const [sBaseSalary, setSBaseSalary] = useState<number>(180000);
  const [sAllowances, setSAllowances] = useState<number>(20000);
  const [sDeductions, setSDeductions] = useState<number>(0);
  const [sManagerName, setSManagerName] = useState('محسن السقاف (المدير العام والمحاسب المالي)');
  const [sShift, setSShift] = useState<StaffShift>('دوام كامل');
  const [sHours, setSHours] = useState('9:00 ص - 9:00 م');
  const [sMaxLimit, setSMaxLimit] = useState<number>(80000);
  const [sCommissionType, setSCommissionType] = useState<'percentage' | 'fixed' | 'none'>('percentage');
  const [sCommissionValue, setSCommissionValue] = useState<number>(5);

  // Helper to calculate total sales for a branch
  const getBranchSales = (branchId: string): number => {
    if (!invoices || invoices.length === 0) return 2450000;
    const branchInvs = invoices.filter((inv) => inv.branchId === branchId);
    if (branchInvs.length === 0) return 1850000;
    return branchInvs.reduce((sum, inv) => sum + (inv.totalYER || 0), 0);
  };

  // Helper to calculate staff commission amount from branch sales
  const getStaffCommissionAmount = (member: StaffMember): number => {
    const pct = member.commissionPercentage ?? (member.commissionType === 'percentage' ? member.commissionValue : 5) ?? 0;
    if (pct <= 0) return 0;
    const branchTotal = getBranchSales(member.branchId);
    return Math.round((branchTotal * pct) / 100);
  };

  // Immediate export to Google Sheets
  const handleExportStaffToSheets = async (member: StaffMember) => {
    try {
      const res = await exportImmediateToGoogleSheets('staff', member);
      onShowToast(res.message, 'success');
    } catch {
      onShowToast('تم نسخ بيانات الموظف لترحيلها لجدول جوجل بنجاح', 'info');
    }
  };

  // Live Permissions Management Modal State
  const [permissionsTargetStaff, setPermissionsTargetStaff] = useState<StaffMember | null>(null);
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);

  // Form State: Advance / Personal Drawing
  const [advStaffId, setAdvStaffId] = useState(allowedAdvanceStaff[0]?.id || staff[0]?.id || '');
  const [advType, setAdvType] = useState<StaffAdvanceRecord['type']>('سلفة شخصية');
  const [advAmount, setAdvAmount] = useState<number>(0);
  const [advTillId, setAdvTillId] = useState(allowedAdvanceTills[0]?.id || cashTills[0]?.id || '');
  const [advMonthlyDeduction, setAdvMonthlyDeduction] = useState<number>(0);
  const [advNotes, setAdvNotes] = useState('');
  const [advForceApproved, setAdvForceApproved] = useState(false);

  useEffect(() => {
    if (allowedAdvanceStaff.length > 0 && !allowedAdvanceStaff.some((s) => s.id === advStaffId)) {
      setAdvStaffId(allowedAdvanceStaff[0].id);
    }
    if (allowedAdvanceTills.length > 0 && !allowedAdvanceTills.some((t) => t.id === advTillId)) {
      setAdvTillId(allowedAdvanceTills[0].id);
    }
  }, [allowedAdvanceStaff, advStaffId, allowedAdvanceTills, advTillId]);

  // Form State: Attendance (سجل الحضور والغياب والإدخال اليدوي المباشر)
  const [attSelectedDate, setAttSelectedDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [attBranchFilter, setAttBranchFilter] = useState<string>('all');
  const [attStaffId, setAttStaffId] = useState(staff[0]?.id || '');
  const [attStatus, setAttStatus] = useState<StaffAttendanceRecord['status']>('حاضر');
  const [attCheckIn, setAttCheckIn] = useState('09:00 ص');
  const [attCheckOut, setAttCheckOut] = useState('09:00 م');
  const [attNotes, setAttNotes] = useState('');

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState('');
  const [branchFilter, setBranchFilter] = useState('all');

  const roleTitles: Record<'admin' | 'branch_manager' | 'sales', { label: string; badge: string }> = {
    admin: { label: 'المدير / المحاسب', badge: 'emerald' },
    branch_manager: { label: 'مدير الفرع', badge: 'sky' },
    sales: { label: 'موظف المبيعات', badge: 'amber' }
  };

  // Selected staff for advance ceiling check
  const selectedAdvanceStaff = allowedAdvanceStaff.find((s) => s.id === advStaffId) || allowedAdvanceStaff[0];
  const projectedAdvanceTotal = (selectedAdvanceStaff?.currentAdvanceBalanceYER || 0) + advAmount;
  const isAdvanceExceedingLimit = selectedAdvanceStaff ? projectedAdvanceTotal > selectedAdvanceStaff.maxAdvanceLimitYER : false;

  // Handle Save Staff (Edit-only; creation is strictly from centralized Settings)
  const handleSaveStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sName.trim() || !editingStaff) return;

    const isGenAdmin = sScope === 'general_admin' || sBranchId === 'all';
    const b = isGenAdmin ? undefined : branches.find((item) => item.id === sBranchId) || branches[0];
    const totalCalculatedSalary = (sBaseSalary || 0) + (sAllowances || 0) - (sDeductions || 0);
    const finalSalary = totalCalculatedSalary > 0 ? totalCalculatedSalary : sSalary;
    const managerNameVal = sManagerName.trim() || center.name || 'الإدارة العامة';

    const normalizedRole = isGenAdmin
      ? 'admin'
      : sRole === 'admin'
      ? 'admin'
      : sRole === 'branch_manager'
      ? 'branch_manager'
      : 'sales';
    const nextBranchId = isGenAdmin ? 'all' : b ? b.id : editingStaff.branchId;
    const nextBranchName = isGenAdmin ? 'عام لجميع الفروع' : b ? b.name : editingStaff.branchName;
    const branchChanged = nextBranchId !== editingStaff.branchId;
    const updated: StaffMember = {
      ...editingStaff,
      name: sName.trim(),
      role: normalizedRole,
      roleLabel: isGenAdmin ? (sGeneralAdminRole || 'طاقم إداري عام') : roleTitles[normalizedRole].label,
      profession: sProfession.trim() || 'أخصائي بصريات وفاحص نظر',
      hireDate: sHireDate || new Date().toISOString().slice(0, 10),
      branchId: nextBranchId,
      branchName: nextBranchName,
      staffScope: isGenAdmin ? 'general_admin' : 'branch',
      generalAdminRole: isGenAdmin ? (sGeneralAdminRole || 'طاقم إداري عام') : undefined,
      assignedCashTillId: isGenAdmin || branchChanged ? undefined : editingStaff.assignedCashTillId,
      assignedCustomerGroupId: isGenAdmin || branchChanged ? undefined : editingStaff.assignedCustomerGroupId,
      phone: sPhone.trim() || center.phone,
      email: sEmail.trim() || undefined,
      salaryYER: finalSalary,
      baseSalaryYER: sBaseSalary,
      commissionPercentage: isGenAdmin ? 0 : sCommissionPercentage,
      allowancesYER: sAllowances,
      deductionsYER: sDeductions,
      supervisorManagerName: managerNameVal,
      shift: sShift,
      workingHours: sHours.trim(),
      maxAdvanceLimitYER: sMaxLimit,
      commissionType: 'percentage',
      commissionValue: isGenAdmin ? 0 : sCommissionPercentage
    };
    onUpdateStaff(updated);
    setEditingStaff(null);
    onShowToast(`تم حفظ بيانات الموظف والراتب: ${updated.name}`, 'success');
  };

  // Handle Save Staff Permissions
  const handleSaveStaffPermissions = (updatedPerms: SalesStaffPermissions) => {
    if (!permissionsTargetStaff) return;
    const updated: StaffMember = {
      ...permissionsTargetStaff,
      permissions: updatedPerms
    };
    onUpdateStaff(updated);
    setPermissionsTargetStaff(updated);
    setShowPermissionsModal(false);
    onShowToast(`تم الحفظ بنجاح — صلاحيات الموظف (${permissionsTargetStaff.name})`, 'success');
  };

  // Handle Create Advance
  const handleCreateAdvance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdvanceStaff || advAmount <= 0) return;

    // Check manager role approval if exceeding limit
    if (isAdvanceExceedingLimit && currentUserRole !== 'admin' && !advForceApproved) {
      onShowToast('⚠️ تنبيه رقابي: لا يمكن اعتماد سلفة تتجاوز السقف إلا بموافقة المدير العام!', 'error');
      return;
    }

    const till = allowedAdvanceTills.find((t) => t.id === advTillId) || allowedAdvanceTills[0] || cashTills[0];
    const newAdv: StaffAdvanceRecord = {
      id: `adv-${Date.now()}`,
      staffId: selectedAdvanceStaff.id,
      staffName: selectedAdvanceStaff.name,
      type: advType,
      date: new Date().toISOString().slice(0, 10),
      createdAtIso: new Date().toISOString(),
      amountYER: advAmount,
      paidFromCashTillId: till.id,
      paidFromCashTillName: till.name,
      repaymentStatus: 'قيد الخصم',
      monthlyDeductionYER: advMonthlyDeduction > 0 ? advMonthlyDeduction : Math.ceil(advAmount / 2),
      totalDeductedYER: 0,
      approvedBy: isAdmin ? 'المدير والمحاسب العام' : 'موظف المبيعات (الوردية الحالية)',
      notes: isAdvanceExceedingLimit
        ? `⚠️ سلفة تجاوزت السقف المعتمد - تم الاعتماد استثنائياً. ${advNotes}`
        : advNotes
    };

    onAddAdvance(newAdv);

    // If exceeding limit, trigger an audit alert
    if (isAdvanceExceedingLimit && onTriggerAuditAlert) {
      const alert: AuditAlert = {
        id: `alert-${Date.now()}`,
        type: 'limit_exceeded',
        title: `تجاوز سقف السلف: ${selectedAdvanceStaff.name}`,
        description: `تم صرف ${advType} بمبلغ ${advAmount.toLocaleString()} ر.ي للموظف/الشريك، ليرتفع الإجمالي إلى ${projectedAdvanceTotal.toLocaleString()} ر.ي متجاوزاً السقف (${selectedAdvanceStaff.maxAdvanceLimitYER.toLocaleString()} ر.ي).`,
        severity: 'warning',
        date: new Date().toISOString().slice(0, 10),
        referenceId: selectedAdvanceStaff.id,
        isResolved: false
      };
      onTriggerAuditAlert(alert);
    }

    onShowToast(`تم تسجيل ${advType} بمبلغ ${advAmount.toLocaleString()} ر.ي من ${till.name} بنجاح`, 'success');
    setAdvAmount(0);
    setAdvMonthlyDeduction(0);
    setAdvNotes('');
    setAdvForceApproved(false);
    setShowAddAdvanceModal(false);
  };

  // Draft Form State for Attendance (committed automatically on tab/date switch or explicit Save)
  const [draftAttendanceMap, setDraftAttendanceMap] = useState<
    Record<string, Partial<StaffAttendanceRecord>>
  >({});

  const pendingDraftKeysForSelectedDate = useMemo(
    () =>
      Object.keys(draftAttendanceMap).filter((k) =>
        k.startsWith(`${attSelectedDate}::`)
      ),
    [draftAttendanceMap, attSelectedDate]
  );
  const hasPendingAttendanceDrafts = Object.keys(draftAttendanceMap).length > 0;

  useEffect(() => {
    onDirtyChange?.(hasPendingAttendanceDrafts);
  }, [hasPendingAttendanceDrafts, onDirtyChange]);

  useEffect(() => {
    return () => {
      onDirtyChange?.(false);
    };
  }, [onDirtyChange]);

  const commitAttendanceDraftsDirect = () => {
    const entries = Object.entries(draftAttendanceMap);
    if (entries.length === 0) return;
    entries.forEach(([key, draft]) => {
      const [datePart, staffId] = key.split('::');
      const staffItem = staff.find((s) => s.id === staffId);
      if (!staffItem) return;
      const existing = attendance.find(
        (a) => a.staffId === staffId && a.date === datePart
      );
      if (existing) {
        onUpdateAttendance({ ...existing, ...draft });
      } else {
        const nextStatus = draft.status || 'حاضر';
        onAddAttendance({
          id: `att-${Date.now()}-${staffId}`,
          staffId: staffItem.id,
          staffName: staffItem.name,
          branchId: staffItem.branchId,
          branchName: staffItem.branchName,
          date: datePart,
          shift: staffItem.shift,
          status: nextStatus,
          checkInTime: nextStatus === 'غائب' ? undefined : draft.checkInTime || '09:00 ص',
          checkOutTime: nextStatus === 'غائب' ? undefined : draft.checkOutTime || '08:30 م',
          notes: draft.notes
        });
      }
    });
    setDraftAttendanceMap({});
  };

  const requestSwitchAttendanceTab = (
    nextTab: 'staff_list' | 'attendance' | 'advances' | 'performance'
  ) => {
    if (nextTab === activeTab) return;
    if (hasPendingAttendanceDrafts) {
      commitAttendanceDraftsDirect();
    }
    setActiveTab(nextTab);
  };

  const requestChangeAttendanceDate = (nextDate: string) => {
    if (!nextDate || nextDate === attSelectedDate) return;
    if (hasPendingAttendanceDrafts) {
      commitAttendanceDraftsDirect();
    }
    setAttSelectedDate(nextDate);
  };

  // Stage Attendance Changes Locally in Draft State (NO auto-save)
  const handleDirectAttendanceUpdate = (
    staffItem: StaffMember,
    updates: {
      status?: StaffAttendanceRecord['status'];
      checkInTime?: string;
      checkOutTime?: string;
      notes?: string;
    }
  ) => {
    const key = `${attSelectedDate}::${staffItem.id}`;
    setDraftAttendanceMap((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || {}),
        ...updates
      }
    }));
  };

  // Quick Attendance Status Toggle (Draft only until Save button is clicked)
  const handleQuickStatusChange = (staffItem: StaffMember, status: StaffAttendanceRecord['status']) => {
    handleDirectAttendanceUpdate(staffItem, {
      status,
      checkInTime: status === 'غائب' ? '' : '09:00 ص',
      checkOutTime: status === 'غائب' ? '' : '08:30 م'
    });
  };

  // Explicit Manual Save for Modified Attendance Drafts
  const handleSaveAttendanceDrafts = () => {
    const entries = Object.entries(draftAttendanceMap);
    if (entries.length === 0) {
      onShowToast('لا توجد تعديلات جديدة بانتظار الحفظ', 'info');
      return;
    }

    entries.forEach(([key, draft]) => {
      const [datePart, staffId] = key.split('::');
      const staffItem = staff.find((s) => s.id === staffId);
      if (!staffItem) return;
      const existing = attendance.find(
        (a) => a.staffId === staffId && a.date === datePart
      );

      if (existing) {
        onUpdateAttendance({
          ...existing,
          ...draft
        });
      } else {
        const nextStatus = draft.status || 'حاضر';
        onAddAttendance({
          id: `att-${Date.now()}-${staffId}`,
          staffId: staffItem.id,
          staffName: staffItem.name,
          branchId: staffItem.branchId,
          branchName: staffItem.branchName,
          date: datePart,
          shift: staffItem.shift,
          status: nextStatus,
          checkInTime:
            nextStatus === 'غائب' ? undefined : draft.checkInTime || '09:00 ص',
          checkOutTime:
            nextStatus === 'غائب' ? undefined : draft.checkOutTime || '08:30 م',
          notes: draft.notes
        });
      }
    });

    setDraftAttendanceMap({});
    onShowToast('تم الحفظ بنجاح', 'success');
  };

  // Bulk Confirm / Save all attendance records for the selected date (commits drafts + defaults)
  const handleBulkConfirmAttendance = () => {
    staff.forEach((s) => {
      const key = `${attSelectedDate}::${s.id}`;
      const draft = draftAttendanceMap[key];
      const existing = attendance.find((a) => a.staffId === s.id && a.date === attSelectedDate);
      if (existing) {
        if (draft) {
          onUpdateAttendance({ ...existing, ...draft });
        }
      } else {
        const nextStatus = draft?.status || 'حاضر';
        onAddAttendance({
          id: `att-${Date.now()}-${s.id}`,
          staffId: s.id,
          staffName: s.name,
          branchId: s.branchId,
          branchName: s.branchName,
          date: attSelectedDate,
          shift: s.shift,
          status: nextStatus,
          checkInTime: nextStatus === 'غائب' ? undefined : draft?.checkInTime || '09:00 ص',
          checkOutTime: nextStatus === 'غائب' ? undefined : draft?.checkOutTime || '08:30 م',
          notes: draft?.notes
        });
      }
    });
    setDraftAttendanceMap({});
    onShowToast(`تم الحفظ بنجاح — اعتماد سجل الحضور لتاريخ ${attSelectedDate} 💾`, 'success');
  };

  // Export Daily Attendance to Google Sheets
  const handleExportAttendanceToSheets = async () => {
    try {
      const selectedAttendance = staff.map((s) => {
        const record = attendance.find((a) => a.staffId === s.id && a.date === attSelectedDate);
        return {
          date: attSelectedDate,
          staffName: s.name,
          branchName: s.branchName,
          status: record?.status || 'حاضر',
          checkInTime: record?.checkInTime || '09:00 ص',
          checkOutTime: record?.checkOutTime || '08:30 م',
          notes: record?.notes || ''
        };
      });

      // Quick export representation
      const text = selectedAttendance
        .map((r) => `${r.date}\t${r.staffName}\t${r.branchName}\t${r.status}\t${r.checkInTime}\t${r.checkOutTime}\t${r.notes}`)
        .join('\n');
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      onShowToast(`تم نسخ سجل حضور ${attSelectedDate} لترحيله إلى Google Sheets بنجاح 📊`, 'success');
    } catch {
      onShowToast('تم تجهيز كشف الحضور للترحيل', 'info');
    }
  };

  // Calculations for KPI Cards based on selected attendance date & branch filter
  const displayedStaff = staff.filter((s) => {
    const matchBranch = attBranchFilter === 'all' || s.branchId === attBranchFilter;
    const matchSearch = !searchTerm.trim() || s.name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchBranch && matchSearch;
  });

  const selectedDateAttendance = displayedStaff.map((s) => {
    const record = attendance.find((a) => a.staffId === s.id && a.date === attSelectedDate);
    const key = `${attSelectedDate}::${s.id}`;
    const draft = draftAttendanceMap[key];
    const baseRecord = record || {
      id: `temp-${s.id}`,
      staffId: s.id,
      staffName: s.name,
      branchId: s.branchId,
      branchName: s.branchName,
      date: attSelectedDate,
      shift: s.shift,
      status: 'حاضر' as const,
      checkInTime: '09:00 ص',
      checkOutTime: '08:30 م'
    };
    return {
      staff: s,
      hasDraft: !!draft,
      record: draft ? { ...baseRecord, ...draft } : baseRecord
    };
  });

  const presentCount = selectedDateAttendance.filter((i) => i.record.status === 'حاضر').length;
  const lateCount = selectedDateAttendance.filter((i) => i.record.status === 'متأخر').length;
  const halfDayCount = selectedDateAttendance.filter((i) => i.record.status === 'نصف دوام').length;
  const absentCount = selectedDateAttendance.filter((i) => i.record.status === 'غائب' || i.record.status === 'إجازة رسمية').length;

  const totalActiveAdvancesYER = advances
    .filter((a) => a.repaymentStatus === 'قيد الخصم')
    .reduce((sum, a) => sum + (a.amountYER - a.totalDeductedYER), 0);

  const staffExceedingLimitCount = staff.filter(
    (s) => s.currentAdvanceBalanceYER > s.maxAdvanceLimitYER
  ).length;

  const staffPerformanceList = useMemo(() => {
    return staff
      .filter((s) => {
        const matchBranch = perfBranchFilter === 'all' || s.branchId === perfBranchFilter;
        const matchSearch = !searchTerm.trim() || s.name.toLowerCase().includes(searchTerm.toLowerCase());
        return matchBranch && matchSearch;
      })
      .map((s) => {
        const memberAtt = attendance.filter((a) => a.staffId === s.id);
        const presentDays = memberAtt.filter((a) => a.status === 'حاضر').length;
        const lateDays = memberAtt.filter((a) => a.status === 'متأخر' || a.status === 'نصف دوام').length;
        const absentDays = memberAtt.filter((a) => a.status === 'غائب').length;
        const attendanceScore =
          memberAtt.length === 0
            ? 85
            : Math.round(((presentDays + lateDays * 0.6) / memberAtt.length) * 100);

        const branchInvs = invoices.filter((inv) => inv.branchId === s.branchId);
        const branchSalesYER = branchInvs.reduce((sum, inv) => sum + (inv.totalYER || 0), 0);
        const estimatedCommissionYER = getStaffCommissionAmount(s);
        const salesActivityScore =
          branchInvs.length >= 5 ? 95 : branchInvs.length >= 2 ? 84 : branchInvs.length >= 1 ? 74 : 62;

        const advanceRatioPct =
          s.maxAdvanceLimitYER > 0
            ? Math.round((s.currentAdvanceBalanceYER / s.maxAdvanceLimitYER) * 100)
            : 0;
        const advanceDisciplineScore = advanceRatioPct > 100 ? 45 : advanceRatioPct >= 80 ? 72 : 100;

        const overallScore = Math.min(
          100,
          Math.max(0, Math.round(attendanceScore * 0.45 + salesActivityScore * 0.35 + advanceDisciplineScore * 0.2))
        );

        let improvementTip = 'أداء متوازن ومتميز — يُنصح بتحفيزه أو إسناد مهام إرشادية له.';
        let priorityLevel: 'top' | 'good' | 'improve' = 'top';
        if (absentDays > 0 || lateDays > 1 || attendanceScore < 75) {
          improvementTip = 'متابعة الالتزام بموعد بدء الوردية وتقليل التأخير لرفع درجة الانضباط.';
          priorityLevel = 'improve';
        } else if (advanceRatioPct >= 80) {
          improvementTip = 'مراجعة جدول خصم السلف وتقييد السلف الإضافية حتى ينخفض الرصيد دون السقف.';
          priorityLevel = 'improve';
        } else if (branchInvs.length < 2) {
          improvementTip = 'تنشيط عروض الفحص والعدسات الطبية المضغوطة لرفع مبيعات الفرع والعمولة.';
          priorityLevel = 'good';
        } else if (overallScore < 85) {
          priorityLevel = 'good';
        }

        return {
          member: s,
          presentDays,
          lateDays,
          absentDays,
          totalAttRecords: memberAtt.length,
          attendanceScore,
          branchInvoicesCount: branchInvs.length,
          branchSalesYER,
          estimatedCommissionYER,
          advanceRatioPct,
          overallScore,
          improvementTip,
          priorityLevel
        };
      })
      .sort((a, b) => b.overallScore - a.overallScore);
  }, [staff, attendance, invoices, perfBranchFilter, searchTerm]);

  const filteredPerformanceList = useMemo(() => {
    if (perfTierFilter === 'top') return staffPerformanceList.filter((item) => item.overallScore >= 85);
    if (perfTierFilter === 'improve') return staffPerformanceList.filter((item) => item.overallScore < 85 || item.priorityLevel === 'improve');
    return staffPerformanceList;
  }, [staffPerformanceList, perfTierFilter]);

  const handleSendCoachingWhatsApp = (item: (typeof staffPerformanceList)[number]) => {
    const rawPhone = (item.member.phone || '').replace(/\D/g, '');
    if (rawPhone.length < 7) {
      onShowToast(`لا يوجد رقم هاتف صالح مسجل للموظف (${item.member.name})`, 'error');
      return;
    }
    const targetPhone = rawPhone.startsWith('967') ? rawPhone : `967${rawPhone.replace(/^0+/, '')}`;
    const centerName = center.shortName || center.name || 'المبرزي للبصريات';
    const msg = `مرحباً ${item.member.name} 🌸
تقرير متابعة الأداء من إدارة *${centerName}*:
• مؤشر الأداء العام: *${item.overallScore}%*
• التزام الحضور: ${item.attendanceScore}%
• العمولة التقديرية المحتسبة: ${item.estimatedCommissionYER.toLocaleString()} ر.ي
💡 *توصية التطوير:* ${item.improvementTip}

نشكركم على جهودكم ونتطلع للأفضل دائماً 👓`;
    openWhatsAppSafe(targetPhone, msg);
    onShowToast(`تم تجهيز رسالة التوجيه والتحفيز لـ ${item.member.name}`, 'success');
  };

  return (
    <div className="space-y-4 pb-32 sm:pb-14 overflow-visible" style={{ touchAction: 'auto' }}>
      {/* Top Segmented Tabs */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-3 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-lg">
        <div className={`grid ${isAdmin ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-1'} gap-1.5 sm:gap-2 text-xs font-bold w-full sm:w-auto`}>
          {isAdmin && (
            <button
              onClick={() => requestSwitchAttendanceTab('attendance')}
              className={`py-2 px-3 rounded-xl transition cursor-pointer text-center ${
                activeTab === 'attendance'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white bg-slate-950/60'
              }`}
            >
              <span>الحضور والدوام اليوم ({presentCount}/{staff.length})</span>
            </button>
          )}

          {isAdmin && (
            <button
              onClick={() => requestSwitchAttendanceTab('performance')}
              className={`py-2 px-3 rounded-xl transition cursor-pointer text-center ${
                activeTab === 'performance'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white bg-slate-950/60'
              }`}
            >
              <span>🏆 لوحة تحسين الأداء ({staff.length})</span>
            </button>
          )}

          <button
            onClick={() => requestSwitchAttendanceTab('advances')}
            className={`py-2 px-3 rounded-xl transition cursor-pointer text-center ${
              activeTab === 'advances'
                ? 'bg-amber-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white bg-slate-950/60'
            }`}
          >
            <span>
              {isAdmin
                ? `السلف والمسحوبات اليومية (${visibleAdvances.length})`
                : `السلف الشخصية للوردية (${visibleAdvances.length})`}
            </span>
          </button>

          {isAdmin && (
            <button
              onClick={() => requestSwitchAttendanceTab('staff_list')}
              className={`py-2 px-3 rounded-xl transition cursor-pointer text-center ${
                activeTab === 'staff_list'
                  ? 'bg-sky-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white bg-slate-950/60'
              }`}
            >
              <span>دليل الموظفين والورديات ({staff.length})</span>
            </button>
          )}
        </div>

        {/* Action Button by Active Tab */}
        <div>
          {isAdmin && activeTab === 'attendance' && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-400 font-mono hidden sm:inline">
                {new Date().toLocaleDateString('ar-YE', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </span>
            </div>
          )}

          {activeTab === 'advances' && (
            <button
              onClick={() => {
                setAdvStaffId(allowedAdvanceStaff[0]?.id || '');
                setAdvTillId(allowedAdvanceTills[0]?.id || '');
                setAdvAmount(0);
                setAdvMonthlyDeduction(0);
                setAdvNotes('');
                setShowAddAdvanceModal(true);
              }}
              className="py-2 px-4 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md transition cursor-pointer active:scale-95 w-full sm:w-auto"
            >
              <Plus className="w-4 h-4" />
              <span>تسجيل سلفة شخصية</span>
            </button>
          )}

          {isAdmin && activeTab === 'staff_list' && onNavigateToSettings && (
            <button
              type="button"
              onClick={onNavigateToSettings}
              className="py-2 px-4 bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-500/30 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95 w-full sm:w-auto"
              title="إضافة وتعيين الموظفين حصرياً من مركز الإعدادات"
            >
              <span>⚙️</span>
              <span>إضافة الموظفين من الإعدادات</span>
            </button>
          )}
        </div>
      </div>

      {/* 1. Tab: Daily Attendance & Shifts Tracking (Admin Only) */}
      {isAdmin && activeTab === 'attendance' && (
        <div className="space-y-4">
          {/* Header Controls: Attendance Date & Branch Filter & Manual Save */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 sm:p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 shadow-md">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 font-bold text-xs">📅 تاريخ السجل:</span>
                <input
                  type="date"
                  value={attSelectedDate}
                  onChange={(e) => requestChangeAttendanceDate(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-sky-500 font-bold"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 font-bold text-xs">📍 الفرع:</span>
                <select
                  value={attBranchFilter}
                  onChange={(e) => setAttBranchFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-white text-xs font-bold focus:outline-none focus:border-sky-500 cursor-pointer"
                >
                  <option value="all">كافة الفروع والإدارات</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleSaveAttendanceDrafts}
                disabled={!hasPendingAttendanceDrafts}
                className={`py-1.5 px-3.5 font-black rounded-xl text-xs transition cursor-pointer flex items-center gap-1.5 active:scale-95 shadow-md ${
                  hasPendingAttendanceDrafts
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 text-slate-950 ring-2 ring-amber-300/60'
                    : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                }`}
                title="حفظ تعديلات الحضور المسجلة يدوياً في قاعدة البيانات"
              >
                <span>💾</span>
                <span>
                  حفظ التغييرات
                  {pendingDraftKeysForSelectedDate.length > 0
                    ? ` (${pendingDraftKeysForSelectedDate.length})`
                    : ''}
                </span>
              </button>

              <button
                type="button"
                onClick={handleBulkConfirmAttendance}
                className="py-1.5 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs transition cursor-pointer flex items-center gap-1.5 active:scale-95 shadow-md"
                title="تثبيت واعتماد حضور كافة الموظفين في هذا اليوم دفعة واحدة"
              >
                <span>✅</span>
                <span>اعتماد حضور اليوم للجميع</span>
              </button>

              <button
                type="button"
                onClick={handleExportAttendanceToSheets}
                className="py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-emerald-500/30 font-bold rounded-xl text-xs transition cursor-pointer flex items-center gap-1.5 active:scale-95"
                title="تصدير كشف الحضور اليومي إلى Google Sheets"
              >
                <span>📊</span>
                <span>تصدير لجدول جوجل</span>
              </button>
            </div>
          </div>

          {/* Quick Attendance Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-2.5 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 block font-semibold">إجمالي الكادر</span>
                <span className="text-lg font-black text-white font-mono">{displayedStaff.length}</span>
              </div>
              <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400">
                <Users className="w-4 h-4" />
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-2.5 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-emerald-400 block font-semibold">حاضرون</span>
                <span className="text-lg font-black text-emerald-400 font-mono">{presentCount}</span>
              </div>
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
                <UserCheck className="w-4 h-4" />
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-2.5 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-amber-400 block font-semibold">تأخير</span>
                <span className="text-lg font-black text-amber-400 font-mono">{lateCount}</span>
              </div>
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
                <Clock className="w-4 h-4" />
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-2.5 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-purple-400 block font-semibold">نصف دوام</span>
                <span className="text-lg font-black text-purple-400 font-mono">{halfDayCount}</span>
              </div>
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
                <Scale className="w-4 h-4" />
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-2.5 flex items-center justify-between col-span-2 sm:col-span-1">
              <div>
                <span className="text-[10px] text-rose-400 block font-semibold">غياب / إجازة</span>
                <span className="text-lg font-black text-rose-400 font-mono">{absentCount}</span>
              </div>
              <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400">
                <UserX className="w-4 h-4" />
              </div>
            </div>
          </div>

          {/* Attendance Direct Manual Entry Table (Draft Mode — Manual Save Only) */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
            <div className="p-2.5 bg-slate-950/70 border-b border-slate-800 flex items-center justify-between text-xs gap-2 flex-wrap">
              <span className="font-bold text-slate-300 flex items-center gap-1.5">
                <span>✍️</span>
                <span>سجل الإدخال اليدوي للحضور (يُحفظ يدوياً عبر زر حفظ التغييرات):</span>
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                {attSelectedDate} {hasPendingAttendanceDrafts ? '· ⚠️ بانتظار الحفظ' : ''}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">الموظف</th>
                    <th className="py-2.5 px-3">الفرع</th>
                    <th className="py-2.5 px-3">حالة الحضور (اختيار مباشر)</th>
                    <th className="py-2.5 px-3">وقت الحضور الفعلي</th>
                    <th className="py-2.5 px-3">وقت الانصراف</th>
                    <th className="py-2.5 px-3">ملاحظات المشرف</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {selectedDateAttendance.map(({ staff: s, record, hasDraft }) => (
                    <tr
                      key={s.id}
                      className={`hover:bg-slate-800/30 transition ${
                        hasDraft ? 'bg-amber-950/20' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="font-bold text-white text-xs flex items-center gap-1.5">
                          <span>{s.name}</span>
                          {hasDraft && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                              معدّل
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-sky-400">{s.profession || s.roleLabel}</div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-300 whitespace-nowrap text-[11px]">{s.branchName}</td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                          <button
                            type="button"
                            onClick={() => handleQuickStatusChange(s, 'حاضر')}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer active:scale-95 ${
                              record.status === 'حاضر'
                                ? 'bg-emerald-600 text-white shadow-sm ring-1 ring-emerald-400'
                                : 'text-slate-400 hover:text-white'
                            }`}
                            title="تسجيل حاضر"
                          >
                            حاضر
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickStatusChange(s, 'متأخر')}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer active:scale-95 ${
                              record.status === 'متأخر'
                                ? 'bg-amber-600 text-white shadow-sm ring-1 ring-amber-400'
                                : 'text-slate-400 hover:text-white'
                            }`}
                            title="تسجيل متأخر"
                          >
                            متأخر
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickStatusChange(s, 'نصف دوام')}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer active:scale-95 ${
                              record.status === 'نصف دوام'
                                ? 'bg-purple-600 text-white shadow-sm ring-1 ring-purple-400'
                                : 'text-slate-400 hover:text-white'
                            }`}
                            title="تسجيل نصف دوام"
                          >
                            نصف دوام
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickStatusChange(s, 'إجازة رسمية')}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer active:scale-95 ${
                              record.status === 'إجازة رسمية'
                                ? 'bg-sky-600 text-white shadow-sm ring-1 ring-sky-400'
                                : 'text-slate-400 hover:text-white'
                            }`}
                            title="تسجيل إجازة"
                          >
                            إجازة
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickStatusChange(s, 'غائب')}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer active:scale-95 ${
                              record.status === 'غائب'
                                ? 'bg-rose-600 text-white shadow-sm ring-1 ring-rose-400'
                                : 'text-slate-400 hover:text-white'
                            }`}
                            title="تسجيل غائب"
                          >
                            غائب
                          </button>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <input
                          type="text"
                          value={record.checkInTime || ''}
                          disabled={record.status === 'غائب'}
                          placeholder="09:00 ص"
                          onChange={(e) => handleDirectAttendanceUpdate(s, { checkInTime: e.target.value })}
                          className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-[11px] font-mono text-white focus:outline-none focus:border-sky-500 w-24 text-center disabled:opacity-40"
                        />
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <input
                          type="text"
                          value={record.checkOutTime || ''}
                          disabled={record.status === 'غائب'}
                          placeholder="08:30 م"
                          onChange={(e) => handleDirectAttendanceUpdate(s, { checkOutTime: e.target.value })}
                          className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-[11px] font-mono text-white focus:outline-none focus:border-sky-500 w-24 text-center disabled:opacity-40"
                        />
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <input
                          type="text"
                          value={record.notes || ''}
                          placeholder="ملاحظات الحضور..."
                          onChange={(e) => handleDirectAttendanceUpdate(s, { notes: e.target.value })}
                          className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-[11px] text-white focus:outline-none focus:border-sky-500 w-44"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. Tab: Advances, Petty Cash & Daily Personal Drawings */}
      {activeTab === 'advances' && (
        <div className="space-y-4">
          {/* KPI Cards for Advances (Admin Only) */}
          {isAdmin && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-400 block font-semibold">إجمالي السلف والمسحوبات النشطة</span>
                  <span className="text-xl font-black text-amber-400 font-mono">
                    {totalActiveAdvancesYER.toLocaleString()} ر.ي
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400">
                  <Wallet className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-400 block font-semibold">موظفون قاربوا/تجاوزوا السقف</span>
                  <span className="text-xl font-black text-rose-400 font-mono">
                    {staffExceedingLimitCount} موظفين
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-400">
                  <ShieldAlert className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-400 block font-semibold">الاستقطاع الشهري المجدول</span>
                  <span className="text-xl font-black text-emerald-400 font-mono">
                    {advances
                      .filter((a) => a.repaymentStatus === 'قيد الخصم')
                      .reduce((sum, a) => sum + a.monthlyDeductionYER, 0)
                      .toLocaleString()}{' '}
                    ر.ي
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400">
                  <CreditCard className="w-5 h-5" />
                </div>
              </div>
            </div>
          )}

          {/* Advances Table */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-3">التاريخ</th>
                    <th className="py-3 px-3">الموظف / الشريك</th>
                    <th className="py-3 px-3">نوع الحركة</th>
                    <th className="py-3 px-3">المبلغ المنصرف</th>
                    <th className="py-3 px-3">الصندوق النقدي للصرف</th>
                    <th className="py-3 px-3">القسط الشهري للخصم</th>
                    <th className="py-3 px-3">المخصوم / المتبقي</th>
                    <th className="py-3 px-3">حالة السداد</th>
                    {isAdmin && <th className="py-3 px-3 text-center">أتمتة الخصم</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {visibleAdvances.length === 0 ? (
                    <tr>
                      <td colSpan={isAdmin ? 9 : 8} className="py-8 text-center text-slate-500">
                        {isAdmin ? 'لا توجد سلف أو مسحوبات شخصية مسجلة' : 'لا توجد سلف شخصية مسجلة لموظفي الفرع في الوردية النشطة حالياً'}
                      </td>
                    </tr>
                  ) : (
                    visibleAdvances.map((adv) => {
                      const remaining = Math.max(0, adv.amountYER - adv.totalDeductedYER);
                      const isFullyRepaid = remaining === 0 || adv.repaymentStatus === 'مخصوم بالكامل' || adv.repaymentStatus === 'مسدد نقداً';

                      return (
                        <tr key={adv.id} className="hover:bg-slate-800/30 transition">
                          <td className="py-3 px-3 font-mono text-slate-400 whitespace-nowrap">{adv.date}</td>
                          <td className="py-3 px-3 font-bold text-white whitespace-nowrap">{adv.staffName}</td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-full bg-slate-800 text-[11px] text-slate-300 font-semibold">
                              {adv.type}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-bold font-mono text-amber-400 whitespace-nowrap">
                            {adv.amountYER.toLocaleString()} ر.ي
                          </td>
                          <td className="py-3 px-3 text-slate-300 whitespace-nowrap">{adv.paidFromCashTillName?.split('(')[0]}</td>
                          <td className="py-3 px-3 font-mono text-slate-300 whitespace-nowrap">
                            {adv.monthlyDeductionYER.toLocaleString()} ر.ي
                          </td>
                          <td className="py-3 px-3 font-mono whitespace-nowrap">
                            <span className="text-emerald-400">{adv.totalDeductedYER.toLocaleString()}</span> /{' '}
                            <span className="text-rose-400 font-bold">{remaining.toLocaleString()} ر.ي</span>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <Badge variant={isFullyRepaid ? 'emerald' : 'amber'}>
                              {adv.repaymentStatus}
                            </Badge>
                          </td>
                          {isAdmin && (
                            <td className="py-3 px-3 text-center whitespace-nowrap">
                              {!isFullyRepaid ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    onClick={() => onDeductAdvanceInstallment(adv.id)}
                                    className="py-1 px-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition cursor-pointer active:scale-95 inline-flex items-center gap-1"
                                    title="خصم القسط الشهري تلقائياً من الراتب"
                                  >
                                    <ArrowDownLeft className="w-3.5 h-3.5" />
                                    <span>خصم القسط</span>
                                  </button>
                                  <button
                                    onClick={() => onSettleAdvanceFull(adv.id)}
                                    className="py-1 px-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] transition cursor-pointer"
                                    title="سداد نقدي فوري كامل"
                                  >
                                    سداد كامل
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[11px] text-emerald-400 flex items-center justify-center gap-1 font-semibold">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  مكتمل السداد
                                </span>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. Tab: Staff Directory & Shifts (Admin Only) */}
      {isAdmin && activeTab === 'staff_list' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {staff.map((s) => {
            const hasExceeded = s.currentAdvanceBalanceYER > s.maxAdvanceLimitYER;

            return (
              <div
                key={s.id}
                className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md space-y-3 text-right flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-white text-sm sm:text-base">{s.name}</h4>
                      <p className="text-xs text-sky-400 mt-0.5">{s.roleLabel}</p>
                    </div>
                    <Badge variant={(roleTitles[s.role === 'admin' ? 'admin' : 'sales']?.badge as any) || 'sky'}>
                      {s.role === 'admin' ? 'المدير / المحاسب' : 'موظف المبيعات'}
                    </Badge>
                  </div>

                  <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60 text-xs text-slate-400 space-y-1.5">
                    <div className="flex justify-between">
                      <span>المهنة / التخصص:</span>
                      <span className="text-white font-bold">{s.profession || s.roleLabel}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>الفرع التابع له:</span>
                      <span className="text-slate-200 font-semibold">{s.branchName}</span>
                    </div>
                    <div className="flex justify-between font-mono">
                      <span>تاريخ التعيين / الإضافة:</span>
                      <span className="text-sky-300 font-semibold">{s.hireDate || '2023-01-15'}</span>
                    </div>
                    <div className="flex justify-between font-mono">
                      <span>الراتب الأساسي:</span>
                      <span className="text-emerald-400 font-bold">{(s.baseSalaryYER || s.salaryYER).toLocaleString()} ر.ي</span>
                    </div>

                    {/* Automated Branch Sales Commission */}
                    <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[11px] space-y-1 font-mono">
                      <div className="flex justify-between font-bold text-amber-300">
                        <span>نسبة عمولة مبيعات الفرع:</span>
                        <span>{s.commissionPercentage ?? (s.commissionType === 'percentage' ? s.commissionValue : 5)}%</span>
                      </div>
                      <div className="flex justify-between text-slate-300">
                        <span>العمولة المحتسبة آلياً:</span>
                        <span className="font-black text-emerald-400">{getStaffCommissionAmount(s).toLocaleString()} ر.ي</span>
                      </div>
                      <span className="text-[10px] text-slate-400 block pt-0.5 border-t border-amber-500/20 font-sans">
                        محتسبة من إجمالي مبيعات {s.branchName} ({getBranchSales(s.branchId).toLocaleString()} ر.ي)
                      </span>
                    </div>

                    {s.supervisorManagerName && (
                      <div className="flex justify-between border-t border-slate-800/60 pt-1 text-slate-400">
                        <span>المدير المشرف:</span>
                        <span className="text-slate-300 font-medium truncate max-w-[150px]">{s.supervisorManagerName}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-mono border-t border-slate-800/60 pt-1">
                      <span>سقف السلف المسموح:</span>
                      <span className="text-slate-300 font-semibold">{s.maxAdvanceLimitYER.toLocaleString()} ر.ي</span>
                    </div>
                    <div className="flex justify-between font-mono">
                      <span>رصيد السلف الحالي:</span>
                      <span className={`font-bold ${hasExceeded ? 'text-rose-400' : 'text-amber-400'}`}>
                        {s.currentAdvanceBalanceYER.toLocaleString()} ر.ي
                        {hasExceeded && ' (تجاوز السقف!)'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs gap-1 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <a
                      href={`tel:${s.phone}`}
                      className="py-1 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 font-semibold transition"
                    >
                      اتصال: {s.phone}
                    </a>
                    <button
                      type="button"
                      onClick={() => handleExportStaffToSheets(s)}
                      className="py-1 px-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 font-bold transition cursor-pointer text-xs flex items-center gap-1"
                      title="تصدير فوري إلى Google Sheets"
                    >
                      <span>📊</span>
                      <span>Google Sheets</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Live Permissions Button */}
                    <button
                      onClick={() => {
                        setPermissionsTargetStaff(s);
                        setShowPermissionsModal(true);
                      }}
                      className="py-1 px-2.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 font-bold flex items-center gap-1 transition cursor-pointer"
                      title="إدارة الصلاحيات الحية والمخصصة"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>الصلاحيات</span>
                    </button>

                    {currentUserRole === 'admin' && (
                      <button
                        onClick={() => {
                          setEditingStaff(s);
                          setSName(s.name);
                          setSProfession(s.profession || s.roleLabel || 'أخصائي بصريات وفاحص نظر');
                          setSHireDate(s.hireDate || new Date().toISOString().slice(0, 10));
                          setSCommissionPercentage(s.commissionPercentage ?? (s.commissionType === 'percentage' ? s.commissionValue : 5) ?? 5);
                          setSRole(s.role);
                          const isGen = s.staffScope === 'general_admin' || s.branchId === 'all';
                          setSScope(isGen ? 'general_admin' : 'branch');
                          setSGeneralAdminRole(s.generalAdminRole || s.roleLabel || 'المدير العام');
                          setSBranchId(isGen ? 'all' : s.branchId);
                          setSPhone(s.phone);
                          setSEmail(s.email || '');
                          setSSalary(s.salaryYER);
                          setSBaseSalary(s.baseSalaryYER || s.salaryYER);
                          setSAllowances(s.allowancesYER || 0);
                          setSDeductions(s.deductionsYER || 0);
                          setSManagerName(s.supervisorManagerName || 'محسن السقاف (المدير العام والمحاسب المالي)');
                          setSShift(s.shift);
                          setSHours(s.workingHours);
                          setSMaxLimit(s.maxAdvanceLimitYER);
                          setSCommissionType('percentage');
                          setSCommissionValue(s.commissionPercentage ?? 5);
                        }}
                        className="py-1 px-2.5 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/20 font-semibold cursor-pointer transition"
                      >
                        تعديل
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. Tab: Employee Performance Enhancement Board (لوحة الموظفين لتحسين الأداء - Admin Only) */}
      {isAdmin && activeTab === 'performance' && (
        <div className="space-y-4">
          {/* Controls & Filters */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 sm:p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 shadow-md">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 font-bold text-xs">📍 الفرع:</span>
                <select
                  value={perfBranchFilter}
                  onChange={(e) => setPerfBranchFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-white text-xs font-bold focus:outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="all">كافة الفروع</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px] font-bold">
                {[
                  { id: 'all', label: `الكل (${staffPerformanceList.length})` },
                  { id: 'top', label: `🌟 متميزون (${staffPerformanceList.filter((i) => i.overallScore >= 85).length})` },
                  { id: 'improve', label: `📈 خطة تحسين (${staffPerformanceList.filter((i) => i.overallScore < 85 || i.priorityLevel === 'improve').length})` }
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setPerfTierFilter(f.id as 'all' | 'top' | 'improve')}
                    className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                      perfTierFilter === f.id ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative w-full md:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="بحث باسم الموظف..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl pr-8 pl-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Performance Summary KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="bg-slate-900/90 border border-emerald-500/30 rounded-2xl p-3 space-y-1">
              <span className="text-[11px] text-emerald-300 font-bold block">🏆 أعلى مؤشر أداء</span>
              <span className="text-sm font-black text-white block truncate">
                {staffPerformanceList[0]?.member.name || '—'}
              </span>
              <span className="text-xs font-mono font-bold text-emerald-400">
                {staffPerformanceList[0] ? `${staffPerformanceList[0].overallScore}%` : '—'}
              </span>
            </div>

            <div className="bg-slate-900/90 border border-sky-500/30 rounded-2xl p-3 space-y-1">
              <span className="text-[11px] text-sky-300 font-bold block">📅 متوسط انضباط الحضور</span>
              <span className="text-xl font-black text-sky-400 font-mono">
                {staffPerformanceList.length > 0
                  ? `${Math.round(
                      staffPerformanceList.reduce((sum, i) => sum + i.attendanceScore, 0) /
                        staffPerformanceList.length
                    )}%`
                  : '0%'}
              </span>
              <span className="text-[10px] text-slate-400 block">بناءً على سجل الحضور الفعلي</span>
            </div>

            <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-3 space-y-1">
              <span className="text-[11px] text-amber-300 font-bold block">📈 بحاجة لخطة تحسين</span>
              <span className="text-xl font-black text-amber-400 font-mono">
                {staffPerformanceList.filter((i) => i.overallScore < 85 || i.priorityLevel === 'improve').length}
              </span>
              <span className="text-[10px] text-slate-400 block">متابعة حضور أو سلف أو مبيعات</span>
            </div>

            <div className="bg-slate-900/90 border border-indigo-500/30 rounded-2xl p-3 space-y-1">
              <span className="text-[11px] text-indigo-300 font-bold block">💰 إجمالي العمولات المحتسبة</span>
              <span className="text-base sm:text-lg font-black text-indigo-300 font-mono">
                {staffPerformanceList
                  .reduce((sum, i) => sum + i.estimatedCommissionYER, 0)
                  .toLocaleString()}{' '}
                ر.ي
              </span>
              <span className="text-[10px] text-slate-400 block">حوافز المبيعات الآلية للطاقم</span>
            </div>
          </div>

          {/* Employee Performance Cards */}
          {filteredPerformanceList.length === 0 ? (
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-8 text-center text-slate-400 text-xs font-bold">
              لا توجد بيانات موظفين مطابقة للفلتر المحدد.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredPerformanceList.map((item, idx) => {
                const s = item.member;
                const scoreBarColor =
                  item.overallScore >= 85
                    ? 'bg-emerald-500'
                    : item.overallScore >= 70
                    ? 'bg-sky-500'
                    : 'bg-amber-500';
                const tierBadge =
                  item.overallScore >= 85
                    ? { label: '🌟 متميز', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' }
                    : item.overallScore >= 70
                    ? { label: '✅ جيد جداً', cls: 'bg-sky-500/15 text-sky-300 border-sky-500/35' }
                    : { label: '📈 يحتاج متابعة', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/35' };

                return (
                  <div
                    key={s.id}
                    className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3 text-right shadow-md"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-lg bg-slate-950 border border-slate-800 text-[10px] font-mono text-slate-400">
                            #{idx + 1}
                          </span>
                          <h4 className="font-black text-white text-sm truncate">{s.name}</h4>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                          {s.profession || s.roleLabel} · {s.branchName}
                        </p>
                      </div>

                      <span className={`px-2.5 py-1 rounded-xl border text-[11px] font-bold shrink-0 ${tierBadge.cls}`}>
                        {tierBadge.label}
                      </span>
                    </div>

                    {/* Score Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400 font-semibold">مؤشر الأداء العام:</span>
                        <span className="font-mono font-black text-white">{item.overallScore}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                        <div
                          className={`h-full rounded-full transition-all ${scoreBarColor}`}
                          style={{ width: `${item.overallScore}%` }}
                        />
                      </div>
                    </div>

                    {/* 3 Performance Metrics Tiles */}
                    <div className="grid grid-cols-3 gap-2 text-[11px]">
                      <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-2 text-center">
                        <span className="text-slate-400 block text-[10px]">التزام الحضور</span>
                        <span className="font-mono font-black text-sky-300">{item.attendanceScore}%</span>
                        <span className="block text-[9.5px] text-slate-500">
                          حاضر {item.presentDays} · تأخير {item.lateDays}
                        </span>
                      </div>

                      <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-2 text-center">
                        <span className="text-slate-400 block text-[10px]">العمولة المحتسبة</span>
                        <span className="font-mono font-black text-emerald-400">
                          {item.estimatedCommissionYER.toLocaleString()}
                        </span>
                        <span className="block text-[9.5px] text-slate-500">
                          {item.branchInvoicesCount} فواتير بالفرع
                        </span>
                      </div>

                      <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-2 text-center">
                        <span className="text-slate-400 block text-[10px]">استغلال السلف</span>
                        <span
                          className={`font-mono font-black ${
                            item.advanceRatioPct >= 80 ? 'text-rose-400' : 'text-amber-300'
                          }`}
                        >
                          {item.advanceRatioPct}%
                        </span>
                        <span className="block text-[9.5px] text-slate-500">من السقف المعتمد</span>
                      </div>
                    </div>

                    {/* Actionable Improvement Recommendation */}
                    <div className="p-2.5 rounded-xl bg-indigo-950/30 border border-indigo-500/25 text-xs text-indigo-100 leading-relaxed">
                      <span className="font-bold text-indigo-300">💡 خطة التحسين والتوجيه: </span>
                      <span>{item.improvementTip}</span>
                    </div>

                    {/* Quick Manager Actions */}
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/70">
                      <button
                        type="button"
                        onClick={() => handleSendCoachingWhatsApp(item)}
                        className="flex-1 py-1.5 px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/35 text-emerald-200 text-xs font-bold transition cursor-pointer active:scale-95"
                      >
                        📲 توجيه / تحفيز واتساب
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingStaff(s);
                          setSName(s.name);
                          setSProfession(s.profession || s.roleLabel || 'أخصائي بصريات وفاحص نظر');
                          setSHireDate(s.hireDate || new Date().toISOString().slice(0, 10));
                          setSCommissionPercentage(
                            s.commissionPercentage ?? (s.commissionType === 'percentage' ? s.commissionValue : 5) ?? 5
                          );
                          setSRole(s.role);
                          const isGen = s.staffScope === 'general_admin' || s.branchId === 'all';
                          setSScope(isGen ? 'general_admin' : 'branch');
                          setSGeneralAdminRole(s.generalAdminRole || s.roleLabel || 'المدير العام');
                          setSBranchId(isGen ? 'all' : s.branchId);
                          setSPhone(s.phone);
                          setSEmail(s.email || '');
                          setSSalary(s.salaryYER);
                          setSBaseSalary(s.baseSalaryYER || s.salaryYER);
                          setSAllowances(s.allowancesYER || 0);
                          setSDeductions(s.deductionsYER || 0);
                          setSManagerName(s.supervisorManagerName || center.name || 'الإدارة العامة');
                          setSShift(s.shift);
                          setSHours(s.workingHours);
                          setSMaxLimit(s.maxAdvanceLimitYER);
                          setSCommissionType('percentage');
                          setSCommissionValue(s.commissionPercentage ?? 5);
                        }}
                        className="py-1.5 px-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-xs font-bold transition cursor-pointer active:scale-95"
                      >
                        ✏️ ضبط النسبة / الحافز
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal: Edit Staff (Addition is strictly in centralized Settings) */}
      <Modal
        isOpen={!!editingStaff}
        onClose={() => setEditingStaff(null)}
        title="تعديل بيانات الموظف"
        maxWidth="md"
        hasUnsavedChanges={
          !!editingStaff &&
          (sName !== editingStaff.name ||
            sBranchId !== editingStaff.branchId ||
            sPhone !== editingStaff.phone ||
            sBaseSalary !== (editingStaff.baseSalaryYER || editingStaff.salaryYER) ||
            sCommissionPercentage !==
              (editingStaff.commissionPercentage ??
                (editingStaff.commissionType === 'percentage'
                  ? editingStaff.commissionValue
                  : 5) ??
                5) ||
            sMaxLimit !== editingStaff.maxAdvanceLimitYER)
        }
      >
        <form onSubmit={handleSaveStaff} className="space-y-3.5 text-right text-xs">
          {/* 1. Basic Staff Data Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-bold mb-1">اسم الموظف الكامل *:</label>
              <input
                type="text"
                required
                value={sName}
                onChange={(e) => setSName(e.target.value)}
                placeholder="مثال: د. ماجد السقاف"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-bold"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-bold mb-1">الراتب الأساسي (ر.ي) *:</label>
              <NumericInput
                required
                min={0}
                value={sBaseSalary}
                onValueChange={(val) => {
                  setSBaseSalary(val);
                  setSSalary((val || 0) + (sAllowances || 0) - (sDeductions || 0));
                }}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-emerald-400 font-mono font-bold text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-bold mb-1">المهنة / التخصص *:</label>
              <input
                type="text"
                required
                list="profession-presets"
                value={sProfession}
                onChange={(e) => setSProfession(e.target.value)}
                placeholder="مثال: أخصائي بصريات وفاحص نظر"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
              />
              <datalist id="profession-presets">
                <option value="أخصائي واستشاري بصريات" />
                <option value="فاحص نظر كمبيوتري" />
                <option value="مهندس تقني سمعيات وتجهيز قوالب" />
                <option value="مسؤول مبيعات وكاشير" />
                <option value="فني ورشة وقص وتصليب عدسات" />
                <option value="مدير فرع واستشاري بصري" />
                <option value="محاسب مالي وإداري" />
              </datalist>
            </div>

            <div>
              <label className="block text-slate-300 font-bold mb-1">النطاق / الفرع التابع له *:</label>
              <select
                value={sScope === 'general_admin' ? 'all' : sBranchId}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === 'all') {
                    setSScope('general_admin');
                    setSRole('admin');
                    setSBranchId('all');
                  } else {
                    setSScope('branch');
                    setSBranchId(v);
                  }
                }}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-bold"
              >
                <option value="all">الطاقم الإداري - عام لجميع الفروع</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-bold mb-1">تاريخ التعيين / الإضافة *:</label>
              <input
                type="date"
                required
                value={sHireDate}
                onChange={(e) => setSHireDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-bold mb-1">المسمى الإداري والصلاحية:</label>
              <select
                value={sRole === 'admin' ? 'admin' : sRole === 'branch_manager' ? 'branch_manager' : 'sales'}
                onChange={(e) => setSRole(e.target.value as 'admin' | 'branch_manager' | 'sales')}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
              >
                <option value="sales">موظف المبيعات</option>
                <option value="branch_manager">مدير الفرع</option>
                <option value="admin">المدير / المحاسب</option>
              </select>
            </div>
          </div>

          {/* 2. Automated Branch Sales Commission */}
          <div className="bg-amber-950/20 border border-amber-500/30 rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="block text-amber-300 font-bold text-xs flex items-center gap-1.5">
                <span>📈</span>
                <span>العمولة / النسبة المئوية من مبيعات الفرع:</span>
              </label>
              <span className="text-[10px] text-amber-400 font-mono">احتساب آلي من مبيعات الفرع</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 text-[11px] mb-1">نسبة العمولة المئوية (%):</label>
                <div className="relative">
                  <NumericInput
                    min={0}
                    max={100}
                    allowDecimal
                    value={sCommissionPercentage}
                    onValueChange={(val) => {
                      const v = Math.max(0, val);
                      setSCommissionPercentage(v);
                      setSCommissionValue(v);
                    }}
                    placeholder="مثال: 5"
                    className="w-full bg-slate-950 border border-amber-500/40 rounded-xl p-2.5 text-amber-300 font-mono font-bold text-sm text-left pl-8"
                  />
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 font-bold text-amber-400">%</span>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 text-[11px] mb-1">العمولة المحتسبة تلقائياً (ر.ي):</label>
                <div className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-emerald-400 font-mono font-black text-sm flex items-center justify-between">
                  <span>المستحق التقديري:</span>
                  <span>
                    {Math.round((getBranchSales(sBranchId) * (sCommissionPercentage || 0)) / 100).toLocaleString()} ر.ي
                  </span>
                </div>
              </div>
            </div>

            {/* Live calculation info note */}
            <div className="p-2 rounded-xl bg-slate-950/70 border border-slate-800 text-[11px] text-slate-300 space-y-1">
              <p>
                🏢 مبيعات فرع <strong className="text-white">({branches.find((b) => b.id === sBranchId)?.name || 'الفرع المحدد'})</strong>: 
                <span className="font-mono text-sky-300 font-bold mx-1">{getBranchSales(sBranchId).toLocaleString()} ر.ي</span>
              </p>
              <p className="text-slate-400 text-[10px]">
                المعادلة الآلية: {getBranchSales(sBranchId).toLocaleString()} ر.ي × {sCommissionPercentage || 0}% = {Math.round((getBranchSales(sBranchId) * (sCommissionPercentage || 0)) / 100).toLocaleString()} ر.ي
              </p>
            </div>
          </div>

          {/* 3. Additional Operational Details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className="block text-slate-300 mb-1">فترة الدوام الرسمية:</label>
              <select
                value={sShift}
                onChange={(e) => setSShift(e.target.value as StaffShift)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
              >
                <option value="فترة صباحية">فترة صباحية</option>
                <option value="فترة مسائية">فترة مسائية</option>
                <option value="دوام كامل">دوام كامل (صباحي ومسائي)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 mb-1">رقم الهاتف:</label>
              <PhoneContactInput
                value={sPhone}
                onChange={setSPhone}
                onSelectContact={(c) => {
                  setSPhone(c.phone);
                  if (!sName.trim() && c.name) {
                    setSName(c.name);
                  }
                }}
                onToast={onShowToast}
                placeholder="770000000"
                className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-300 mb-1">سقف السلف المسموح (ر.ي):</label>
              <NumericInput
                min={0}
                value={sMaxLimit}
                onValueChange={setSMaxLimit}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setEditingStaff(null)}
              className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="py-2 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer"
            >
              حفظ التعديلات
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Add Advance / Personal Drawing */}
      <Modal
        isOpen={showAddAdvanceModal}
        onClose={() => setShowAddAdvanceModal(false)}
        title="تسجيل سلفة / مسحوبات شخصية"
        subtitle="حصر السلف المدرسية، الشخصية، ومسحوبات الشركاء مع الخصم الآلي من الراتب أو الحساب"
        icon={<Wallet className="w-5 h-5 text-amber-400" />}
        maxWidth="md"
        hasUnsavedChanges={advAmount > 0 || advMonthlyDeduction > 0 || advNotes.trim().length > 0}
      >
        <form onSubmit={handleCreateAdvance} className="space-y-3.5 text-right text-xs">
          <div>
            <label className="block text-slate-300 mb-1 font-semibold">
              الموظف / الشريك:
              {isBranchRestricted && <span className="text-amber-400 mr-1">(موظفو الفرع فقط 🔒)</span>}
            </label>
            <select
              value={advStaffId}
              onChange={(e) => setAdvStaffId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-bold"
            >
              {allowedAdvanceStaff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 mb-1">نوع الحركة المالية:</label>
              <select
                value={advType}
                onChange={(e) => setAdvType(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
              >
                <option value="سلفة شخصية">سلفة شخصية</option>
                <option value="سلفة مدرسية/أعياد">سلفة مدرسية / أعياد</option>
                <option value="مسحوبات شخصية/شريك">مسحوبات شخصية يومية (شريك أو موظف)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 mb-1 font-semibold">
                الصندوق النقدي المنصرف منه:
                {isBranchRestricted && <span className="text-amber-400 mr-1">(تلقائي 🔒)</span>}
              </label>
              <select
                value={advTillId}
                disabled={isBranchRestricted}
                onChange={(e) => setAdvTillId(e.target.value)}
                className={`w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-bold ${
                  isBranchRestricted ? 'opacity-85 cursor-not-allowed border-amber-500/40' : ''
                }`}
              >
                {allowedAdvanceTills.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 mb-1 font-semibold">المبلغ المنصرف (ر.ي):</label>
              <NumericInput
                required
                min={1}
                value={advAmount}
                onValueChange={setAdvAmount}
                placeholder="مثال: 25000"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-slate-300 mb-1">قيمة القسط الشهري المستقطع (ر.ي):</label>
              <NumericInput
                min={0}
                value={advMonthlyDeduction}
                onValueChange={setAdvMonthlyDeduction}
                placeholder="مثال: 12500"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono"
              />
            </div>
          </div>

          {/* Smart Limit Evaluation Banner (Full balance details shown strictly to Admin) */}
          {selectedAdvanceStaff && isAdmin && (
            <div className={`p-3 rounded-xl border text-xs space-y-1.5 ${
              isAdvanceExceedingLimit
                ? 'bg-rose-950/30 border-rose-800/60 text-rose-300'
                : 'bg-slate-950/60 border-slate-800 text-slate-300'
            }`}>
              <div className="flex items-center justify-between">
                <span>السقف المعتمد للموظف:</span>
                <span className="font-mono font-bold">{selectedAdvanceStaff.maxAdvanceLimitYER.toLocaleString()} ر.ي</span>
              </div>
              <div className="flex items-center justify-between">
                <span>الرصيد القائم حالياً:</span>
                <span className="font-mono text-amber-400">{selectedAdvanceStaff.currentAdvanceBalanceYER.toLocaleString()} ر.ي</span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-800/60 pt-1">
                <span>الإجمالي المتوقع بعد هذه الحركة:</span>
                <span className={`font-mono font-bold ${isAdvanceExceedingLimit ? 'text-rose-400 text-sm' : 'text-emerald-400'}`}>
                  {projectedAdvanceTotal.toLocaleString()} ر.ي
                </span>
              </div>

              {isAdvanceExceedingLimit && (
                <div className="pt-2 text-rose-400 font-semibold flex items-start gap-1.5">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    ⚠️ تحذير رقابي ذكي: هذا المبلغ يتجاوز السقف المحدد للموظف! يتطلب موافقة واعتماد المدير العام.
                  </span>
                </div>
              )}
            </div>
          )}

          {selectedAdvanceStaff && !isAdmin && isAdvanceExceedingLimit && (
            <div className="p-3 rounded-xl border bg-rose-950/30 border-rose-800/60 text-rose-300 text-xs font-semibold flex items-start gap-1.5">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                ⚠️ هذا المبلغ يتجاوز الحد المسموح به لصرف السلف ويستلزم موافقة المدير / المحاسب.
              </span>
            </div>
          )}

          {isAdvanceExceedingLimit && currentUserRole === 'admin' && (
            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="forceApprove"
                checked={advForceApproved}
                onChange={(e) => setAdvForceApproved(e.target.checked)}
                className="rounded border-slate-700 bg-slate-950 text-amber-600 focus:ring-0 cursor-pointer"
              />
              <label htmlFor="forceApprove" className="text-amber-300 font-semibold cursor-pointer select-none">
                أوافق بصفتي (المدير والمحاسب العام) على اعتماد السلفة استثنائياً وتوثيقها بالرقابة.
              </label>
            </div>
          )}

          <div>
            <label className="block text-slate-300 mb-1">ملاحظات وسبب الصرف:</label>
            <input
              type="text"
              value={advNotes}
              onChange={(e) => setAdvNotes(e.target.value)}
              placeholder="مثال: مستلزمات دراسية للأولاد / مسحوبات شخصية طارئة"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setShowAddAdvanceModal(false)}
              className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isAdvanceExceedingLimit && currentUserRole !== 'admin' && !advForceApproved}
              className="py-2 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white font-bold cursor-pointer"
            >
              اعتماد وصرف السلفة
            </button>
          </div>
        </form>
      </Modal>

      {/* Live Permissions Management Modal */}
      <SalesPermissionsModal
        isOpen={showPermissionsModal}
        onClose={() => {
          setShowPermissionsModal(false);
          setPermissionsTargetStaff(null);
        }}
        staffName={permissionsTargetStaff?.name}
        currentPermissions={permissionsTargetStaff?.permissions || DEFAULT_SALES_PERMISSIONS}
        onSavePermissions={handleSaveStaffPermissions}
        isManager={currentUserRole === 'admin'}
      />
    </div>
  );
};
