import React, { useState } from 'react';
import {
  SystemUserRole,
  BranchInfo,
  ROLE_PERMISSIONS_CONFIG,
  EmployeeInfo,
  EmployeeAttendanceRecord,
  EmployeePersonalDrawing
} from '../types';
import {
  Users,
  UserPlus,
  Edit2,
  Trash2,
  Clock,
  Calendar,
  CheckCircle2,
  AlertCircle,
  DollarSign,
  Receipt,
  Search,
  Filter,
  Phone,
  Building2,
  ShieldCheck,
  UserCheck,
  UserX,
  FileSpreadsheet,
  Plus,
  Check,
  X,
  Send
} from 'lucide-react';

interface EmployeeManagementHubProps {
  currentUserType: SystemUserRole;
  branches: BranchInfo[];
  employees: EmployeeInfo[];
  onAddEmployee: (emp: EmployeeInfo) => void;
  onUpdateEmployee: (emp: EmployeeInfo) => void;
  onDeleteEmployee: (empId: string) => void;
}

export const EmployeeManagementHub: React.FC<EmployeeManagementHubProps> = ({
  currentUserType,
  branches,
  employees,
  onAddEmployee,
  onUpdateEmployee,
  onDeleteEmployee
}) => {
  const [activeTab, setActiveTab] = useState<'employees_list' | 'attendance_sheet' | 'drawings_advances'>('employees_list');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBranchFilter, setSelectedBranchFilter] = useState('الكل');

  const permissions = ROLE_PERMISSIONS_CONFIG[currentUserType];
  const isAlmubarazi = currentUserType === 'almubarazi_admin';
  const isSupervisor = currentUserType === 'branch_supervisor';

  // Attendance Records State
  const [attendanceRecords, setAttendanceRecords] = useState<EmployeeAttendanceRecord[]>([
    {
      id: 'att-01',
      employeeId: 'emp-01',
      employeeName: 'أحمد الصنعاني',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      date: new Date().toLocaleDateString('ar-YE'),
      checkInTime: '08:45 ص',
      checkOutTime: '02:15 ظ',
      shift: 'صباحي',
      status: 'حاضر',
      delayMinutes: 0,
      notes: 'دوام صباحي منتظم بدون تأخير'
    },
    {
      id: 'att-02',
      employeeId: 'emp-02',
      employeeName: 'سامي الحكيمي',
      branch: 'فرع حدة',
      date: new Date().toLocaleDateString('ar-YE'),
      checkInTime: '09:20 ص',
      shift: 'دوام كامل',
      status: 'متأخر',
      delayMinutes: 20,
      notes: 'تأخر 20 دقيقة بسبب زحمة السير'
    },
    {
      id: 'att-03',
      employeeId: 'emp-03',
      employeeName: 'محمد العنسي (فاحص بصريات)',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      date: new Date().toLocaleDateString('ar-YE'),
      checkInTime: '04:00 م',
      shift: 'مسائي',
      status: 'حاضر',
      delayMinutes: 0,
      notes: 'استلام وردية فحص النظر'
    },
    {
      id: 'att-04',
      employeeId: 'emp-04',
      employeeName: 'طارق الأكوع',
      branch: 'فرع شميلة',
      date: new Date().toLocaleDateString('ar-YE'),
      checkInTime: '---',
      shift: 'صباحي',
      status: 'إجازة رسمية',
      notes: 'إجازة اعتيادية معتمدة من الإدارة'
    }
  ]);

  // Personal Drawings and Advances State
  const [drawingsList, setDrawingsList] = useState<EmployeePersonalDrawing[]>([
    {
      id: 'drw-01',
      voucherNo: 'ADV-2026-081',
      employeeId: 'emp-01',
      employeeName: 'أحمد الصنعاني',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      amountYER: 35000,
      date: '2026/09/25',
      drawingType: 'سلفة على الراتب',
      approvedBy: 'د. وليد المبرزي',
      reason: 'سلفة لظرف عائلي طارئ تخصم من راتب شهر أكتوبر',
      isDeductedFromSalary: true,
      status: 'معتمد ومقيد'
    },
    {
      id: 'drw-02',
      voucherNo: 'ADV-2026-082',
      employeeId: 'emp-02',
      employeeName: 'سامي الحكيمي',
      branch: 'فرع حدة',
      amountYER: 20000,
      date: '2026/09/28',
      drawingType: 'مسحوبات شخصية',
      approvedBy: 'د. وليد المبرزي',
      reason: 'مسحوبات نقدية من الصندوق بإيصال',
      isDeductedFromSalary: true,
      status: 'معتمد ومقيد'
    },
    {
      id: 'drw-03',
      voucherNo: 'ADV-2026-083',
      employeeId: 'emp-03',
      employeeName: 'محمد العنسي (فاحص بصريات)',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      amountYER: 15000,
      date: '2026/09/29',
      drawingType: 'مكافأة',
      approvedBy: 'د. وليد المبرزي',
      reason: 'مكافأة تميز في دقة فحص النظر وتحقيق مبيعات عدسات Blue-Cut',
      isDeductedFromSalary: false,
      status: 'معتمد ومقيد'
    }
  ]);

  // Add Employee Modal & Permissions State
  const [showAddEmpModal, setShowAddEmpModal] = useState(false);
  const [newEmpName, setNewEmpName] = useState('');
  const [newEmpPhone, setNewEmpPhone] = useState('');
  const [newEmpBranch, setNewEmpBranch] = useState(branches[0]?.name || 'الفرع الرئيسي (شارع الزبيري)');
  const [newEmpRole, setNewEmpRole] = useState<SystemUserRole>('sales_cashier');
  const [newEmpSalary, setNewEmpSalary] = useState<number>(120000);
  const [newEmpHireDate, setNewEmpHireDate] = useState(new Date().toLocaleDateString('ar-YE'));
  const [newEmpNotes, setNewEmpNotes] = useState('');
  // Granular Permissions for New Emp
  const [newPermSales, setNewPermSales] = useState(true);
  const [newPermPurchases, setNewPermPurchases] = useState(false);
  const [newPermExpenses, setNewPermExpenses] = useState(false);
  const [newPermMarketing, setNewPermMarketing] = useState(false);
  const [newPermProfits, setNewPermProfits] = useState(false);
  const [newPermPastRecords, setNewPermPastRecords] = useState(false);

  // Edit Employee Modal & Permissions State
  const [editingEmp, setEditingEmp] = useState<EmployeeInfo | null>(null);
  const [editEmpName, setEditEmpName] = useState('');
  const [editEmpPhone, setEditEmpPhone] = useState('');
  const [editEmpBranch, setEditEmpBranch] = useState('');
  const [editEmpRole, setEditEmpRole] = useState<SystemUserRole>('sales_cashier');
  const [editEmpSalary, setEditEmpSalary] = useState<number>(120000);
  const [editEmpStatus, setEditEmpStatus] = useState<'نشط' | 'في إجازة'>('نشط');
  const [editPermSales, setEditPermSales] = useState(true);
  const [editPermPurchases, setEditPermPurchases] = useState(false);
  const [editPermExpenses, setEditPermExpenses] = useState(false);
  const [editPermMarketing, setEditPermMarketing] = useState(false);
  const [editPermProfits, setEditPermProfits] = useState(false);
  const [editPermPastRecords, setEditPermPastRecords] = useState(false);
  const [editDataLockStatus, setEditDataLockStatus] = useState<'مفتوح للوردية' | 'مرحل ومقفل بنهاية الدوام'>('مرحل ومقفل بنهاية الدوام');

  // Master Authorization Unlock Modal for Almubarazi
  const [showMasterUnlockModal, setShowMasterUnlockModal] = useState(false);
  const [selectedUnlockEmp, setSelectedUnlockEmp] = useState<EmployeeInfo | null>(null);
  const [unlockPin, setUnlockPin] = useState('');
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [unlockSuccess, setUnlockSuccess] = useState<string | null>(null);

  // Delete Employee State
  const [deletingEmp, setDeletingEmp] = useState<EmployeeInfo | null>(null);

  // Add Attendance Modal
  const [showAddAttModal, setShowAddAttModal] = useState(false);
  const [attEmpId, setAttEmpId] = useState(employees[0]?.id || '');
  const [attShift, setAttShift] = useState<'صباحي' | 'مسائي' | 'دوام كامل'>('صباحي');
  const [attStatus, setAttStatus] = useState<'حاضر' | 'متأخر' | 'غائب' | 'إجازة رسمية' | 'إجازة مرضية'>('حاضر');
  const [attCheckIn, setAttCheckIn] = useState('08:30 ص');
  const [attCheckOut, setAttCheckOut] = useState('02:00 ظ');
  const [attDelay, setAttDelay] = useState<number>(0);
  const [attNotes, setAttNotes] = useState('تسجيل دوام اعتيادي');

  // Add Drawing/Advance Modal
  const [showAddDrwModal, setShowAddDrwModal] = useState(false);
  const [drwEmpId, setDrwEmpId] = useState(employees[0]?.id || '');
  const [drwAmount, setDrwAmount] = useState<number>(20000);
  const [drwType, setDrwType] = useState<'سلفة على الراتب' | 'مسحوبات شخصية' | 'مكافأة' | 'خصم تأديبي'>('سلفة على الراتب');
  const [drwReason, setDrwReason] = useState('');
  const [drwDeduct, setDrwDeduct] = useState(true);

  // Handlers
  const handleAddEmployeeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmpName.trim()) return;

    const newEmp: EmployeeInfo = {
      id: `emp-${Date.now()}`,
      name: newEmpName.trim(),
      phone: newEmpPhone.trim() || '770000000',
      branch: newEmpBranch,
      role: newEmpRole,
      status: 'نشط',
      hireDate: newEmpHireDate,
      baseSalaryYER: Number(newEmpSalary) || 120000,
      notes: newEmpNotes,
      dataLockStatus: 'مرحل ومقفل بنهاية الدوام',
      customPermissions: {
        canAccessSales: newPermSales,
        canAccessPurchases: newPermPurchases,
        canAccessExpenses: newPermExpenses,
        canAccessMarketing: newPermMarketing,
        canAccessHRAndStaff: newEmpRole === 'almubarazi_admin',
        canAccessInsurance: true,
        canViewProfits: newPermProfits,
        canAccessGitHub: newEmpRole === 'almubarazi_admin',
        canAccessSettings: newEmpRole === 'almubarazi_admin',
        canAccessPastRecords: newPermPastRecords
      }
    };

    onAddEmployee(newEmp);
    setShowAddEmpModal(false);
    setNewEmpName('');
    setNewEmpPhone('');
    setNewEmpNotes('');
  };

  const handleOpenEdit = (emp: EmployeeInfo) => {
    setEditingEmp(emp);
    setEditEmpName(emp.name);
    setEditEmpPhone(emp.phone);
    setEditEmpBranch(emp.branch);
    setEditEmpRole(emp.role);
    setEditEmpSalary(emp.baseSalaryYER || 120000);
    setEditEmpStatus(emp.status);
    setEditPermSales(emp.customPermissions?.canAccessSales ?? true);
    setEditPermPurchases(emp.customPermissions?.canAccessPurchases ?? false);
    setEditPermExpenses(emp.customPermissions?.canAccessExpenses ?? false);
    setEditPermMarketing(emp.customPermissions?.canAccessMarketing ?? false);
    setEditPermProfits(emp.customPermissions?.canViewProfits ?? false);
    setEditPermPastRecords(emp.customPermissions?.canAccessPastRecords ?? false);
    setEditDataLockStatus(emp.dataLockStatus || 'مرحل ومقفل بنهاية الدوام');
  };

  const handleSaveEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmp || !editEmpName.trim()) return;

    const updated: EmployeeInfo = {
      ...editingEmp,
      name: editEmpName.trim(),
      phone: editEmpPhone.trim(),
      branch: editEmpBranch,
      role: editEmpRole,
      baseSalaryYER: Number(editEmpSalary),
      status: editEmpStatus,
      dataLockStatus: editDataLockStatus,
      customPermissions: {
        canAccessSales: editPermSales,
        canAccessPurchases: editPermPurchases,
        canAccessExpenses: editPermExpenses,
        canAccessMarketing: editPermMarketing,
        canAccessHRAndStaff: editEmpRole === 'almubarazi_admin',
        canAccessInsurance: true,
        canViewProfits: editPermProfits,
        canAccessGitHub: editEmpRole === 'almubarazi_admin',
        canAccessSettings: editEmpRole === 'almubarazi_admin',
        canAccessPastRecords: editPermPastRecords
      }
    };

    onUpdateEmployee(updated);
    setEditingEmp(null);
  };

  const handleVerifyMasterUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (unlockPin === '9025' || unlockPin === '770375650' || isAlmubarazi) {
      if (selectedUnlockEmp) {
        const updated: EmployeeInfo = {
          ...selectedUnlockEmp,
          dataLockStatus: 'مفتوح للوردية',
          customPermissions: {
            ...(selectedUnlockEmp.customPermissions || {
              canAccessSales: true,
              canAccessPurchases: false,
              canAccessExpenses: false,
              canAccessMarketing: false,
              canAccessHRAndStaff: false,
              canAccessInsurance: true,
              canViewProfits: false,
              canAccessGitHub: false,
              canAccessSettings: false,
              canAccessPastRecords: true
            }),
            canAccessPastRecords: true
          }
        };
        onUpdateEmployee(updated);
        setUnlockSuccess(`✅ تم منح الإذن المؤقت للموظف (${selectedUnlockEmp.name}) لفتح السجلات السابقة لمدة الوردية الحالية بنجاح.`);
        setTimeout(() => {
          setUnlockSuccess(null);
          setShowMasterUnlockModal(false);
          setUnlockPin('');
        }, 2000);
      }
    } else {
      setUnlockError('❌ رمز تفويض المبرزي غير صحيح. يرجى مراجعة الإدارة لمنح الإذن.');
    }
  };

  const handleConfirmDelete = () => {
    if (!deletingEmp) return;
    onDeleteEmployee(deletingEmp.id);
    setDeletingEmp(null);
  };

  const handleAddAttendanceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find(e => e.id === attEmpId) || employees[0];
    if (!emp) return;

    const newRec: EmployeeAttendanceRecord = {
      id: `att-${Date.now()}`,
      employeeId: emp.id,
      employeeName: emp.name,
      branch: emp.branch,
      date: new Date().toLocaleDateString('ar-YE'),
      checkInTime: attCheckIn,
      checkOutTime: attCheckOut,
      shift: attShift,
      status: attStatus,
      delayMinutes: attStatus === 'متأخر' ? Number(attDelay) : 0,
      notes: attNotes
    };

    setAttendanceRecords(prev => [newRec, ...prev]);
    setShowAddAttModal(false);
  };

  const handleAddDrawingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find(e => e.id === drwEmpId) || employees[0];
    if (!emp) return;

    const newDrw: EmployeePersonalDrawing = {
      id: `drw-${Date.now()}`,
      voucherNo: `ADV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      employeeId: emp.id,
      employeeName: emp.name,
      branch: emp.branch,
      amountYER: Number(drwAmount),
      date: new Date().toLocaleDateString('ar-YE'),
      drawingType: drwType,
      approvedBy: isAlmubarazi ? 'د. وليد المبرزي (المدير والمحاسب)' : 'مشرف الفرع',
      reason: drwReason || `${drwType} للموظف ${emp.name}`,
      isDeductedFromSalary: drwDeduct,
      status: 'معتمد ومقيد'
    };

    setDrawingsList(prev => [newDrw, ...prev]);
    setShowAddDrwModal(false);
    setDrwReason('');
  };

  // Filtered lists
  const filteredEmployees = employees.filter(emp => {
    const matchesSearch = emp.name.toLowerCase().includes(searchTerm.toLowerCase()) || emp.phone.includes(searchTerm);
    const matchesBranch = selectedBranchFilter === 'الكل' || emp.branch === selectedBranchFilter;
    return matchesSearch && matchesBranch;
  });

  const filteredAttendance = attendanceRecords.filter(rec => {
    const matchesSearch = rec.employeeName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesBranch = selectedBranchFilter === 'الكل' || rec.branch === selectedBranchFilter;
    return matchesSearch && matchesBranch;
  });

  const filteredDrawings = drawingsList.filter(drw => {
    const matchesSearch = drw.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) || drw.voucherNo.includes(searchTerm);
    const matchesBranch = selectedBranchFilter === 'الكل' || drw.branch === selectedBranchFilter;
    return matchesSearch && matchesBranch;
  });

  // Calculate Totals
  const totalEmployeesCount = employees.length;
  const activeTodayCount = attendanceRecords.filter(a => a.status === 'حاضر' || a.status === 'متأخر').length;
  const totalDrawingsAmount = drawingsList.reduce((acc, d) => d.isDeductedFromSalary ? acc + d.amountYER : acc, 0);

  return (
    <div className="space-y-6">
      
      {/* Sub Header & KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block mb-1">إجمالي كادر الموظفين</span>
            <span className="text-2xl font-bold font-mono text-white">{totalEmployeesCount} موظفين</span>
            <span className="text-[11px] text-teal-400 block mt-0.5">موزعين على فروع صنعاء</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block mb-1">حضور اليوم بالدوام</span>
            <span className="text-2xl font-bold font-mono text-emerald-400">{activeTodayCount} حاضرين</span>
            <span className="text-[11px] text-slate-400 block mt-0.5">سجل الحافظة اليومي</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block mb-1">إجمالي السلف والمسحوبات</span>
            <span className="text-2xl font-bold font-mono text-amber-400">{totalDrawingsAmount.toLocaleString()} ريال</span>
            <span className="text-[11px] text-rose-300 block mt-0.5">تخصم من رواتب الشهر</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs & Actions Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/80 p-3 rounded-2xl border border-slate-800">
        
        {/* Sub Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
          <button
            onClick={() => setActiveTab('employees_list')}
            className={`px-3.5 py-2 rounded-xl font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'employees_list'
                ? 'bg-teal-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white bg-slate-950/60'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>كادر الموظفين والربط بالفروع</span>
          </button>

          <button
            onClick={() => setActiveTab('attendance_sheet')}
            className={`px-3.5 py-2 rounded-xl font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'attendance_sheet'
                ? 'bg-teal-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white bg-slate-950/60'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>حافظة الدوام وسجل الحضور والغياب</span>
          </button>

          <button
            onClick={() => setActiveTab('drawings_advances')}
            className={`px-3.5 py-2 rounded-xl font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'drawings_advances'
                ? 'bg-teal-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white bg-slate-950/60'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>المسحوبات الشخصية والسلفيات</span>
          </button>
        </div>

        {/* Action Button */}
        <div className="flex items-center gap-2 shrink-0">
          {activeTab === 'employees_list' && isAlmubarazi && (
            <button
              onClick={() => setShowAddEmpModal(true)}
              className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold transition-colors shadow-sm flex items-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" />
              <span>إضافة موظف جديد</span>
            </button>
          )}

          {activeTab === 'attendance_sheet' && (
            <button
              onClick={() => setShowAddAttModal(true)}
              className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold transition-colors shadow-sm flex items-center gap-1.5"
            >
              <Clock className="w-4 h-4" />
              <span>تسجيل حضور وانصراف</span>
            </button>
          )}

          {activeTab === 'drawings_advances' && (isAlmubarazi || isSupervisor) && (
            <button
              onClick={() => setShowAddDrwModal(true)}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors shadow-sm flex items-center gap-1.5"
            >
              <DollarSign className="w-4 h-4" />
              <span>قيد سلفة / مسحوبات شخصية</span>
            </button>
          )}
        </div>
      </div>

      {/* Search & Branch Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="بحث بالاسم، رقم الهاتف، أو رقم السند..."
            className="w-full bg-slate-900/90 border border-slate-800 rounded-xl pr-10 pl-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={selectedBranchFilter}
            onChange={(e) => setSelectedBranchFilter(e.target.value)}
            className="bg-slate-900/90 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
          >
            <option value="الكل">كافة الفروع في صنعاء</option>
            {branches.map(b => (
              <option key={b.id} value={b.name}>{b.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* TAB 1: Employees List */}
      {activeTab === 'employees_list' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredEmployees.map((emp) => (
            <div
              key={emp.id}
              className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between space-y-3 hover:border-slate-700 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <span className="font-bold text-sm text-white block">{emp.name}</span>
                    <span className="text-[11px] text-teal-400 font-semibold block mt-0.5">
                      📍 {emp.branch}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                      emp.role === 'almubarazi_admin'
                        ? 'bg-amber-950 text-amber-300 border border-amber-800'
                        : emp.role === 'branch_supervisor'
                        ? 'bg-indigo-950 text-indigo-300 border border-indigo-800'
                        : 'bg-teal-950 text-teal-300 border border-teal-800'
                    }`}>
                      {emp.role === 'almubarazi_admin' ? 'مدير عام' : emp.role === 'branch_supervisor' ? 'مشرف فرع' : 'بائع وكاشير'}
                    </span>
                    {isAlmubarazi && (
                      <div className="flex items-center gap-1 mr-1">
                        <button
                          onClick={() => handleOpenEdit(emp)}
                          className="p-1 rounded bg-slate-950 hover:bg-slate-800 text-teal-400 border border-slate-700"
                          title="تعديل الموظف وتحديد الصلاحيات"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => setDeletingEmp(emp)}
                          className="p-1 rounded bg-slate-950 hover:bg-rose-950 text-rose-400 border border-slate-700"
                          title="حذف الموظف"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Granular Permissions & Sealing Badges */}
                <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1.5 text-[10px]">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">الصلاحيات المفعلة:</span>
                    <div className="flex flex-wrap items-center gap-1">
                      <span className={`px-1.5 py-0.5 rounded ${emp.customPermissions?.canAccessSales ?? true ? 'bg-teal-950 text-teal-300 border border-teal-800' : 'bg-slate-900 text-slate-500'}`}>مبيعات</span>
                      <span className={`px-1.5 py-0.5 rounded ${emp.customPermissions?.canAccessPurchases ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-slate-900 text-slate-500'}`}>مشتريات</span>
                      <span className={`px-1.5 py-0.5 rounded ${emp.customPermissions?.canAccessExpenses ? 'bg-amber-950 text-amber-300 border border-amber-800' : 'bg-slate-900 text-slate-500'}`}>مصروفات</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-800/60 font-sans">
                    <span className="text-slate-400">حالة أرشيف الوردية:</span>
                    <span className={`font-bold flex items-center gap-1 ${emp.dataLockStatus === 'مفتوح للوردية' ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {emp.dataLockStatus === 'مفتوح للوردية' ? '🔓 مفتوح للوردية' : '🔒 مرحل ومقفل'}
                    </span>
                  </div>

                  {emp.dataLockStatus !== 'مفتوح للوردية' && (
                    <button
                      onClick={() => {
                        setSelectedUnlockEmp(emp);
                        setShowMasterUnlockModal(true);
                      }}
                      className="w-full mt-1 py-1 rounded bg-slate-900 hover:bg-slate-800 text-teal-300 text-[10px] font-bold border border-slate-700 transition-colors"
                    >
                      طلب إذن فتح السجلات السابقة 🔑
                    </button>
                  )}
                </div>

                <div className="text-xs space-y-1 font-mono text-slate-400 border-t border-slate-800/60 pt-2">
                  <div className="flex justify-between">
                    <span>الهاتف:</span>
                    <a href={`tel:${emp.phone}`} className="text-emerald-400 font-bold hover:underline">
                      {emp.phone}
                    </a>
                  </div>
                  <div className="flex justify-between">
                    <span>الراتب الأساسي:</span>
                    <span className="text-white font-bold">{(emp.baseSalaryYER || 120000).toLocaleString()} ريال</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>تاريخ التعيين:</span>
                    <span>{emp.hireDate}</span>
                  </div>
                </div>
              </div>

              <a
                href={`https://wa.me/967${emp.phone}`}
                target="_blank"
                rel="noreferrer"
                className="w-full py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-teal-300 text-xs font-semibold text-center block transition-colors border border-slate-800"
              >
                مراسلة واتساب
              </a>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: Attendance Sheet */}
      {activeTab === 'attendance_sheet' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="p-3">اسم الموظف</th>
                  <th className="p-3">الفرع</th>
                  <th className="p-3">التاريخ والوردية</th>
                  <th className="p-3">وقت الحضور</th>
                  <th className="p-3">وقت الانصراف</th>
                  <th className="p-3">حالة الدوام</th>
                  <th className="p-3">ملاحظات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-mono">
                {filteredAttendance.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-800/30">
                    <td className="p-3 font-bold text-white font-sans">{rec.employeeName}</td>
                    <td className="p-3 text-teal-300 font-sans">{rec.branch}</td>
                    <td className="p-3 text-slate-300">{rec.date} ({rec.shift})</td>
                    <td className="p-3 text-emerald-400 font-bold">{rec.checkInTime}</td>
                    <td className="p-3 text-slate-400">{rec.checkOutTime || '---'}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold font-sans ${
                        rec.status === 'حاضر'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : rec.status === 'متأخر'
                          ? 'bg-amber-950 text-amber-300 border border-amber-800'
                          : rec.status === 'غائب'
                          ? 'bg-rose-950 text-rose-300 border border-rose-800'
                          : 'bg-indigo-950 text-indigo-300 border border-indigo-800'
                      }`}>
                        {rec.status} {rec.delayMinutes ? `(+${rec.delayMinutes} د)` : ''}
                      </span>
                    </td>
                    <td className="p-3 text-slate-400 font-sans">{rec.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Drawings and Advances */}
      {activeTab === 'drawings_advances' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="p-3">رقم السند</th>
                  <th className="p-3">الموظف</th>
                  <th className="p-3">الفرع</th>
                  <th className="p-3">نوع الحركة</th>
                  <th className="p-3">المبلغ (ريال يمني)</th>
                  <th className="p-3">التاريخ والاعتماد</th>
                  <th className="p-3">السبب والبيان</th>
                  <th className="p-3">الخصم من الراتب</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-mono">
                {filteredDrawings.map((drw) => (
                  <tr key={drw.id} className="hover:bg-slate-800/30">
                    <td className="p-3 text-teal-400 font-bold">{drw.voucherNo}</td>
                    <td className="p-3 font-bold text-white font-sans">{drw.employeeName}</td>
                    <td className="p-3 text-slate-300 font-sans">{drw.branch}</td>
                    <td className="p-3 font-sans">
                      <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                        drw.drawingType === 'سلفة على الراتب'
                          ? 'bg-amber-950 text-amber-300 border border-amber-800'
                          : drw.drawingType === 'مكافأة'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : 'bg-rose-950 text-rose-300 border border-rose-800'
                      }`}>
                        {drw.drawingType}
                      </span>
                    </td>
                    <td className="p-3 text-emerald-400 font-bold text-sm">
                      {drw.amountYER.toLocaleString()} ريال
                    </td>
                    <td className="p-3 text-slate-400 font-sans">
                      <div>{drw.date}</div>
                      <div className="text-[10px] text-teal-300">{drw.approvedBy}</div>
                    </td>
                    <td className="p-3 text-slate-300 font-sans">{drw.reason}</td>
                    <td className="p-3 font-sans">
                      {drw.isDeductedFromSalary ? (
                        <span className="text-rose-400 font-semibold flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> يخصم من الراتب
                        </span>
                      ) : (
                        <span className="text-emerald-400 font-semibold flex items-center gap-1">
                          <Plus className="w-3.5 h-3.5" /> مكافأة إضافية
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Employee Modal */}
      {showAddEmpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-teal-400" />
                <span>إضافة موظف جديد وربطه بالفرع</span>
              </h3>
              <button onClick={() => setShowAddEmpModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleAddEmployeeSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">اسم الموظف الكامل <span className="text-rose-400">*</span>:</label>
                <input
                  type="text"
                  required
                  value={newEmpName}
                  onChange={(e) => setNewEmpName(e.target.value)}
                  placeholder="مثال: يحيى العنسي (فاحص بصريات)"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">رقم الهاتف / الواتساب <span className="text-rose-400">*</span>:</label>
                <input
                  type="tel"
                  required
                  value={newEmpPhone}
                  onChange={(e) => setNewEmpPhone(e.target.value)}
                  placeholder="770000000"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-emerald-400 font-mono focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-teal-300 font-semibold mb-1">
                  الفرع المربوط به الموظف (التعيين الإداري) <span className="text-rose-400">*</span>:
                </label>
                <select
                  value={newEmpBranch}
                  onChange={(e) => setNewEmpBranch(e.target.value)}
                  className="w-full bg-slate-950 border border-teal-500/50 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-400 font-bold"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.name}>
                      {b.name} {b.isMainBranch ? '⭐ (الفرع الرئيسي)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">مستوى الصلاحية:</label>
                  <select
                    value={newEmpRole}
                    onChange={(e) => setNewEmpRole(e.target.value as SystemUserRole)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500 font-semibold"
                  >
                    <option value="sales_cashier">بائع / كاشير</option>
                    <option value="branch_supervisor">مشرف فرع (عهدة)</option>
                    <option value="almubarazi_admin">المبرزي (مدير كامل)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">الراتب الأساسي (ريال):</label>
                  <input
                    type="number"
                    value={newEmpSalary}
                    onChange={(e) => setNewEmpSalary(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition-colors shadow-sm"
                >
                  حفظ وتعيين الموظف بالفرع
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddEmpModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Employee Modal */}
      {editingEmp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-teal-400" />
                <span>تعديل بيانات الموظف: {editingEmp.name}</span>
              </h3>
              <button onClick={() => setEditingEmp(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleSaveEditSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">اسم الموظف الكامل:</label>
                <input
                  type="text"
                  required
                  value={editEmpName}
                  onChange={(e) => setEditEmpName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">رقم الهاتف:</label>
                <input
                  type="tel"
                  required
                  value={editEmpPhone}
                  onChange={(e) => setEditEmpPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-emerald-400 font-mono focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-teal-300 font-semibold mb-1">الفرع المربوط به:</label>
                <select
                  value={editEmpBranch}
                  onChange={(e) => setEditEmpBranch(e.target.value)}
                  className="w-full bg-slate-950 border border-teal-500/50 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-400 font-bold"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.name}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">الصلاحية:</label>
                  <select
                    value={editEmpRole}
                    onChange={(e) => setEditEmpRole(e.target.value as SystemUserRole)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                  >
                    <option value="sales_cashier">بائع / كاشير</option>
                    <option value="branch_supervisor">مشرف فرع</option>
                    <option value="almubarazi_admin">المبرزي (مدير كامل)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">الراتب الأساسي:</label>
                  <input
                    type="number"
                    value={editEmpSalary}
                    onChange={(e) => setEditEmpSalary(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition-colors shadow-sm"
                >
                  حفظ التعديلات
                </button>
                <button
                  type="button"
                  onClick={() => setEditingEmp(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Employee Modal */}
      {deletingEmp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-slate-900 border border-rose-900/50 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2 text-rose-400">
                <Trash2 className="w-5 h-5" />
                <span>تأكيد حذف الموظف</span>
              </h3>
              <button onClick={() => setDeletingEmp(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="space-y-2 text-xs text-slate-300">
              <p>هل أنت متأكد من رغبتك في حذف الموظف التالي نهائياً من سجلات المركز؟</p>
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                <p className="font-bold text-white text-sm">👤 {deletingEmp.name}</p>
                <p className="text-teal-400">📍 الفرع: {deletingEmp.branch}</p>
                <p className="text-slate-400 font-mono">هاتف: {deletingEmp.phone}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={handleConfirmDelete}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-colors shadow-sm"
              >
                تأكيد الحذف نهائياً
              </button>
              <button
                onClick={() => setDeletingEmp(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Attendance Modal */}
      {showAddAttModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-teal-400" />
                <span>تسجيل دوام في الحافظة اليومية</span>
              </h3>
              <button onClick={() => setShowAddAttModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleAddAttendanceSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">اختر الموظف:</label>
                <select
                  value={attEmpId}
                  onChange={(e) => setAttEmpId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500 font-bold"
                >
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.name} - ({emp.branch})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">الوردية:</label>
                  <select
                    value={attShift}
                    onChange={(e) => setAttShift(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                  >
                    <option value="صباحي">صباحي</option>
                    <option value="مسائي">مسائي</option>
                    <option value="دوام كامل">دوام كامل</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">الحالة:</label>
                  <select
                    value={attStatus}
                    onChange={(e) => setAttStatus(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500 font-bold"
                  >
                    <option value="حاضر">حاضر</option>
                    <option value="متأخر">متأخر</option>
                    <option value="إجازة رسمية">إجازة رسمية</option>
                    <option value="إجازة مرضية">إجازة مرضية</option>
                    <option value="غائب">غائب</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">وقت الحضور:</label>
                  <input
                    type="text"
                    value={attCheckIn}
                    onChange={(e) => setAttCheckIn(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">وقت الانصراف:</label>
                  <input
                    type="text"
                    value={attCheckOut}
                    onChange={(e) => setAttCheckOut(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              {attStatus === 'متأخر' && (
                <div>
                  <label className="block text-amber-300 mb-1">دقائق التأخير:</label>
                  <input
                    type="number"
                    value={attDelay}
                    onChange={(e) => setAttDelay(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-amber-500/50 rounded-xl px-3 py-2 text-amber-300 font-mono focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-slate-400 mb-1">ملاحظات وبيان الدوام:</label>
                <input
                  type="text"
                  value={attNotes}
                  onChange={(e) => setAttNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition-colors shadow-sm"
                >
                  قيد في الحافظة
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddAttModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Drawing/Advance Modal */}
      {showAddDrwModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-amber-400" />
                <span>قيد سلفة / مسحوبات شخصية</span>
              </h3>
              <button onClick={() => setShowAddDrwModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleAddDrawingSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">الموظف المستفيد:</label>
                <select
                  value={drwEmpId}
                  onChange={(e) => setDrwEmpId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500 font-bold"
                >
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.name} (الراتب: {(emp.baseSalaryYER || 120000).toLocaleString()} ريال)</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">نوع القيد:</label>
                  <select
                    value={drwType}
                    onChange={(e) => setDrwType(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500 font-semibold"
                  >
                    <option value="سلفة على الراتب">سلفة على الراتب</option>
                    <option value="مسحوبات شخصية">مسحوبات شخصية</option>
                    <option value="مكافأة">مكافأة تشجيعية</option>
                    <option value="خصم تأديبي">خصم تأديبي</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">المبلغ (ريال يمني):</label>
                  <input
                    type="number"
                    required
                    value={drwAmount}
                    onChange={(e) => setDrwAmount(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-amber-400 font-bold font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">السبب والبيان المحاسبي:</label>
                <input
                  type="text"
                  required
                  value={drwReason}
                  onChange={(e) => setDrwReason(e.target.value)}
                  placeholder="مثال: سلفة لمصاريف علاجية / سداد التزام"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={drwDeduct}
                    onChange={(e) => setDrwDeduct(e.target.checked)}
                    className="rounded border-slate-700 text-teal-500 focus:ring-0"
                  />
                  <span>يخصم من مسير الرواتب الشهري للموظف</span>
                </label>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors shadow-sm"
                >
                  اعتماد وقيد السند
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddDrwModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
