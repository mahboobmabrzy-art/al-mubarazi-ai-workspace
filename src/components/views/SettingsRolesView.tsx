import React, { useState, useRef, useEffect } from 'react';
import {
  ShieldCheck,
  Building2,
  Phone,
  RotateCcw,
  CheckCircle2,
  UserCheck,
  Wallet,
  Landmark,
  Truck,
  Plus,
  Trash2,
  Edit2,
  Tag,
  Check,
  Coins,
  Users
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { NumericInput } from '../ui/NumericInput';
import { ConfirmDeleteModal } from '../ConfirmDeleteModal';
import {
  CenterInfo,
  UserRole,
  BranchItem,
  CashTillItem,
  BankAccountItem,
  BankDepositConfirmation,
  ExpenseCategoryItem,
  StaffMember,
  StaffShift,
  SupplierItem,
  CustomerGroupItem,
  CurrencyCode,
  CurrencyConfig
} from '../../types';
import {
  SalesPermissionsModal,
  SalesStaffPermissions,
  DEFAULT_SALES_PERMISSIONS
} from '../modals/SalesPermissionsModal';

export type SettingsSubTab = 'roles' | 'tills_banks' | 'customer_groups' | 'staff' | 'suppliers' | 'expenses_cats';

interface SettingsRolesViewProps {
  center: CenterInfo;
  currentUserRole: UserRole;
  onChangeUserRole: (role: UserRole) => void;
  onUpdateCenterInfo: (info: CenterInfo) => void;
  onResetDefaults: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  // Branches, Tills, Banks
  branches?: BranchItem[];
  cashTills?: CashTillItem[];
  bankAccounts?: BankAccountItem[];
  bankDeposits?: BankDepositConfirmation[];
  expenseCategories?: ExpenseCategoryItem[];
  currencies?: CurrencyConfig[];
  onAddBranch?: (b: BranchItem) => void;
  onUpdateBranch?: (b: BranchItem) => void;
  onDeleteBranch?: (id: string) => void;
  onAddCashTill?: (t: CashTillItem) => void;
  onUpdateCashTill?: (t: CashTillItem) => void;
  onDeleteCashTill?: (id: string) => void;
  onAddBankAccount?: (a: BankAccountItem) => void;
  onUpdateBankAccount?: (a: BankAccountItem) => void;
  onDeleteBankAccount?: (id: string) => void;
  onAddExpenseCategory?: (c: ExpenseCategoryItem) => void;
  onUpdateExpenseCategory?: (c: ExpenseCategoryItem) => void;
  onDeleteExpenseCategory?: (id: string) => void;
  onRegisterTillVariance?: (tillName: string, expected: number, actual: number, note: string) => void;
  // Staff
  staff?: StaffMember[];
  onAddStaff?: (s: StaffMember) => void;
  onUpdateStaff?: (s: StaffMember) => void;
  // Suppliers
  suppliers?: SupplierItem[];
  onAddSupplier?: (s: SupplierItem) => void;
  onDeleteSupplier?: (id: string) => void;
  // Customer Groups
  customerGroups?: CustomerGroupItem[];
  onAddCustomerGroup?: (g: CustomerGroupItem) => void;
  onUpdateCustomerGroup?: (g: CustomerGroupItem) => void;
  onDeleteCustomerGroup?: (id: string) => void;
  onOpenAttendanceView?: () => void;
}

export const SettingsRolesView: React.FC<SettingsRolesViewProps> = ({
  center,
  currentUserRole,
  onChangeUserRole,
  onUpdateCenterInfo,
  onResetDefaults,
  onShowToast,
  branches = [],
  cashTills = [],
  bankAccounts = [],
  expenseCategories = [],
  currencies = [
    { code: 'YER', name: 'ريال يمني', symbol: 'ر.ي', rateToYER: 1, isBase: true },
    { code: 'SAR', name: 'ريال سعودي', symbol: 'ر.س', rateToYER: 140 },
    { code: 'USD', name: 'دولار أمريكي', symbol: '$', rateToYER: 535 }
  ],
  onAddBranch,
  onUpdateBranch,
  onDeleteBranch,
  onAddCashTill,
  onUpdateCashTill,
  onDeleteCashTill,
  onAddBankAccount,
  onUpdateBankAccount,
  onDeleteBankAccount,
  onAddExpenseCategory,
  onUpdateExpenseCategory,
  onDeleteExpenseCategory,
  onRegisterTillVariance,
  staff = [],
  onAddStaff,
  onUpdateStaff,
  suppliers = [],
  onAddSupplier,
  onDeleteSupplier,
  customerGroups = [],
  onAddCustomerGroup,
  onUpdateCustomerGroup,
  onDeleteCustomerGroup,
  onOpenAttendanceView
}) => {
  const [activeSubTab, setActiveSubTab] = useState<SettingsSubTab>('roles');
  const subContentRef = useRef<HTMLDivElement>(null);

  const handleSelectSubTab = (tabId: SettingsSubTab) => {
    setActiveSubTab(tabId);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      requestAnimationFrame(() => {
        subContentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
  };

  // Non-blocking confirmation modal state (replaces window.confirm)
  const [deleteTarget, setDeleteTarget] = useState<{
    title: string;
    itemName: string;
    warningText?: string;
    onConfirm: () => void;
  } | null>(null);

  // Center Details Form State
  const [centerName, setCenterName] = useState(center.name);
  const [centerShortName, setCenterShortName] = useState(center.shortName || center.name);
  const [centerCity, setCenterCity] = useState(center.city || 'صنعاء');
  const [centerAddress, setCenterAddress] = useState(center.address);
  const [centerPhone, setCenterPhone] = useState(center.phone);
  const [centerWhatsapp, setCenterWhatsapp] = useState(center.whatsapp);
  const [workingHours, setWorkingHours] = useState(center.workingHours);

  useEffect(() => {
    setCenterName(center.name);
    setCenterShortName(center.shortName || center.name);
    setCenterCity(center.city || 'صنعاء');
    setCenterAddress(center.address);
    setCenterPhone(center.phone);
    setCenterWhatsapp(center.whatsapp);
    setWorkingHours(center.workingHours);
  }, [center]);

  // Helper to get currency rate & symbol
  const getCurrencyMeta = (code: CurrencyCode) => {
    const found = currencies.find((c) => c.code === code);
    if (found) return found;
    if (code === 'SAR') return { code: 'SAR' as CurrencyCode, name: 'ريال سعودي', symbol: 'ر.س', rateToYER: 140 };
    if (code === 'USD') return { code: 'USD' as CurrencyCode, name: 'دولار أمريكي', symbol: '$', rateToYER: 535 };
    return { code: 'YER' as CurrencyCode, name: 'ريال يمني', symbol: 'ر.ي', rateToYER: 1 };
  };

  // Branch Modal State
  const [showBranchModal, setShowBranchModal] = useState(false);
  const [editingBranch, setEditingBranch] = useState<BranchItem | null>(null);
  const [branchName, setBranchName] = useState('');
  const [branchCode, setBranchCode] = useState('');
  const [branchCity, setBranchCity] = useState(center.city || 'صنعاء');
  const [branchAddress, setBranchAddress] = useState('');
  const [branchPhone, setBranchPhone] = useState(center.phone || '');
  const [branchIsMain, setBranchIsMain] = useState(false);

  // Modals state
  const [showResetConfirmModal, setShowResetConfirmModal] = useState(false);
  const [showSalesPermsModal, setShowSalesPermsModal] = useState(false);

  // Sales permissions
  const [salesPermissions, setSalesPermissions] = useState<SalesStaffPermissions>(() => {
    try {
      const saved = localStorage.getItem('sada_sales_permissions');
      return saved ? JSON.parse(saved) : DEFAULT_SALES_PERMISSIONS;
    } catch {
      return DEFAULT_SALES_PERMISSIONS;
    }
  });

  // Till Modal State (Multi-currency opening balances)
  const [showTillModal, setShowTillModal] = useState(false);
  const [editingTill, setEditingTill] = useState<CashTillItem | null>(null);
  const [tillName, setTillName] = useState('');
  const [tillBranchId, setTillBranchId] = useState(branches[0]?.id || 'br-mabarzi-main');
  const [tillCustodian, setTillCustodian] = useState('');
  const [tillCurrency, setTillCurrency] = useState<CurrencyCode>('YER');
  const [tillBalance, setTillBalance] = useState<number>(0);
  const [tillUseMultiSplit, setTillUseMultiSplit] = useState<boolean>(false);
  const [tillBalYER, setTillBalYER] = useState<number>(0);
  const [tillBalSAR, setTillBalSAR] = useState<number>(0);
  const [tillBalUSD, setTillBalUSD] = useState<number>(0);

  // Bank Account Modal State (Multi-currency opening balances)
  const [showBankModal, setShowBankModal] = useState(false);
  const [editingBank, setEditingBank] = useState<BankAccountItem | null>(null);
  const [bankName, setBankName] = useState('بنك الكريمي للتمويل الأصغر الإسلامي');
  const [bankAccNumber, setBankAccNumber] = useState('');
  const [bankHolder, setBankHolder] = useState(center.name);
  const [bankBranch, setBankBranch] = useState(`${center.city || 'صنعاء'} - الرئيسي`);
  const [bankCurrency, setBankCurrency] = useState<CurrencyCode>('YER');
  const [bankBalance, setBankBalance] = useState<number>(0);
  const [bankUseMultiSplit, setBankUseMultiSplit] = useState<boolean>(false);
  const [bankBalYER, setBankBalYER] = useState<number>(0);
  const [bankBalSAR, setBankBalSAR] = useState<number>(0);
  const [bankBalUSD, setBankBalUSD] = useState<number>(0);

  // Staff Modal State
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [staffName, setStaffName] = useState('');
  const [staffProfession, setStaffProfession] = useState('أخصائي بصريات وفاحص نظر');
  const [staffHireDate, setStaffHireDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [staffCommissionPercentage, setStaffCommissionPercentage] = useState<number>(5);
  const [staffRole, setStaffRole] = useState<UserRole>('sales');
  const [staffRoleLabel, setStaffRoleLabel] = useState('مسؤول مبيعات وكاشير');
  const [staffBranchId, setStaffBranchId] = useState(branches[0]?.id || 'br-mabarzi-main');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffSalary, setStaffSalary] = useState<number>(180000);
  const [staffShift, setStaffShift] = useState<StaffShift>('دوام كامل');
  const [staffHours, setStaffHours] = useState('9:00 ص - 9:00 م');
  const [staffAdvanceLimit, setStaffAdvanceLimit] = useState<number>(60000);

  // Supplier Modal State
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [supName, setSupName] = useState('');
  const [supCompany, setSupCompany] = useState('');
  const [supCategory, setSupCategory] = useState<SupplierItem['category']>('عدسات طبية ورقمية');
  const [supPhone, setSupPhone] = useState('');
  const [supCity, setSupCity] = useState('صنعاء - شارع الزبيري');
  const [supNotes, setSupNotes] = useState('');

  // Customer Group Modal State
  const [showCustomerGroupModal, setShowCustomerGroupModal] = useState(false);
  const [editingCustomerGroup, setEditingCustomerGroup] = useState<CustomerGroupItem | null>(null);
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [groupDiscount, setGroupDiscount] = useState<number>(0);
  const [groupBranchId, setGroupBranchId] = useState<string>('all');

  // Expense Category Modal State
  const [showExpCatModal, setShowExpCatModal] = useState(false);
  const [editingExpCat, setEditingExpCat] = useState<ExpenseCategoryItem | null>(null);
  const [expCatName, setExpCatName] = useState('');
  const [expCatDesc, setExpCatDesc] = useState('');

  // Till Variance Check State
  const [showVarianceModal, setShowVarianceModal] = useState(false);
  const [varianceTillName, setVarianceTillName] = useState(cashTills[0]?.name || '');
  const [expectedBalance, setExpectedBalance] = useState<number>(0);
  const [actualBalance, setActualBalance] = useState<number>(0);
  const [varianceNote, setVarianceNote] = useState('');

  // Roles Matrix Data
  const ROLES_INFO: {
    role: UserRole;
    name: string;
    description: string;
    badgeColor: string;
    permissions: string[];
  }[] = [
    {
      role: 'admin',
      name: 'مدير عام ومحاسب مالي (Full Admin)',
      description: 'صلاحيات عليا شاملة لكافة التقارير المالية، الفواتير، الموردين، وإدارة الفروع والموظفين.',
      badgeColor: 'emerald',
      permissions: [
        'الوصول الكامل لكافة التقارير المالية والأرباح',
        'إصدار وتعديل وحذف فواتير المبيعات وسندات القبض',
        'إدارة أرصدة الصناديق والمصارف وسداد الموردين',
        'إدارة فروع المركز وإضافة المستخدمين وتعيين الصلاحيات',
        'تعديل أسعار المنتجات وتحديد نسب الخصم'
      ]
    },
    {
      role: 'branch_manager',
      name: 'مدير فرع (Branch Manager)',
      description: 'إشراف كامل على مبيعات وصندوق وعملاء وفحوصات الفرع التابع له.',
      badgeColor: 'sky',
      permissions: [
        'متابعة مبيعات وحركة صندوق الفرع اليومية',
        'إصدار الفواتير وسندات القبض ومتابعة المتبقي',
        'إدارة سجلات العملاء والفحوصات الطبية',
        'متابعة طلبات ورشة الصيانة وقص العدسات للفرع'
      ]
    },
    {
      role: 'sales',
      name: 'موظف مبيعات وكاشير (Sales Specialist)',
      description: 'تسجيل طلبات الزبائن وإصدار الفواتير والقبض الفوري دون صلاحية لحذف السجلات.',
      badgeColor: 'amber',
      permissions: [
        'إصدار فواتير البيع واحتساب الأقساط والخصومات',
        'تسجيل العملاء الجدد والبحث في سجلاتهم',
        'طباعة السند الحراري وإرسال إشعار واتساب للعميل',
        'قفل الصندوق اليومي وتسليمه لمدير الفرع'
      ]
    },
    {
      role: 'technician',
      name: 'فني ورشة وفاحص سريري (Lab & Clinical Technician)',
      description: 'إجراء فحوصات النظر والسمع وتجهيز العدسات ومتابعة أوامر صيانة النظارات والسماعات.',
      badgeColor: 'purple',
      permissions: [
        'تسجيل قياسات النظر الكمبيوتري (Auto-Refraction)',
        'تسجيل تخطيط السمع (Audiometry) وتوصيات السماعات',
        'إدارة أوامر صيانة الورشة وتحديث حالتها (جاهز/بالورشة)',
        'قيد مصروفات قص وتجهيز العدسات'
      ]
    }
  ];

  const handleSaveCenterInfo = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: CenterInfo = {
      ...center,
      name: centerName.trim() || center.name,
      shortName: centerShortName.trim() || centerName.trim() || center.shortName,
      city: centerCity.trim() || center.city,
      address: centerAddress.trim(),
      phone: centerPhone.trim(),
      whatsapp: centerWhatsapp.trim(),
      workingHours: workingHours.trim()
    };
    onUpdateCenterInfo(updated);
    onShowToast('تم حفظ وتحديث بيانات المركز في جميع واجهات النظام وفواتيره فوراً', 'success');
  };

  // Submit Branch
  const handleSaveBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchName.trim()) return;
    if (editingBranch && onUpdateBranch) {
      onUpdateBranch({
        ...editingBranch,
        name: branchName.trim(),
        code: branchCode.trim() || editingBranch.code,
        city: branchCity.trim() || center.city || 'صنعاء',
        address: branchAddress.trim() || editingBranch.address,
        phone: branchPhone.trim() || center.phone,
        isMain: branchIsMain
      });
      onShowToast(`تم تحديث الفرع: ${branchName}`, 'success');
    } else if (onAddBranch) {
      const newBranch: BranchItem = {
        id: `br-${Date.now()}`,
        name: branchName.trim(),
        code: branchCode.trim() || `BR-${Math.floor(10 + Math.random() * 90)}`,
        city: branchCity.trim() || center.city || 'صنعاء',
        address: branchAddress.trim() || center.address,
        phone: branchPhone.trim() || center.phone,
        isMain: branchIsMain
      };
      onAddBranch(newBranch);
    }
    setShowBranchModal(false);
    setEditingBranch(null);
  };

  // Compute YER & multi-currency metadata helper
  const buildCurrencyPayload = (
    useSplit: boolean,
    primaryCurrency: CurrencyCode,
    primaryAmt: number,
    splitYER: number,
    splitSAR: number,
    splitUSD: number
  ) => {
    const sarRate = getCurrencyMeta('SAR').rateToYER;
    const usdRate = getCurrencyMeta('USD').rateToYER;

    if (useSplit) {
      const totalYER = Math.round(splitYER + splitSAR * sarRate + splitUSD * usdRate);
      const balances: Partial<Record<CurrencyCode, number>> = {};
      if (splitYER > 0) balances.YER = splitYER;
      if (splitSAR > 0) balances.SAR = splitSAR;
      if (splitUSD > 0) balances.USD = splitUSD;
      const dominant: CurrencyCode =
        splitSAR > 0 && splitYER === 0 && splitUSD === 0
          ? 'SAR'
          : splitUSD > 0 && splitYER === 0 && splitSAR === 0
          ? 'USD'
          : 'YER';
      return {
        currency: dominant,
        currentBalanceYER: totalYER,
        openingBalanceInCurrency: dominant === 'YER' ? totalYER : (balances[dominant] || 0),
        currentBalanceInCurrency: dominant === 'YER' ? totalYER : (balances[dominant] || 0),
        currencyBalances: balances
      };
    }

    const meta = getCurrencyMeta(primaryCurrency);
    const totalYER = Math.round(primaryAmt * meta.rateToYER);
    return {
      currency: primaryCurrency,
      currentBalanceYER: totalYER,
      openingBalanceInCurrency: primaryAmt,
      currentBalanceInCurrency: primaryAmt,
      currencyBalances: { [primaryCurrency]: primaryAmt } as Partial<Record<CurrencyCode, number>>
    };
  };

  // Submit Till
  const handleSaveTill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tillName.trim()) return;
    const b = branches.find((item) => item.id === tillBranchId) || branches[0];
    const payload = buildCurrencyPayload(
      tillUseMultiSplit,
      tillCurrency,
      tillBalance,
      tillBalYER,
      tillBalSAR,
      tillBalUSD
    );

    if (editingTill && onUpdateCashTill) {
      onUpdateCashTill({
        ...editingTill,
        name: tillName.trim(),
        branchId: b ? b.id : editingTill.branchId,
        branchName: b ? b.name : editingTill.branchName,
        custodianName: tillCustodian.trim() || 'أمين الصندوق',
        ...payload
      });
    } else if (onAddCashTill) {
      const newTill: CashTillItem = {
        id: `till-${Date.now()}`,
        name: tillName.trim(),
        branchId: b ? b.id : branches[0]?.id || 'br-main',
        branchName: b ? b.name : branches[0]?.name || center.name,
        custodianName: tillCustodian.trim() || 'أمين الصندوق',
        ...payload
      };
      onAddCashTill(newTill);
    }
    setShowTillModal(false);
    setEditingTill(null);
  };

  // Submit Bank
  const handleSaveBank = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankAccNumber.trim()) return;
    const payload = buildCurrencyPayload(
      bankUseMultiSplit,
      bankCurrency,
      bankBalance,
      bankBalYER,
      bankBalSAR,
      bankBalUSD
    );

    if (editingBank && onUpdateBankAccount) {
      onUpdateBankAccount({
        ...editingBank,
        bankName,
        accountNumber: bankAccNumber.trim(),
        accountHolder: bankHolder.trim() || center.name,
        branchName: bankBranch.trim(),
        ...payload
      });
    } else if (onAddBankAccount) {
      const newBank: BankAccountItem = {
        id: `bank-${Date.now()}`,
        bankName,
        accountNumber: bankAccNumber.trim(),
        accountHolder: bankHolder.trim() || center.name,
        branchName: bankBranch.trim() || `${center.city || 'صنعاء'}`,
        ...payload
      };
      onAddBankAccount(newBank);
    }
    setShowBankModal(false);
    setEditingBank(null);
  };

  // Submit Staff
  const handleSaveStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName.trim()) return;
    const b = branches.find((item) => item.id === staffBranchId) || branches[0];
    if (editingStaff && onUpdateStaff) {
      onUpdateStaff({
        ...editingStaff,
        name: staffName.trim(),
        role: staffRole,
        roleLabel: staffRoleLabel,
        profession: staffProfession.trim() || staffRoleLabel,
        hireDate: staffHireDate || new Date().toISOString().slice(0, 10),
        branchId: b ? b.id : editingStaff.branchId,
        branchName: b ? b.name : editingStaff.branchName,
        phone: staffPhone.trim(),
        salaryYER: staffSalary,
        baseSalaryYER: staffSalary,
        commissionPercentage: staffCommissionPercentage,
        shift: staffShift,
        workingHours: staffHours,
        maxAdvanceLimitYER: staffAdvanceLimit
      });
      onShowToast(`تم تحديث بيانات الموظف: ${staffName}`, 'success');
    } else if (onAddStaff) {
      const newStaff: StaffMember = {
        id: `staff-${Date.now()}`,
        name: staffName.trim(),
        role: staffRole,
        roleLabel: staffRoleLabel,
        profession: staffProfession.trim() || staffRoleLabel,
        hireDate: staffHireDate || new Date().toISOString().slice(0, 10),
        branchId: b ? b.id : 'br-mabarzi-main',
        branchName: b ? b.name : 'المركز الرئيسي - شارع الزبيري',
        phone: staffPhone.trim() || '770000000',
        salaryYER: staffSalary,
        baseSalaryYER: staffSalary,
        commissionPercentage: staffCommissionPercentage,
        shift: staffShift,
        workingHours: staffHours,
        maxAdvanceLimitYER: staffAdvanceLimit,
        currentAdvanceBalanceYER: 0,
        active: true
      };
      onAddStaff(newStaff);
      onShowToast(`تم تسجيل الموظف الجديد: ${newStaff.name}`, 'success');
    }
    setShowStaffModal(false);
    setEditingStaff(null);
  };

  // Submit Supplier
  const handleSaveSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName.trim()) return;
    if (onAddSupplier) {
      const newSup: SupplierItem = {
        id: `sup-${Date.now()}`,
        name: supName.trim(),
        company: supCompany.trim() || supName.trim(),
        category: supCategory,
        phone: supPhone.trim() || '771122334',
        city: supCity.trim() || 'صنعاء',
        balanceDueYER: 0,
        notes: supNotes.trim()
      };
      onAddSupplier(newSup);
      onShowToast(`تمت إضافة المورد الجديد: ${newSup.name}`, 'success');
    }
    setShowSupplierModal(false);
    setSupName('');
    setSupCompany('');
    setSupPhone('');
    setSupNotes('');
  };

  // Submit Expense Category
  const handleSaveExpCat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expCatName.trim()) return;
    if (editingExpCat && onUpdateExpenseCategory) {
      onUpdateExpenseCategory({
        ...editingExpCat,
        name: expCatName.trim(),
        description: expCatDesc.trim()
      });
      onShowToast(`تم تحديث بند المصروف: ${expCatName}`, 'success');
    } else if (onAddExpenseCategory) {
      const newCat: ExpenseCategoryItem = {
        id: `exp-cat-${Date.now()}`,
        name: expCatName.trim(),
        description: expCatDesc.trim()
      };
      onAddExpenseCategory(newCat);
      onShowToast(`تمت إضافة بند المصروف الجديد: ${newCat.name}`, 'success');
    }
    setShowExpCatModal(false);
    setEditingExpCat(null);
    setExpCatName('');
    setExpCatDesc('');
  };

  // Submit Customer Group
  const handleSaveCustomerGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    const b = branches.find((item) => item.id === groupBranchId);
    if (editingCustomerGroup && onUpdateCustomerGroup) {
      onUpdateCustomerGroup({
        ...editingCustomerGroup,
        name: groupName.trim(),
        branchId: groupBranchId,
        branchName: groupBranchId === 'all' ? 'كافة الفروع' : (b ? b.name : 'كافة الفروع'),
        discountPercentage: groupDiscount,
        description: groupDesc.trim() || 'فئة عملاء معتمدة'
      });
      onShowToast(`تم تحديث فئة العملاء: ${groupName}`, 'success');
    } else if (onAddCustomerGroup) {
      const newG: CustomerGroupItem = {
        id: `grp-${Date.now()}`,
        name: groupName.trim(),
        branchId: groupBranchId,
        branchName: groupBranchId === 'all' ? 'كافة الفروع' : (b ? b.name : 'كافة الفروع'),
        discountPercentage: groupDiscount,
        description: groupDesc.trim() || 'فئة عملاء معتمدة'
      };
      onAddCustomerGroup(newG);
      onShowToast(`تمت إضافة فئة العملاء الجديدة: ${newG.name}`, 'success');
    }
    setShowCustomerGroupModal(false);
    setEditingCustomerGroup(null);
    setGroupName('');
    setGroupDesc('');
    setGroupDiscount(0);
    setGroupBranchId('all');
  };

  // Submit Till Variance
  const handleRecordVariance = (e: React.FormEvent) => {
    e.preventDefault();
    if (onRegisterTillVariance) {
      onRegisterTillVariance(varianceTillName, expectedBalance, actualBalance, varianceNote);
      setShowVarianceModal(false);
      setVarianceNote('');
    }
  };

  return (
    <div className="space-y-5 pb-28 sm:pb-12 text-right touch-pan-y">
      {/* 5-Tab Sub-Navigation for Settings Module */}
      <div className="bg-[#1e293b] p-3 sm:p-4 rounded-3xl border border-[#334155] shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-700/80">
          <div>
            <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
              <span className="text-sky-400">⚙️</span>
              <span>مركز الإعدادات والصلاحيات وإدارة المنظومة</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              إدارة الصلاحيات، الصناديق والبنوك، الموظفين، الموردين، وتصنيفات المصروفات
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-sky-300 bg-sky-950/70 border border-sky-600/30 px-3 py-1 rounded-xl">
              {center.name} ({center.city || 'صنعاء'})
            </span>
          </div>
        </div>

        {/* 6 Distinct Sub-Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5 sm:gap-2 pt-3">
          {[
            { id: 'roles', label: '🛡️ الصلاحيات والمركز', short: 'الصلاحيات' },
            { id: 'tills_banks', label: '🏦 الصناديق والبنوك', short: 'الصناديق/البنوك' },
            { id: 'customer_groups', label: '👥 فئات ومجموعات العملاء', short: 'فئات العملاء' },
            { id: 'staff', label: '👨‍💼 الموظفون والكوادر', short: 'الموظفون' },
            { id: 'suppliers', label: '🚚 دليل الموردين', short: 'الموردون' },
            { id: 'expenses_cats', label: '🏷️ بنود المصروفات', short: 'بنود المصروفات' }
          ].map((tab) => {
            const isSelected = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectSubTab(tab.id as SettingsSubTab)}
                className={`min-h-[48px] py-2 px-2 rounded-2xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 text-center touch-manipulation select-none ${
                  isSelected
                    ? 'bg-gradient-to-r from-sky-600 to-teal-500 text-white shadow-md shadow-sky-600/30 ring-2 ring-sky-300/40'
                    : 'bg-slate-900/90 hover:bg-slate-800 text-slate-300 border border-slate-700/80'
                }`}
              >
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div ref={subContentRef} className="scroll-mt-20">
      {/* ========================================================= */}
      {/* 1. ROLES & CENTER INFO TAB                                */}
      {/* ========================================================= */}
      {activeSubTab === 'roles' && (
        <div className="space-y-5 animate-fade-in">
          {/* Role Switcher & Matrix */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-3 gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-sky-400" />
                <div>
                  <h3 className="font-bold text-white text-base">
                    مصفوفة الصلاحيات وتبديل المستخدم النشط
                  </h3>
                  <p className="text-xs text-slate-400">نظام إدارة الأدوار والوصول (RBAC)</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSalesPermsModal(true)}
                className="py-2 px-3.5 bg-gradient-to-r from-amber-600 to-teal-500 hover:from-amber-500 hover:to-teal-400 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-2 transition cursor-pointer active:scale-95 self-start sm:self-auto touch-manipulation"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>إدارة صلاحيات موظفي المبيعات الحية</span>
              </button>
            </div>

            <p className="text-xs text-slate-400">
              اختر الصلاحية أدناه لمعاينة وتجربة واجهة النظام كما تظهر لكل فئة من موظفي المركز:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {ROLES_INFO.map((r) => {
                const isSelected = currentUserRole === r.role;
                return (
                  <button
                    key={r.role}
                    type="button"
                    onClick={() => {
                      onChangeUserRole(r.role);
                      onShowToast(`تم تبديل الصلاحية النشطة إلى: ${r.name}`, 'info');
                    }}
                    className={`w-full text-right p-4 rounded-2xl border transition cursor-pointer flex flex-col justify-between space-y-3 touch-manipulation select-none active:scale-[0.99] ${
                      isSelected
                        ? 'bg-sky-950/30 border-sky-500 shadow-md shadow-sky-600/10'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="w-full">
                      <div className="flex items-center justify-between mb-1.5 gap-2">
                        <span className="font-bold text-white text-sm flex items-center gap-1.5">
                          {isSelected && <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" />}
                          <span>{r.name}</span>
                        </span>
                        <Badge variant={r.badgeColor as any}>
                          {isSelected ? 'الصلاحية النشطة' : 'انقر للتبديل'}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-400 mb-2">{r.description}</p>

                      <div className="space-y-1 bg-slate-900/80 p-2.5 rounded-xl border border-slate-800/80 text-[11px] text-slate-300">
                        {r.permissions.map((perm, idx) => (
                          <div key={idx} className="flex items-center gap-1.5">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                            <span>{perm}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Center Details */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-teal-400" />
                <h3 className="font-bold text-white text-base">بيانات المركز والتواصل</h3>
              </div>
              <span className="text-xs text-slate-400">تظهر على الفواتير والسندات وإشعارات الواتساب</span>
            </div>

            <form onSubmit={handleSaveCenterInfo} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">اسم المركز / المنشأة الرسمي:</label>
                  <input
                    type="text"
                    value={centerName}
                    onChange={(e) => setCenterName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-bold"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">الاسم المختصر (الشعار العلوي والتبويب):</label>
                  <input
                    type="text"
                    value={centerShortName}
                    onChange={(e) => setCenterShortName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">المدينة / المنطقة:</label>
                  <input
                    type="text"
                    value={centerCity}
                    onChange={(e) => setCenterCity(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">العنوان الرئيسي:</label>
                  <input
                    type="text"
                    value={centerAddress}
                    onChange={(e) => setCenterAddress(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">هاتف الاتصال:</label>
                  <input
                    type="text"
                    value={centerPhone}
                    onChange={(e) => setCenterPhone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">رقم الواتساب الرسمي:</label>
                  <input
                    type="text"
                    value={centerWhatsapp}
                    onChange={(e) => setCenterWhatsapp(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">أوقات وساعات الدوام:</label>
                <input
                  type="text"
                  value={workingHours}
                  onChange={(e) => setWorkingHours(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="flex justify-end pt-2 border-t border-slate-800">
                <button
                  type="submit"
                  className="py-2.5 px-6 bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-500 text-white font-bold rounded-xl text-xs shadow-md transition cursor-pointer"
                >
                  حفظ وتعميم التعديلات فوراً
                </button>
              </div>
            </form>
          </div>

          {/* Dynamic Branches Management inside Settings */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 gap-2">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-sky-400" />
                <div>
                  <h3 className="font-bold text-white text-base">الفروع المعتمدة ({branches.length})</h3>
                  <p className="text-xs text-slate-400">تنعكس الإضافات والتعديلات فوراً في قوائم الفواتير والموظفين والصناديق</p>
                </div>
              </div>

              {onAddBranch && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingBranch(null);
                    setBranchName('');
                    setBranchCode('');
                    setBranchCity(center.city || 'صنعاء');
                    setBranchAddress(center.address || '');
                    setBranchPhone(center.phone || '');
                    setBranchIsMain(false);
                    setShowBranchModal(true);
                  }}
                  className="py-1.5 px-3.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ إضافة فرع</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {branches.map((b) => (
                <div
                  key={b.id}
                  className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 hover:border-sky-500/40 transition space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-white text-sm">{b.name}</h4>
                      <span className="text-[10px] font-mono text-slate-400">{b.code} • {b.city}</span>
                    </div>
                    {b.isMain && <Badge variant="sky">رئيسي</Badge>}
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">{b.address}</p>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800/70">
                    <span className="font-mono">{b.phone}</span>
                    <div className="flex items-center gap-1">
                      {onUpdateBranch && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBranch(b);
                            setBranchName(b.name);
                            setBranchCode(b.code);
                            setBranchCity(b.city);
                            setBranchAddress(b.address);
                            setBranchPhone(b.phone);
                            setBranchIsMain(!!b.isMain);
                            setShowBranchModal(true);
                          }}
                          className="p-1 hover:text-sky-400 text-slate-400 cursor-pointer"
                          title="تعديل الفرع"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {onDeleteBranch && branches.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({
                              title: 'تأكيد حذف الفرع',
                              itemName: b.name,
                              warningText: 'سيتم إزالة هذا الفرع من كافة القوائم المنسدلة فوراً.',
                              onConfirm: () => onDeleteBranch(b.id)
                            })
                          }
                          className="p-1 hover:text-rose-400 text-slate-400 cursor-pointer"
                          title="حذف الفرع"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* System Defaults & Reset */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-4 sm:p-5 flex items-center justify-between gap-4">
            <div>
              <h4 className="font-bold text-white text-sm">استعادة البيانات الافتراضية للنظام</h4>
              <p className="text-xs text-slate-500 mt-0.5">
                إعادة تهيئة نماذج الفواتير التجريبية والفروع ومجموعات العملاء لنظام {center.name}.
              </p>
            </div>

            <button
              onClick={() => {
                if (currentUserRole !== 'admin') {
                  onShowToast('عذراً: استعادة ضبط النظام محصورة حصرياً بالمدير العام والمحاسب المالي', 'error');
                  return;
                }
                setShowResetConfirmModal(true);
              }}
              className="py-2 px-3.5 bg-rose-600/10 hover:bg-rose-600/20 text-rose-400 border border-rose-500/20 font-bold rounded-xl text-xs transition cursor-pointer flex items-center gap-1.5 shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>استعادة الضبط</span>
            </button>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. TILLS & BANKS MANAGEMENT TAB                          */}
      {/* ========================================================= */}
      {activeSubTab === 'tills_banks' && (
        <div className="space-y-5 animate-fade-in">
          {/* Cash Tills Section */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Wallet className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="font-bold text-white text-base">الصناديق النقدية (الكاشير والورشة)</h3>
                  <p className="text-xs text-slate-400">إدارة صناديق {center.shortName || center.name} ({center.city || 'صنعاء'})</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowVarianceModal(true)}
                  className="py-1.5 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                >
                  <span>كشف فروقات الصندوق</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingTill(null);
                    setTillName('');
                    setTillBranchId(branches[0]?.id || 'br-mabarzi-main');
                    setTillCustodian('');
                    setTillCurrency('YER');
                    setTillBalance(0);
                    setTillUseMultiSplit(false);
                    setTillBalYER(0);
                    setTillBalSAR(0);
                    setTillBalUSD(0);
                    setShowTillModal(true);
                  }}
                  className="py-1.5 px-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ صندوق جديد</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {cashTills.map((till) => {
                const curCode = till.currency || 'YER';
                const curMeta = getCurrencyMeta(curCode);
                const nativeBal = till.currentBalanceInCurrency ?? till.currentBalanceYER;
                const splitEntries = till.currencyBalances
                  ? (Object.entries(till.currencyBalances) as [CurrencyCode, number][]).filter(([, v]) => (v || 0) > 0)
                  : [];
                return (
                <div
                  key={till.id}
                  className="p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-emerald-500/40 transition space-y-2.5"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-white text-sm">{till.name}</h4>
                      <p className="text-[11px] text-slate-400">{till.branchName}</p>
                    </div>
                    <span className="text-[10px] bg-emerald-500/15 text-emerald-400 px-2 py-0.5 rounded-full font-mono">
                      {curCode}
                    </span>
                  </div>

                  <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800/80 space-y-1.5 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">الرصيد الدفتري:</span>
                      <div className="text-left">
                        <span className="font-mono font-bold text-emerald-400 text-sm block">
                          {curCode !== 'YER'
                            ? `${nativeBal.toLocaleString()} ${curMeta.symbol}`
                            : `${till.currentBalanceYER.toLocaleString()} ر.ي`}
                        </span>
                        {curCode !== 'YER' && (
                          <span className="font-mono text-[10px] text-slate-400">
                            ≈ {till.currentBalanceYER.toLocaleString()} ر.ي
                          </span>
                        )}
                      </div>
                    </div>
                    {splitEntries.length > 1 && (
                      <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-800/70">
                        {splitEntries.map(([code, amt]) => (
                          <span key={code} className="text-[10px] font-mono bg-slate-950 px-1.5 py-0.5 rounded text-sky-300 border border-slate-800">
                            {(amt || 0).toLocaleString()} {getCurrencyMeta(code).symbol}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <span>أمين الصندوق: {till.custodianName}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTill(till);
                          setTillName(till.name);
                          setTillBranchId(till.branchId);
                          setTillCustodian(till.custodianName || '');
                          const c = till.currency || 'YER';
                          setTillCurrency(c);
                          setTillBalance(till.currentBalanceInCurrency ?? (c === 'YER' ? till.currentBalanceYER : Math.round(till.currentBalanceYER / getCurrencyMeta(c).rateToYER)));
                          const hasSplit = Boolean(till.currencyBalances && Object.keys(till.currencyBalances).length > 1);
                          setTillUseMultiSplit(hasSplit);
                          setTillBalYER(till.currencyBalances?.YER ?? (c === 'YER' ? till.currentBalanceYER : 0));
                          setTillBalSAR(till.currencyBalances?.SAR ?? 0);
                          setTillBalUSD(till.currencyBalances?.USD ?? 0);
                          setShowTillModal(true);
                        }}
                        className="p-1 hover:text-sky-400 text-slate-400 cursor-pointer"
                        title="تعديل الصندوق"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      {onDeleteCashTill && cashTills.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({
                              title: 'تأكيد حذف الصندوق النقدي',
                              itemName: till.name,
                              warningText: 'سيتم إزالة هذا الصندوق من قائمة الصناديق النشطة. هل ترغب بالاستمرار؟',
                              onConfirm: () => {
                                onDeleteCashTill(till.id);
                              }
                            })
                          }
                          className="p-1 hover:text-rose-400 text-slate-400 cursor-pointer touch-manipulation"
                          title="حذف الصندوق"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          </div>

          {/* Bank Accounts & Digital Wallets Section */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Landmark className="w-5 h-5 text-sky-400" />
                <div>
                  <h3 className="font-bold text-white text-base">الحسابات البنكية والمحافظ الرقمية</h3>
                  <p className="text-xs text-slate-400">بنك الكريمي، التضامن، ون كاش، وجيب (متعدد العملات)</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingBank(null);
                  setBankAccNumber('');
                  setBankHolder(center.name);
                  setBankCurrency('YER');
                  setBankBalance(0);
                  setBankUseMultiSplit(false);
                  setBankBalYER(0);
                  setBankBalSAR(0);
                  setBankBalUSD(0);
                  setShowBankModal(true);
                }}
                className="py-1.5 px-3.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ حساب / محفظة جديدة</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {bankAccounts.map((acc) => {
                const curCode = acc.currency || 'YER';
                const curMeta = getCurrencyMeta(curCode);
                const nativeBal = acc.currentBalanceInCurrency ?? acc.currentBalanceYER;
                const splitEntries = acc.currencyBalances
                  ? (Object.entries(acc.currencyBalances) as [CurrencyCode, number][]).filter(([, v]) => (v || 0) > 0)
                  : [];
                return (
                <div
                  key={acc.id}
                  className="p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-sky-500/40 transition space-y-2.5"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-white text-xs sm:text-sm">{acc.bankName}</h4>
                      <p className="text-[11px] font-mono text-sky-400 mt-0.5">رقم: {acc.accountNumber}</p>
                    </div>
                    <span className="text-[10px] bg-sky-500/15 text-sky-300 px-2 py-0.5 rounded-full font-mono">
                      {curCode}
                    </span>
                  </div>

                  <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800/80 space-y-1.5 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">الرصيد:</span>
                      <div className="text-left">
                        <span className="font-mono font-bold text-sky-300 text-sm block">
                          {curCode !== 'YER'
                            ? `${nativeBal.toLocaleString()} ${curMeta.symbol}`
                            : `${acc.currentBalanceYER.toLocaleString()} ر.ي`}
                        </span>
                        {curCode !== 'YER' && (
                          <span className="font-mono text-[10px] text-slate-400">
                            ≈ {acc.currentBalanceYER.toLocaleString()} ر.ي
                          </span>
                        )}
                      </div>
                    </div>
                    {splitEntries.length > 1 && (
                      <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-800/70">
                        {splitEntries.map(([code, amt]) => (
                          <span key={code} className="text-[10px] font-mono bg-slate-950 px-1.5 py-0.5 rounded text-emerald-300 border border-slate-800">
                            {(amt || 0).toLocaleString()} {getCurrencyMeta(code).symbol}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <span className="truncate">{acc.accountHolder}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBank(acc);
                          setBankName(acc.bankName);
                          setBankAccNumber(acc.accountNumber);
                          setBankHolder(acc.accountHolder);
                          setBankBranch(acc.branchName || '');
                          const c = acc.currency || 'YER';
                          setBankCurrency(c);
                          setBankBalance(acc.currentBalanceInCurrency ?? (c === 'YER' ? acc.currentBalanceYER : Math.round(acc.currentBalanceYER / getCurrencyMeta(c).rateToYER)));
                          const hasSplit = Boolean(acc.currencyBalances && Object.keys(acc.currencyBalances).length > 1);
                          setBankUseMultiSplit(hasSplit);
                          setBankBalYER(acc.currencyBalances?.YER ?? (c === 'YER' ? acc.currentBalanceYER : 0));
                          setBankBalSAR(acc.currencyBalances?.SAR ?? 0);
                          setBankBalUSD(acc.currencyBalances?.USD ?? 0);
                          setShowBankModal(true);
                        }}
                        className="p-1 hover:text-sky-400 text-slate-400 cursor-pointer"
                        title="تعديل الحساب"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      {onDeleteBankAccount && bankAccounts.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({
                              title: 'تأكيد حذف الحساب البنكي',
                              itemName: `${acc.bankName} (${acc.accountNumber})`,
                              warningText: 'سيتم إزالة هذا الحساب المصرفي أو المحفظة من النظام. هل أنت متأكد؟',
                              onConfirm: () => {
                                onDeleteBankAccount(acc.id);
                              }
                            })
                          }
                          className="p-1 hover:text-rose-400 text-slate-400 cursor-pointer touch-manipulation"
                          title="حذف الحساب"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2.5 CUSTOMER GROUPS & INSURANCE CATEGORIES TAB            */}
      {/* ========================================================= */}
      {activeSubTab === 'customer_groups' && (
        <div className="space-y-5 animate-fade-in">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-sky-400" />
                <div>
                  <h3 className="font-bold text-white text-base">إدارة فئات ومجموعات العملاء</h3>
                  <p className="text-xs text-slate-400">
                    تحديد تصنيفات العملاء، فئات التأمين الصحي المعتمدة (مثل عملاء المتخصصه للتأمين)، ونسب الخصم التلقائية
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingCustomerGroup(null);
                  setGroupName('');
                  setGroupDesc('');
                  setGroupDiscount(0);
                  setGroupBranchId('all');
                  setShowCustomerGroupModal(true);
                }}
                className="py-1.5 px-3.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ إضافة فئة عملاء جديدة</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {customerGroups.map((grp) => {
                const isInsurance = grp.name.includes('تأمين') || grp.name.includes('المتخصصه') || grp.id === 'grp-insurance' || grp.id === 'grp-insurance-specialized';
                return (
                  <div
                    key={grp.id}
                    className={`p-4 rounded-2xl bg-slate-950 border transition space-y-2.5 ${
                      isInsurance
                        ? 'border-teal-500/40 hover:border-teal-400/70 shadow-sm shadow-teal-500/10'
                        : 'border-slate-800 hover:border-sky-500/40'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-bold text-white text-sm flex items-center gap-1.5">
                          {isInsurance ? <span>🛡️</span> : <span>👥</span>}
                          <span>{grp.name}</span>
                        </h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">{grp.branchName || 'كافة الفروع'}</p>
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        isInsurance
                          ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30'
                          : 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                      }`}>
                        {isInsurance ? 'فئة تأمين' : 'تجزئة'}
                      </span>
                    </div>

                    <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800/80 space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-400">نسبة الخصم المعتمدة:</span>
                        <span className="font-mono font-bold text-amber-400">
                          {grp.discountPercentage || 0}%
                        </span>
                      </div>
                      {grp.description && (
                        <p className="text-[11px] text-slate-300 line-clamp-2 pt-0.5 border-t border-slate-800/60">
                          {grp.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                      <span className="font-mono text-[10px] text-slate-500">كود: {grp.id}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCustomerGroup(grp);
                            setGroupName(grp.name);
                            setGroupDesc(grp.description || '');
                            setGroupDiscount(grp.discountPercentage || 0);
                            setGroupBranchId(grp.branchId || 'all');
                            setShowCustomerGroupModal(true);
                          }}
                          className="p-1 hover:text-amber-400 text-slate-400 cursor-pointer"
                          title="تعديل الفئة"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        {onDeleteCustomerGroup && customerGroups.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                title: 'تأكيد حذف فئة العملاء',
                                itemName: grp.name,
                                warningText: 'سيتم حذف هذه الفئة من التصنيفات المعتمدة للفواتير. هل أنت متأكد؟',
                                onConfirm: () => {
                                  onDeleteCustomerGroup(grp.id);
                                  onShowToast('تم حذف فئة العملاء', 'info');
                                }
                              })
                            }
                            className="p-1 hover:text-rose-400 text-slate-400 cursor-pointer touch-manipulation"
                            title="حذف الفئة"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. STAFF & SALARIES MANAGEMENT TAB                        */}
      {/* ========================================================= */}
      {activeSubTab === 'staff' && (
        <div className="space-y-5 animate-fade-in">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-sky-400" />
                <div>
                  <h3 className="font-bold text-white text-base">إدارة الموظفين والكوادر</h3>
                  <p className="text-xs text-slate-400">بيانات الكادر، الرواتب الشهرية، الورديات، وسقف السلف</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {onOpenAttendanceView && (
                  <button
                    type="button"
                    onClick={onOpenAttendanceView}
                    className="py-1.5 px-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer"
                  >
                    <span>✍️</span>
                    <span>سجل الحضور والغياب (إدخال يدوي)</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setEditingStaff(null);
                    setStaffName('');
                    setStaffProfession('أخصائي بصريات وفاحص نظر');
                    setStaffHireDate(new Date().toISOString().slice(0, 10));
                    setStaffCommissionPercentage(5);
                    setStaffRole('sales');
                    setStaffRoleLabel('مسؤول مبيعات وكاشير');
                    setStaffBranchId(branches[0]?.id || 'br-mabarzi-main');
                    setStaffPhone('');
                    setStaffSalary(180000);
                    setShowStaffModal(true);
                  }}
                  className="py-1.5 px-3.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer touch-manipulation"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ إضافة موظف جديد</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {staff.map((s) => (
                <div
                  key={s.id}
                  className="p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-sky-500/40 transition space-y-2.5"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-white text-sm">{s.name}</h4>
                      <p className="text-[11px] text-sky-400 font-semibold">{s.roleLabel}</p>
                    </div>
                    <span className="text-[10px] bg-sky-500/15 text-sky-300 px-2 py-0.5 rounded-full">
                      {s.shift}
                    </span>
                  </div>

                  <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800/80 space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">الراتب الأساسي:</span>
                      <span className="font-mono font-bold text-emerald-400">
                        {s.salaryYER.toLocaleString()} ر.ي
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">حد السلفة:</span>
                      <span className="font-mono text-amber-400">
                        {s.maxAdvanceLimitYER.toLocaleString()} ر.ي
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">الفرع:</span>
                      <span className="text-slate-200">{s.branchName}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <span>هاتف: {s.phone}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingStaff(s);
                        setStaffName(s.name);
                        setStaffProfession(s.profession || s.roleLabel);
                        setStaffHireDate(s.hireDate || new Date().toISOString().slice(0, 10));
                        setStaffCommissionPercentage(s.commissionPercentage ?? 0);
                        setStaffRole(s.role);
                        setStaffRoleLabel(s.roleLabel);
                        setStaffBranchId(s.branchId);
                        setStaffPhone(s.phone);
                        setStaffSalary(s.baseSalaryYER ?? s.salaryYER);
                        setStaffShift(s.shift);
                        setStaffHours(s.workingHours);
                        setStaffAdvanceLimit(s.maxAdvanceLimitYER);
                        setShowStaffModal(true);
                      }}
                      className="p-1 hover:text-sky-400 text-slate-400 cursor-pointer touch-manipulation"
                      title="تعديل الموظف"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. SUPPLIERS MANAGEMENT TAB                               */}
      {/* ========================================================= */}
      {activeSubTab === 'suppliers' && (
        <div className="space-y-5 animate-fade-in">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-teal-400" />
                <div>
                  <h3 className="font-bold text-white text-base">إضافة وإدارة الموردين والجهات المعتمدة</h3>
                  <p className="text-xs text-slate-400">معامل العدسات، وكلاء السماعات، وشركات الإطارات بصنعاء</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSupName('');
                  setSupCompany('');
                  setSupPhone('');
                  setSupNotes('');
                  setShowSupplierModal(true);
                }}
                className="py-1.5 px-3.5 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ إضافة مورد جديد</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {suppliers.map((sup) => (
                <div
                  key={sup.id}
                  className="p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-teal-500/40 transition space-y-2.5"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-white text-sm">{sup.name}</h4>
                      <p className="text-[11px] text-teal-400">{sup.company}</p>
                    </div>
                    <span className="text-[10px] bg-teal-500/15 text-teal-300 px-2 py-0.5 rounded-full">
                      {sup.category}
                    </span>
                  </div>

                  <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800/80 space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">الرصيد المستحق:</span>
                      <span className={`font-mono font-bold ${sup.balanceDueYER > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {sup.balanceDueYER.toLocaleString()} ر.ي
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">المدينة:</span>
                      <span className="text-slate-300">{sup.city}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <span>هاتف: {sup.phone}</span>
                    {onDeleteSupplier && suppliers.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            title: 'تأكيد حذف المورد',
                            itemName: `${sup.name} (${sup.company})`,
                            warningText: 'سيتم إزالة المورد من الدليل المعتمد. هل ترغب بالاستمرار؟',
                            onConfirm: () => {
                              onDeleteSupplier(sup.id);
                              onShowToast('تم حذف المورد بنجاح', 'info');
                            }
                          })
                        }
                        className="p-1 hover:text-rose-400 text-slate-400 cursor-pointer touch-manipulation"
                        title="حذف المورد"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. EXPENSE CATEGORIES TAB                                 */}
      {/* ========================================================= */}
      {activeSubTab === 'expenses_cats' && (
        <div className="space-y-5 animate-fade-in">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Tag className="w-5 h-5 text-rose-400" />
                <div>
                  <h3 className="font-bold text-white text-base">بنود وتصنيفات المصروفات التشغيلية</h3>
                  <p className="text-xs text-slate-400">إدارة البنود المعتمدة لصرف الإيجارات، الرواتب، ونثريات الورشة</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingExpCat(null);
                  setExpCatName('');
                  setExpCatDesc('');
                  setShowExpCatModal(true);
                }}
                className="py-1.5 px-3.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ إضافة تصنيف مصروف</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {expenseCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-rose-500/40 transition space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-white text-sm">{cat.name}</h4>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingExpCat(cat);
                          setExpCatName(cat.name);
                          setExpCatDesc(cat.description || '');
                          setShowExpCatModal(true);
                        }}
                        className="p-1 hover:text-sky-400 text-slate-400 cursor-pointer"
                        title="تعديل البند"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      {onDeleteExpenseCategory && expenseCategories.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({
                              title: 'تأكيد حذف بند المصروفات',
                              itemName: cat.name,
                              warningText: 'سيتم إزالة هذا التصنيف من بنود المصروفات التشغيلية. هل أنت متأكد؟',
                              onConfirm: () => {
                                onDeleteExpenseCategory(cat.id);
                                onShowToast('تم حذف تصنيف المصروف', 'info');
                              }
                            })
                          }
                          className="p-1 hover:text-rose-400 text-slate-400 cursor-pointer touch-manipulation"
                          title="حذف البند"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-slate-400">{cat.description || 'بند مصروفات تشغيلية معتمد'}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      </div>

      {/* ========================================================= */}
      {/* MODALS                                                    */}
      {/* ========================================================= */}

      {/* Modal: Add/Edit Branch */}
      {showBranchModal && (
        <Modal
          isOpen={showBranchModal}
          onClose={() => {
            setShowBranchModal(false);
            setEditingBranch(null);
          }}
          title={editingBranch ? 'تعديل بيانات الفرع' : 'إضافة فرع جديد'}
          size="md"
        >
          <form onSubmit={handleSaveBranch} className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">اسم الفرع:</label>
              <input
                type="text"
                required
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                placeholder="مثال: فرع شارع حدة - الحي التجاري"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">رمز الفرع:</label>
                <input
                  type="text"
                  value={branchCode}
                  onChange={(e) => setBranchCode(e.target.value)}
                  placeholder="BR-05"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">المدينة:</label>
                <input
                  type="text"
                  value={branchCity}
                  onChange={(e) => setBranchCity(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">العنوان:</label>
                <input
                  type="text"
                  value={branchAddress}
                  onChange={(e) => setBranchAddress(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">هاتف الفرع:</label>
                <input
                  type="text"
                  value={branchPhone}
                  onChange={(e) => setBranchPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-slate-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={branchIsMain}
                onChange={(e) => setBranchIsMain(e.target.checked)}
                className="rounded border-slate-700 bg-slate-950 text-sky-600"
              />
              <span>تعيين كفرع رئيسي للمنشأة</span>
            </label>

            <div className="flex gap-2 pt-3 border-t border-slate-800">
              <button
                type="submit"
                className="flex-1 py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                حفظ الفرع
              </button>
              <button
                type="button"
                onClick={() => setShowBranchModal(false)}
                className="py-2.5 px-4 bg-slate-800 text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Add/Edit Till */}
      {showTillModal && (
        <Modal
          isOpen={showTillModal}
          onClose={() => setShowTillModal(false)}
          title={editingTill ? 'تعديل الصندوق النقدي' : 'إضافة صندوق نقدي جديد'}
          size="md"
        >
          <form onSubmit={handleSaveTill} className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">اسم الصندوق:</label>
              <input
                type="text"
                required
                value={tillName}
                onChange={(e) => setTillName(e.target.value)}
                placeholder="مثال: صندوق كاشير الفرع الرئيسي"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">الفرع التابع له:</label>
              <select
                value={tillBranchId}
                onChange={(e) => setTillBranchId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">أمين الصندوق (المسؤول):</label>
              <input
                type="text"
                value={tillCustodian}
                onChange={(e) => setTillCustodian(e.target.value)}
                placeholder="مثال: أمين الصندوق"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-200 font-bold flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-emerald-400" />
                  <span>الرصيد الافتتاحي وعملة الصندوق</span>
                </span>
                <label className="flex items-center gap-1.5 text-[11px] text-sky-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={tillUseMultiSplit}
                    onChange={(e) => setTillUseMultiSplit(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-900 text-sky-500"
                  />
                  <span>تقسيم متعدد العملات</span>
                </label>
              </div>

              {!tillUseMultiSplit ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-400 mb-1">العملة المعتمدة:</label>
                    <select
                      value={tillCurrency}
                      onChange={(e) => setTillCurrency(e.target.value as CurrencyCode)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white font-bold"
                    >
                      <option value="YER">ريال يمني (ر.ي - YER)</option>
                      <option value="SAR">ريال سعودي (ر.س - SAR)</option>
                      <option value="USD">دولار أمريكي ($ - USD)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">
                      الرصيد الافتتاحي ({getCurrencyMeta(tillCurrency).symbol}):
                    </label>
                    <NumericInput
                      value={tillBalance}
                      onValueChange={setTillBalance}
                      min={0}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-emerald-300 font-mono font-bold"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">ريال يمني (ر.ي):</label>
                    <NumericInput
                      value={tillBalYER}
                      onValueChange={setTillBalYER}
                      min={0}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2 py-2 text-emerald-300 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">ريال سعودي (ر.س):</label>
                    <NumericInput
                      value={tillBalSAR}
                      onValueChange={setTillBalSAR}
                      min={0}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2 py-2 text-sky-300 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">دولار (USD $):</label>
                    <NumericInput
                      value={tillBalUSD}
                      onValueChange={setTillBalUSD}
                      min={0}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2 py-2 text-amber-300 font-mono font-bold"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between text-[11px] bg-slate-900/90 px-2.5 py-1.5 rounded-xl border border-slate-800">
                <span className="text-slate-400">المعادل بالريال اليمني (حسب سعر الصرف):</span>
                <span className="font-mono font-bold text-emerald-400">
                  {buildCurrencyPayload(
                    tillUseMultiSplit,
                    tillCurrency,
                    tillBalance,
                    tillBalYER,
                    tillBalSAR,
                    tillBalUSD
                  ).currentBalanceYER.toLocaleString()}{' '}
                  ر.ي
                </span>
              </div>
            </div>

            <div className="flex gap-2 pt-3 border-t border-slate-800">
              <button
                type="submit"
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                حفظ الصندوق
              </button>
              <button
                type="button"
                onClick={() => setShowTillModal(false)}
                className="py-2.5 px-4 bg-slate-800 text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Add/Edit Bank */}
      {showBankModal && (
        <Modal
          isOpen={showBankModal}
          onClose={() => setShowBankModal(false)}
          title={editingBank ? 'تعديل الحساب البنكي' : 'إضافة حساب بنكي أو محفظة'}
          size="md"
        >
          <form onSubmit={handleSaveBank} className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">اسم البنك أو المحفظة:</label>
              <select
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              >
                <option value="بنك الكريمي للتمويل الأصغر الإسلامي">بنك الكريمي للتمويل الأصغر الإسلامي</option>
                <option value="بنك التضامن الإسلامي">بنك التضامن الإسلامي</option>
                <option value="محفظة ون كاش الإلكترونية (OneCash)">محفظة ون كاش الإلكترونية (OneCash)</option>
                <option value="محفظة جيب الإلكترونية (Jeeb)">محفظة جيب الإلكترونية (Jeeb)</option>
                <option value="محفظة كاش">محفظة كاش</option>
                <option value="البنك الأهلي اليمني">البنك الأهلي اليمني</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">رقم الحساب أو المحفظة:</label>
              <input
                type="text"
                required
                value={bankAccNumber}
                onChange={(e) => setBankAccNumber(e.target.value)}
                placeholder={`مثال: 300123456 أو ${center.phone}`}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">اسم صاحب الحساب:</label>
              <input
                type="text"
                value={bankHolder}
                onChange={(e) => setBankHolder(e.target.value)}
                placeholder={center.name}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-200 font-bold flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-sky-400" />
                  <span>الرصيد الافتتاحي وعملة الحساب</span>
                </span>
                <label className="flex items-center gap-1.5 text-[11px] text-sky-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={bankUseMultiSplit}
                    onChange={(e) => setBankUseMultiSplit(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-900 text-sky-500"
                  />
                  <span>تقسيم متعدد العملات</span>
                </label>
              </div>

              {!bankUseMultiSplit ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-400 mb-1">عملة الحساب:</label>
                    <select
                      value={bankCurrency}
                      onChange={(e) => setBankCurrency(e.target.value as CurrencyCode)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white font-bold"
                    >
                      <option value="YER">ريال يمني (ر.ي - YER)</option>
                      <option value="SAR">ريال سعودي (ر.س - SAR)</option>
                      <option value="USD">دولار أمريكي ($ - USD)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">
                      الرصيد الدفتري ({getCurrencyMeta(bankCurrency).symbol}):
                    </label>
                    <NumericInput
                      value={bankBalance}
                      onValueChange={setBankBalance}
                      min={0}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sky-300 font-mono font-bold"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">ريال يمني (ر.ي):</label>
                    <NumericInput
                      value={bankBalYER}
                      onValueChange={setBankBalYER}
                      min={0}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2 py-2 text-emerald-300 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">ريال سعودي (ر.س):</label>
                    <NumericInput
                      value={bankBalSAR}
                      onValueChange={setBankBalSAR}
                      min={0}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2 py-2 text-sky-300 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">دولار (USD $):</label>
                    <NumericInput
                      value={bankBalUSD}
                      onValueChange={setBankBalUSD}
                      min={0}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2 py-2 text-amber-300 font-mono font-bold"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between text-[11px] bg-slate-900/90 px-2.5 py-1.5 rounded-xl border border-slate-800">
                <span className="text-slate-400">المعادل بالريال اليمني:</span>
                <span className="font-mono font-bold text-sky-300">
                  {buildCurrencyPayload(
                    bankUseMultiSplit,
                    bankCurrency,
                    bankBalance,
                    bankBalYER,
                    bankBalSAR,
                    bankBalUSD
                  ).currentBalanceYER.toLocaleString()}{' '}
                  ر.ي
                </span>
              </div>
            </div>

            <div className="flex gap-2 pt-3 border-t border-slate-800">
              <button
                type="submit"
                className="flex-1 py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                حفظ الحساب
              </button>
              <button
                type="button"
                onClick={() => setShowBankModal(false)}
                className="py-2.5 px-4 bg-slate-800 text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Add/Edit Staff */}
      {showStaffModal && (
        <Modal
          isOpen={showStaffModal}
          onClose={() => setShowStaffModal(false)}
          title={editingStaff ? 'تعديل بيانات الموظف' : 'إضافة موظف جديد'}
          size="md"
        >
          <form onSubmit={handleSaveStaff} className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">اسم الموظف الكامل:</label>
              <input
                type="text"
                required
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="مثال: يحيى صالح الحيمي"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">نوع الصلاحية:</label>
                <select
                  value={staffRole}
                  onChange={(e) => {
                    const r = e.target.value as UserRole;
                    setStaffRole(r);
                    if (r === 'sales') setStaffRoleLabel('مسؤول مبيعات وكاشير');
                    if (r === 'technician') setStaffRoleLabel('فني ورشة وتجهيز عدسات');
                    if (r === 'branch_manager') setStaffRoleLabel('مدير فرع');
                    if (r === 'admin') setStaffRoleLabel('مدير عام ومحاسب');
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white"
                >
                  <option value="sales">موظف مبيعات</option>
                  <option value="technician">فني ورشة</option>
                  <option value="branch_manager">مدير فرع</option>
                  <option value="admin">مدير عام ومحاسب</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">المسمى الوظيفي:</label>
                <input
                  type="text"
                  value={staffRoleLabel}
                  onChange={(e) => setStaffRoleLabel(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">الفرع:</label>
                <select
                  value={staffBranchId}
                  onChange={(e) => setStaffBranchId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">الهاتف:</label>
                <input
                  type="text"
                  value={staffPhone}
                  onChange={(e) => setStaffPhone(e.target.value)}
                  placeholder="770000000"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">المهنة / التخصص:</label>
                <input
                  type="text"
                  required
                  value={staffProfession}
                  onChange={(e) => setStaffProfession(e.target.value)}
                  placeholder="أخصائي بصريات / مهندس سمعيات"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">تاريخ التعيين / الإضافة:</label>
                <input
                  type="date"
                  required
                  value={staffHireDate}
                  onChange={(e) => setStaffHireDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">الراتب الأساسي (ر.ي):</label>
                <NumericInput
                  value={staffSalary}
                  onValueChange={setStaffSalary}
                  min={0}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">عمولة مبيعات الفرع (%):</label>
                <NumericInput
                  value={staffCommissionPercentage}
                  onValueChange={(v) => setStaffCommissionPercentage(Math.max(0, Math.min(100, v)))}
                  min={0}
                  max={100}
                  className="w-full bg-slate-950 border border-amber-500/40 rounded-xl px-2.5 py-2 text-amber-300 font-mono font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">وردية الدوام:</label>
                <select
                  value={staffShift}
                  onChange={(e) => setStaffShift(e.target.value as StaffShift)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white"
                >
                  <option value="دوام كامل">دوام كامل (صباح + مساء)</option>
                  <option value="فترة صباحية">فترة صباحية (9:00 ص - 1:30 م)</option>
                  <option value="فترة مسائية">فترة مسائية (4:00 م - 9:30 م)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">ساعات العمل:</label>
                <input
                  type="text"
                  value={staffHours}
                  onChange={(e) => setStaffHours(e.target.value)}
                  placeholder="9:00 ص - 9:00 م"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white font-mono"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-3 border-t border-slate-800">
              <button
                type="submit"
                className="flex-1 py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                حفظ بيانات الموظف
              </button>
              <button
                type="button"
                onClick={() => setShowStaffModal(false)}
                className="py-2.5 px-4 bg-slate-800 text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Add Supplier */}
      {showSupplierModal && (
        <Modal
          isOpen={showSupplierModal}
          onClose={() => setShowSupplierModal(false)}
          title="إضافة مورد جديد للمركز"
          size="md"
        >
          <form onSubmit={handleSaveSupplier} className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">اسم المورد أو المسؤول:</label>
              <input
                type="text"
                required
                value={supName}
                onChange={(e) => setSupName(e.target.value)}
                placeholder="مثال: مؤسسة السلام للمعدات الطبية"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">الشركة أو المعمل:</label>
              <input
                type="text"
                value={supCompany}
                onChange={(e) => setSupCompany(e.target.value)}
                placeholder="وكيل فوناك السويسرية / معمل صنعاء الرقمي للعدسات"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">تصنيف التوريد:</label>
                <select
                  value={supCategory}
                  onChange={(e) => setSupCategory(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white"
                >
                  <option value="عدسات طبية ورقمية">عدسات طبية ورقمية</option>
                  <option value="سماعات رقمية وملحقات">سماعات رقمية وملحقات</option>
                  <option value="إطارات ونظارات شمسية">إطارات ونظارات شمسية</option>
                  <option value="أجهزة فحص ومعدات ورشة">أجهزة فحص ومعدات ورشة</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">هاتف التواصل:</label>
                <input
                  type="text"
                  value={supPhone}
                  onChange={(e) => setSupPhone(e.target.value)}
                  placeholder="771122334"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">العنوان والمدينة:</label>
              <input
                type="text"
                value={supCity}
                onChange={(e) => setSupCity(e.target.value)}
                placeholder="صنعاء - شارع الزبيري"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div className="flex gap-2 pt-3 border-t border-slate-800">
              <button
                type="submit"
                className="flex-1 py-2.5 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                إضافة المورد
              </button>
              <button
                type="button"
                onClick={() => setShowSupplierModal(false)}
                className="py-2.5 px-4 bg-slate-800 text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Add/Edit Expense Category */}
      {showExpCatModal && (
        <Modal
          isOpen={showExpCatModal}
          onClose={() => setShowExpCatModal(false)}
          title={editingExpCat ? 'تعديل بند المصروف' : 'إضافة تصنيف مصروفات جديد'}
          size="sm"
        >
          <form onSubmit={handleSaveExpCat} className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">اسم تصنيف المصروف:</label>
              <input
                type="text"
                required
                value={expCatName}
                onChange={(e) => setExpCatName(e.target.value)}
                placeholder="مثال: صيانة مولدات وكهرباء"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">الوصف:</label>
              <input
                type="text"
                value={expCatDesc}
                onChange={(e) => setExpCatDesc(e.target.value)}
                placeholder="تكاليف تشغيل وصيانة"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div className="flex gap-2 pt-3 border-t border-slate-800">
              <button
                type="submit"
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                حفظ التصنيف
              </button>
              <button
                type="button"
                onClick={() => setShowExpCatModal(false)}
                className="py-2.5 px-4 bg-slate-800 text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Register Till Variance */}
      {showVarianceModal && (
        <Modal
          isOpen={showVarianceModal}
          onClose={() => setShowVarianceModal(false)}
          title="تسجيل جرد ومطابقة فروقات الصندوق النقدي"
          size="md"
        >
          <form onSubmit={handleRecordVariance} className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">اختر الصندوق:</label>
              <select
                value={varianceTillName}
                onChange={(e) => setVarianceTillName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              >
                {cashTills.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name} (رصيد دفتري: {t.currentBalanceYER.toLocaleString()} ر.ي)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">الرصيد الدفتري المتوقع (ر.ي):</label>
                <NumericInput
                  value={expectedBalance}
                  onValueChange={setExpectedBalance}
                  min={0}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">الرصيد الفعلي بعد الجرد (ر.ي):</label>
                <NumericInput
                  value={actualBalance}
                  onValueChange={setActualBalance}
                  min={0}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">ملاحظات وسبب الفارق إن وجد:</label>
              <textarea
                rows={2}
                value={varianceNote}
                onChange={(e) => setVarianceNote(e.target.value)}
                placeholder="تسجيل الفارق اليومي عند إغلاق الوردية وتسليم الكاش..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white resize-none"
              />
            </div>

            <div className="flex gap-2 pt-3 border-t border-slate-800">
              <button
                type="submit"
                className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                تأكيد وقيد الفارق
              </button>
              <button
                type="button"
                onClick={() => setShowVarianceModal(false)}
                className="py-2.5 px-4 bg-slate-800 text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Customer Group Add/Edit Modal */}
      {showCustomerGroupModal && (
        <Modal
          isOpen={showCustomerGroupModal}
          onClose={() => {
            setShowCustomerGroupModal(false);
            setEditingCustomerGroup(null);
          }}
          title={editingCustomerGroup ? 'تعديل فئة العملاء' : 'إضافة فئة عملاء جديدة'}
          size="md"
        >
          <form onSubmit={handleSaveCustomerGroup} className="space-y-3.5 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">اسم فئة أو مجموعة العملاء:</label>
              <input
                type="text"
                required
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="مثال: عملاء المتخصصه للتأمين، عملاء نقابات، عملاء VIP..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder:text-slate-600 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">الفرع المرتبط بالفئة:</label>
                <select
                  value={groupBranchId}
                  onChange={(e) => setGroupBranchId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                >
                  <option value="all">كافة فروع المركز</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">نسبة الخصم المعتمدة (%):</label>
                <NumericInput
                  value={groupDiscount}
                  onValueChange={(v) => setGroupDiscount(Math.max(0, Math.min(100, v)))}
                  min={0}
                  max={100}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-amber-400 font-mono font-bold focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">الوصف والملاحظات:</label>
              <textarea
                rows={2}
                value={groupDesc}
                onChange={(e) => setGroupDesc(e.target.value)}
                placeholder="تفاصيل التغطية أو نوع العقد أو الاتفاقية..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder:text-slate-600 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-800">
              <button
                type="submit"
                className="flex-1 py-2.5 bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-500 text-white font-bold rounded-xl text-xs transition cursor-pointer"
              >
                {editingCustomerGroup ? 'حفظ التعديلات' : 'إضافة الفئة'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCustomerGroupModal(false);
                  setEditingCustomerGroup(null);
                }}
                className="py-2.5 px-4 bg-slate-800 text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Confirmation Modal */}
      {showResetConfirmModal && (
        <Modal
          isOpen={showResetConfirmModal}
          onClose={() => setShowResetConfirmModal(false)}
          title="تأكيد استعادة الضبط الافتراضي"
          size="sm"
        >
          <div className="space-y-4 text-xs text-right">
            <p className="text-slate-300">
              سيتم إعادة تعيين قاعدة البيانات المحلية لـ ({center.name}) إلى حالتها الأولية المعتمدة. هل ترغب بالاستمرار؟
            </p>

            <div className="flex gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowResetConfirmModal(false)}
                className="py-2.5 px-4 bg-slate-800 text-slate-300 font-bold rounded-xl text-xs cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetDefaults();
                  setShowResetConfirmModal(false);
                  onShowToast('تمت استعادة البيانات الافتراضية بنجاح', 'success');
                }}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                تأكيد الاستعادة
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Sales Permissions Live Modal */}
      <SalesPermissionsModal
        isOpen={showSalesPermsModal}
        onClose={() => setShowSalesPermsModal(false)}
        currentPermissions={salesPermissions}
        onSavePermissions={(updated) => {
          setSalesPermissions(updated);
          localStorage.setItem('sada_sales_permissions', JSON.stringify(updated));
          onShowToast('تم تحديث وحفظ صلاحيات موظف المبيعات فورياً بنجاح!', 'success');
        }}
        staffName={`موظف المبيعات (${center.name})`}
        isManager={currentUserRole === 'admin' || currentUserRole === 'branch_manager'}
      />

      {/* Unified Non-blocking Delete Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title={deleteTarget?.title || 'تأكيد الحذف'}
        itemName={deleteTarget?.itemName || ''}
        warningText={deleteTarget?.warningText}
        onConfirm={() => {
          deleteTarget?.onConfirm();
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
};
