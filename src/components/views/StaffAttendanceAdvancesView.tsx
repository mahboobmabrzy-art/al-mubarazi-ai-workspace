import React, { useState } from 'react';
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
  AuditAlert
} from '../../types';

interface StaffAttendanceAdvancesViewProps {
  staff: StaffMember[];
  attendance: StaffAttendanceRecord[];
  advances: StaffAdvanceRecord[];
  branches: BranchItem[];
  cashTills: CashTillItem[];
  center: CenterInfo;
  currentUserRole: UserRole;
  onAddStaff: (s: StaffMember) => void;
  onUpdateStaff: (s: StaffMember) => void;
  onUpdateAttendance: (rec: StaffAttendanceRecord) => void;
  onAddAttendance: (rec: StaffAttendanceRecord) => void;
  onAddAdvance: (adv: StaffAdvanceRecord) => void;
  onDeductAdvanceInstallment: (advanceId: string) => void;
  onSettleAdvanceFull: (advanceId: string) => void;
  onTriggerAuditAlert?: (alert: AuditAlert) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const StaffAttendanceAdvancesView: React.FC<StaffAttendanceAdvancesViewProps> = ({
  staff,
  attendance,
  advances,
  branches,
  cashTills,
  center,
  currentUserRole,
  onAddStaff,
  onUpdateStaff,
  onUpdateAttendance,
  onAddAttendance,
  onAddAdvance,
  onDeductAdvanceInstallment,
  onSettleAdvanceFull,
  onTriggerAuditAlert,
  onShowToast
}) => {
  const [activeTab, setActiveTab] = useState<'staff_list' | 'attendance' | 'advances'>('attendance');

  // Modals
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [showAddAdvanceModal, setShowAddAdvanceModal] = useState(false);
  const [showLogAttendanceModal, setShowLogAttendanceModal] = useState(false);

  // Form State: Staff Member
  const [sName, setSName] = useState('');
  const [sRole, setSRole] = useState<UserRole>('sales');
  const [sBranchId, setSBranchId] = useState(branches[0]?.id || '');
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
  const [sCommissionType, setSCommissionType] = useState<'percentage' | 'fixed' | 'none'>('none');
  const [sCommissionValue, setSCommissionValue] = useState<number>(0);

  // Live Permissions Management Modal State
  const [permissionsTargetStaff, setPermissionsTargetStaff] = useState<StaffMember | null>(null);
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);

  // Form State: Advance / Personal Drawing
  const [advStaffId, setAdvStaffId] = useState(staff[0]?.id || '');
  const [advType, setAdvType] = useState<StaffAdvanceRecord['type']>('سلفة شخصية');
  const [advAmount, setAdvAmount] = useState<number>(0);
  const [advTillId, setAdvTillId] = useState(cashTills[0]?.id || '');
  const [advMonthlyDeduction, setAdvMonthlyDeduction] = useState<number>(0);
  const [advNotes, setAdvNotes] = useState('');
  const [advForceApproved, setAdvForceApproved] = useState(false);

  // Form State: Attendance
  const [attStaffId, setAttStaffId] = useState(staff[0]?.id || '');
  const [attStatus, setAttStatus] = useState<StaffAttendanceRecord['status']>('حاضر');
  const [attCheckIn, setAttCheckIn] = useState('09:00 ص');
  const [attCheckOut, setAttCheckOut] = useState('09:00 م');
  const [attNotes, setAttNotes] = useState('');

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState('');
  const [branchFilter, setBranchFilter] = useState('all');

  const roleTitles: Record<UserRole, { label: string; badge: string }> = {
    admin: { label: 'مدير عام ومحاسب', badge: 'emerald' },
    branch_manager: { label: 'مدير فرع', badge: 'sky' },
    sales: { label: 'موظف مبيعات وكاشير', badge: 'amber' },
    technician: { label: 'فني ورشة وفاحص', badge: 'purple' }
  };

  // Selected staff for advance ceiling check
  const selectedAdvanceStaff = staff.find((s) => s.id === advStaffId) || staff[0];
  const projectedAdvanceTotal = (selectedAdvanceStaff?.currentAdvanceBalanceYER || 0) + advAmount;
  const isAdvanceExceedingLimit = selectedAdvanceStaff ? projectedAdvanceTotal > selectedAdvanceStaff.maxAdvanceLimitYER : false;

  // Handle Save Staff
  const handleSaveStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sName.trim()) return;

    const b = branches.find((item) => item.id === sBranchId) || branches[0];
    const totalCalculatedSalary = (sBaseSalary || 0) + (sAllowances || 0) - (sDeductions || 0);
    const finalSalary = totalCalculatedSalary > 0 ? totalCalculatedSalary : sSalary;
    const managerNameVal = sManagerName.trim() || 'محسن السقاف (المدير العام والمحاسب المالي)';

    if (editingStaff) {
      const updated: StaffMember = {
        ...editingStaff,
        name: sName.trim(),
        role: sRole,
        roleLabel: roleTitles[sRole].label,
        branchId: b.id,
        branchName: b.name,
        phone: sPhone.trim() || center.phone,
        email: sEmail.trim() || undefined,
        salaryYER: finalSalary,
        baseSalaryYER: sBaseSalary,
        allowancesYER: sAllowances,
        deductionsYER: sDeductions,
        supervisorManagerName: managerNameVal,
        shift: sShift,
        workingHours: sHours.trim(),
        maxAdvanceLimitYER: sMaxLimit,
        commissionType: sCommissionType,
        commissionValue: sCommissionValue
      };
      onUpdateStaff(updated);
      onShowToast(`تم تحديث بيانات الموظف والراتب: ${updated.name}`, 'success');
      setEditingStaff(null);
    } else {
      const newStaff: StaffMember = {
        id: `staff-${Date.now()}`,
        name: sName.trim(),
        role: sRole,
        roleLabel: roleTitles[sRole].label,
        branchId: b.id,
        branchName: b.name,
        phone: sPhone.trim() || center.phone,
        email: sEmail.trim() || undefined,
        salaryYER: finalSalary,
        baseSalaryYER: sBaseSalary,
        allowancesYER: sAllowances,
        deductionsYER: sDeductions,
        supervisorManagerName: managerNameVal,
        permissions: DEFAULT_SALES_PERMISSIONS,
        shift: sShift,
        workingHours: sHours.trim() || '9:00 ص - 9:00 م',
        maxAdvanceLimitYER: sMaxLimit,
        currentAdvanceBalanceYER: 0,
        commissionType: sCommissionType,
        commissionValue: sCommissionValue,
        active: true
      };
      onAddStaff(newStaff);
      onShowToast(`تم تسجيل الموظف: ${newStaff.name} وتعيين الراتب والمدير المشرف بنجاح`, 'success');
      setShowAddStaffModal(false);
    }

    setSName('');
    setSPhone('');
    setSEmail('');
  };

  // Handle Save Staff Permissions
  const handleSaveStaffPermissions = (updatedPerms: SalesStaffPermissions) => {
    if (!permissionsTargetStaff) return;
    const updated: StaffMember = {
      ...permissionsTargetStaff,
      permissions: updatedPerms
    };
    onUpdateStaff(updated);
    onShowToast(`تم تحديث صلاحيات الموظف (${permissionsTargetStaff.name}) بنجاح`, 'success');
    setShowPermissionsModal(false);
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

    const till = cashTills.find((t) => t.id === advTillId) || cashTills[0];
    const newAdv: StaffAdvanceRecord = {
      id: `adv-${Date.now()}`,
      staffId: selectedAdvanceStaff.id,
      staffName: selectedAdvanceStaff.name,
      type: advType,
      date: new Date().toISOString().slice(0, 10),
      amountYER: advAmount,
      paidFromCashTillId: till.id,
      paidFromCashTillName: till.name,
      repaymentStatus: 'قيد الخصم',
      monthlyDeductionYER: advMonthlyDeduction > 0 ? advMonthlyDeduction : Math.ceil(advAmount / 2),
      totalDeductedYER: 0,
      approvedBy: currentUserRole === 'admin' ? 'محسن السقاف (المدير والمحاسب)' : 'مدير الفرع المعتمد',
      notes: isAdvanceExceedingLimit
        ? `⚠️ سلفة تجاوزت السقف المعتمد (${selectedAdvanceStaff.maxAdvanceLimitYER.toLocaleString()} ر.ي) - تم الاعتماد استثنائياً. ${advNotes}`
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

    onShowToast(`تم تسجيل ${advType} بمبلغ ${advAmount.toLocaleString()} ر.ي من ${till.name}`, 'success');
    setShowAddAdvanceModal(false);
    setAdvAmount(0);
    setAdvMonthlyDeduction(0);
    setAdvNotes('');
    setAdvForceApproved(false);
  };

  // Handle Quick Attendance Toggle
  const handleQuickStatusChange = (staffItem: StaffMember, status: StaffAttendanceRecord['status']) => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const existing = attendance.find(
      (a) => a.staffId === staffItem.id && a.date === todayStr
    );

    if (existing) {
      const updated: StaffAttendanceRecord = {
        ...existing,
        status,
        checkInTime: status === 'غائب' ? undefined : existing.checkInTime || '09:00 ص'
      };
      onUpdateAttendance(updated);
    } else {
      const newRec: StaffAttendanceRecord = {
        id: `att-${Date.now()}`,
        staffId: staffItem.id,
        staffName: staffItem.name,
        branchId: staffItem.branchId,
        branchName: staffItem.branchName,
        date: todayStr,
        shift: staffItem.shift,
        status,
        checkInTime: status === 'غائب' ? undefined : '09:00 ص',
        checkOutTime: status === 'غائب' ? undefined : '08:30 م'
      };
      onAddAttendance(newRec);
    }

    onShowToast(`تم تسجيل حالة (${status}) للموظف: ${staffItem.name}`, 'info');
  };

  // Calculations for KPI Cards
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayAttendance = staff.map((s) => {
    const record = attendance.find((a) => a.staffId === s.id && a.date === todayStr);
    return {
      staff: s,
      record: record || {
        id: `temp-${s.id}`,
        staffId: s.id,
        staffName: s.name,
        branchId: s.branchId,
        branchName: s.branchName,
        date: todayStr,
        shift: s.shift,
        status: 'حاضر' as const,
        checkInTime: '09:00 ص'
      }
    };
  });

  const presentCount = todayAttendance.filter((i) => i.record.status === 'حاضر').length;
  const lateCount = todayAttendance.filter((i) => i.record.status === 'متأخر').length;
  const absentCount = todayAttendance.filter((i) => i.record.status === 'غائب').length;

  const totalActiveAdvancesYER = advances
    .filter((a) => a.repaymentStatus === 'قيد الخصم')
    .reduce((sum, a) => sum + (a.amountYER - a.totalDeductedYER), 0);

  const staffExceedingLimitCount = staff.filter(
    (s) => s.currentAdvanceBalanceYER > s.maxAdvanceLimitYER
  ).length;

  return (
    <div className="space-y-4">
      {/* Top Segmented Tabs */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-3 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-lg">
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2 text-xs font-bold w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('attendance')}
            className={`py-2 px-3 rounded-xl transition cursor-pointer text-center ${
              activeTab === 'attendance'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white bg-slate-950/60'
            }`}
          >
            <span>الحضور والدوام اليوم ({presentCount}/{staff.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('advances')}
            className={`py-2 px-3 rounded-xl transition cursor-pointer text-center ${
              activeTab === 'advances'
                ? 'bg-amber-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white bg-slate-950/60'
            }`}
          >
            <span>السلف والمسحوبات اليومية ({advances.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('staff_list')}
            className={`py-2 px-3 rounded-xl transition cursor-pointer text-center ${
              activeTab === 'staff_list'
                ? 'bg-sky-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white bg-slate-950/60'
            }`}
          >
            <span>دليل الموظفين والورديات ({staff.length})</span>
          </button>
        </div>

        {/* Action Button by Active Tab */}
        <div>
          {activeTab === 'attendance' && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-400 font-mono hidden sm:inline">
                {new Date().toLocaleDateString('ar-YE', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </span>
            </div>
          )}

          {activeTab === 'advances' && (
            <button
              onClick={() => {
                setAdvStaffId(staff[0]?.id || '');
                setAdvAmount(0);
                setAdvMonthlyDeduction(0);
                setAdvNotes('');
                setShowAddAdvanceModal(true);
              }}
              className="py-2 px-4 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md transition cursor-pointer active:scale-95 w-full sm:w-auto"
            >
              <Plus className="w-4 h-4" />
              <span>تسجيل سلفة / مسحوبات شخصية</span>
            </button>
          )}

          {activeTab === 'staff_list' && currentUserRole === 'admin' && (
            <button
              onClick={() => {
                setEditingStaff(null);
                setSName('');
                setSPhone('');
                setSEmail('');
                setSSalary(200000);
                setSMaxLimit(80000);
                setSCommissionType('none');
                setSCommissionValue(0);
                setShowAddStaffModal(true);
              }}
              className="py-2 px-4 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md transition cursor-pointer active:scale-95 w-full sm:w-auto"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة موظف جديد</span>
            </button>
          )}
        </div>
      </div>

      {/* 1. Tab: Daily Attendance & Shifts Tracking */}
      {activeTab === 'attendance' && (
        <div className="space-y-4">
          {/* Quick Attendance Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 flex items-center justify-between">
              <div>
                <span className="text-[11px] text-slate-400 block font-semibold">إجمالي الكادر</span>
                <span className="text-xl font-black text-white font-mono">{staff.length}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-sky-500/10 text-sky-400">
                <Users className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 flex items-center justify-between">
              <div>
                <span className="text-[11px] text-emerald-400 block font-semibold">حاضرون اليوم</span>
                <span className="text-xl font-black text-emerald-400 font-mono">{presentCount}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400">
                <UserCheck className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 flex items-center justify-between">
              <div>
                <span className="text-[11px] text-amber-400 block font-semibold">تأخير وردية</span>
                <span className="text-xl font-black text-amber-400 font-mono">{lateCount}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400">
                <Clock className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 flex items-center justify-between">
              <div>
                <span className="text-[11px] text-rose-400 block font-semibold">غياب / إجازة</span>
                <span className="text-xl font-black text-rose-400 font-mono">{absentCount}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-400">
                <UserX className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Attendance Table */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-3">الموظف</th>
                    <th className="py-3 px-3">الفرع</th>
                    <th className="py-3 px-3">فترة الدوام الرسمية</th>
                    <th className="py-3 px-3">ساعات العمل</th>
                    <th className="py-3 px-3">وقت الحضور الفعلي</th>
                    <th className="py-3 px-3">الحالة اليومية</th>
                    <th className="py-3 px-3 text-center">تسجيل سريع</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {todayAttendance.map(({ staff: s, record }) => (
                    <tr key={s.id} className="hover:bg-slate-800/30 transition">
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-bold text-white">{s.name}</div>
                        <div className="text-[10px] text-sky-400">{s.roleLabel}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-300 whitespace-nowrap">{s.branchName}</td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-full bg-slate-800 text-[11px] text-slate-300 font-semibold">
                          {s.shift}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-400 whitespace-nowrap">{s.workingHours}</td>
                      <td className="py-3 px-3 font-mono text-slate-300 whitespace-nowrap">
                        {record.checkInTime || '—'}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <Badge
                          variant={
                            record.status === 'حاضر'
                              ? 'emerald'
                              : record.status === 'متأخر'
                              ? 'amber'
                              : record.status === 'إجازة رسمية'
                              ? 'sky'
                              : 'rose'
                          }
                        >
                          {record.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-center">
                        <div className="inline-flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                          <button
                            onClick={() => handleQuickStatusChange(s, 'حاضر')}
                            className={`p-1.5 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                              record.status === 'حاضر'
                                ? 'bg-emerald-600 text-white'
                                : 'text-slate-400 hover:text-white'
                            }`}
                            title="تسجيل حاضر"
                          >
                            حاضر
                          </button>
                          <button
                            onClick={() => handleQuickStatusChange(s, 'متأخر')}
                            className={`p-1.5 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                              record.status === 'متأخر'
                                ? 'bg-amber-600 text-white'
                                : 'text-slate-400 hover:text-white'
                            }`}
                            title="تسجيل متأخر"
                          >
                            متأخر
                          </button>
                          <button
                            onClick={() => handleQuickStatusChange(s, 'غائب')}
                            className={`p-1.5 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                              record.status === 'غائب'
                                ? 'bg-rose-600 text-white'
                                : 'text-slate-400 hover:text-white'
                            }`}
                            title="تسجيل غائب"
                          >
                            غائب
                          </button>
                        </div>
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
          {/* KPI Cards for Advances */}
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
                    <th className="py-3 px-3 text-center">أتمتة الخصم</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {advances.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-500">
                        لا توجد سلف أو مسحوبات شخصية مسجلة
                      </td>
                    </tr>
                  ) : (
                    advances.map((adv) => {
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

      {/* 3. Tab: Staff Directory & Shifts */}
      {activeTab === 'staff_list' && (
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
                    <Badge variant={roleTitles[s.role]?.badge as any || 'sky'}>
                      {s.role === 'admin'
                        ? 'إدارة عليا'
                        : s.role === 'branch_manager'
                        ? 'مدير فرع'
                        : s.role === 'sales'
                        ? 'مبيعات'
                        : 'فني ورشة'}
                    </Badge>
                  </div>

                  <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60 text-xs text-slate-400 space-y-1.5">
                    <div className="flex justify-between">
                      <span>الفرع:</span>
                      <span className="text-slate-200 font-semibold">{s.branchName}</span>
                    </div>
                    <div className="flex justify-between font-mono">
                      <span>فترة الدوام:</span>
                      <span className="text-slate-300 font-semibold">{s.shift} ({s.workingHours})</span>
                    </div>
                    <div className="flex justify-between font-mono">
                      <span>الراتب الأساسي:</span>
                      <span className="text-emerald-400 font-bold">{s.salaryYER.toLocaleString()} ر.ي</span>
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
                      <span className={`font-bold ${hasExceeded ? 'text-rose-400 animate-pulse' : 'text-amber-400'}`}>
                        {s.currentAdvanceBalanceYER.toLocaleString()} ر.ي
                        {hasExceeded && ' (تجاوز السقف!)'}
                      </span>
                    </div>
                    <div className="flex justify-between font-mono border-t border-slate-800/60 pt-1">
                      <span>سياسة العمولة:</span>
                      <span className="text-amber-400 font-semibold text-[11px]">
                        {s.commissionType === 'percentage'
                          ? `${s.commissionValue || 0}% على المبيعات`
                          : s.commissionType === 'fixed'
                          ? `${(s.commissionValue || 0).toLocaleString()} ر.ي / عملية`
                          : 'بدون عمولة محددة (مرنة/حرة)'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs gap-1 flex-wrap">
                  <a
                    href={`tel:${s.phone}`}
                    className="py-1 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 font-semibold transition"
                  >
                    اتصال: {s.phone}
                  </a>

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
                          setSRole(s.role);
                          setSBranchId(s.branchId);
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
                          setSCommissionType(s.commissionType || 'none');
                          setSCommissionValue(s.commissionValue || 0);
                          setShowAddStaffModal(true);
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

      {/* Modal: Add/Edit Staff */}
      <Modal
        isOpen={showAddStaffModal || !!editingStaff}
        onClose={() => {
          setShowAddStaffModal(false);
          setEditingStaff(null);
        }}
        title={editingStaff ? 'تعديل بيانات الموظف' : 'إضافة موظف جديد لطاقم العمل'}
        maxWidth="md"
      >
        <form onSubmit={handleSaveStaff} className="space-y-3 text-right text-xs">
          <div>
            <label className="block text-slate-300 mb-1">اسم الموظف الكامل:</label>
            <input
              type="text"
              required
              value={sName}
              onChange={(e) => setSName(e.target.value)}
              placeholder="مثال: د. ماجد السقاف"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 mb-1">المسمى والصلاحية:</label>
              <select
                value={sRole}
                onChange={(e) => setSRole(e.target.value as UserRole)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
              >
                <option value="admin">مدير عام ومحاسب مالي</option>
                <option value="branch_manager">مدير فرع</option>
                <option value="sales">موظف مبيعات وكاشير</option>
                <option value="technician">فني ورشة وفاحص</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 mb-1">الفرع المخصص:</label>
              <select
                value={sBranchId}
                onChange={(e) => setSBranchId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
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
              <label className="block text-slate-300 mb-1">ساعات العمل المعتمدة:</label>
              <input
                type="text"
                value={sHours}
                onChange={(e) => setSHours(e.target.value)}
                placeholder="مثال: 9:00 ص - 9:00 م"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
              />
            </div>
          </div>

          {/* Manager & Supervisor Name */}
          <div>
            <label className="block text-slate-300 mb-1">اسم المدير المشرف المعتمد:</label>
            <input
              type="text"
              value={sManagerName}
              onChange={(e) => setSManagerName(e.target.value)}
              placeholder="مثال: محسن السقاف (المدير العام والمحاسب المالي)"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
            />
          </div>

          {/* Salary & Payroll Breakdown */}
          <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 space-y-2">
            <h4 className="text-xs font-bold text-slate-200 flex items-center justify-between">
              <span>تحديد تفاصيل الراتب والبدلات (HR & Payroll)</span>
              <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                الصافي: {(((sBaseSalary || 0) + (sAllowances || 0) - (sDeductions || 0)) || 0).toLocaleString()} ر.ي
              </span>
            </h4>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-slate-400 text-[11px] mb-1">الأساسي (ر.ي):</label>
                <input
                  type="number"
                  value={sBaseSalary}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setSBaseSalary(val);
                    setSSalary((val || 0) + (sAllowances || 0) - (sDeductions || 0));
                  }}
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-xl p-2 text-white font-mono text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-400 text-[11px] mb-1">البدلات (ر.ي):</label>
                <input
                  type="number"
                  value={sAllowances}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setSAllowances(val);
                    setSSalary((sBaseSalary || 0) + (val || 0) - (sDeductions || 0));
                  }}
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-xl p-2 text-white font-mono text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-400 text-[11px] mb-1">الخصومات (ر.ي):</label>
                <input
                  type="number"
                  value={sDeductions}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setSDeductions(val);
                    setSSalary((sBaseSalary || 0) + (sAllowances || 0) - (val || 0));
                  }}
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-xl p-2 text-white font-mono text-xs"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 mb-1">إجمالي الراتب المعتمد (ر.ي):</label>
              <input
                type="number"
                value={sSalary}
                onChange={(e) => setSSalary(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-emerald-400 font-bold font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">السقف المحدد للسلف والمسحوبات (ر.ي):</label>
              <input
                type="number"
                value={sMaxLimit}
                onChange={(e) => setSMaxLimit(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 mb-1">رقم الهاتف:</label>
              <input
                type="text"
                value={sPhone}
                onChange={(e) => setSPhone(e.target.value)}
                placeholder="770000000"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">البريد الإلكتروني (اختياري):</label>
              <input
                type="email"
                value={sEmail}
                onChange={(e) => setSEmail(e.target.value)}
                placeholder="staff@sada.ye"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono"
              />
            </div>
          </div>

          {/* Flexible Commission Policy */}
          <div className="bg-slate-950/70 border border-amber-500/20 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-amber-300 font-bold text-xs">
                سياسة عمولة المبيعات للموظف (مرنة ومفتوحة):
              </label>
              <span className="text-[10px] text-slate-400">قابلة للتغيير أو التعديل بكل عملية</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSCommissionType('none');
                  setSCommissionValue(0);
                }}
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold cursor-pointer transition ${
                  sCommissionType === 'none'
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                بدون عمولة مسبقة
              </button>
              <button
                type="button"
                onClick={() => setSCommissionType('percentage')}
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold cursor-pointer transition ${
                  sCommissionType === 'percentage'
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                نسبة مئوية (%)
              </button>
              <button
                type="button"
                onClick={() => setSCommissionType('fixed')}
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold cursor-pointer transition ${
                  sCommissionType === 'fixed'
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                مبلغ ثابت (ر.ي)
              </button>
            </div>

            {sCommissionType !== 'none' && (
              <div className="pt-1.5 flex items-center gap-2">
                <label className="text-slate-300 text-xs whitespace-nowrap">
                  {sCommissionType === 'percentage' ? 'نسبة العمولة الافتراضية (%):' : 'مبلغ العمولة الثابت (ر.ي):'}
                </label>
                <input
                  type="number"
                  min="0"
                  step={sCommissionType === 'percentage' ? '0.1' : '100'}
                  value={sCommissionValue}
                  onChange={(e) => setSCommissionValue(Math.max(0, Number(e.target.value)))}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-mono text-xs"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => {
                setShowAddStaffModal(false);
                setEditingStaff(null);
              }}
              className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="py-2 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer"
            >
              {editingStaff ? 'حفظ التعديلات' : 'تسجيل الموظف'}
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
      >
        <form onSubmit={handleCreateAdvance} className="space-y-3.5 text-right text-xs">
          <div>
            <label className="block text-slate-300 mb-1 font-semibold">الموظف / الشريك:</label>
            <select
              value={advStaffId}
              onChange={(e) => setAdvStaffId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
            >
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.roleLabel}) - الفرع: {s.branchName}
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
              <label className="block text-slate-300 mb-1 font-semibold">الصندوق النقدي المنصرف منه:</label>
              <select
                value={advTillId}
                onChange={(e) => setAdvTillId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
              >
                {cashTills.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} (الرصيد: {t.currentBalanceYER.toLocaleString()} ر.ي)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 mb-1 font-semibold">المبلغ المنصرف (ر.ي):</label>
              <input
                type="number"
                required
                min={1}
                value={advAmount || ''}
                onChange={(e) => setAdvAmount(Number(e.target.value))}
                placeholder="مثال: 25000"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-slate-300 mb-1">قيمة القسط الشهري المستقطع (ر.ي):</label>
              <input
                type="number"
                min={0}
                value={advMonthlyDeduction || ''}
                onChange={(e) => setAdvMonthlyDeduction(Number(e.target.value))}
                placeholder="مثال: 12500"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono"
              />
            </div>
          </div>

          {/* Smart Limit Evaluation Banner */}
          {selectedAdvanceStaff && (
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
