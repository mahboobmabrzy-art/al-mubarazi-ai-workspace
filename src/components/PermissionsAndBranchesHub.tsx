import React, { useState } from 'react';
import {
  BranchInfo,
  ShiftCashClearance,
  SystemUserRole,
  ROLE_PERMISSIONS_CONFIG,
  EmployeeInfo,
  ShiftLockAuthorizationRequest,
  EmployeeCustomPermissions
} from '../types';
import { syncClearanceToGoogleSheets } from '../services/googleSheetsService';
import {
  ShieldCheck,
  Building2,
  Lock,
  Unlock,
  CheckCircle2,
  Plus,
  DollarSign,
  Receipt,
  FileText,
  AlertTriangle,
  UserCheck,
  EyeOff,
  User,
  ShieldAlert,
  Check,
  X,
  Eye,
  Sliders,
  Users,
  UserPlus,
  Phone,
  Edit2,
  Trash2,
  AlertCircle,
  Key,
  Shield,
  ShieldX,
  Send,
  MessageCircle,
  Clock,
  Sparkles,
  Database,
  Code,
  Share2,
  Layers,
  CheckSquare,
  Square
} from 'lucide-react';

interface PermissionsAndBranchesHubProps {
  currentUserType: SystemUserRole;
  onUserTypeChange: (type: SystemUserRole) => void;
  branches: BranchInfo[];
  onAddBranch: (branch: BranchInfo) => void;
  onUpdateBranch?: (branch: BranchInfo) => void;
  onDeleteBranch?: (branchId: string) => void;
  shiftClearances: ShiftCashClearance[];
  onAddShiftClearance: (clearance: ShiftCashClearance) => void;
}

export const PermissionsAndBranchesHub: React.FC<PermissionsAndBranchesHubProps> = ({
  currentUserType,
  onUserTypeChange,
  branches,
  onAddBranch,
  onUpdateBranch,
  onDeleteBranch,
  shiftClearances,
  onAddShiftClearance
}) => {
  // Modal for Shift Clearance
  const [showClearanceModal, setShowClearanceModal] = useState(false);
  const [clearanceEmployee, setClearanceEmployee] = useState('أحمد الصنعاني (مشرف - فرع الزبيري)');
  const [clearanceBranch, setClearanceBranch] = useState('الفرع الرئيسي (شارع الزبيري)');
  const [clearanceShiftType, setClearanceShiftType] = useState<'صباحي' | 'مسائي' | 'دوام كامل'>('مسائي');
  const [cashAmount, setCashAmount] = useState<number>(145000);
  const [posAmount, setPosAmount] = useState<number>(68000);
  const [invoicesCount, setInvoicesCount] = useState<number>(14);
  const [expensesAmount, setExpensesAmount] = useState<number>(3500);
  const [clearanceNotes, setClearanceNotes] = useState('تم تسليم نقدية الصندوق ومطابقة سندات الكريمي للوردية المسائية');

  // Modal for Add Branch
  const [showAddBranchModal, setShowAddBranchModal] = useState(false);
  const [newBranchName, setNewBranchName] = useState('');
  const [newBranchAddress, setNewBranchAddress] = useState('');
  const [newBranchPhone, setNewBranchPhone] = useState('733367588');
  const [newBranchWhatsapp, setNewBranchWhatsapp] = useState('770375650');
  const [newBranchStaff, setNewBranchStaff] = useState(2);

  // Modal for Edit Branch
  const [editingBranch, setEditingBranch] = useState<BranchInfo | null>(null);
  const [editBranchName, setEditBranchName] = useState('');
  const [editBranchAddress, setEditBranchAddress] = useState('');
  const [editBranchPhone, setEditBranchPhone] = useState('');
  const [editBranchWhatsapp, setEditBranchWhatsapp] = useState('');
  const [editBranchStaff, setEditBranchStaff] = useState(2);
  const [editBranchIsMain, setEditBranchIsMain] = useState(false);

  // Delete Branch Confirmation
  const [deletingBranch, setDeletingBranch] = useState<BranchInfo | null>(null);

  // Employees Management State with Granular Security & Lock Status
  const [employees, setEmployees] = useState<EmployeeInfo[]>([
    {
      id: 'emp-01',
      name: 'أحمد الصنعاني',
      phone: '774558899',
      role: 'branch_supervisor',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      status: 'نشط',
      hireDate: '2023/01/10',
      dataLockStatus: 'مفتوح للوردية',
      customPermissions: {
        canAccessSales: true,
        canAccessPurchases: true,
        canAccessExpenses: true,
        canAccessInsurance: true,
        canViewProfits: false,
        canAccessMarketing: false,
        canAccessGitHub: false,
        canAccessSettings: false,
        canAccessHRAndStaff: false,
        canAccessPastRecords: true
      }
    },
    {
      id: 'emp-02',
      name: 'سامي الحكيمي',
      phone: '772114455',
      role: 'branch_supervisor',
      branch: 'فرع حدة',
      status: 'نشط',
      hireDate: '2023/06/15',
      dataLockStatus: 'مفتوح للوردية',
      customPermissions: {
        canAccessSales: true,
        canAccessPurchases: true,
        canAccessExpenses: true,
        canAccessInsurance: true,
        canViewProfits: false,
        canAccessMarketing: false,
        canAccessGitHub: false,
        canAccessSettings: false,
        canAccessHRAndStaff: false,
        canAccessPastRecords: true
      }
    },
    {
      id: 'emp-03',
      name: 'محمد العنسي (فاحص بصريات)',
      phone: '773332211',
      role: 'sales_cashier',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      status: 'نشط',
      hireDate: '2024/03/01',
      dataLockStatus: 'مرحل ومقفل بنهاية الدوام',
      lastShiftClosedAt: '2026/09/29 09:30 م',
      unlockRequested: true,
      unlockOtpCode: '882194',
      unlockRequestReason: 'مراجعة وتعديل محور الاسطوانة Cylinder لفاتورة د. مروان الشامي',
      customPermissions: {
        canAccessSales: true,
        canAccessPurchases: false,
        canAccessExpenses: false,
        canAccessInsurance: true,
        canViewProfits: false,
        canAccessMarketing: false,
        canAccessGitHub: false,
        canAccessSettings: false,
        canAccessHRAndStaff: false,
        canAccessPastRecords: false
      }
    },
    {
      id: 'emp-04',
      name: 'طارق الأكوع (كاشير ومبيعات)',
      phone: '771998877',
      role: 'sales_cashier',
      branch: 'فرع شميلة',
      status: 'نشط',
      hireDate: '2024/05/20',
      dataLockStatus: 'مفتوح للوردية',
      customPermissions: {
        canAccessSales: true,
        canAccessPurchases: true,
        canAccessExpenses: true,
        canAccessInsurance: false,
        canViewProfits: false,
        canAccessMarketing: false,
        canAccessGitHub: false,
        canAccessSettings: false,
        canAccessHRAndStaff: false,
        canAccessPastRecords: false
      }
    }
  ]);

  // Unlock Requests Inbox State for Master Admin
  const [unlockRequests, setUnlockRequests] = useState<ShiftLockAuthorizationRequest[]>([
    {
      id: 'req-01',
      employeeId: 'emp-03',
      employeeName: 'محمد العنسي (فاحص بصريات)',
      branchName: 'الفرع الرئيسي (شارع الزبيري)',
      requestDate: '2026/09/29',
      requestTime: '09:45 م',
      reason: 'مراجعة وتعديل محور الاسطوانة Cylinder لفاتورة د. مروان الشامي بناء على طلب الطبيب',
      otpCode: '882194',
      status: 'بانتظار موافقة المبرزي'
    }
  ]);

  // Modal for Custom Permissions Configuration
  const [customPermsEmployee, setCustomPermsEmployee] = useState<EmployeeInfo | null>(null);
  const [canAccessSales, setCanAccessSales] = useState(true);
  const [canAccessPurchases, setCanAccessPurchases] = useState(false);
  const [canAccessExpenses, setCanAccessExpenses] = useState(false);
  const [canAccessInsurance, setCanAccessInsurance] = useState(false);
  const [canViewProfits, setCanViewProfits] = useState(false);
  const [canAccessMarketing, setCanAccessMarketing] = useState(false);
  const [canAccessGitHub, setCanAccessGitHub] = useState(false);
  const [canAccessPastRecords, setCanAccessPastRecords] = useState(false);

  // Modal for Shift Relocation & Locking
  const [relocatingEmployee, setRelocatingEmployee] = useState<EmployeeInfo | null>(null);
  const [relocateShiftNotes, setRelocateShiftNotes] = useState('تم ترحيل الفواتير وإغلاق الصندوق لانتهاء الوردية بنجاح.');

  // Modal for Request Unlock (Cashier to Al-Mabrzy)
  const [requestingUnlockEmployee, setRequestingUnlockEmployee] = useState<EmployeeInfo | null>(null);
  const [requestUnlockReason, setRequestUnlockReason] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');

  // Modal for Add Employee
  const [showAddEmployeeModal, setShowAddEmployeeModal] = useState(false);
  const [newEmpName, setNewEmpName] = useState('');
  const [newEmpPhone, setNewEmpPhone] = useState('');
  const [newEmpRole, setNewEmpRole] = useState<SystemUserRole>('sales_cashier');
  const [newEmpBranch, setNewEmpBranch] = useState(branches[0]?.name || 'الفرع الرئيسي (شارع الزبيري)');
  const [newEmpHireDate, setNewEmpHireDate] = useState(new Date().toLocaleDateString('ar-YE'));

  // Modal for Edit Employee
  const [editingEmployee, setEditingEmployee] = useState<EmployeeInfo | null>(null);
  const [editEmpName, setEditEmpName] = useState('');
  const [editEmpPhone, setEditEmpPhone] = useState('');
  const [editEmpRole, setEditEmpRole] = useState<SystemUserRole>('sales_cashier');
  const [editEmpBranch, setEditEmpBranch] = useState('');
  const [editEmpHireDate, setEditEmpHireDate] = useState('');
  const [editEmpStatus, setEditEmpStatus] = useState<'نشط' | 'في إجازة'>('نشط');

  // Delete Employee Confirmation
  const [deletingEmployee, setDeletingEmployee] = useState<EmployeeInfo | null>(null);

  // Active Role Permissions
  const activePermissions = ROLE_PERMISSIONS_CONFIG[currentUserType];
  const isAlmubarazi = currentUserType === 'almubarazi_admin';
  const isSupervisor = currentUserType === 'branch_supervisor';
  const isSalesCashier = currentUserType === 'sales_cashier';

  const handleOpenCustomPerms = (emp: EmployeeInfo) => {
    setCustomPermsEmployee(emp);
    const cp = emp.customPermissions || {
      canAccessSales: true,
      canAccessPurchases: emp.role !== 'sales_cashier',
      canAccessExpenses: emp.role !== 'sales_cashier',
      canAccessInsurance: true,
      canViewProfits: false,
      canAccessMarketing: false,
      canAccessGitHub: false,
      canAccessSettings: false,
      canAccessHRAndStaff: false,
      canAccessPastRecords: emp.role === 'almubarazi_admin'
    };
    setCanAccessSales(cp.canAccessSales);
    setCanAccessPurchases(cp.canAccessPurchases);
    setCanAccessExpenses(cp.canAccessExpenses);
    setCanAccessInsurance(cp.canAccessInsurance);
    setCanViewProfits(cp.canViewProfits);
    setCanAccessMarketing(cp.canAccessMarketing);
    setCanAccessGitHub(cp.canAccessGitHub);
    setCanAccessPastRecords(cp.canAccessPastRecords);
  };

  const handleSaveCustomPerms = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customPermsEmployee) return;

    const newPerms: EmployeeCustomPermissions = {
      canAccessSales,
      canAccessPurchases,
      canAccessExpenses,
      canAccessInsurance,
      canViewProfits,
      canAccessMarketing,
      canAccessGitHub,
      canAccessSettings: false,
      canAccessHRAndStaff: false,
      canAccessPastRecords
    };

    setEmployees((prev) =>
      prev.map((emp) =>
        emp.id === customPermsEmployee.id
          ? { ...emp, customPermissions: newPerms }
          : emp
      )
    );
    setCustomPermsEmployee(null);
  };

  const handleOpenRelocateShift = (emp: EmployeeInfo) => {
    setRelocatingEmployee(emp);
    setRelocateShiftNotes(`تم إغلاق الوردية وترحيل بيانات ومبيعات فرع (${emp.branch}) وإقفال السجلات.`);
  };

  const handleConfirmRelocateShift = () => {
    if (!relocatingEmployee) return;

    const timestamp = new Date().toLocaleString('ar-YE');
    setEmployees((prev) =>
      prev.map((emp) =>
        emp.id === relocatingEmployee.id
          ? {
              ...emp,
              dataLockStatus: 'مرحل ومقفل بنهاية الدوام',
              lastShiftClosedAt: timestamp,
              unlockRequested: false
            }
          : emp
      )
    );
    setRelocatingEmployee(null);
  };

  const handleOpenRequestUnlock = (emp: EmployeeInfo) => {
    const randomOtp = Math.floor(100000 + Math.random() * 900000).toString();
    setRequestingUnlockEmployee(emp);
    setGeneratedOtp(randomOtp);
    setRequestUnlockReason('');
  };

  const handleSendUnlockRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestingUnlockEmployee || !requestUnlockReason.trim()) return;

    const newReq: ShiftLockAuthorizationRequest = {
      id: `req-${Date.now()}`,
      employeeId: requestingUnlockEmployee.id,
      employeeName: requestingUnlockEmployee.name,
      branchName: requestingUnlockEmployee.branch,
      requestDate: new Date().toLocaleDateString('ar-YE'),
      requestTime: new Date().toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' }),
      reason: requestUnlockReason.trim(),
      otpCode: generatedOtp,
      status: 'بانتظار موافقة المبرزي'
    };

    setUnlockRequests((prev) => [newReq, ...prev]);
    setEmployees((prev) =>
      prev.map((emp) =>
        emp.id === requestingUnlockEmployee.id
          ? {
              ...emp,
              unlockRequested: true,
              unlockOtpCode: generatedOtp,
              unlockRequestReason: requestUnlockReason.trim()
            }
          : emp
      )
    );

    // Format WhatsApp message link to Al-Mabrzy (770375650)
    const text = `طلب تصريح فك قفل السجلات المحاسبية لمركز المبرزي:\n👤 الموظف: ${requestingUnlockEmployee.name}\n📍 الفرع: ${requestingUnlockEmployee.branch}\n🔑 رمز التحقق OTP: ${generatedOtp}\n📝 سبب الطلب: ${requestUnlockReason.trim()}\nيرجى اعتماد فك القفل في النظام.`;
    const whatsappUrl = `https://wa.me/967770375650?text=${encodeURIComponent(text)}`;
    window.open(whatsappUrl, '_blank');

    setRequestingUnlockEmployee(null);
  };

  const handleApproveUnlock = (reqId: string, employeeId: string) => {
    setUnlockRequests((prev) =>
      prev.map((r) =>
        r.id === reqId
          ? {
              ...r,
              status: 'تمت الموافقة وفك القفل',
              approvedAt: new Date().toLocaleTimeString('ar-YE'),
              approvedBy: 'د. وليد المبرزي'
            }
          : r
      )
    );

    setEmployees((prev) =>
      prev.map((emp) =>
        emp.id === employeeId
          ? {
              ...emp,
              dataLockStatus: 'مفتوح للوردية',
              unlockRequested: false
            }
          : emp
      )
    );
  };

  const handleRejectUnlock = (reqId: string, employeeId: string) => {
    setUnlockRequests((prev) =>
      prev.map((r) =>
        r.id === reqId
          ? {
              ...r,
              status: 'مرفوض',
              approvedBy: 'د. وليد المبرزي'
            }
          : r
      )
    );

    setEmployees((prev) =>
      prev.map((emp) =>
        emp.id === employeeId
          ? { ...emp, unlockRequested: false }
          : emp
      )
    );
  };

  const handleAddEmployeeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmpName.trim()) return;

    const newEmp: EmployeeInfo = {
      id: `emp-${Date.now()}`,
      name: newEmpName.trim(),
      phone: newEmpPhone.trim() || '770000000',
      role: newEmpRole,
      branch: newEmpBranch,
      status: 'نشط',
      hireDate: newEmpHireDate
    };

    setEmployees((prev) => [...prev, newEmp]);
    setShowAddEmployeeModal(false);
    setNewEmpName('');
    setNewEmpPhone('');
  };

  const handleOpenEditEmployee = (emp: EmployeeInfo) => {
    setEditingEmployee(emp);
    setEditEmpName(emp.name);
    setEditEmpPhone(emp.phone);
    setEditEmpRole(emp.role);
    setEditEmpBranch(emp.branch);
    setEditEmpHireDate(emp.hireDate);
    setEditEmpStatus(emp.status || 'نشط');
  };

  const handleSaveEditEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployee || !editEmpName.trim()) return;

    setEmployees((prev) =>
      prev.map((emp) =>
        emp.id === editingEmployee.id
          ? {
              ...emp,
              name: editEmpName.trim(),
              phone: editEmpPhone.trim(),
              role: editEmpRole,
              branch: editEmpBranch,
              hireDate: editEmpHireDate,
              status: editEmpStatus
            }
          : emp
      )
    );
    setEditingEmployee(null);
  };

  const handleConfirmDeleteEmployee = () => {
    if (!deletingEmployee) return;
    setEmployees((prev) => prev.filter((e) => e.id !== deletingEmployee.id));
    setDeletingEmployee(null);
  };

  const handleClearanceSubmit = () => {
    const newClearance: ShiftCashClearance = {
      id: `clr-${Date.now()}`,
      shiftId: `SHF-${Math.floor(1000 + Math.random() * 9000)}`,
      employeeName: clearanceEmployee,
      branchName: clearanceBranch,
      date: new Date().toLocaleDateString('ar-YE'),
      shiftType: clearanceShiftType,
      cashHandedOverYER: cashAmount,
      posBankCardsYER: posAmount,
      invoicesCount: invoicesCount,
      expensesPaidOutYER: expensesAmount,
      notes: clearanceNotes,
      status: isAlmubarazi ? 'تم الإخلاء واستلام العهدة' : 'بانتظار مراجعة المبرزي',
      clearanceCode: `CLR-MUB-${Math.floor(100000 + Math.random() * 900000)}`,
      timestamp: new Date().toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' })
    };

    onAddShiftClearance(newClearance);
    syncClearanceToGoogleSheets(newClearance);
    setShowClearanceModal(false);
  };

  const handleAddBranchSubmit = () => {
    if (!newBranchName || !newBranchAddress) return;
    const newBr: BranchInfo = {
      id: `br-${Date.now()}`,
      name: newBranchName,
      address: newBranchAddress,
      phone: newBranchPhone,
      whatsapp: newBranchWhatsapp,
      isMainBranch: false,
      staffCount: newBranchStaff,
      activeOrdersCount: 0
    };
    onAddBranch(newBr);
    setShowAddBranchModal(false);
    setNewBranchName('');
    setNewBranchAddress('');
  };

  const handleOpenEditBranch = (branch: BranchInfo) => {
    setEditingBranch(branch);
    setEditBranchName(branch.name);
    setEditBranchAddress(branch.address);
    setEditBranchPhone(branch.phone);
    setEditBranchWhatsapp(branch.whatsapp);
    setEditBranchStaff(branch.staffCount || 2);
    setEditBranchIsMain(!!branch.isMainBranch);
  };

  const handleSaveEditBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBranch || !editBranchName.trim() || !editBranchAddress.trim()) return;

    const updated: BranchInfo = {
      ...editingBranch,
      name: editBranchName.trim(),
      address: editBranchAddress.trim(),
      phone: editBranchPhone.trim(),
      whatsapp: editBranchWhatsapp.trim(),
      staffCount: Number(editBranchStaff) || 2,
      isMainBranch: editBranchIsMain
    };

    if (onUpdateBranch) {
      onUpdateBranch(updated);
    }
    setEditingBranch(null);
  };

  const handleConfirmDeleteBranch = () => {
    if (!deletingBranch) return;
    if (onDeleteBranch) {
      onDeleteBranch(deletingBranch.id);
    }
    setDeletingBranch(null);
  };

  return (
    <div className="py-6 px-4 max-w-7xl mx-auto space-y-8">
      
      {/* Header & Role Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-teal-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            نموذج الصلاحيات المحاسبي المتقدم (RBAC) لمركز المبرزي
          </div>
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-white tracking-tight">
            مستويات الوصول الدقيقة والحوكمة المالية وإخلاء العهدة
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            تطبيق الفصل الصارم بين الأدوار: <strong>'المبرزي'</strong> (مدير كامل الصلاحيات)، <strong>'مشرف فرع'</strong> (مبيعات + إخلاء عهدة)، و<strong>'بائع'</strong> (مبيعات فقط مع حظر كامل للأرقام الإجمالية وأرباح الفروع).
          </p>
        </div>

        {/* 3-Role Granular Switcher */}
        <div className="bg-slate-900/90 p-1.5 rounded-2xl border border-slate-800 flex items-center gap-1.5 overflow-x-auto text-xs shrink-0">
          
          <button
            onClick={() => onUserTypeChange('almubarazi_admin')}
            className={`px-3.5 py-2 rounded-xl font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
              isAlmubarazi
                ? 'bg-gradient-to-r from-teal-500 to-emerald-400 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>المبرزي (مدير كامل)</span>
          </button>

          <button
            onClick={() => onUserTypeChange('branch_supervisor')}
            className={`px-3.5 py-2 rounded-xl font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
              isSupervisor
                ? 'bg-teal-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>مشرف فرع (مبيعات + عهدة)</span>
          </button>

          <button
            onClick={() => onUserTypeChange('sales_cashier')}
            className={`px-3.5 py-2 rounded-xl font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
              isSalesCashier
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <User className="w-4 h-4" />
            <span>بائع (مبيعات فقط)</span>
          </button>

        </div>
      </div>

      {/* Active Role Status & Protection Banner */}
      <div className={`p-4 rounded-3xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
        isAlmubarazi 
          ? 'bg-teal-950/40 border-teal-700/80 text-teal-200 shadow-md shadow-teal-950/30' 
          : isSupervisor
          ? 'bg-indigo-950/40 border-indigo-700/80 text-indigo-200'
          : 'bg-amber-950/40 border-amber-700/80 text-amber-200'
      }`}>
        <div className="flex items-start gap-3">
          <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold shrink-0 mt-0.5 ${
            isAlmubarazi 
              ? 'bg-teal-500/20 text-teal-400' 
              : isSupervisor
              ? 'bg-indigo-500/20 text-indigo-400'
              : 'bg-amber-500/20 text-amber-400'
          }`}>
            {isAlmubarazi ? <Unlock className="w-5 h-5" /> : isSupervisor ? <UserCheck className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="font-bold text-sm text-white">
                المستوى الفعّال حالياً: {activePermissions.roleNameArabic}
              </span>
              <span className="text-[10px] font-mono-numbers px-2 py-0.5 rounded-full bg-slate-900 border border-slate-700 font-semibold">
                {activePermissions.roleBadge}
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {activePermissions.description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
          {activePermissions.canExecuteShiftClearance ? (
            <button
              onClick={() => setShowClearanceModal(true)}
              className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold transition-colors shadow-sm flex items-center gap-1.5"
            >
              <Receipt className="w-4 h-4" />
              <span>إخلاء عهدة نهاية الدوام</span>
            </button>
          ) : (
            <div className="px-3.5 py-1.5 rounded-xl bg-amber-950/80 border border-amber-800 text-amber-300 text-xs font-semibold flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4" />
              <span>تسليم النقدية يتم لمشرف الفرع فقط</span>
            </div>
          )}
        </div>
      </div>

      {/* 3-Role Detailed Permissions Grid Comparison */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 space-y-4">
        <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-teal-400" />
          مصفوفة الصلاحيات والحوكمة المقارنة (3 مستويات وصول)
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-3 px-4">الصلاحية / الميزة</th>
                <th className="py-3 px-4 text-center">المبرزي (مدير كامل)</th>
                <th className="py-3 px-4 text-center">مشرف فرع</th>
                <th className="py-3 px-4 text-center">بائع (مبيعات فقط)</th>
                <th className="py-3 px-4">الوصف والأثر الأمني</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              
              {/* Sales */}
              <tr>
                <td className="py-3 px-4 font-semibold text-white">تسجيل فواتير ومبيعات البصريات والسمعيات</td>
                <td className="py-3 px-4 text-center text-emerald-400 font-bold">
                  <Check className="w-4 h-4 mx-auto" />
                </td>
                <td className="py-3 px-4 text-center text-emerald-400 font-bold">
                  <Check className="w-4 h-4 mx-auto" />
                </td>
                <td className="py-3 px-4 text-center text-emerald-400 font-bold">
                  <Check className="w-4 h-4 mx-auto" />
                </td>
                <td className="py-3 px-4 text-slate-400">إصدار الفواتير الفورية لزبائن المركز</td>
              </tr>

              {/* Cash receiving */}
              <tr>
                <td className="py-3 px-4 font-semibold text-white">استلام النقدية وسندات البنوك (الكريمي/التضامن)</td>
                <td className="py-3 px-4 text-center text-emerald-400 font-bold">
                  <Check className="w-4 h-4 mx-auto" />
                </td>
                <td className="py-3 px-4 text-center text-emerald-400 font-bold">
                  <Check className="w-4 h-4 mx-auto" />
                </td>
                <td className="py-3 px-4 text-center text-emerald-400 font-bold">
                  <Check className="w-4 h-4 mx-auto" />
                </td>
                <td className="py-3 px-4 text-slate-400">قيد المقبوضات في صندوق الصندوق اليومي</td>
              </tr>

              {/* Warehouse dispatch */}
              <tr>
                <td className="py-3 px-4 font-semibold text-white">تصوير الفواتير بـ OCR وطلب الصرف من المخازن</td>
                <td className="py-3 px-4 text-center text-emerald-400 font-bold">
                  <Check className="w-4 h-4 mx-auto" />
                </td>
                <td className="py-3 px-4 text-center text-emerald-400 font-bold">
                  <Check className="w-4 h-4 mx-auto" />
                </td>
                <td className="py-3 px-4 text-center text-emerald-400 font-bold">
                  <Check className="w-4 h-4 mx-auto" />
                </td>
                <td className="py-3 px-4 text-slate-400">تسريع صرف العدسات والإطارات وسماعات ReSound</td>
              </tr>

              {/* Shift Clearance Execution */}
              <tr>
                <td className="py-3 px-4 font-semibold text-white">إخلاء العهدة النقدية بنهاية الدوام (Shift Clearance)</td>
                <td className="py-3 px-4 text-center text-emerald-400 font-bold">
                  <Check className="w-4 h-4 mx-auto" />
                </td>
                <td className="py-3 px-4 text-center text-emerald-400 font-bold">
                  <span className="text-teal-300 font-bold">✓ عهدة فرعه</span>
                </td>
                <td className="py-3 px-4 text-center text-rose-400 font-bold">
                  <X className="w-4 h-4 mx-auto text-rose-400" />
                </td>
                <td className="py-3 px-4 text-slate-400">تسليم المشرف مبالغ الصندوق وإصدار المحضر</td>
              </tr>

              {/* View Daily Shift Total */}
              <tr>
                <td className="py-3 px-4 font-semibold text-white">رؤية حركة ومبيعات الوردية الحالية</td>
                <td className="py-3 px-4 text-center text-emerald-400 font-bold">
                  <Check className="w-4 h-4 mx-auto" />
                </td>
                <td className="py-3 px-4 text-center text-emerald-400 font-bold">
                  <span className="text-teal-300 font-bold">✓ ورديته فقط</span>
                </td>
                <td className="py-3 px-4 text-center text-rose-400 font-bold">
                  <X className="w-4 h-4 mx-auto text-rose-400" />
                </td>
                <td className="py-3 px-4 text-slate-400">مطابقة الفواتير الصادرة أثناء الوردية</td>
              </tr>

              {/* View Branch Profits */}
              <tr className="bg-rose-950/20">
                <td className="py-3 px-4 font-semibold text-rose-300 flex items-center gap-1.5">
                  <EyeOff className="w-4 h-4 text-rose-400" />
                  رؤية أرباح وهوامش ربح الفروع (Branch Profits)
                </td>
                <td className="py-3 px-4 text-center text-emerald-400 font-bold">
                  <Check className="w-4 h-4 mx-auto" />
                </td>
                <td className="py-3 px-4 text-center text-rose-400 font-bold">
                  <X className="w-4 h-4 mx-auto text-rose-400" />
                </td>
                <td className="py-3 px-4 text-center text-rose-400 font-bold">
                  <X className="w-4 h-4 mx-auto text-rose-400" />
                </td>
                <td className="py-3 px-4 text-rose-300/80"><strong>حظر صارم:</strong> منع البائعين والمشرفين من معرفة أرباح الفرع</td>
              </tr>

              {/* View Company Totals */}
              <tr className="bg-rose-950/20">
                <td className="py-3 px-4 font-semibold text-rose-300 flex items-center gap-1.5">
                  <EyeOff className="w-4 h-4 text-rose-400" />
                  رؤية الأرقام الإجمالية لكافة الفروع ورأس المال
                </td>
                <td className="py-3 px-4 text-center text-emerald-400 font-bold">
                  <Check className="w-4 h-4 mx-auto" />
                </td>
                <td className="py-3 px-4 text-center text-rose-400 font-bold">
                  <X className="w-4 h-4 mx-auto text-rose-400" />
                </td>
                <td className="py-3 px-4 text-center text-rose-400 font-bold">
                  <X className="w-4 h-4 mx-auto text-rose-400" />
                </td>
                <td className="py-3 px-4 text-rose-300/80"><strong>حظر صارم:</strong> سرية مطلقة للأرقام التراكمية للمركز</td>
              </tr>

              {/* View Total Net Profits & COGS */}
              <tr className="bg-rose-950/30">
                <td className="py-3 px-4 font-semibold text-rose-300 flex items-center gap-1.5">
                  <EyeOff className="w-4 h-4 text-rose-400" />
                  رؤية صافي الأرباح وتكاليف الجملة (COGS)
                </td>
                <td className="py-3 px-4 text-center text-emerald-400 font-bold">
                  <Check className="w-4 h-4 mx-auto" />
                </td>
                <td className="py-3 px-4 text-center text-rose-400 font-bold">
                  <X className="w-4 h-4 mx-auto text-rose-400" />
                </td>
                <td className="py-3 px-4 text-center text-rose-400 font-bold">
                  <X className="w-4 h-4 mx-auto text-rose-400" />
                </td>
                <td className="py-3 px-4 text-rose-300/80"><strong>حصري للمبرزي:</strong> حماية تكاليف الشراء وهوامش الربح</td>
              </tr>

              {/* Add Branches */}
              <tr>
                <td className="py-3 px-4 font-semibold text-white">إضافة وتعديل الفروع وتعيين الكوادر</td>
                <td className="py-3 px-4 text-center text-emerald-400 font-bold">
                  <Check className="w-4 h-4 mx-auto" />
                </td>
                <td className="py-3 px-4 text-center text-slate-500 font-bold">
                  <X className="w-4 h-4 mx-auto text-slate-500" />
                </td>
                <td className="py-3 px-4 text-center text-slate-500 font-bold">
                  <X className="w-4 h-4 mx-auto text-slate-500" />
                </td>
                <td className="py-3 px-4 text-slate-400">إدارة التوسع الجغرافي والتشغيلي</td>
              </tr>

            </tbody>
          </table>
        </div>
      </div>

      {/* Strict Salesperson Privacy Simulator */}
      {isSalesCashier && (
        <div className="p-5 bg-amber-950/30 border border-amber-800 rounded-3xl space-y-3">
          <div className="flex items-center gap-2.5 text-amber-300 text-sm font-bold">
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
            <span>حماية البيانات المالية (وضع البائع النشط):</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            وفقاً لتعليمات <strong>«المبرزي»</strong>، تم حجب بطاقات الأرباح وهوامش الربح وإجماليات المبيعات التراكمية عن واجهة البائع. يمكنك إدخال الفواتير واستلام النقدية من الزبائن ومسح الفواتير بالـ OCR بصورة طبيعية، مع تسليم نقدية الصندوق في نهاية الوردية لمشرف الفرع.
          </p>
        </div>
      )}

      {/* Shift Cash Clearances Log (Visible to Al-Mubarazi and Branch Supervisors) */}
      {(isAlmubarazi || isSupervisor) && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                <Receipt className="w-5 h-5 text-teal-400" />
                سجل إخلاء العهد النقدية لنهاية الورديات (Shift Clearances)
              </h3>
              <p className="text-xs text-slate-400">
                توثيق تسليم مبالغ الصندوق في نهاية الدوام بمحضر وإيصال رقمي مؤمن
              </p>
            </div>
            <span className="text-xs font-mono-numbers px-3 py-1 rounded-md bg-slate-800 text-teal-300 border border-slate-700">
              {shiftClearances.length} عمليات إخلاء مسجلة
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {shiftClearances.map((clr) => (
              <div
                key={clr.id}
                className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-bold text-sm text-white block">{clr.employeeName}</span>
                    <span className="text-xs text-teal-400">{clr.branchName} · وردية {clr.shiftType}</span>
                  </div>
                  <span className="text-[10px] font-mono-numbers px-2.5 py-1 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800 font-semibold">
                    {clr.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-mono-numbers bg-slate-900/70 p-3 rounded-xl border border-slate-800/80">
                  <div>
                    <span className="text-slate-500 block text-[10px] font-sans">النقدية المسلمة بالصندوق:</span>
                    <span className="text-emerald-400 font-bold text-sm">
                      {clr.cashHandedOverYER.toLocaleString()} ريال
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] font-sans">عمليات البنوك والكريمي:</span>
                    <span className="text-teal-300 font-bold text-sm">
                      {clr.posBankCardsYER.toLocaleString()} ريال
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] font-sans">عدد الفواتير المنفذة:</span>
                    <span className="text-white font-semibold">
                      {clr.invoicesCount} فواتير
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] font-sans">مصاريف نثرية مخصومة:</span>
                    <span className="text-amber-400 font-semibold">
                      {clr.expensesPaidOutYER.toLocaleString()} ريال
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 bg-slate-900/40 p-2 rounded-lg">
                  📝 ملاحظات الوردية: {clr.notes}
                </p>

                <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-800/60 font-mono-numbers">
                  <span>كود الإخلاء: {clr.clearanceCode}</span>
                  <span>{clr.date} - {clr.timestamp}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Branches Management & Location Advantage */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
              <Building2 className="w-5 h-5 text-teal-400" />
              فروع مركز المبرزي للبصريات والسمعيات (صنعاء)
            </h3>
            <p className="text-xs text-slate-400">
              إدارة الفروع وتوسيع التغطية مع ميزة الموقع الاستراتيجي جوار مستشفى نور اليمن للعيون
            </p>
          </div>

          {isAlmubarazi && (
            <button
              onClick={() => setShowAddBranchModal(true)}
              className="px-3.5 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors shrink-0 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة فرع جديد للمركز</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {branches.map((branch) => (
            <div
              key={branch.id}
              className={`p-4 rounded-2xl border transition-all flex flex-col justify-between ${
                branch.isMainBranch
                  ? 'bg-gradient-to-b from-teal-950/40 to-slate-950 border-teal-500/80 shadow-md'
                  : 'bg-slate-950 border-slate-800'
              }`}
            >
              <div>
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <span className="font-bold text-sm text-white block">{branch.name}</span>
                    {branch.isMainBranch && (
                      <span className="text-[10px] text-teal-400 font-semibold bg-teal-950 px-2 py-0.5 rounded-md border border-teal-800 inline-block mt-0.5">
                        ⭐ المركز الرئيسي المعتمد
                      </span>
                    )}
                  </div>
                  {isAlmubarazi && (
                    <div className="flex items-center gap-1 shrink-0 mr-1">
                      <button
                        onClick={() => handleOpenEditBranch(branch)}
                        title="تعديل بيانات الفرع"
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-teal-400 border border-slate-700 hover:border-teal-500 transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeletingBranch(branch)}
                        title="حذف الفرع"
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-950 text-rose-400 border border-slate-700 hover:border-rose-500 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-xs text-slate-300 mb-3 min-h-[36px]">
                  {branch.address}
                </p>

                <div className="text-xs space-y-1 font-mono-numbers text-slate-400 border-t border-slate-800/60 pt-2 mb-3">
                  <div className="flex justify-between">
                    <span>هاتف:</span>
                    <a href={`tel:${branch.phone}`} className="text-teal-300 font-bold hover:underline">
                      {branch.phone}
                    </a>
                  </div>
                  <div className="flex justify-between">
                    <span>واتساب:</span>
                    <a
                      href={`https://wa.me/967${branch.whatsapp}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-emerald-400 font-bold hover:underline"
                    >
                      {branch.whatsapp}
                    </a>
                  </div>
                  {isAlmubarazi && (
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>كادر الموظفين:</span>
                      <span>{branch.staffCount} موظفين</span>
                    </div>
                  )}
                </div>
              </div>

              <a
                href={`https://wa.me/967${branch.whatsapp}?text=استفسار_عن_خدمات_${encodeURIComponent(branch.name)}`}
                target="_blank"
                rel="noreferrer"
                className="w-full py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-teal-300 text-xs font-semibold text-center block transition-colors border border-slate-800"
              >
                محادثة واتساب الفرع
              </a>
            </div>
          ))}
        </div>
      </div>

      {/* Security & Confidentiality Protocol Charter (ميثاق الأمان والسرية) */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900/90 to-teal-950/40 border border-teal-500/30 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center font-bold">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base text-white">
                بروتوكول الأمان وسرية البيانات المحاسبية وقاعدة بيانات العملاء
              </h3>
              <p className="text-xs text-slate-400">
                حماية شاملة للمعلومات الحساسة لمركز المبرزي للبصريات والسمعيات (صنعاء)
              </p>
            </div>
          </div>
          <span className="text-[10px] font-mono-numbers px-3 py-1 rounded-full bg-teal-950 text-teal-300 border border-teal-800 font-bold self-start sm:self-auto">
            🛡️ درع الأمان نشط 100%
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
          <div className="p-3.5 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-1.5">
            <div className="flex items-center gap-2 text-teal-300 font-bold">
              <EyeOff className="w-4 h-4 text-teal-400" />
              <span>1. حجب التكاليف وهوامش الأرباح</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              تعتيم أسعار الجملة وهوامش الربح COGS عن كادر المبيعات؛ تظهر لهم أسعار البيع المعتمدة فقط.
            </p>
          </div>

          <div className="p-3.5 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-1.5">
            <div className="flex items-center gap-2 text-amber-300 font-bold">
              <Lock className="w-4 h-4 text-amber-400" />
              <span>2. ترحيل وقفل السجلات اليومية</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              بمجرد ترحيل وردية اليوم، تُقفل السجلات تلقائياً ولا يمكن تعديلها إلا بتصريح رسمي من المبرزي.
            </p>
          </div>

          <div className="p-3.5 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-1.5">
            <div className="flex items-center gap-2 text-rose-300 font-bold">
              <Code className="w-4 h-4 text-rose-400" />
              <span>3. حجب الأكواد وGitHub</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              حظر كامل لروابط مستودعات GitHub والأكواد والتكامل السحابي عن كافة الموظفين والبائعين.
            </p>
          </div>

          <div className="p-3.5 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-1.5">
            <div className="flex items-center gap-2 text-emerald-300 font-bold">
              <Key className="w-4 h-4 text-emerald-400" />
              <span>4. تصريح OTP عبر واتساب</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              فتح السجلات المقفلة يتطلب كود تحقق سري مع إشعار مباشر لواتساب المبرزي (770375650).
            </p>
          </div>
        </div>
      </div>

      {/* Unlock Authorization Requests Inbox (صندوق طلبات فك القفل للمبرزي) */}
      {(isAlmubarazi || unlockRequests.length > 0) && (
        <div className="bg-slate-900/90 border border-amber-500/30 rounded-3xl p-6 space-y-4 shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
                <Key className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                  <span>طلبات فك القفل وتصاريح تعديل السجلات المرحلة</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-800 font-mono-numbers">
                    {unlockRequests.filter(r => r.status === 'بانتظار موافقة المبرزي').length} طلب معلق
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  إشعارات فورية من موظفي الفروع لطلب إذن استثنائي لفتح سجلات مرحلة مقفلة
                </p>
              </div>
            </div>
          </div>

          {unlockRequests.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">
              لا توجد طلبات فك قفل معلقة حالياً. كافة السجلات مؤمنة ومرحلة.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {unlockRequests.map((req) => (
                <div
                  key={req.id}
                  className={`p-4 rounded-2xl border space-y-3 ${
                    req.status === 'بانتظار موافقة المبرزي'
                      ? 'bg-slate-950 border-amber-500/50 shadow-md'
                      : req.status === 'تمت الموافقة وفك القفل'
                      ? 'bg-slate-950/60 border-emerald-800/60 text-slate-400'
                      : 'bg-slate-950/40 border-rose-900/40 text-slate-500'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-bold text-sm text-white block">{req.employeeName}</span>
                      <span className="text-xs text-teal-400">{req.branchName} · {req.requestDate} ({req.requestTime})</span>
                    </div>
                    <span className={`text-[10px] px-2.5 py-1 rounded-full font-semibold border ${
                      req.status === 'بانتظار موافقة المبرزي'
                        ? 'bg-amber-950 text-amber-300 border-amber-800 animate-pulse'
                        : req.status === 'تمت الموافقة وفك القفل'
                        ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                        : 'bg-rose-950 text-rose-300 border-rose-800'
                    }`}>
                      {req.status}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-200">
                    <span className="text-slate-400 block text-[11px] mb-1 font-semibold">📝 سبب طلب التصريح:</span>
                    <p className="leading-relaxed">{req.reason}</p>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <div className="flex items-center gap-1.5 font-mono-numbers">
                      <span className="text-slate-400">رمز OTP:</span>
                      <span className="font-bold text-amber-300 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-800">
                        {req.otpCode}
                      </span>
                    </div>

                    {isAlmubarazi && req.status === 'بانتظار موافقة المبرزي' && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleApproveUnlock(req.id, req.employeeId)}
                          className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1 transition-colors shadow-sm"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>موافقة وفك القفل</span>
                        </button>
                        <button
                          onClick={() => handleRejectUnlock(req.id, req.employeeId)}
                          className="px-2.5 py-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900 text-rose-300 font-bold text-xs border border-rose-800 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>رفض</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Employees Management & Branch Linking Section */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-teal-400" />
              <span>كادر الموظفين وتخصيص الصلاحيات الفردية وقفل السجلات</span>
            </h3>
            <p className="text-xs text-slate-400">
              ربط كل موظف بفرعه، تخصيص إتاحة (المبيعات/المشتريات/المصروفات)، حجب الأرباح، وترحيل الوردية
            </p>
          </div>

          {(isAlmubarazi || isSupervisor) && (
            <button
              onClick={() => setShowAddEmployeeModal(true)}
              className="px-3.5 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors shrink-0 shadow-sm"
            >
              <UserPlus className="w-4 h-4" />
              <span>إضافة موظف جديد وربطه بالفرع</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {employees.map((emp) => {
            const isLocked = emp.dataLockStatus === 'مرحل ومقفل بنهاية الدوام';
            const cp = emp.customPermissions;
            return (
              <div
                key={emp.id}
                className={`p-4 rounded-2xl border space-y-3 flex flex-col justify-between transition-all ${
                  isLocked
                    ? 'bg-slate-950/80 border-slate-800'
                    : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between mb-1.5">
                    <div className="flex-1">
                      <span className="font-bold text-sm text-white block">{emp.name}</span>
                      <span className="text-[11px] text-teal-300 font-semibold block mt-0.5">
                        📍 {emp.branch}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                        emp.role === 'almubarazi_admin'
                          ? 'bg-amber-950 text-amber-300 border border-amber-800'
                          : emp.role === 'branch_supervisor'
                          ? 'bg-indigo-950 text-indigo-300 border border-indigo-800'
                          : 'bg-teal-950 text-teal-300 border border-teal-800'
                      }`}>
                        {emp.role === 'almubarazi_admin'
                          ? 'مدير عام'
                          : emp.role === 'branch_supervisor'
                          ? 'مشرف فرع'
                          : 'بائع وكاشير'}
                      </span>
                      {(isAlmubarazi || isSupervisor) && (
                        <div className="flex items-center gap-1 mr-1">
                          <button
                            onClick={() => handleOpenEditEmployee(emp)}
                            title="تعديل بيانات الموظف"
                            className="p-1 rounded bg-slate-900 hover:bg-slate-800 text-teal-400 border border-slate-700"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          {isAlmubarazi && (
                            <button
                              onClick={() => setDeletingEmployee(emp)}
                              title="حذف الموظف"
                              className="p-1 rounded bg-slate-900 hover:bg-rose-950 text-rose-400 border border-slate-700"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Active Permissions Tags */}
                  <div className="flex flex-wrap gap-1 mt-2">
                    {cp?.canAccessSales && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-teal-950 text-teal-300 border border-teal-800">
                        مبيعات
                      </span>
                    )}
                    {cp?.canAccessPurchases && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800">
                        مشتريات
                      </span>
                    )}
                    {cp?.canAccessExpenses && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800">
                        مصروفات
                      </span>
                    )}
                    {cp?.canAccessInsurance && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-800">
                        تأمين
                      </span>
                    )}
                    {!cp?.canViewProfits && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-950/60 text-amber-300 border border-amber-800 flex items-center gap-0.5">
                        <Lock className="w-2 h-2" />
                        <span>الأرباح محجوبة</span>
                      </span>
                    )}
                  </div>

                  {/* Shift Lock Status Badge */}
                  <div className="mt-2.5 p-2 rounded-xl bg-slate-900/70 border border-slate-800/80 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">حالة وردية اليوم:</span>
                    {isLocked ? (
                      <span className="text-amber-400 font-semibold flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        <span>مرحل ومقفل</span>
                      </span>
                    ) : (
                      <span className="text-emerald-400 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>مفتوح للوردية</span>
                      </span>
                    )}
                  </div>

                  <div className="text-xs space-y-1 font-mono-numbers text-slate-400 border-t border-slate-800/60 pt-2 mt-2">
                    <div className="flex justify-between">
                      <span>الهاتف:</span>
                      <a href={`tel:${emp.phone}`} className="text-emerald-400 font-bold hover:underline">
                        {emp.phone}
                      </a>
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>تاريخ التعيين:</span>
                      <span>{emp.hireDate}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-800/60">
                  {/* Master Admin: Customize Permissions Button */}
                  {isAlmubarazi && (
                    <button
                      onClick={() => handleOpenCustomPerms(emp)}
                      className="w-full py-1.5 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 text-xs font-bold transition-colors border border-teal-500/30 flex items-center justify-center gap-1.5"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      <span>تخصيص الصلاحيات والأمان</span>
                    </button>
                  )}

                  {/* Shift Relocation & Locking Actions */}
                  {!isLocked ? (
                    <button
                      onClick={() => handleOpenRelocateShift(emp)}
                      className="w-full py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-xs font-bold transition-colors border border-amber-500/30 flex items-center justify-center gap-1.5"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>ترحيل الوردية وإقفال السجلات</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleOpenRequestUnlock(emp)}
                      className="w-full py-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 text-xs font-bold transition-colors border border-indigo-500/30 flex items-center justify-center gap-1.5"
                    >
                      <Key className="w-3.5 h-3.5" />
                      <span>طلب فك القفل من المبرزي</span>
                    </button>
                  )}

                  <a
                    href={`https://wa.me/967${emp.phone}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-semibold text-center block transition-colors border border-slate-800"
                  >
                    مراسلة الموظف واتساب
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Shift Clearance Modal */}
      {showClearanceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                <Receipt className="w-5 h-5 text-teal-400" />
                محضر إخلاء العهدة النقدية في نهاية الدوام
              </h3>
              <button
                onClick={() => setShowClearanceModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-400">
              يقوم مشرف الفرع بإدخال النقدية الفعلية ومبيعات البنوك لتسليمها لإدارة المركز وتصفير العهدة دون كشف أرباح المركز للبائعين.
            </p>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">اسم المشرف المسؤول:</label>
                  <input
                    type="text"
                    value={clearanceEmployee}
                    onChange={(e) => setClearanceEmployee(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">الفرع:</label>
                  <select
                    value={clearanceBranch}
                    onChange={(e) => setClearanceBranch(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.name}>{b.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">النقدية الفعلية في الصندوق (ريال يمني):</label>
                  <input
                    type="number"
                    value={cashAmount}
                    onChange={(e) => setCashAmount(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-emerald-400 font-bold font-mono-numbers focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">مبيعات الكريمي والتضامن (سندات):</label>
                  <input
                    type="number"
                    value={posAmount}
                    onChange={(e) => setPosAmount(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-teal-300 font-bold font-mono-numbers focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">عدد الفواتير الصادرة بالوردية:</label>
                  <input
                    type="number"
                    value={invoicesCount}
                    onChange={(e) => setInvoicesCount(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono-numbers focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">مصاريف نثرية بإيصالات (مخصومة):</label>
                  <input
                    type="number"
                    value={expensesAmount}
                    onChange={(e) => setExpensesAmount(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-amber-300 font-mono-numbers focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">ملاحظات تسليم الصندوق:</label>
                <textarea
                  value={clearanceNotes}
                  onChange={(e) => setClearanceNotes(e.target.value)}
                  rows={2}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={handleClearanceSubmit}
                className="flex-1 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition-colors shadow-sm"
              >
                تأكيد إخلاء العهدة وإصدار الإيصال
              </button>
              <button
                onClick={() => setShowClearanceModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Branch Modal */}
      {showAddBranchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                <Building2 className="w-5 h-5 text-teal-400" />
                إضافة فرع جديد لمركز المبرزي (صنعاء)
              </h3>
              <button
                onClick={() => setShowAddBranchModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">اسم الفرع الجديد:</label>
                <input
                  type="text"
                  value={newBranchName}
                  onChange={(e) => setNewBranchName(e.target.value)}
                  placeholder="مثال: فرع شميلة / فرع الأصبحي"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">العنوان والموقع في صنعاء:</label>
                <input
                  type="text"
                  value={newBranchAddress}
                  onChange={(e) => setNewBranchAddress(e.target.value)}
                  placeholder="صنعاء - الشارع الرئيسي - جوار..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">تلفون الفرع:</label>
                  <input
                    type="text"
                    value={newBranchPhone}
                    onChange={(e) => setNewBranchPhone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono-numbers focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">واتساب الفرع:</label>
                  <input
                    type="text"
                    value={newBranchWhatsapp}
                    onChange={(e) => setNewBranchWhatsapp(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono-numbers focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={handleAddBranchSubmit}
                className="flex-1 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition-colors shadow-sm"
              >
                حفظ وإضافة الفرع
              </button>
              <button
                onClick={() => setShowAddBranchModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Employee Modal (Strictly linked to Branch) */}
      {showAddEmployeeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-teal-400" />
                <span>إضافة موظف جديد وربطه بالفرع</span>
              </h3>
              <button
                onClick={() => setShowAddEmployeeModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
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

              {/* MANDATORY BRANCH SELECTION */}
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
                <p className="text-[10px] text-slate-500 mt-1">
                  سيتم قيد مبيعات وعهدة هذا الموظف مباشرة ضمن تقارير هذا الفرع
                </p>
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
                  <label className="block text-slate-400 mb-1">تاريخ مباشرة العمل:</label>
                  <input
                    type="text"
                    value={newEmpHireDate}
                    onChange={(e) => setNewEmpHireDate(e.target.value)}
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
                  onClick={() => setShowAddEmployeeModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Branch Modal */}
      {editingBranch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-teal-400" />
                <span>تعديل بيانات الفرع: {editingBranch.name}</span>
              </h3>
              <button
                onClick={() => setEditingBranch(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEditBranch} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">اسم الفرع <span className="text-rose-400">*</span>:</label>
                <input
                  type="text"
                  required
                  value={editBranchName}
                  onChange={(e) => setEditBranchName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">العنوان والموقع في صنعاء <span className="text-rose-400">*</span>:</label>
                <input
                  type="text"
                  required
                  value={editBranchAddress}
                  onChange={(e) => setEditBranchAddress(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">تلفون الفرع:</label>
                  <input
                    type="text"
                    value={editBranchPhone}
                    onChange={(e) => setEditBranchPhone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono-numbers focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">واتساب الفرع:</label>
                  <input
                    type="text"
                    value={editBranchWhatsapp}
                    onChange={(e) => setEditBranchWhatsapp(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono-numbers focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">عدد كادر الموظفين:</label>
                  <input
                    type="number"
                    min={1}
                    value={editBranchStaff}
                    onChange={(e) => setEditBranchStaff(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono-numbers focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div className="flex items-center gap-2 pt-5">
                  <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                    <input
                      type="checkbox"
                      checked={editBranchIsMain}
                      onChange={(e) => setEditBranchIsMain(e.target.checked)}
                      className="rounded border-slate-700 text-teal-500 focus:ring-0"
                    />
                    <span>الفرع الرئيسي المعتمد ⭐</span>
                  </label>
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
                  onClick={() => setEditingBranch(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Branch Confirmation Modal */}
      {deletingBranch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-slate-900 border border-rose-900/50 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2 text-rose-400">
                <Trash2 className="w-5 h-5" />
                <span>تأكيد حذف الفرع</span>
              </h3>
              <button
                onClick={() => setDeletingBranch(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2 text-xs text-slate-300">
              <p>
                هل أنت متأكد من رغبتك في حذف الفرع التالي نهائياً من سجلات مركز المبرزي؟
              </p>
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                <p className="font-bold text-white text-sm">📍 {deletingBranch.name}</p>
                <p className="text-slate-400">{deletingBranch.address}</p>
                <p className="text-slate-500 font-mono">هاتف: {deletingBranch.phone} | واتساب: {deletingBranch.whatsapp}</p>
              </div>
              {deletingBranch.isMainBranch && (
                <div className="p-2.5 bg-amber-950/60 border border-amber-800 rounded-xl text-amber-300 text-[11px] flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>تنبيه: هذا هو الفرع الرئيسي للمركز. يرجى توخي الحذر عند حذفه.</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={handleConfirmDeleteBranch}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-colors shadow-sm"
              >
                تأكيد الحذف نهائياً
              </button>
              <button
                onClick={() => setDeletingBranch(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Employee Modal */}
      {editingEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-teal-400" />
                <span>تعديل بيانات الموظف: {editingEmployee.name}</span>
              </h3>
              <button
                onClick={() => setEditingEmployee(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEditEmployee} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">اسم الموظف الكامل <span className="text-rose-400">*</span>:</label>
                <input
                  type="text"
                  required
                  value={editEmpName}
                  onChange={(e) => setEditEmpName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">رقم الهاتف / الواتساب <span className="text-rose-400">*</span>:</label>
                <input
                  type="tel"
                  required
                  value={editEmpPhone}
                  onChange={(e) => setEditEmpPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-emerald-400 font-mono focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-teal-300 font-semibold mb-1">
                  الفرع المربوط به الموظف:
                </label>
                <select
                  value={editEmpBranch}
                  onChange={(e) => setEditEmpBranch(e.target.value)}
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
                    value={editEmpRole}
                    onChange={(e) => setEditEmpRole(e.target.value as SystemUserRole)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500 font-semibold"
                  >
                    <option value="sales_cashier">بائع / كاشير</option>
                    <option value="branch_supervisor">مشرف فرع (عهدة)</option>
                    <option value="almubarazi_admin">المبرزي (مدير كامل)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">الحالة:</label>
                  <select
                    value={editEmpStatus}
                    onChange={(e) => setEditEmpStatus(e.target.value as 'نشط' | 'في إجازة')}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500 font-semibold"
                  >
                    <option value="نشط">نشط</option>
                    <option value="في إجازة">في إجازة</option>
                  </select>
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
                  onClick={() => setEditingEmployee(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Employee Confirmation Modal */}
      {deletingEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-slate-900 border border-rose-900/50 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2 text-rose-400">
                <Trash2 className="w-5 h-5" />
                <span>تأكيد حذف الموظف</span>
              </h3>
              <button
                onClick={() => setDeletingEmployee(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2 text-xs text-slate-300">
              <p>
                هل أنت متأكد من رغبتك في حذف الموظف التالي من النظام؟
              </p>
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                <p className="font-bold text-white text-sm">👤 {deletingEmployee.name}</p>
                <p className="text-teal-400">📍 الفرع: {deletingEmployee.branch}</p>
                <p className="text-slate-400 font-mono">هاتف: {deletingEmployee.phone}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={handleConfirmDeleteEmployee}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-colors shadow-sm"
              >
                تأكيد الحذف
              </button>
              <button
                onClick={() => setDeletingEmployee(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Permissions Modal for Master Admin */}
      {customPermsEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-slate-900 border border-teal-500/50 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-teal-500/20 text-teal-400 flex items-center justify-center">
                  <Sliders className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-white">
                    تخصيص الصلاحيات والأمان: {customPermsEmployee.name}
                  </h3>
                  <span className="text-[10px] text-teal-300">📍 فرع: {customPermsEmployee.branch} ({customPermsEmployee.role})</span>
                </div>
              </div>
              <button
                onClick={() => setCustomPermsEmployee(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-slate-950 p-3 rounded-xl border border-slate-800">
              اختر الصلاحيات الممنوحة للموظف. عند إلغاء تحديد أي ميزة، تختفي واجهتها بالكامل من شاشة الموظف مع تعتيم أسعار التكلفة وهوامش الأرباح والأكواد البرمجية.
            </p>

            <form onSubmit={handleSaveCustomPerms} className="space-y-4 text-xs">
              <div className="space-y-2.5">
                <span className="font-bold text-slate-400 block text-[11px]">الأقسام والواجهات المتاحة للموظف:</span>

                {/* Sales */}
                <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 cursor-pointer">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={canAccessSales}
                      onChange={(e) => setCanAccessSales(e.target.checked)}
                      className="rounded border-slate-700 text-teal-500 focus:ring-0"
                    />
                    <div>
                      <span className="font-bold text-white block">قسم المبيعات ونقاط البيع POS</span>
                      <span className="text-[10px] text-slate-400">إصدار فواتير الزبائن وتسجيل المقبوضات</span>
                    </div>
                  </div>
                  <span className="text-[10px] text-emerald-400 font-bold">مسموح</span>
                </label>

                {/* Purchases */}
                <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 cursor-pointer">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={canAccessPurchases}
                      onChange={(e) => setCanAccessPurchases(e.target.checked)}
                      className="rounded border-slate-700 text-teal-500 focus:ring-0"
                    />
                    <div>
                      <span className="font-bold text-white block">قسم المشتريات ومستحقات الموردين والمعامل</span>
                      <span className="text-[10px] text-slate-400">إدخال فواتير توريد العدسات والإطارات</span>
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold ${canAccessPurchases ? 'text-emerald-400' : 'text-slate-500'}`}>
                    {canAccessPurchases ? 'مفعل' : 'محجوب'}
                  </span>
                </label>

                {/* Expenses */}
                <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 cursor-pointer">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={canAccessExpenses}
                      onChange={(e) => setCanAccessExpenses(e.target.checked)}
                      className="rounded border-slate-700 text-teal-500 focus:ring-0"
                    />
                    <div>
                      <span className="font-bold text-white block">قسم المصروفات والنثريات التشغيلية</span>
                      <span className="text-[10px] text-slate-400">تسجيل سندات الصرف النثري ومصاريف الفرع</span>
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold ${canAccessExpenses ? 'text-emerald-400' : 'text-slate-500'}`}>
                    {canAccessExpenses ? 'مفعل' : 'محجوب'}
                  </span>
                </label>

                {/* Insurance */}
                <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 cursor-pointer">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={canAccessInsurance}
                      onChange={(e) => setCanAccessInsurance(e.target.checked)}
                      className="rounded border-slate-700 text-teal-500 focus:ring-0"
                    />
                    <div>
                      <span className="font-bold text-white block">إدارة التأمين الصحي وموافقات الشركات</span>
                      <span className="text-[10px] text-slate-400">إدخال موافقات التأمين وتجهيز المطالبات</span>
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold ${canAccessInsurance ? 'text-emerald-400' : 'text-slate-500'}`}>
                    {canAccessInsurance ? 'مفعل' : 'محجوب'}
                  </span>
                </label>
              </div>

              {/* Strict Security Constraints */}
              <div className="p-3 bg-amber-950/40 border border-amber-800/80 rounded-2xl space-y-2">
                <span className="font-bold text-amber-300 block text-[11px] flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" />
                  <span>قيود الأمان التلقائية المطبقة على هذا الموظف:</span>
                </span>
                <ul className="text-[10px] text-slate-300 space-y-1 list-disc list-inside">
                  <li>🔒 <strong>حجب الأرباح والتكلفة:</strong> أسعار الجملة وهوامش الربح محجوبة بالكامل.</li>
                  <li>🔒 <strong>حجب التسويق والذكاء الاصطناعي AIDA:</strong> لا يمكنه الوصول لخطط واستراتيجيات الحملات.</li>
                  <li>🔒 <strong>حجب GitHub والأكواد:</strong> لا يملك أي وصول للمستودعات أو الأكواد البرمجية.</li>
                  <li>🔒 <strong>قفل السجلات المحاسبية:</strong> تُرحل السجلات بنهاية الدوام ولا تفتح إلا بإشعار المبرزي.</li>
                </ul>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition-colors shadow-sm"
                >
                  حفظ واعتماد الصلاحيات المخصصة
                </button>
                <button
                  type="button"
                  onClick={() => setCustomPermsEmployee(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Shift Relocation & Locking Confirmation Modal */}
      {relocatingEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-slate-900 border border-amber-500/50 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2 text-amber-400">
                <Lock className="w-5 h-5" />
                <span>ترحيل الوردية وإقفال السجلات اليومية</span>
              </h3>
              <button
                onClick={() => setRelocatingEmployee(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-300">
              <p>
                سيتم ترحيل كافة فواتير وسجلات الموظف <strong>{relocatingEmployee.name}</strong> لفرع <strong>{relocatingEmployee.branch}</strong> إلى الإدارة العامة والمحاسب العام.
              </p>
              
              <div className="p-3 bg-amber-950/50 border border-amber-800 rounded-xl text-amber-200 text-[11px] space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>تنبيه أمني وإداري:</span>
                </p>
                <p className="leading-relaxed">
                  بمجرد إتمام الترحيل، ستُقفل السجلات تلقائياً ولن يتمكن الموظف من تعديل بيانات العملاء أو الفواتير إلا عبر إرسال طلب تصريح إشعار مع كود OTP للمبرزي.
                </p>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">ملاحظات إغلاق الوردية:</label>
                <textarea
                  rows={2}
                  value={relocateShiftNotes}
                  onChange={(e) => setRelocateShiftNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-400 font-sans"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={handleConfirmRelocateShift}
                className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors shadow-sm"
              >
                تأكيد الترحيل وإقفال الوردية
              </button>
              <button
                onClick={() => setRelocatingEmployee(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Emergency Request Unlock Modal (Cashier to Al-Mabrzy) */}
      {requestingUnlockEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-slate-900 border border-indigo-500/50 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2 text-indigo-400">
                <Key className="w-5 h-5" />
                <span>طلب تصريح فتح السجلات المرحلة من المبرزي</span>
              </h3>
              <button
                onClick={() => setRequestingUnlockEmployee(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSendUnlockRequestSubmit} className="space-y-3 text-xs">
              <p className="text-slate-300 text-[11px] leading-relaxed">
                السجلات الحالية مرحلة ومقفلة بأمر الإدارة. لفتحها، يجب إدخال سبب رسمي وتوليد كود تحقق OTP لإرساله عبر الواتساب للمبرزي للاعتماد.
              </p>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-400">الموظف الطالب:</span>
                  <span className="text-white font-bold">{requestingUnlockEmployee.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">الفرع:</span>
                  <span className="text-teal-300 font-bold">{requestingUnlockEmployee.branch}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-800 font-mono-numbers">
                  <span className="text-amber-300 font-bold">رمز التحقق OTP:</span>
                  <span className="text-amber-400 font-black text-sm bg-amber-950/80 px-2.5 py-0.5 rounded border border-amber-800">
                    {generatedOtp}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">
                  سبب طلب فتح السجل المقفل <span className="text-rose-400">*</span>:
                </label>
                <textarea
                  required
                  rows={3}
                  value={requestUnlockReason}
                  onChange={(e) => setRequestUnlockReason(e.target.value)}
                  placeholder="مثال: تعديل قياس محور الاسطوانة (Cylinder) بناء على مراجعة الطبيب لفاتورة د. مروان..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-indigo-400 font-sans"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-sm"
                >
                  <Send className="w-4 h-4" />
                  <span>إرسال إشعار للمبرزي عبر واتساب</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRequestingUnlockEmployee(null)}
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
