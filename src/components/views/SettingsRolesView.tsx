import React, { useState, useRef, useEffect } from 'react';
import {
  ShieldCheck,
  Building2,
  RotateCcw,
  CheckCircle2,
  UserCheck,
  Truck,
  Plus,
  Trash2,
  Edit2,
  Tag
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { NumericInput } from '../ui/NumericInput';
import { PhoneContactInput } from '../ui/PhoneContactInput';
import { ConfirmDeleteModal } from '../ConfirmDeleteModal';
import {
  CenterInfo,
  UserRole,
  BranchItem,
  CashTillItem,
  BankAccountItem,
  BankEntityType,
  BankDepositConfirmation,
  ExpenseCategoryItem,
  StaffMember,
  StaffShift,
  SupplierItem,
  CustomerGroupItem,
  CurrencyCode,
  CurrencyConfig,
  OpticalCatalogSettings,
  ThermalPrinterConfig,
  InsuranceCompanyItem,
  ProductItem,
  ProductCategory,
  PurchaseReferenceItem,
  InvoiceRecord,
  ReceiptVoucher,
  ExpenseItem
} from '../../types';
import {
  DEFAULT_OPTICAL_CATALOG,
  DEFAULT_PRINTER_CONFIG,
  DEFAULT_BANK_DIRECTORY,
  DEFAULT_SUPPLIER_CATEGORIES
} from '../../data/mockData';
import {
  getBankEntityTypeBadge,
  inferBankEntityType,
  resolveActiveBankDirectoryNames,
  resolveManagedBankDirectoryEntries
} from '../../utils/bankDirectoryUtils';
import { securityService } from '../../services/securityService';
import {
  SalesPermissionsModal,
  SalesStaffPermissions,
  DEFAULT_SALES_PERMISSIONS
} from '../modals/SalesPermissionsModal';
import {
  normalizePhoneDigits,
  sanitizePhoneInput,
  sanitizePinInput
} from '../../utils/branchIsolation';

export type SettingsSubTab =
  | 'roles'
  | 'tills_banks'
  | 'customer_groups'
  | 'staff'
  | 'suppliers'
  | 'expenses_cats'
  | 'optical_printer';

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
  onAddBranchWithLinks?: (payload: {
    branch: BranchItem;
    cashTill: CashTillItem;
    customerGroup: CustomerGroupItem;
    managerStaff: StaffMember;
    isExistingManager: boolean;
  }) => void;
  onUpdateBranch?: (b: BranchItem) => void;
  onDeleteBranch?: (id: string) => void;
  onAddCashTill?: (t: CashTillItem) => void;
  onUpdateCashTill?: (t: CashTillItem) => void;
  onDeleteCashTill?: (id: string) => void;
  onAddBankAccount?: (a: BankAccountItem) => void;
  onUpdateBankAccount?: (a: BankAccountItem) => void;
  onToggleBankAccountActive?: (id: string) => void;
  onDeleteBankAccount?: (id: string) => void;
  onAddExpenseCategory?: (c: ExpenseCategoryItem) => void;
  onUpdateExpenseCategory?: (c: ExpenseCategoryItem) => void;
  onDeleteExpenseCategory?: (id: string) => void;
  onRegisterTillVariance?: (tillName: string, expected: number, actual: number, note: string) => void;
  // Staff
  staff?: StaffMember[];
  onAddStaff?: (s: StaffMember) => void;
  onUpdateStaff?: (s: StaffMember) => void;
  onDeleteStaff?: (id: string) => void;
  // Suppliers
  suppliers?: SupplierItem[];
  onAddSupplier?: (s: SupplierItem) => void;
  onUpdateSupplier?: (s: SupplierItem) => void;
  onDeleteSupplier?: (id: string) => void;
  // Customer Groups
  customerGroups?: CustomerGroupItem[];
  onAddCustomerGroup?: (g: CustomerGroupItem) => void;
  onUpdateCustomerGroup?: (g: CustomerGroupItem) => void;
  onDeleteCustomerGroup?: (id: string) => void;
  // Optical Catalog & Local Printer Settings
  opticalCatalog?: OpticalCatalogSettings;
  onUpdateOpticalCatalog?: (c: OpticalCatalogSettings) => void;
  bankDirectory?: string[];
  onAddBankDirectoryName?: (name: string, entityType?: BankEntityType) => void;
  onSaveBankDirectoryEntry?: (params: { previousName?: string; name: string; entityType: BankEntityType }) => void;
  onToggleBankDirectoryHidden?: (name: string) => void;
  onHideUnusedBankDirectory?: () => void;
  supplierCategories?: string[];
  onAddSupplierCategory?: (category: string) => void;
  invoices?: InvoiceRecord[];
  receipts?: ReceiptVoucher[];
  expenses?: ExpenseItem[];
  printerSettings?: ThermalPrinterConfig;
  onUpdatePrinterSettings?: (p: ThermalPrinterConfig) => void;
  onOpenAttendanceView?: () => void;
  insuranceCompanies?: InsuranceCompanyItem[];
  onAddInsuranceCompany?: (c: InsuranceCompanyItem) => void;
  onUpdateInsuranceCompany?: (c: InsuranceCompanyItem) => void;
  onDeleteInsuranceCompany?: (id: string) => void;
  // Products & Purchase Reference Items (Master Catalog Governance)
  products?: ProductItem[];
  onAddProduct?: (p: ProductItem) => void;
  onUpdateProduct?: (p: ProductItem) => void;
  onDeleteProduct?: (id: string) => void;
  purchaseReferenceItems?: PurchaseReferenceItem[];
  onAddPurchaseRefItem?: (item: PurchaseReferenceItem) => void;
  onUpdatePurchaseRefItem?: (item: PurchaseReferenceItem) => void;
  onDeletePurchaseRefItem?: (id: string) => void;
  onAdminPinChanged?: (action: 'updated' | 'reset') => void;
  onOpenBackupModal?: () => void;
  onDirtyChange?: (isDirty: boolean) => void;
  onRegisterQuickSave?: (handler: (() => void) | null) => void;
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
  onAddBranchWithLinks,
  onUpdateBranch,
  onDeleteBranch,
  onAddCashTill,
  onUpdateCashTill,
  onDeleteCashTill,
  onAddBankAccount,
  onUpdateBankAccount,
  onToggleBankAccountActive,
  onDeleteBankAccount,
  onAddExpenseCategory,
  onUpdateExpenseCategory,
  onDeleteExpenseCategory,
  onRegisterTillVariance,
  staff = [],
  onAddStaff,
  onUpdateStaff,
  onDeleteStaff,
  suppliers = [],
  onAddSupplier,
  onUpdateSupplier,
  onDeleteSupplier,
  customerGroups = [],
  onAddCustomerGroup,
  onUpdateCustomerGroup,
  onDeleteCustomerGroup,
  opticalCatalog = DEFAULT_OPTICAL_CATALOG,
  onUpdateOpticalCatalog,
  bankDirectory = DEFAULT_BANK_DIRECTORY,
  onAddBankDirectoryName,
  onSaveBankDirectoryEntry,
  onToggleBankDirectoryHidden,
  onHideUnusedBankDirectory,
  supplierCategories = DEFAULT_SUPPLIER_CATEGORIES,
  onAddSupplierCategory,
  invoices = [],
  receipts = [],
  expenses = [],
  printerSettings = DEFAULT_PRINTER_CONFIG,
  onUpdatePrinterSettings,
  onOpenAttendanceView,
  insuranceCompanies = [],
  onAddInsuranceCompany,
  onUpdateInsuranceCompany,
  onDeleteInsuranceCompany,
  products = [],
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  purchaseReferenceItems = [],
  onAddPurchaseRefItem,
  onUpdatePurchaseRefItem,
  onDeletePurchaseRefItem,
  onAdminPinChanged,
  onOpenBackupModal,
  onDirtyChange,
  onRegisterQuickSave
}) => {
  const [activeSubTab, setActiveSubTab] = useState<SettingsSubTab>('roles');
  const [selectedSettingsBranchId, setSelectedSettingsBranchId] = useState<string>(() => branches[0]?.id || 'all');
  const [currencyFilter, setCurrencyFilter] = useState<'all' | CurrencyCode>('all');
  const subContentRef = useRef<HTMLDivElement>(null);

  const mergedBankDirectory = Array.from(
    new Set([
      ...resolveActiveBankDirectoryNames(opticalCatalog, bankAccounts),
      ...(bankDirectory || []).map((n) => String(n || '').trim()).filter(Boolean)
    ])
  ).filter(
    (name) => !(opticalCatalog.hiddenBankDirectoryNames || []).some((h) => h.trim() === name)
  );
  const managedBankDirectoryEntries = resolveManagedBankDirectoryEntries(opticalCatalog, bankAccounts);
  const mergedSupplierCategories = Array.from(
    new Set([
      ...DEFAULT_SUPPLIER_CATEGORIES,
      ...(supplierCategories || []),
      ...suppliers.map((s) => (s.category || '').trim()).filter(Boolean)
    ])
  );

  useEffect(() => {
    if (
      selectedSettingsBranchId !== 'all' &&
      branches.length > 0 &&
      !branches.some((b) => b.id === selectedSettingsBranchId)
    ) {
      setSelectedSettingsBranchId(branches[0].id);
    }
  }, [branches, selectedSettingsBranchId]);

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

  const isCenterDirty =
    centerName !== center.name ||
    centerShortName !== (center.shortName || center.name) ||
    centerCity !== (center.city || 'صنعاء') ||
    centerAddress !== center.address ||
    centerPhone !== center.phone ||
    centerWhatsapp !== center.whatsapp ||
    workingHours !== center.workingHours;
  const isCenterDirtyRef = useRef(false);
  isCenterDirtyRef.current = isCenterDirty;

  useEffect(() => {
    // Only sync from prop/Firestore snapshot when the user does NOT have unsaved edits
    if (isCenterDirtyRef.current) return;
    setCenterName(center.name);
    setCenterShortName(center.shortName || center.name);
    setCenterCity(center.city || 'صنعاء');
    setCenterAddress(center.address);
    setCenterPhone(center.phone);
    setCenterWhatsapp(center.whatsapp);
    setWorkingHours(center.workingHours);
  }, [center]);

  // Helper to get currency rate, symbol & distinct flag icon
  const getCurrencyMeta = (code: CurrencyCode) => {
    const found = currencies.find((c) => c.code === code);
    if (code === 'SAR') {
      return {
        code: 'SAR' as CurrencyCode,
        icon: '🇸🇦',
        name: found?.name || 'ريال سعودي',
        symbol: found?.symbol || 'ر.س',
        rateToYER: found?.rateToYER || 140
      };
    }
    if (code === 'USD') {
      return {
        code: 'USD' as CurrencyCode,
        icon: '🇺🇸',
        name: found?.name || 'دولار أمريكي',
        symbol: found?.symbol || '$',
        rateToYER: found?.rateToYER || 535
      };
    }
    return {
      code: 'YER' as CurrencyCode,
      icon: '🇾🇪',
      name: found?.name || 'ريال يمني',
      symbol: found?.symbol || 'ر.ي',
      rateToYER: found?.rateToYER || 1
    };
  };

  const CURRENCY_UI_OPTIONS: Array<{
    code: CurrencyCode;
    icon: string;
    symbol: string;
    label: string;
    activeClass: string;
    badgeClass: string;
  }> = [
    {
      code: 'YER',
      icon: '🇾🇪',
      symbol: 'ر.ي',
      label: 'ريال يمني',
      activeClass: 'bg-emerald-600/25 border-emerald-400 text-emerald-200 ring-1 ring-emerald-400/40',
      badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
    },
    {
      code: 'SAR',
      icon: '🇸🇦',
      symbol: 'ر.س',
      label: 'ريال سعودي',
      activeClass: 'bg-sky-600/25 border-sky-400 text-sky-200 ring-1 ring-sky-400/40',
      badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/35'
    },
    {
      code: 'USD',
      icon: '🇺🇸',
      symbol: '$',
      label: 'دولار أمريكي',
      activeClass: 'bg-amber-600/25 border-amber-400 text-amber-200 ring-1 ring-amber-400/40',
      badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/35'
    }
  ];

  // Branch Modal State + Mandatory 3-Part Linkage State (الصندوق + مجموعة العملاء + مدير الفرع)
  const [showBranchModal, setShowBranchModal] = useState(false);
  const [editingBranch, setEditingBranch] = useState<BranchItem | null>(null);
  const [branchName, setBranchName] = useState('');
  const [branchCode, setBranchCode] = useState('');
  const [branchCity, setBranchCity] = useState(center.city || 'صنعاء');
  const [branchAddress, setBranchAddress] = useState('');
  const [branchPhone, setBranchPhone] = useState(center.phone || '');
  const [branchIsMain, setBranchIsMain] = useState(false);

  const [linkTillName, setLinkTillName] = useState('');
  const [linkTillCustodian, setLinkTillCustodian] = useState('');
  const [linkTillCurrency, setLinkTillCurrency] = useState<CurrencyCode>('YER');
  const [linkTillBalance, setLinkTillBalance] = useState<number>(0);

  const [linkGroupName, setLinkGroupName] = useState('');
  const [linkGroupDiscount, setLinkGroupDiscount] = useState<number>(0);
  const [linkGroupDesc, setLinkGroupDesc] = useState('');

  const [linkManagerMode, setLinkManagerMode] = useState<'existing' | 'new'>('new');
  const [linkManagerStaffId, setLinkManagerStaffId] = useState<string>(staff[0]?.id || '');
  const [linkManagerNewName, setLinkManagerNewName] = useState('');
  const [linkManagerNewPhone, setLinkManagerNewPhone] = useState('');
  const [linkManagerNewSalary, setLinkManagerNewSalary] = useState<number>(220000);
  const [linkManagerPin, setLinkManagerPin] = useState<string>(() =>
    String(Math.floor(1000 + Math.random() * 9000))
  );
  const [editBranchTillId, setEditBranchTillId] = useState<string>('');
  const [editBranchGroupId, setEditBranchGroupId] = useState<string>('');
  const [editBranchManagerId, setEditBranchManagerId] = useState<string>('');

  // Modals state
  const [showResetConfirmModal, setShowResetConfirmModal] = useState(false);
  const [showSalesPermsModal, setShowSalesPermsModal] = useState(false);

  // Admin Security PIN management state (Admin-Only)
  const [currentStoredPin, setCurrentStoredPin] = useState<string>(() =>
    securityService.getSupervisorPin()
  );
  const [showCurrentPin, setShowCurrentPin] = useState(false);
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmNewPinInput, setConfirmNewPinInput] = useState('');
  const [showNewPinFields, setShowNewPinFields] = useState(false);
  const [showRestoreDefaultPinModal, setShowRestoreDefaultPinModal] = useState(false);

  const handleUpdateAdminPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUserRole !== 'admin') {
      onShowToast('عذراً، تعديل رمز الأمان الإداري مخصص للمدير / المحاسب فقط', 'error');
      return;
    }
    const cleanNew = newPinInput.trim();
    const cleanConfirm = confirmNewPinInput.trim();
    if (!currentPinInput.trim()) {
      onShowToast('يرجى إدخال رمز الأمان الحالي للتحقق', 'error');
      return;
    }
    if (cleanNew.length < 4) {
      onShowToast('يجب ألا يقل الرمز الجديد عن 4 أرقام أو أحرف', 'error');
      return;
    }
    if (cleanNew !== cleanConfirm) {
      onShowToast('الرمز الجديد وتأكيد الرمز الجديد غير متطابقين ❌', 'error');
      return;
    }
    const res = securityService.setSupervisorPin(currentPinInput, cleanNew);
    if (!res.success) {
      onShowToast(res.message, 'error');
      return;
    }
    setCurrentStoredPin(securityService.getSupervisorPin());
    setCurrentPinInput('');
    setNewPinInput('');
    setConfirmNewPinInput('');
    onAdminPinChanged?.('updated');
    onShowToast('تم حفظ الرمز الجديد وتفعيله فوراً على شاشة الدخول الإدارية ✅', 'success');
  };

  const handleConfirmRestoreDefaultPin = () => {
    if (currentUserRole !== 'admin') {
      onShowToast('عذراً، استعادة الرمز الافتراضي متاحة للمدير العام فقط', 'error');
      return;
    }
    const res = securityService.resetSupervisorPinToDefault();
    setCurrentStoredPin(securityService.getSupervisorPin());
    setCurrentPinInput('');
    setNewPinInput('');
    setConfirmNewPinInput('');
    setShowRestoreDefaultPinModal(false);
    onAdminPinChanged?.('reset');
    onShowToast(`${res.message} — يمكنك عرضه من زر الإظهار أعلاه 🔄`, 'info');
  };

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

  // Bank Account Modal State (Multi-currency opening balances + custom bank/exchange/wallet)
  const [showBankModal, setShowBankModal] = useState(false);
  const [editingBank, setEditingBank] = useState<BankAccountItem | null>(null);
  const [bankName, setBankName] = useState('بنك الكريمي للتمويل الأصغر الإسلامي');
  const [bankEntityType, setBankEntityType] = useState<BankEntityType>('بنك');
  const [showCustomBankInput, setShowCustomBankInput] = useState(false);
  const [customBankNameDraft, setCustomBankNameDraft] = useState('');
  const [bankAccNumber, setBankAccNumber] = useState('');
  const [bankHolder, setBankHolder] = useState(center.name);
  const [bankBranchId, setBankBranchId] = useState<string>('');
  const [bankBranch, setBankBranch] = useState(`${center.city || 'صنعاء'} - معمّم`);
  const [bankCurrency, setBankCurrency] = useState<CurrencyCode>('YER');
  const [bankBalance, setBankBalance] = useState<number>(0);
  const [bankUseMultiSplit, setBankUseMultiSplit] = useState<boolean>(false);
  const [bankBalYER, setBankBalYER] = useState<number>(0);
  const [bankBalSAR, setBankBalSAR] = useState<number>(0);
  const [bankBalUSD, setBankBalUSD] = useState<number>(0);
  const [bankAccountsFilter, setBankAccountsFilter] = useState<'all' | 'active' | 'hidden'>('all');
  const [dirFilter, setDirFilter] = useState<'all' | 'active' | 'hidden' | BankEntityType>('all');
  const [newDirName, setNewDirName] = useState('');
  const [newDirType, setNewDirType] = useState<BankEntityType>('بنك');
  const [editingDirName, setEditingDirName] = useState<string | null>(null);
  const [editingDirDraft, setEditingDirDraft] = useState('');
  const [editingDirType, setEditingDirType] = useState<BankEntityType>('بنك');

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
  const [staffPin, setStaffPin] = useState('4580');
  const [staffActive, setStaffActive] = useState<boolean>(true);
  const [staffCashTillId, setStaffCashTillId] = useState<string>('');
  const [staffCustomerGroupId, setStaffCustomerGroupId] = useState<string>('');
  const [staffScope, setStaffScope] = useState<'branch' | 'general_admin'>('branch');
  const [staffGeneralAdminRole, setStaffGeneralAdminRole] = useState<string>('المدير العام');
  const [revealedStaffPins, setRevealedStaffPins] = useState<Record<string, boolean>>({});
  const [copiedPinKey, setCopiedPinKey] = useState<string | null>(null);

  const copyTextSafe = async (text: string, toastMessage: string, highlightKey?: string) => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      if (highlightKey) {
        setCopiedPinKey(highlightKey);
        setTimeout(() => {
          setCopiedPinKey((prev) => (prev === highlightKey ? null : prev));
        }, 1600);
      }
      onShowToast(toastMessage, 'success');
    } catch {
      onShowToast('تعذر النسخ التلقائي للحافظة، يرجى النسخ يدوياً', 'error');
    }
  };

  // Supplier Modal State (Add + Edit)
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<SupplierItem | null>(null);
  const [supName, setSupName] = useState('');
  const [supCompany, setSupCompany] = useState('');
  const [supCategory, setSupCategory] = useState<string>('عدسات طبية ورقمية');
  const [showNewSupCatInput, setShowNewSupCatInput] = useState(false);
  const [newSupCatDraft, setNewSupCatDraft] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supCity, setSupCity] = useState('صنعاء - شارع الزبيري');
  const [supNotes, setSupNotes] = useState('');
  // Inline quick-add states for Ref Category & Customer Group Insurance
  const [showNewRefCatInput, setShowNewRefCatInput] = useState(false);
  const [newRefCatDraft, setNewRefCatDraft] = useState('');
  const [showNewInsInGroupInput, setShowNewInsInGroupInput] = useState(false);
  const [newInsInGroupName, setNewInsInGroupName] = useState('');

  // Optical Catalog & Local Thermal Printer Draft State
  const [newOpticalItemInput, setNewOpticalItemInput] = useState('');
  const [newOpticalTypeInput, setNewOpticalTypeInput] = useState('');
  const [newOpticalColorInput, setNewOpticalColorInput] = useState('');
  const [editingCatalogEntry, setEditingCatalogEntry] = useState<{
    field: 'items' | 'types' | 'colors';
    index: number;
    draft: string;
  } | null>(null);
  const [opticalCatalogDraft, setOpticalCatalogDraft] = useState<OpticalCatalogSettings>(opticalCatalog);
  const [printerDraft, setPrinterDraft] = useState<ThermalPrinterConfig>(printerSettings);
  const [draftStaffActiveMap, setDraftStaffActiveMap] = useState<Record<string, boolean>>({});

  const isOpticalCatalogDirty =
    JSON.stringify(opticalCatalogDraft) !== JSON.stringify(opticalCatalog);
  const isOpticalCatalogDirtyRef = useRef(false);
  isOpticalCatalogDirtyRef.current = isOpticalCatalogDirty;

  const isPrinterDirty =
    JSON.stringify(printerDraft) !== JSON.stringify(printerSettings);
  const isPrinterDirtyRef = useRef(false);
  isPrinterDirtyRef.current = isPrinterDirty;

  // Master Products Catalog State (Admin-Only CRUD in Settings)
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState<ProductCategory>('optics');
  const [prodBrand, setProdBrand] = useState('');
  const [prodSellingPrice, setProdSellingPrice] = useState<number>(0);
  const [prodCostPrice, setProdCostPrice] = useState<number>(0);
  const [prodBarcode, setProdBarcode] = useState('');
  const [editingProdId, setEditingProdId] = useState<string | null>(null);

  // Master Purchase Reference Items State (Admin-Only CRUD in Settings)
  const [refItemName, setRefItemName] = useState('');
  const [refItemType, setRefItemType] = useState('');
  const [refMeasurement, setRefMeasurement] = useState('');
  const [refCategory, setRefCategory] = useState<string>('عدسات طبية ورقمية');
  const [editingRefId, setEditingRefId] = useState<string | null>(null);

  useEffect(() => {
    if (!isPrinterDirtyRef.current) {
      setPrinterDraft(printerSettings);
    }
  }, [printerSettings]);

  useEffect(() => {
    if (!isOpticalCatalogDirtyRef.current) {
      setOpticalCatalogDraft(opticalCatalog);
    }
  }, [opticalCatalog]);

  const isPinFormDirty = Boolean(
    currentPinInput.trim() || newPinInput.trim() || confirmNewPinInput.trim()
  );
  const isStaffStatusDirty = Object.keys(draftStaffActiveMap).length > 0;
  const isProductsOrRefDirty = Boolean(
    prodName.trim() || refItemName.trim() || editingProdId || editingRefId
  );

  const hasUnsavedSettingsChanges =
    isCenterDirty ||
    isPinFormDirty ||
    isStaffStatusDirty ||
    isOpticalCatalogDirty ||
    isPrinterDirty ||
    isProductsOrRefDirty;

  useEffect(() => {
    onDirtyChange?.(hasUnsavedSettingsChanges);
  }, [hasUnsavedSettingsChanges, onDirtyChange]);

  useEffect(() => {
    return () => {
      onDirtyChange?.(false);
    };
  }, [onDirtyChange]);

  const isCurrentSubTabDirty = (): boolean => {
    if (activeSubTab === 'roles') return isCenterDirty || isPinFormDirty;
    if (activeSubTab === 'staff') return isStaffStatusDirty;
    if (activeSubTab === 'optical_printer') {
      return isOpticalCatalogDirty || isPrinterDirty || isProductsOrRefDirty;
    }
    return false;
  };

  const commitSubTabChanges = (targetTab: SettingsSubTab) => {
    if (targetTab === 'roles' && isCenterDirty) {
      onUpdateCenterInfo({
        ...center,
        name: centerName.trim() || center.name,
        shortName: centerShortName.trim() || centerName.trim() || center.shortName,
        city: centerCity.trim() || center.city,
        address: centerAddress.trim(),
        phone: centerPhone.trim(),
        whatsapp: centerWhatsapp.trim(),
        workingHours: workingHours.trim()
      });
    } else if (targetTab === 'staff' && isStaffStatusDirty && onUpdateStaff) {
      Object.entries(draftStaffActiveMap).forEach(([staffId, nextActive]) => {
        const target = staff.find((st) => st.id === staffId);
        if (target && (target.active !== false) !== nextActive) {
          onUpdateStaff({ ...target, active: nextActive });
        }
      });
      setDraftStaffActiveMap({});
    } else if (targetTab === 'optical_printer') {
      if (isOpticalCatalogDirty) {
        onUpdateOpticalCatalog?.(opticalCatalogDraft);
        setEditingCatalogEntry(null);
      }
      if (isPrinterDirty) {
        onUpdatePrinterSettings?.(printerDraft);
      }
    }
  };

  const quickSaveAllRef = useRef<() => void>(() => {});
  quickSaveAllRef.current = () => {
    commitSubTabChanges(activeSubTab);
  };

  useEffect(() => {
    if (!onRegisterQuickSave) return;
    onRegisterQuickSave(() => quickSaveAllRef.current());
    return () => {
      onRegisterQuickSave(null);
    };
  }, [onRegisterQuickSave]);

  const handleSelectSubTab = (tabId: SettingsSubTab) => {
    if (tabId === activeSubTab) return;
    if (isCurrentSubTabDirty()) {
      commitSubTabChanges(activeSubTab);
    }
    setActiveSubTab(tabId);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      requestAnimationFrame(() => {
        subContentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
  };

  const handleSaveStaffStatusChanges = () => {
    if (!onUpdateStaff) return;
    const entries = Object.entries(draftStaffActiveMap);
    if (entries.length === 0) return;
    entries.forEach(([staffId, nextActive]) => {
      const target = staff.find((st) => st.id === staffId);
      if (target && (target.active !== false) !== nextActive) {
        onUpdateStaff({ ...target, active: nextActive });
      }
    });
    setDraftStaffActiveMap({});
    onShowToast('تم الحفظ بنجاح — اعتماد حالات تفعيل/إيقاف الموظفين', 'success');
  };

  const handleSaveOpticalCatalog = () => {
    onUpdateOpticalCatalog?.(opticalCatalogDraft);
    setEditingCatalogEntry(null);
    onShowToast('تم الحفظ بنجاح — تحديث القوائم البصرية ومزامنتها مع المبيعات', 'success');
  };

  // Customer Group Modal State
  const [showCustomerGroupModal, setShowCustomerGroupModal] = useState(false);
  const [editingCustomerGroup, setEditingCustomerGroup] = useState<CustomerGroupItem | null>(null);
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [groupDiscount, setGroupDiscount] = useState<number>(0);
  const [groupBranchId, setGroupBranchId] = useState<string>('all');
  const [groupIsInsurance, setGroupIsInsurance] = useState<boolean>(false);
  const [groupInsuranceCompanyId, setGroupInsuranceCompanyId] = useState<string>('');

  // Insurance Company Modal State (Centralized Management)
  const [showInsCompanyModal, setShowInsCompanyModal] = useState(false);
  const [editingInsCompany, setEditingInsCompany] = useState<InsuranceCompanyItem | null>(null);
  const [insCompName, setInsCompName] = useState('');
  const [insCompCode, setInsCompCode] = useState('');
  const [insCompDiscount, setInsCompDiscount] = useState<number>(15);
  const [insCompCopay, setInsCompCopay] = useState<number>(20);
  const [insCompPhone, setInsCompPhone] = useState('');
  const [insCompContact, setInsCompContact] = useState('');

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

  // Roles Matrix Data (3-Tier Architecture: Admin/Accountant, Branch Manager, and Sales Staff)
  const ROLES_INFO: {
    role: UserRole;
    name: string;
    description: string;
    badgeColor: string;
    permissions: string[];
  }[] = [
    {
      role: 'admin',
      name: 'المدير / المحاسب (Full Admin)',
      description: 'تحكم كامل بجميع الفروع والواجهات، الإعدادات، المعامل الخارجية، جداول جوجل، والتقارير المالية الشاملة.',
      badgeColor: 'emerald',
      permissions: [
        'الوصول الكامل لكافة التقارير المالية والأرباح والملخصات الإدارية',
        'إصدار وتعديل وحذف فواتير المبيعات وسندات القبض والصرف',
        'إدارة المعامل الخارجية، أرصدة الصناديق والمصارف، وسداد الموردين',
        'إدارة فروع المركز، المستخدمين، الصلاحيات، وإعدادات Google Sheets',
        'استعراض كافة السجلات المؤرشفة وكشوفات حسابات العملاء السابقة'
      ]
    },
    {
      role: 'branch_manager',
      name: 'مدير الفرع (Branch Manager)',
      description: 'إدارة يومية متكاملة لفرعه المعزول فقط (المبيعات، الطلبيات، المصروفات، والمشتريات).',
      badgeColor: 'sky',
      permissions: [
        'إصدار فواتير المبيعات (نقداً، آجل، تأمين) وسندات القبض للفرع',
        'إنشاء ومتابعة الطلبيات الخارجية للعدسات مع الإدارة والموردين',
        'تسجيل المصروفات التشغيلية اليومية وفواتير مشتريات الفرع وسلف الموظفين',
        'إغلاق الدوام اليومي بالترحيل التلقائي لجدول الفرع الشهري في Google Sheets'
      ]
    },
    {
      role: 'sales',
      name: 'موظف المبيعات (Sales Staff)',
      description: 'واجهة بيع سريعة ومحصورة بالمبيعات وسندات القبض للوردية الحالية فقط دون مصروفات أو مشتريات.',
      badgeColor: 'amber',
      permissions: [
        'تسجيل فواتير المبيعات / الكاشير للعملاء (دون تعديل أو حذف السجلات السابقة)',
        'إصدار سندات قبض نقدية/بنكية للوردية النشطة فقط',
        'إخفاء تبويبات المصروفات التشغيلية والمشتريات والموردين والطلبيات الخارجية',
        'إغلاق الدوام اليومي بالترحيل التلقائي لجدول الفرع الشهري وتصفير الواجهة'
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

  // Submit Branch (with mandatory 3-part linkage on creation)
  const handleSaveBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchName.trim()) return;

    if (editingBranch && onUpdateBranch) {
      const selectedMgr = staff.find((s) => s.id === editBranchManagerId);
      const updatedBranch: BranchItem = {
        ...editingBranch,
        name: branchName.trim(),
        code: branchCode.trim() || editingBranch.code,
        city: branchCity.trim() || center.city || 'صنعاء',
        address: branchAddress.trim() || editingBranch.address,
        phone: branchPhone.trim() || center.phone,
        isMain: branchIsMain,
        cashTillId: editBranchTillId || editingBranch.cashTillId,
        customerGroupId: editBranchGroupId || editingBranch.customerGroupId,
        managerStaffId: editBranchManagerId || editingBranch.managerStaffId,
        managerName: selectedMgr ? selectedMgr.name : editingBranch.managerName
      };
      onUpdateBranch(updatedBranch);
      setEditingBranch(null);
      setShowBranchModal(false);
      onShowToast(`تم حفظ وتحديث الفرع: ${updatedBranch.name} بنجاح`, 'success');
      return;
    }

    // Validate mandatory 3-part linkage for new branch
    const cleanTillName = linkTillName.trim() || `صندوق كاشير ${branchName.trim()}`;
    const cleanGroupName = linkGroupName.trim() || `عملاء ${branchName.trim()}`;

    let resolvedManager: StaffMember | undefined;
    const cleanedManagerPin = sanitizePinInput(linkManagerPin);
    const rawManagerPhone = sanitizePhoneInput(
      linkManagerNewPhone.trim() || branchPhone.trim() || center.phone || ''
    );
    if (linkManagerMode === 'existing') {
      const found = staff.find((s) => s.id === linkManagerStaffId);
      if (!found) {
        onShowToast('يرجى اختيار مدير الفرع من الكادر أو إدخال بيانات مدير جديد', 'error');
        return;
      }
      const existingPin = sanitizePinInput(found.pin || '');
      resolvedManager = {
        ...found,
        role: found.role === 'admin' ? 'admin' : 'branch_manager',
        roleLabel: found.role === 'admin' ? 'المدير / المحاسب' : 'مدير الفرع',
        pin: existingPin.length >= 4 ? existingPin : cleanedManagerPin || '2026'
      };
    } else {
      if (!linkManagerNewName.trim()) {
        onShowToast('إضافة مدير الفرع إلزامية: يرجى كتابة اسم مدير الفرع الجديد', 'error');
        return;
      }
      if (normalizePhoneDigits(rawManagerPhone).length < 6) {
        onShowToast('يرجى إدخال رقم جوال صحيح لمدير الفرع (لا يقل عن 6 أرقام) ليتمكن من تسجيل الدخول', 'error');
        return;
      }
      if (cleanedManagerPin.length < 4) {
        onShowToast('يجب ألا يقل رمز الدخول (PIN) لمدير الفرع عن 4 أرقام', 'error');
        return;
      }
    }

    const ts = Date.now();
    const newBranchId = `br-${ts}`;
    const newTillId = `till-${ts + 1}`;
    const newGroupId = `grp-${ts + 2}`;

    const finalManager: StaffMember = resolvedManager
      ? {
          ...resolvedManager,
          branchId: newBranchId,
          branchName: branchName.trim()
        }
      : {
          id: `staff-${ts + 3}`,
          name: linkManagerNewName.trim(),
          role: 'branch_manager',
          roleLabel: 'مدير الفرع',
          profession: 'استشاري بصريات ومبيعات',
          hireDate: new Date().toISOString().slice(0, 10),
          branchId: newBranchId,
          branchName: branchName.trim(),
          phone: rawManagerPhone,
          pin: cleanedManagerPin,
          salaryYER: linkManagerNewSalary,
          baseSalaryYER: linkManagerNewSalary,
          commissionPercentage: 3,
          shift: 'دوام كامل',
          workingHours: center.workingHours || '9:00 ص - 9:00 م',
          maxAdvanceLimitYER: 80000,
          currentAdvanceBalanceYER: 0,
          active: true
        };

    const meta = getCurrencyMeta(linkTillCurrency);
    const balYER = Math.round((linkTillBalance || 0) * meta.rateToYER);

    const newTill: CashTillItem = {
      id: newTillId,
      name: cleanTillName,
      branchId: newBranchId,
      branchName: branchName.trim(),
      custodianName: linkTillCustodian.trim() || finalManager.name,
      currency: linkTillCurrency,
      currentBalanceYER: balYER,
      openingBalanceInCurrency: linkTillBalance || 0,
      currentBalanceInCurrency: linkTillBalance || 0,
      currencyBalances: { [linkTillCurrency]: linkTillBalance || 0 }
    };

    const newGroup: CustomerGroupItem = {
      id: newGroupId,
      name: cleanGroupName,
      branchId: newBranchId,
      branchName: branchName.trim(),
      discountPercentage: linkGroupDiscount || 0,
      description: linkGroupDesc.trim() || `مجموعة عملاء ${branchName.trim()}`
    };

    const newBranch: BranchItem = {
      id: newBranchId,
      name: branchName.trim(),
      code: branchCode.trim() || `BR-${Math.floor(10 + Math.random() * 90)}`,
      city: branchCity.trim() || center.city || 'صنعاء',
      address: branchAddress.trim() || center.address,
      phone: branchPhone.trim() || center.phone,
      isMain: branchIsMain,
      cashTillId: newTillId,
      customerGroupId: newGroupId,
      managerStaffId: finalManager.id,
      managerName: finalManager.name
    };

    if (onAddBranchWithLinks) {
      onAddBranchWithLinks({
        branch: newBranch,
        cashTill: newTill,
        customerGroup: newGroup,
        managerStaff: finalManager,
        isExistingManager: linkManagerMode === 'existing'
      });
    } else if (onAddBranch) {
      onAddBranch(newBranch);
      onAddCashTill?.(newTill);
      onAddCustomerGroup?.(newGroup);
      if (linkManagerMode === 'existing') {
        onUpdateStaff?.(finalManager);
      } else {
        onAddStaff?.(finalManager);
      }
      onShowToast(`تمت إضافة الفرع (${newBranch.name}) وربطه بالصندوق والمجموعة ومدير الفرع`, 'success');
    }

    setBranchName('');
    setBranchCode('');
    setBranchAddress('');
    setLinkTillName('');
    setLinkTillCustodian('');
    setLinkTillBalance(0);
    setLinkGroupName('');
    setLinkGroupDiscount(0);
    setLinkGroupDesc('');
    setLinkManagerNewName('');
    setLinkManagerNewPhone('');
    setLinkManagerPin(String(Math.floor(1000 + Math.random() * 9000)));
    setShowBranchModal(false);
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
      const safeYER = Math.max(0, splitYER || 0);
      const safeSAR = Math.max(0, splitSAR || 0);
      const safeUSD = Math.max(0, splitUSD || 0);
      const totalYER = Math.round(safeYER + safeSAR * sarRate + safeUSD * usdRate);
      const balances: Partial<Record<CurrencyCode, number>> = {
        YER: safeYER,
        SAR: safeSAR,
        USD: safeUSD
      };
      const dominant: CurrencyCode =
        safeYER > 0
          ? 'YER'
          : safeSAR > 0
          ? 'SAR'
          : safeUSD > 0
          ? 'USD'
          : primaryCurrency;
      return {
        currency: dominant,
        currentBalanceYER: totalYER,
        openingBalanceInCurrency: dominant === 'YER' ? totalYER : (balances[dominant] || 0),
        currentBalanceInCurrency: dominant === 'YER' ? totalYER : (balances[dominant] || 0),
        currencyBalances: balances
      };
    }

    const meta = getCurrencyMeta(primaryCurrency);
    const totalYER = Math.round((primaryAmt || 0) * meta.rateToYER);
    return {
      currency: primaryCurrency,
      currentBalanceYER: totalYER,
      openingBalanceInCurrency: primaryAmt || 0,
      currentBalanceInCurrency: primaryAmt || 0,
      currencyBalances: { [primaryCurrency]: primaryAmt || 0 } as Partial<Record<CurrencyCode, number>>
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
      const updatedTill: CashTillItem = {
        ...editingTill,
        name: tillName.trim(),
        branchId: b ? b.id : editingTill.branchId,
        branchName: b ? b.name : editingTill.branchName,
        custodianName: tillCustodian.trim() || 'أمين الصندوق',
        ...payload
      };
      onUpdateCashTill(updatedTill);
      setEditingTill(null);
      setShowTillModal(false);
      onShowToast(`تم حفظ وتحديث الصندوق: ${updatedTill.name} بنجاح`, 'success');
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
      setTillName('');
      setTillCustodian('');
      setTillBalance(0);
      setTillBalYER(0);
      setTillBalSAR(0);
      setTillBalUSD(0);
      setShowTillModal(false);
    }
  };

  // Submit Bank
  const handleSaveBank = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedBankName = (showCustomBankInput ? customBankNameDraft : bankName).trim();
    if (!resolvedBankName) {
      onShowToast('يرجى إدخال اسم البنك أو الصراف أو المحفظة', 'error');
      return;
    }
    if (!bankAccNumber.trim()) {
      onShowToast('يرجى إدخال رقم الحساب أو المحفظة', 'error');
      return;
    }
    onAddBankDirectoryName?.(resolvedBankName, bankEntityType);

    const payload = buildCurrencyPayload(
      bankUseMultiSplit,
      bankCurrency,
      bankBalance,
      bankBalYER,
      bankBalSAR,
      bankBalUSD
    );

    const selectedBr = bankBranchId ? branches.find((b) => b.id === bankBranchId) : undefined;
    const resolvedBranchId = selectedBr ? selectedBr.id : undefined;
    const resolvedBranchName = selectedBr
      ? selectedBr.name
      : 'معمّم على جميع الفروع';

    if (editingBank && onUpdateBankAccount) {
      const updatedBank: BankAccountItem = {
        ...editingBank,
        bankName: resolvedBankName,
        entityType: bankEntityType,
        accountNumber: bankAccNumber.trim(),
        accountHolder: bankHolder.trim() || center.name,
        branchId: resolvedBranchId,
        branchName: resolvedBranchName,
        ...payload
      };
      onUpdateBankAccount(updatedBank);
      setEditingBank(null);
      setShowCustomBankInput(false);
      setCustomBankNameDraft('');
      setShowBankModal(false);
      onShowToast(`تم حفظ وتحديث الحساب: ${updatedBank.bankName} (${bankEntityType}) بنجاح ✅`, 'success');
    } else if (onAddBankAccount) {
      const newBank: BankAccountItem = {
        id: `bank-${Date.now()}`,
        bankName: resolvedBankName,
        entityType: bankEntityType,
        active: true,
        accountNumber: bankAccNumber.trim(),
        accountHolder: bankHolder.trim() || center.name,
        branchId: resolvedBranchId,
        branchName: resolvedBranchName,
        ...payload
      };
      onAddBankAccount(newBank);
      setBankAccNumber('');
      setBankBalance(0);
      setBankBalYER(0);
      setBankBalSAR(0);
      setBankBalUSD(0);
      setShowCustomBankInput(false);
      setCustomBankNameDraft('');
      setShowBankModal(false);
      onShowToast(`تمت إضافة "${resolvedBankName}" وتعميمه في دليل البنوك والمحافظ بنجاح ✅`, 'success');
    }
  };

  // Submit Staff (Supports General Admin across all branches without forcing branch/till/group)
  const handleSaveStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName.trim()) return;
    const cleanedPhone = sanitizePhoneInput(staffPhone);
    if (normalizePhoneDigits(cleanedPhone).length < 6) {
      onShowToast('يرجى إدخال رقم جوال صحيح للموظف (لا يقل عن 6 أرقام) ليتمكن من تسجيل الدخول', 'error');
      return;
    }
    const cleanedPin = sanitizePinInput(staffPin);
    if (cleanedPin.length < 4) {
      onShowToast('يجب ألا يقل رمز الدخول الشخصي (PIN) للموظف عن 4 أرقام', 'error');
      return;
    }

    const isGeneralAdminScope = staffScope === 'general_admin' || staffBranchId === 'all';
    const b = isGeneralAdminScope
      ? undefined
      : branches.find((item) => item.id === staffBranchId) || branches[0];
    const targetBranchId = isGeneralAdminScope
      ? 'all'
      : b
      ? b.id
      : editingStaff?.branchId || 'br-mabarzi-main';
    const targetBranchName = isGeneralAdminScope
      ? 'عام لجميع الفروع'
      : b
      ? b.name
      : editingStaff?.branchName || 'المركز الرئيسي - شارع الزبيري';

    const resolvedTill =
      !isGeneralAdminScope && staffCashTillId
        ? cashTills.find((t) => t.id === staffCashTillId && t.branchId === targetBranchId)
        : undefined;
    const resolvedGroup =
      !isGeneralAdminScope && staffCustomerGroupId
        ? customerGroups.find(
            (g) => g.id === staffCustomerGroupId && (g.branchId === targetBranchId || g.branchId === 'all' || !g.branchId)
          )
        : undefined;

    const finalRole: UserRole = isGeneralAdminScope ? 'admin' : staffRole;
    const finalRoleLabel = isGeneralAdminScope
      ? staffGeneralAdminRole.trim() || staffRoleLabel.trim() || 'طاقم إداري عام'
      : staffRoleLabel;

    if (editingStaff && onUpdateStaff) {
      const updatedStaff: StaffMember = {
        ...editingStaff,
        name: staffName.trim(),
        role: finalRole,
        roleLabel: finalRoleLabel,
        profession: staffProfession.trim() || finalRoleLabel,
        hireDate: staffHireDate || new Date().toISOString().slice(0, 10),
        branchId: targetBranchId,
        branchName: targetBranchName,
        staffScope: isGeneralAdminScope ? 'general_admin' : 'branch',
        generalAdminRole: isGeneralAdminScope ? finalRoleLabel : undefined,
        phone: cleanedPhone,
        salaryYER: staffSalary,
        baseSalaryYER: staffSalary,
        commissionPercentage: isGeneralAdminScope ? 0 : staffCommissionPercentage,
        shift: staffShift,
        workingHours: staffHours,
        maxAdvanceLimitYER: staffAdvanceLimit,
        pin: cleanedPin,
        assignedCashTillId: resolvedTill?.id,
        assignedCustomerGroupId: resolvedGroup?.id,
        active: staffActive
      };
      onUpdateStaff(updatedStaff);
      setEditingStaff(null);
      setShowStaffModal(false);
      onShowToast(`تم حفظ وتحديث بيانات الموظف: ${staffName} بنجاح`, 'success');
    } else if (onAddStaff) {
      const newStaff: StaffMember = {
        id: `staff-${Date.now()}`,
        name: staffName.trim(),
        role: finalRole,
        roleLabel: finalRoleLabel,
        profession: staffProfession.trim() || finalRoleLabel,
        hireDate: staffHireDate || new Date().toISOString().slice(0, 10),
        branchId: targetBranchId,
        branchName: targetBranchName,
        staffScope: isGeneralAdminScope ? 'general_admin' : 'branch',
        generalAdminRole: isGeneralAdminScope ? finalRoleLabel : undefined,
        phone: cleanedPhone,
        salaryYER: staffSalary,
        baseSalaryYER: staffSalary,
        commissionPercentage: isGeneralAdminScope ? 0 : staffCommissionPercentage,
        shift: staffShift,
        workingHours: staffHours,
        maxAdvanceLimitYER: staffAdvanceLimit,
        currentAdvanceBalanceYER: 0,
        pin: cleanedPin,
        assignedCashTillId: resolvedTill?.id,
        assignedCustomerGroupId: resolvedGroup?.id,
        active: staffActive
      };
      onAddStaff(newStaff);
      setStaffName('');
      setStaffPhone('');
      setStaffCashTillId('');
      setStaffCustomerGroupId('');
      setStaffScope('branch');
      setShowStaffModal(false);
      onShowToast(`تم حفظ وتسجيل الموظف الجديد: ${newStaff.name} بنجاح`, 'success');
    }
  };

  // Submit Supplier (Add & Edit)
  const handleSaveSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName.trim()) return;
    const resolvedCategory = (showNewSupCatInput ? newSupCatDraft : supCategory).trim() || 'عدسات طبية ورقمية';
    onAddSupplierCategory?.(resolvedCategory);

    if (editingSupplier && onUpdateSupplier) {
      const updatedSupplier: SupplierItem = {
        ...editingSupplier,
        name: supName.trim(),
        company: supCompany.trim() || supName.trim(),
        category: resolvedCategory,
        phone: supPhone.trim() || editingSupplier.phone,
        city: supCity.trim() || editingSupplier.city,
        notes: supNotes.trim()
      };
      onUpdateSupplier(updatedSupplier);
      setEditingSupplier(null);
      setShowNewSupCatInput(false);
      setNewSupCatDraft('');
      setShowSupplierModal(false);
      onShowToast(`تم حفظ وتحديث بيانات المورد: ${updatedSupplier.name} بنجاح`, 'success');
    } else if (onAddSupplier) {
      const newSup: SupplierItem = {
        id: `sup-${Date.now()}`,
        name: supName.trim(),
        company: supCompany.trim() || supName.trim(),
        category: resolvedCategory,
        phone: supPhone.trim() || '771122334',
        city: supCity.trim() || 'صنعاء',
        balanceDueYER: 0,
        notes: supNotes.trim()
      };
      onAddSupplier(newSup);
      setSupName('');
      setSupCompany('');
      setSupPhone('');
      setSupNotes('');
      setShowNewSupCatInput(false);
      setNewSupCatDraft('');
      setShowSupplierModal(false);
      onShowToast(`تم حفظ وإضافة المورد الجديد: ${newSup.name} بنجاح`, 'success');
    }
  };

  // Submit Expense Category
  const handleSaveExpCat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expCatName.trim()) return;
    if (editingExpCat && onUpdateExpenseCategory) {
      const updatedCat: ExpenseCategoryItem = {
        ...editingExpCat,
        name: expCatName.trim(),
        description: expCatDesc.trim()
      };
      onUpdateExpenseCategory(updatedCat);
      setEditingExpCat(null);
      setShowExpCatModal(false);
      onShowToast(`تم حفظ وتحديث بند المصروف: ${expCatName} بنجاح`, 'success');
    } else if (onAddExpenseCategory) {
      const newCat: ExpenseCategoryItem = {
        id: `exp-cat-${Date.now()}`,
        name: expCatName.trim(),
        description: expCatDesc.trim()
      };
      onAddExpenseCategory(newCat);
      setExpCatName('');
      setExpCatDesc('');
      setShowExpCatModal(false);
      onShowToast(`تم حفظ وإضافة بند المصروف الجديد: ${newCat.name} بنجاح`, 'success');
    }
  };

  // Submit Customer Group
  const handleSaveCustomerGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    const b = branches.find((item) => item.id === groupBranchId);
    const insComp = groupIsInsurance
      ? insuranceCompanies.find((c) => c.id === groupInsuranceCompanyId)
      : undefined;

    if (editingCustomerGroup && onUpdateCustomerGroup) {
      const updatedGroup: CustomerGroupItem = {
        ...editingCustomerGroup,
        name: groupName.trim(),
        branchId: groupBranchId,
        branchName: groupBranchId === 'all' ? 'كافة الفروع' : (b ? b.name : 'كافة الفروع'),
        discountPercentage: groupDiscount,
        description: groupDesc.trim() || 'فئة عملاء معتمدة',
        isInsuranceGroup: groupIsInsurance,
        insuranceCompanyId: insComp?.id,
        insuranceCompanyName: insComp?.name
      };
      onUpdateCustomerGroup(updatedGroup);
      setEditingCustomerGroup(null);
      setShowCustomerGroupModal(false);
      onShowToast(`تم حفظ وتحديث فئة العملاء: ${groupName} بنجاح`, 'success');
    } else if (onAddCustomerGroup) {
      const newG: CustomerGroupItem = {
        id: `grp-${Date.now()}`,
        name: groupName.trim(),
        branchId: groupBranchId,
        branchName: groupBranchId === 'all' ? 'كافة الفروع' : (b ? b.name : 'كافة الفروع'),
        discountPercentage: groupDiscount,
        description: groupDesc.trim() || 'فئة عملاء معتمدة',
        isInsuranceGroup: groupIsInsurance,
        insuranceCompanyId: insComp?.id,
        insuranceCompanyName: insComp?.name
      };
      onAddCustomerGroup(newG);
      setGroupName('');
      setGroupDesc('');
      setGroupDiscount(0);
      setGroupBranchId('all');
      setGroupIsInsurance(false);
      setGroupInsuranceCompanyId('');
      setShowCustomerGroupModal(false);
      onShowToast(`تم حفظ وإضافة فئة العملاء الجديدة: ${newG.name} بنجاح`, 'success');
    }
  };

  // Submit Insurance Company
  const handleSaveInsCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (!insCompName.trim()) return;
    if (editingInsCompany && onUpdateInsuranceCompany) {
      const updatedComp: InsuranceCompanyItem = {
        ...editingInsCompany,
        name: insCompName.trim(),
        code: insCompCode.trim() || editingInsCompany.code,
        defaultDiscountPercentage: insCompDiscount,
        defaultCopayPercentage: insCompCopay,
        phone: insCompPhone.trim() || undefined,
        contactPerson: insCompContact.trim() || undefined
      };
      onUpdateInsuranceCompany(updatedComp);
      setEditingInsCompany(null);
      setShowInsCompanyModal(false);
      onShowToast(`تم حفظ وتحديث شركة التأمين: ${insCompName} بنجاح`, 'success');
    } else if (onAddInsuranceCompany) {
      const created: InsuranceCompanyItem = {
        id: `ins-${Date.now()}`,
        name: insCompName.trim(),
        code: insCompCode.trim() || `INS-${Math.floor(100 + Math.random() * 900)}`,
        defaultDiscountPercentage: insCompDiscount,
        defaultCopayPercentage: insCompCopay,
        phone: insCompPhone.trim() || undefined,
        contactPerson: insCompContact.trim() || undefined,
        address: center.city || 'صنعاء',
        active: true
      };
      onAddInsuranceCompany(created);
      setInsCompName('');
      setInsCompCode('');
      setInsCompDiscount(15);
      setInsCompCopay(20);
      setInsCompPhone('');
      setInsCompContact('');
      setShowInsCompanyModal(false);
      onShowToast(`تم حفظ وإضافة شركة التأمين: ${created.name} بنجاح`, 'success');
    }
  };

  // Submit Till Variance
  const handleRecordVariance = (e: React.FormEvent) => {
    e.preventDefault();
    if (onRegisterTillVariance) {
      onRegisterTillVariance(varianceTillName, expectedBalance, actualBalance, varianceNote);
      setVarianceNote('');
    }
  };

  return (
    <div className="space-y-5 pb-32 sm:pb-14 text-right overflow-visible" style={{ touchAction: 'auto' }}>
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

        {/* 7 Centralized Control Sub-Tabs (Horizontal Scroll on Mobile, Grid on Larger Screens) */}
        <div
          className="flex sm:grid sm:grid-cols-4 lg:grid-cols-7 items-center gap-1.5 sm:gap-2 pt-3 overflow-auto scrollbar-none pb-1 sm:pb-0"
          style={{ touchAction: 'auto', WebkitOverflowScrolling: 'touch' }}
        >
          {[
            { id: 'roles', label: '🏢 الفرع والصلاحيات' },
            { id: 'tills_banks', label: '💱 الصناديق والبنوك' },
            { id: 'customer_groups', label: '👥 العملاء والتأمين' },
            { id: 'staff', label: '👨‍💼 الموظفون والرواتب' },
            { id: 'suppliers', label: '🚚 الموردون' },
            { id: 'expenses_cats', label: '🏷️ المصروفات' },
            { id: 'optical_printer', label: '🖨️ الأصناف والطابعة' }
          ].map((tab) => {
            const isSelected = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectSubTab(tab.id as SettingsSubTab)}
                className={`min-h-[44px] py-2 px-3 sm:px-2 rounded-2xl text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer active:scale-95 text-center touch-manipulation select-none shrink-0 whitespace-nowrap sm:whitespace-normal ${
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

        {/* Branch-Anchored Master Selector (الفرع كمرجع أساسي أو كافة الفروع) */}
        {(activeSubTab === 'roles' ||
          activeSubTab === 'tills_banks' ||
          activeSubTab === 'customer_groups' ||
          activeSubTab === 'staff' ||
          activeSubTab === 'suppliers' ||
          activeSubTab === 'expenses_cats') && (
          <div className="mt-3 pt-2.5 border-t border-slate-700/70 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-sky-300 ml-1">🏢 الفرع المرجعي:</span>
            {branches.map((b) => {
              const isBrSelected = selectedSettingsBranchId === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedSettingsBranchId(b.id)}
                  className={`min-h-[36px] px-3 py-1 rounded-xl text-[11px] font-bold transition cursor-pointer active:scale-95 border ${
                    isBrSelected
                      ? 'bg-sky-600/25 border-sky-400 text-white shadow-sm'
                      : 'bg-slate-900/80 border-slate-700/80 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <span>{b.isMain ? '⭐' : '🏢'} {b.name}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setSelectedSettingsBranchId('all')}
              className={`min-h-[36px] px-3 py-1 rounded-xl text-[11px] font-bold transition cursor-pointer active:scale-95 border ${
                selectedSettingsBranchId === 'all'
                  ? 'bg-teal-600/25 border-teal-400 text-teal-200'
                  : 'bg-slate-900/80 border-slate-700/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              🌐 كافة الفروع ({branches.length})
            </button>
          </div>
        )}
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
                      if (r.role === currentUserRole) return;
                      if (hasUnsavedSettingsChanges) {
                        commitSubTabChanges(activeSubTab);
                      }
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

          {/* Admin Security PIN Management Section (Admin Only) */}
          {currentUserRole === 'admin' && (
            <div className="bg-slate-900/95 border border-emerald-500/30 rounded-3xl p-4 sm:p-5 shadow-lg space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🔐</span>
                  <div>
                    <h3 className="font-bold text-white text-base">الأمان ورمز الدخول الإداري</h3>
                    <p className="text-xs text-slate-400">
                      إدارة وتغيير رمز الدخول الخاص بحساب المدير العام / المحاسب في نافذة التحقق (RBAC)
                    </p>
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-[11px] font-bold border self-start sm:self-auto ${
                    currentStoredPin === '1234'
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                      : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  }`}
                >
                  {currentStoredPin === '1234' ? '⚠️ الرمز الافتراضي مفعل' : '🛡️ رمز مخصّص ومفعّل'}
                </span>
              </div>

              {/* Current PIN Display Box with Show/Hide Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                <div className="space-y-0.5">
                  <span className="text-[11px] text-slate-400 block">الرمز الإداري الحالي المعتمد:</span>
                  <div className="flex items-center gap-2">
                    <span
                      dir="ltr"
                      className="font-mono text-base sm:text-lg font-black tracking-widest text-emerald-300"
                    >
                      {showCurrentPin ? currentStoredPin : '•'.repeat(Math.max(4, currentStoredPin.length))}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCurrentPin((prev) => !prev)}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 font-bold text-xs transition cursor-pointer active:scale-95 flex items-center gap-1.5 touch-manipulation"
                  >
                    <span>{showCurrentPin ? '🙈' : '👁️'}</span>
                    <span>{showCurrentPin ? 'إخفاء الرمز' : 'إظهار الرمز'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => copyTextSafe(String(currentStoredPin).trim(), 'تم نسخ الرمز', 'admin-pin')}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/35 font-bold text-xs transition cursor-pointer active:scale-95 flex items-center gap-1.5 touch-manipulation"
                    title="نسخ رمز PIN فقط"
                  >
                    <span>{copiedPinKey === 'admin-pin' ? '✅' : '📋'}</span>
                    <span>{copiedPinKey === 'admin-pin' ? 'تم النسخ' : 'نسخ الرمز PIN'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowRestoreDefaultPinModal(true)}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 font-bold text-xs transition cursor-pointer active:scale-95 flex items-center gap-1.5 touch-manipulation"
                    title="استعادة الرمز الافتراضي في حال نسيان الرمز المعدل"
                  >
                    <span>🔄</span>
                    <span>استعادة الرمز الافتراضي</span>
                  </button>
                </div>
              </div>

              {/* Change Admin PIN Form */}
              <form onSubmit={handleUpdateAdminPin} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">الرمز الحالي *</label>
                    <input
                      type={showNewPinFields ? 'text' : 'password'}
                      inputMode="numeric"
                      autoComplete="current-password"
                      required
                      value={currentPinInput}
                      onChange={(e) => setCurrentPinInput(e.target.value)}
                      placeholder="أدخل الرمز الحالي..."
                      className="w-full min-h-[44px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold mb-1">الرمز الجديد *</label>
                    <input
                      type={showNewPinFields ? 'text' : 'password'}
                      inputMode="numeric"
                      autoComplete="new-password"
                      required
                      minLength={4}
                      maxLength={20}
                      value={newPinInput}
                      onChange={(e) => setNewPinInput(e.target.value)}
                      placeholder="4 أرقام على الأقل..."
                      className="w-full min-h-[44px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold mb-1">تأكيد الرمز الجديد *</label>
                    <input
                      type={showNewPinFields ? 'text' : 'password'}
                      inputMode="numeric"
                      autoComplete="new-password"
                      required
                      minLength={4}
                      maxLength={20}
                      value={confirmNewPinInput}
                      onChange={(e) => setConfirmNewPinInput(e.target.value)}
                      placeholder="أعد كتابة الرمز الجديد..."
                      className="w-full min-h-[44px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowNewPinFields((prev) => !prev)}
                    className="text-[11px] font-bold text-slate-400 hover:text-sky-300 transition cursor-pointer flex items-center gap-1"
                  >
                    <span>{showNewPinFields ? '🙈' : '👁️'}</span>
                    <span>{showNewPinFields ? 'إخفاء الحقول' : 'إظهار الأرقام أثناء الكتابة'}</span>
                  </button>

                  <button
                    type="submit"
                    className="min-h-[44px] py-2.5 px-6 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black rounded-xl text-xs shadow-lg transition cursor-pointer active:scale-95 flex items-center gap-1.5"
                  >
                    <span>💾</span>
                    <span>حفظ الرمز الجديد</span>
                  </button>
                </div>
              </form>
            </div>
          )}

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
                  <PhoneContactInput
                    value={centerPhone}
                    onChange={setCenterPhone}
                    onToast={onShowToast}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">رقم الواتساب الرسمي:</label>
                  <PhoneContactInput
                    value={centerWhatsapp}
                    onChange={setCenterWhatsapp}
                    onToast={onShowToast}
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

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
                <span className="text-[11px] font-bold text-amber-300">
                  {isCenterDirty ? '⚠️ يوجد تعديلات بانتظار الحفظ' : '✅ البيانات محفوظة ومزامنة'}
                </span>
                <button
                  type="submit"
                  className="py-2.5 px-6 bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-500 text-white font-bold rounded-xl text-xs shadow-md transition cursor-pointer"
                >
                  💾 حفظ التغييرات
                </button>
              </div>
            </form>
          </div>

          {/* Unified Branch-Anchored Reference Workspace (الفرع كمرجع أساسي في الإعدادات) */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-lg space-y-4">
            <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xl">🏢</span>
                <div>
                  <h3 className="font-bold text-white text-base">
                    هيكل الفرع المرجعي والربط المتكامل ({branches.length} فروع)
                  </h3>
                  <p className="text-xs text-slate-400">
                    اختر الفرع لعرض وإدارة الصندوق، مجموعة العملاء، عملاء التأمين، مدير الفرع، والموظفين في لوحة موحدة
                  </p>
                </div>
              </div>

              {(onAddBranchWithLinks || onAddBranch) && (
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
                    setLinkTillName('');
                    setLinkTillCustodian('');
                    setLinkTillCurrency('YER');
                    setLinkTillBalance(0);
                    setLinkGroupName('');
                    setLinkGroupDiscount(0);
                    setLinkGroupDesc('');
                    setLinkManagerMode(staff.length > 0 ? 'existing' : 'new');
                    setLinkManagerStaffId(staff[0]?.id || '');
                    setLinkManagerNewName('');
                    setLinkManagerNewPhone('');
                    setLinkManagerNewSalary(220000);
                    setLinkManagerPin(String(Math.floor(1000 + Math.random() * 9000)));
                    setShowBranchModal(true);
                  }}
                  className="py-1.5 px-3.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer"
                >
                  <span>➕ إضافة فرع جديد</span>
                </button>
              )}
            </div>

            {(() => {
              const targetBranches =
                selectedSettingsBranchId === 'all'
                  ? branches
                  : branches.filter((b) => b.id === selectedSettingsBranchId);
              return (
                <div className="space-y-4">
                  {targetBranches.map((b) => {
                    const branchTills = cashTills.filter((t) => t.id === b.cashTillId || t.branchId === b.id);
                    const branchGroups = customerGroups.filter(
                      (g) => g.id === b.customerGroupId || g.branchId === b.id
                    );
                    const branchInsuranceGroups = customerGroups.filter(
                      (g) =>
                        (g.isInsuranceGroup || g.name.includes('تأمين') || g.name.includes('المتخصصه')) &&
                        (g.branchId === b.id || g.branchId === 'all' || !g.branchId)
                    );
                    const branchStaffList = staff.filter((s) => s.branchId === b.id);
                    const linkedManager =
                      staff.find((s) => s.id === b.managerStaffId) ||
                      branchStaffList.find((s) => s.name === b.managerName) ||
                      branchStaffList[0];
                    const mgrBaseSalary = linkedManager?.baseSalaryYER ?? linkedManager?.salaryYER ?? 0;
                    const mgrCommission = linkedManager?.commissionPercentage ?? 0;

                    return (
                      <div
                        key={b.id}
                        className="p-4 rounded-2xl bg-slate-950/90 border border-sky-500/30 space-y-3.5"
                      >
                        {/* Branch Top Row & Manager + Salary/Commission */}
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-black text-white text-sm sm:text-base">{b.name}</h4>
                              <span className="text-[10px] font-mono bg-slate-900 text-slate-300 border border-slate-700 px-2 py-0.5 rounded-lg">
                                {b.code} • {b.city || center.city}
                              </span>
                              {b.isMain && <Badge variant="sky">رئيسي</Badge>}
                            </div>
                            <p className="text-[11px] text-slate-400">
                              📍 {b.address} • 📞 <span className="font-mono">{b.phone}</span>
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {onUpdateBranch && (
                              <button
                                type="button"
                                onClick={() => {
                                  const linkedTill = branchTills[0];
                                  const linkedGroup = branchGroups[0];
                                  setEditingBranch(b);
                                  setBranchName(b.name);
                                  setBranchCode(b.code);
                                  setBranchCity(b.city);
                                  setBranchAddress(b.address);
                                  setBranchPhone(b.phone);
                                  setBranchIsMain(!!b.isMain);
                                  setEditBranchTillId(b.cashTillId || linkedTill?.id || '');
                                  setEditBranchGroupId(b.customerGroupId || linkedGroup?.id || '');
                                  setEditBranchManagerId(b.managerStaffId || linkedManager?.id || '');
                                  setShowBranchModal(true);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 text-xs font-bold cursor-pointer"
                              >
                                ✏️ تعديل الفرع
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
                                className="px-2.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/25 text-xs font-bold cursor-pointer"
                                title="حذف الفرع"
                              >
                                🗑️
                              </button>
                            )}
                          </div>
                        </div>

                        {/* 3-Column Branch Anchors: Manager / Cash Till / Customer & Insurance Groups */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                          {/* 1. Manager & Salary/Commission */}
                          <div className="p-3 rounded-xl bg-slate-900/80 border border-amber-500/25 space-y-1.5">
                            <span className="text-[11px] font-bold text-amber-300 block">👔 مدير الفرع والراتب والعمولة</span>
                            <div className="text-white font-bold">{b.managerName || linkedManager?.name || 'غير معين'}</div>
                            <div className="flex items-center justify-between text-[11px] text-slate-300">
                              <span>📱 الجوال:</span>
                              <span className="font-mono text-sky-300">{linkedManager?.phone || b.phone}</span>
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-slate-300">
                              <span>💵 الراتب الأساسي:</span>
                              <span className="font-mono font-bold text-emerald-300">
                                {mgrBaseSalary.toLocaleString()} ر.ي
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-slate-300">
                              <span>📈 نسبة العمولة:</span>
                              <span className="font-mono font-bold text-amber-300">{mgrCommission}%</span>
                            </div>
                          </div>

                          {/* 2. Branch Cash Till(s) with Separate Currencies */}
                          <div className="p-3 rounded-xl bg-slate-900/80 border border-emerald-500/25 space-y-1.5">
                            <span className="text-[11px] font-bold text-emerald-300 block">
                              💵 صناديق الفرع ({branchTills.length})
                            </span>
                            {branchTills.length === 0 ? (
                              <span className="text-[11px] text-slate-500">لا يوجد صندوق مرتبط بعد</span>
                            ) : (
                              branchTills.map((t) => {
                                const cMeta = getCurrencyMeta(t.currency || 'YER');
                                const bal = t.currentBalanceInCurrency ?? t.currentBalanceYER;
                                return (
                                  <div
                                    key={t.id}
                                    className="p-2 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-[11px]"
                                  >
                                    <span className="text-white font-semibold truncate">{t.name}</span>
                                    <span className="font-mono font-bold text-emerald-300 shrink-0">
                                      {cMeta.icon} {bal.toLocaleString()} {cMeta.symbol}
                                    </span>
                                  </div>
                                );
                              })
                            )}
                          </div>

                          {/* 3. Customer Group & Branch Insurance Customers */}
                          <div className="p-3 rounded-xl bg-slate-900/80 border border-teal-500/25 space-y-1.5">
                            <span className="text-[11px] font-bold text-teal-300 block">
                              👥 مجموعة العملاء والتأمين ({branchGroups.length + branchInsuranceGroups.length})
                            </span>
                            <div className="flex flex-wrap gap-1">
                              {branchGroups.map((g) => (
                                <span
                                  key={g.id}
                                  className="px-2 py-0.5 rounded-lg bg-sky-500/15 text-sky-200 border border-sky-500/30 text-[10px] font-bold"
                                >
                                  👥 {g.name}
                                </span>
                              ))}
                              {branchInsuranceGroups.map((g) => (
                                <span
                                  key={`ins-${g.id}`}
                                  className="px-2 py-0.5 rounded-lg bg-teal-500/15 text-teal-200 border border-teal-500/30 text-[10px] font-bold"
                                >
                                  🛡️ {g.name}
                                </span>
                              ))}
                            </div>
                            <div className="text-[10px] text-slate-400 pt-1">
                              شركات التأمين المعتمدة: {insuranceCompanies.map((c) => c.name).slice(0, 3).join(' • ')}
                            </div>
                          </div>
                        </div>

                        {/* Branch Staff Roster Table (Basic Salary + Commission + Optional Disbursement Till) */}
                        <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-sky-300">
                              👨‍💼 موظفو الفرع ورواتبهم ({branchStaffList.length})
                            </span>
                            <button
                              type="button"
                              onClick={() => handleSelectSubTab('staff')}
                              className="text-[11px] text-sky-400 hover:text-sky-300 font-bold cursor-pointer"
                            >
                              إدارة الكادر ←
                            </button>
                          </div>

                          {branchStaffList.length === 0 ? (
                            <p className="text-[11px] text-slate-500">لا يوجد موظفون مسجلون على هذا الفرع حالياً.</p>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                              {branchStaffList.map((st) => {
                                const disbTill = st.assignedCashTillId
                                  ? cashTills.find((t) => t.id === st.assignedCashTillId)
                                  : undefined;
                                return (
                                  <div
                                    key={st.id}
                                    className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-1 text-[11px]"
                                  >
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="font-bold text-white truncate">{st.name}</span>
                                      <span
                                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                          st.active !== false
                                            ? 'bg-emerald-500/15 text-emerald-300'
                                            : 'bg-rose-500/15 text-rose-300'
                                        }`}
                                      >
                                        {st.active !== false ? 'نشط' : 'موقوف'}
                                      </span>
                                    </div>
                                    <span className="text-[10px] text-slate-400 truncate">
                                      {st.profession || st.roleLabel} • 📱 {st.phone}
                                    </span>
                                    <div className="flex items-center justify-between pt-1 border-t border-slate-800/70 font-mono">
                                      <span className="text-emerald-300 font-bold">
                                        {(st.baseSalaryYER ?? st.salaryYER).toLocaleString()} ر.ي
                                      </span>
                                      <span className="text-amber-300 font-bold">
                                        عمولة: {st.commissionPercentage ?? 0}%
                                      </span>
                                    </div>
                                    {disbTill && (
                                      <span className="text-[10px] text-sky-300 truncate">
                                        💸 صرف نثريات: {disbTill.name}
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>

          {/* Full JSON Backup & Safe Restore Card (Admin Only) */}
          {currentUserRole === 'admin' && onOpenBackupModal && (
            <div className="bg-emerald-950/20 border border-emerald-500/30 rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h4 className="font-bold text-emerald-300 text-sm flex items-center gap-2">
                  <span>💾</span>
                  <span>النسخ الاحتياطي الشامل والاستعادة الآمنة (JSON)</span>
                </h4>
                <p className="text-xs text-slate-300 mt-0.5">
                  تصدير نسخة احتياطية كاملة لكافة إعدادات وبيانات ({center.name}) أو استعادتها بأمان للمدير العام فقط.
                </p>
              </div>

              <button
                type="button"
                onClick={onOpenBackupModal}
                className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-xs transition cursor-pointer flex items-center justify-center gap-1.5 shrink-0 shadow-md"
              >
                <span>💾</span>
                <span>فتح نافذة النسخ والاستعادة</span>
              </button>
            </div>
          )}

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
      {activeSubTab === 'tills_banks' && (() => {
        const branchFilteredTills =
          selectedSettingsBranchId === 'all'
            ? cashTills
            : cashTills.filter((t) => t.branchId === selectedSettingsBranchId);

        const matchesCurrencyFilter = (
          itemCurrency: CurrencyCode | undefined,
          balances?: Partial<Record<CurrencyCode, number>>
        ) => {
          if (currencyFilter === 'all') return true;
          if ((balances?.[currencyFilter] || 0) > 0) return true;
          return (itemCurrency || 'YER') === currencyFilter;
        };

        const filteredTills = branchFilteredTills.filter((t) =>
          matchesCurrencyFilter(t.currency, t.currencyBalances)
        );
        const branchScopedBanks = bankAccounts.filter((b) => {
          const matchesBranch =
            selectedSettingsBranchId === 'all' ||
            !b.branchId ||
            b.branchId === 'all' ||
            b.branchId === selectedSettingsBranchId ||
            !branches.some((br) => br.id === b.branchId);
          return matchesBranch && matchesCurrencyFilter(b.currency, b.currencyBalances);
        });
        const filteredBanks = branchScopedBanks.filter((b) => {
          const isAccActive = b.active !== false;
          if (bankAccountsFilter === 'active') return isAccActive;
          if (bankAccountsFilter === 'hidden') return !isAccActive;
          return true;
        });

        const sumByCurrency = (
          items: Array<{ currency?: CurrencyCode; currentBalanceYER: number; currentBalanceInCurrency?: number; currencyBalances?: Partial<Record<CurrencyCode, number>> }>,
          code: CurrencyCode
        ) =>
          items.reduce((acc, item) => {
            if (item.currencyBalances && item.currencyBalances[code] !== undefined) {
              return acc + (item.currencyBalances[code] || 0);
            }
            if ((item.currency || 'YER') === code) {
              return acc + (code === 'YER' ? item.currentBalanceYER : (item.currentBalanceInCurrency || 0));
            }
            return acc;
          }, 0);

        const renderCurrencyBadges = (
          primaryCode: CurrencyCode | undefined,
          primaryBalYER: number,
          primaryNativeBal: number | undefined,
          balances?: Partial<Record<CurrencyCode, number>>
        ) => {
          const activeList: Array<[CurrencyCode, number]> = balances
            ? (Object.entries(balances) as [CurrencyCode, number][]).filter(([, v]) => (v || 0) > 0)
            : [];
          if (activeList.length === 0) {
            const c = primaryCode || 'YER';
            const val = c === 'YER' ? primaryBalYER : (primaryNativeBal ?? 0);
            activeList.push([c, val]);
          }
          return (
            <div className="flex flex-wrap gap-1.5">
              {activeList.map(([code, amt]) => {
                const uiOpt = CURRENCY_UI_OPTIONS.find((o) => o.code === code) || CURRENCY_UI_OPTIONS[0];
                return (
                  <span
                    key={code}
                    className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-lg border inline-flex items-center gap-1 ${uiOpt.badgeClass}`}
                  >
                    <span>{uiOpt.icon}</span>
                    <span>{(amt || 0).toLocaleString()} {uiOpt.symbol}</span>
                  </span>
                );
              })}
            </div>
          );
        };

        return (
        <div className="space-y-4 animate-fade-in">
          {/* Separated Currency Selector & Independent Totals Bar */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <span>💱</span>
                <span>تصفية وعرض العملات المستقلة:</span>
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCurrencyFilter('all')}
                  className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    currencyFilter === 'all'
                      ? 'bg-slate-700 border-slate-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  🌐 كل العملات
                </button>
                {CURRENCY_UI_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setCurrencyFilter(currencyFilter === opt.code ? 'all' : opt.code)}
                    className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1 ${
                      currencyFilter === opt.code
                        ? opt.activeClass
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span>{opt.icon}</span>
                    <span>{opt.label} ({opt.symbol})</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Independent YER / SAR / USD Summary Strip (No Mixing) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              {CURRENCY_UI_OPTIONS.map((opt) => {
                const tillsAmt = sumByCurrency(branchFilteredTills, opt.code);
                const banksAmt = sumByCurrency(bankAccounts, opt.code);
                return (
                  <div
                    key={opt.code}
                    className="p-2.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{opt.icon}</span>
                      <div>
                        <span className="text-[11px] font-bold text-slate-300 block">{opt.label}</span>
                        <span className="text-[10px] text-slate-500">صناديق + بنوك</span>
                      </div>
                    </div>
                    <div className="text-left font-mono">
                      <span className="font-black text-white block">
                        {(tillsAmt + banksAmt).toLocaleString()} {opt.symbol}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        ص: {tillsAmt.toLocaleString()} · ب: {banksAmt.toLocaleString()}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Cash Tills Section */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-lg space-y-4">
            <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-2">
              <div className="flex items-center gap-2">
                <span className="text-lg">💵</span>
                <div>
                  <h3 className="font-bold text-white text-base">الصناديق النقدية ({filteredTills.length})</h3>
                  <p className="text-xs text-slate-400">إدارة صناديق {center.shortName || center.name} بعملات مستقلة</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowVarianceModal(true)}
                  className="py-1.5 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-bold transition cursor-pointer"
                >
                  <span>⚖️ كشف الفروقات</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingTill(null);
                    setTillName('');
                    setTillBranchId(
                      selectedSettingsBranchId !== 'all'
                        ? selectedSettingsBranchId
                        : branches[0]?.id || 'br-mabarzi-main'
                    );
                    setTillCustodian('');
                    setTillCurrency(currencyFilter === 'all' ? 'YER' : currencyFilter);
                    setTillBalance(0);
                    setTillUseMultiSplit(false);
                    setTillBalYER(0);
                    setTillBalSAR(0);
                    setTillBalUSD(0);
                    setShowTillModal(true);
                  }}
                  className="py-1.5 px-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs shadow-md transition cursor-pointer"
                >
                  <span>➕ صندوق جديد</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredTills.map((till) => {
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
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-white text-sm">{till.name}</h4>
                      <p className="text-[11px] text-slate-400">{till.branchName}</p>
                    </div>
                    <span className="text-[10px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold shrink-0">
                      {splitEntries.length > 1 ? '💱 متعدد العملات' : `${curMeta.icon} ${curCode}`}
                    </span>
                  </div>

                  <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800/80 space-y-2 text-xs">
                    {renderCurrencyBadges(curCode, till.currentBalanceYER, nativeBal, till.currencyBalances)}
                    <div className="flex justify-between items-center pt-1 border-t border-slate-800/70 text-[10px] text-slate-400">
                      <span>المعادل التقديري باليمني:</span>
                      <span className="font-mono font-bold text-emerald-400">
                        ≈ {till.currentBalanceYER.toLocaleString()} ر.ي
                      </span>
                    </div>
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
                        ✏️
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
                          🗑️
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
            <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-2">
              <div className="flex items-center gap-2">
                <span className="text-lg">🏦</span>
                <div>
                  <h3 className="font-bold text-white text-base">البنوك والمحافظ الرقمية ({filteredBanks.length})</h3>
                  <p className="text-xs text-slate-400">حسابات مفردة أو متعددة العملات (🇾🇪 ر.ي · 🇸🇦 ر.س · 🇺🇸 $)</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setBankAccountsFilter('all')}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                      bankAccountsFilter === 'all' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    الكل ({branchScopedBanks.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setBankAccountsFilter('active')}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                      bankAccountsFilter === 'active' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    ✅ المفعّلة ({branchScopedBanks.filter((b) => b.active !== false).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setBankAccountsFilter('hidden')}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                      bankAccountsFilter === 'hidden' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    🙈 المخفية ({branchScopedBanks.filter((b) => b.active === false).length})
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingBank(null);
                    const firstActiveDir = mergedBankDirectory[0] || 'بنك الكريمي للتمويل الأصغر الإسلامي';
                    setBankName(firstActiveDir);
                    setBankEntityType(inferBankEntityType(firstActiveDir, opticalCatalog.bankEntityTypes));
                    setShowCustomBankInput(false);
                    setCustomBankNameDraft('');
                    setBankAccNumber('');
                    setBankHolder(center.name);
                    const defaultBr =
                      selectedSettingsBranchId !== 'all'
                        ? branches.find((b) => b.id === selectedSettingsBranchId)
                        : undefined;
                    setBankBranchId(defaultBr ? defaultBr.id : '');
                    setBankBranch(defaultBr ? defaultBr.name : 'معمّم على جميع الفروع');
                    setBankCurrency(currencyFilter === 'all' ? 'YER' : currencyFilter);
                    setBankBalance(0);
                    setBankUseMultiSplit(true);
                    setBankBalYER(0);
                    setBankBalSAR(0);
                    setBankBalUSD(0);
                    setShowBankModal(true);
                  }}
                  className="py-1.5 px-3.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs shadow-md transition cursor-pointer"
                >
                  <span>➕ حساب / صراف / محفظة</span>
                </button>
              </div>
            </div>

            {selectedSettingsBranchId === 'all' && (
              <div className="px-3 py-2 rounded-2xl bg-teal-950/35 border border-teal-500/35 text-[11px] text-teal-200 font-bold flex items-center gap-2">
                <span>🌐</span>
                <span>وضع (كافة الفروع) مفعّل — أي بنك أو صراف أو محفظة تُضاف هنا تظهر تلقائياً في قوائم الاختيار وتوريد نهاية الدوام لجميع الفروع مع بقاء الأرصدة مخفية عن الفروع.</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredBanks.map((acc) => {
                const curCode = acc.currency || 'YER';
                const curMeta = getCurrencyMeta(curCode);
                const nativeBal = acc.currentBalanceInCurrency ?? acc.currentBalanceYER;
                const splitEntries = acc.currencyBalances
                  ? (Object.entries(acc.currencyBalances) as [CurrencyCode, number][]).filter(([, v]) => (v || 0) > 0)
                  : [];
                const isAccountActive = acc.active !== false;
                const resolvedType = acc.entityType || inferBankEntityType(acc.bankName, opticalCatalog.bankEntityTypes, acc.id);
                const typeBadge = getBankEntityTypeBadge(resolvedType);

                // Independent per-branch movements for this bank/wallet (never mixed across branches)
                const branchMovementMap: Record<
                  string,
                  { branchName: string; currencies: Partial<Record<CurrencyCode, number>> }
                > = {};
                const addBranchMove = (bId: string, bName: string, cCode: CurrencyCode, delta: number) => {
                  if (!bId || !delta) return;
                  if (!branchMovementMap[bId]) {
                    branchMovementMap[bId] = { branchName: bName, currencies: {} };
                  }
                  branchMovementMap[bId].currencies[cCode] =
                    (branchMovementMap[bId].currencies[cCode] || 0) + delta;
                };
                invoices.forEach((inv) => {
                  if (inv.bankAccountId === acc.id && inv.paidYER > 0) {
                    const cCode = inv.currency || 'YER';
                    const amt =
                      cCode === 'YER'
                        ? inv.paidYER
                        : inv.paidInCurrency ?? inv.paidYER;
                    addBranchMove(inv.branchId, inv.branchName, cCode, amt);
                  }
                });
                receipts.forEach((rec) => {
                  const matchesBankDest =
                    rec.channelType === 'bank' &&
                    rec.channelDestination &&
                    (rec.channelDestination.includes(acc.bankName) ||
                      (acc.accountNumber && rec.channelDestination.includes(acc.accountNumber)));
                  if (matchesBankDest && rec.amountYER > 0) {
                    const matchedBr = branches.find((b) => b.name === rec.branchName);
                    const bId = matchedBr?.id || rec.branchName || 'br-main';
                    const bName = matchedBr?.name || rec.branchName || center.name;
                    addBranchMove(
                      bId,
                      bName,
                      'YER',
                      rec.type === 'قبض' ? rec.amountYER : -rec.amountYER
                    );
                  }
                });
                expenses.forEach((exp) => {
                  if (
                    exp.paidFromChannel === acc.bankName ||
                    exp.paidFromChannel.includes(acc.bankName)
                  ) {
                    addBranchMove(exp.branchId, exp.branchName, 'YER', -exp.amountYER);
                  }
                });
                const branchMoveEntries = Object.entries(branchMovementMap);
                const scopedBranchName = acc.branchId
                  ? branches.find((b) => b.id === acc.branchId)?.name || acc.branchName || 'فرع محدد'
                  : null;

                return (
                <div
                  key={acc.id}
                  className={`p-4 rounded-2xl bg-slate-950 border transition space-y-2.5 ${
                    isAccountActive
                      ? 'border-slate-800 hover:border-sky-500/40'
                      : 'border-amber-500/35 opacity-80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="font-bold text-white text-xs sm:text-sm truncate">{acc.bankName}</h4>
                      <p className="text-[11px] font-mono text-sky-400 mt-0.5">رقم: {acc.accountNumber}</p>
                    </div>
                    <span className="text-[10px] bg-sky-500/15 text-sky-300 border border-sky-500/30 px-2 py-0.5 rounded-full font-bold shrink-0">
                      {splitEntries.length > 1 ? '💱 متعدد العملات' : `${curMeta.icon} ${curMeta.symbol} (${curCode})`}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span
                      className={`px-2 py-0.5 rounded-lg border font-bold ${
                        scopedBranchName
                          ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                          : 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30'
                      }`}
                    >
                      {scopedBranchName ? `🏢 فرع: ${scopedBranchName}` : '🌐 معمّم على جميع الفروع (أرصدة مستقلة)'}
                    </span>
                    <span className={`px-2 py-0.5 rounded-lg border font-bold ${typeBadge.badgeClass}`}>
                      {typeBadge.icon} {typeBadge.label}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-lg border font-bold ${
                        isAccountActive
                          ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                          : 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                      }`}
                    >
                      {isAccountActive ? '✅ مفعّل بالقوائم' : '🙈 مخفي من القوائم'}
                    </span>
                  </div>

                  <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800/80 space-y-2 text-xs">
                    {renderCurrencyBadges(curCode, acc.currentBalanceYER, nativeBal, acc.currencyBalances)}
                    <div className="flex justify-between items-center pt-1 border-t border-slate-800/70 text-[10px] text-slate-400">
                      <span>المعادل الإجمالي باليمني:</span>
                      <span className="font-mono font-bold text-sky-300">
                        ≈ {acc.currentBalanceYER.toLocaleString()} ر.ي
                      </span>
                    </div>
                  </div>

                  {branchMoveEntries.length > 0 && (
                    <div className="bg-slate-900/60 p-2 rounded-xl border border-slate-800/70 space-y-1">
                      <span className="text-[10px] text-slate-400 font-bold block">
                        📊 حركة الفروع المستقلة على هذا الحساب:
                      </span>
                      <div className="space-y-1 max-h-24 overflow-y-auto">
                        {branchMoveEntries.map(([bId, info]) => {
                          const curParts = (['YER', 'SAR', 'USD'] as CurrencyCode[])
                            .filter((c) => (info.currencies[c] || 0) !== 0)
                            .map((c) => {
                              const m = getCurrencyMeta(c);
                              const v = info.currencies[c] || 0;
                              return `${v > 0 ? '+' : ''}${v.toLocaleString()} ${m.symbol}`;
                            });
                          if (curParts.length === 0) return null;
                          return (
                            <div key={bId} className="flex items-center justify-between text-[10px] gap-2">
                              <span className="text-slate-300 truncate">{info.branchName}</span>
                              <span className="font-mono text-sky-300 font-bold shrink-0">
                                {curParts.join(' · ')}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-400 pt-1 gap-2">
                    <span className="truncate">{acc.accountHolder}</span>
                    <div className="flex items-center gap-1.5">
                      {onToggleBankAccountActive && (
                        <button
                          type="button"
                          onClick={() => onToggleBankAccountActive(acc.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                            isAccountActive
                              ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border-amber-500/35'
                              : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/35'
                          }`}
                          title={
                            isAccountActive
                              ? 'إخفاء من القوائم المنسدلة دون حذف أي حركات أو أرصدة سابقة'
                              : 'إعادة تفعيل وظهور هذا الحساب في القوائم المنسدلة'
                          }
                        >
                          {isAccountActive ? '🙈 إخفاء' : '👁️ تفعيل'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBank(acc);
                          setBankName(acc.bankName);
                          setBankEntityType(resolvedType);
                          setShowCustomBankInput(false);
                          setCustomBankNameDraft('');
                          setBankAccNumber(acc.accountNumber);
                          setBankHolder(acc.accountHolder);
                          setBankBranchId(acc.branchId || '');
                          setBankBranch(acc.branchName || 'معمّم على جميع الفروع');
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
                        ✏️
                      </button>
                      {onDeleteBankAccount && bankAccounts.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({
                              title: 'تأكيد حذف الحساب البنكي',
                              itemName: `${acc.bankName} (${acc.accountNumber})`,
                              warningText: 'تنبيه: يمكنك استخدام زر (🙈 إخفاء) لإخفاء الحساب من القوائم مع إبقاء كافة الفواتير والحركات والأرصدة السابقة محفوظة. هل تريد الحذف النهائي؟',
                              onConfirm: () => {
                                onDeleteBankAccount(acc.id);
                              }
                            })
                          }
                          className="p-1 hover:text-rose-400 text-slate-400 cursor-pointer touch-manipulation"
                          title="حذف الحساب"
                        >
                          🗑️
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          </div>

          {/* Bank / Exchange / Wallet Reference Directory Manager (تقليص وتعديل وإخفاء القوائم المنسدلة دون حذف البيانات السابقة) */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-start gap-2">
                <span className="text-lg">📋</span>
                <div>
                  <h3 className="font-bold text-white text-base">
                    إدارة وتقليص دليل البنوك والمصارف والمحافظ ({managedBankDirectoryEntries.filter((e) => !e.hidden).length} مفعّل من {managedBankDirectoryEntries.length})
                  </h3>
                  <p className="text-xs text-slate-400">
                    عدّل اسم أو نوع أي بنك/صراف/محفظة أو أخفِ الجهات غير المستخدمة لتقليص القوائم المنسدلة فوراً دون المساس بأي فواتير أو حركات سابقة
                  </p>
                </div>
              </div>

              {onHideUnusedBankDirectory && (
                <button
                  type="button"
                  onClick={onHideUnusedBankDirectory}
                  className="py-2 px-3.5 rounded-xl bg-amber-600/20 hover:bg-amber-600/35 text-amber-200 border border-amber-500/40 font-bold text-xs cursor-pointer shrink-0 transition"
                >
                  ✂️ تقليص: إخفاء غير المرتبطة بحساب
                </button>
              )}
            </div>

            {/* Filter Pills + Quick Add Form */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-bold">
                {(
                  [
                    { id: 'all', label: `الكل (${managedBankDirectoryEntries.length})` },
                    { id: 'active', label: `✅ المفعّلة (${managedBankDirectoryEntries.filter((e) => !e.hidden).length})` },
                    { id: 'hidden', label: `🙈 المخفية (${managedBankDirectoryEntries.filter((e) => e.hidden).length})` },
                    { id: 'بنك', label: '🏦 بنوك' },
                    { id: 'صراف', label: '💱 صرافين' },
                    { id: 'محفظة', label: '📱 محافظ' }
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDirFilter(tab.id)}
                    className={`px-2.5 py-1.5 rounded-xl border transition cursor-pointer ${
                      dirFilter === tab.id
                        ? 'bg-sky-600 text-white border-sky-500'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <input
                  type="text"
                  value={newDirName}
                  onChange={(e) => setNewDirName(e.target.value)}
                  placeholder="إضافة بنك / صراف / محفظة جديدة..."
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs min-w-[200px] flex-1"
                />
                <select
                  value={newDirType}
                  onChange={(e) => setNewDirType(e.target.value as BankEntityType)}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-white text-xs font-bold"
                >
                  <option value="بنك">🏦 بنك</option>
                  <option value="صراف">💱 صراف</option>
                  <option value="محفظة">📱 محفظة</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const clean = newDirName.trim();
                    if (!clean) {
                      onShowToast('اكتب اسم الجهة أولاً', 'error');
                      return;
                    }
                    onSaveBankDirectoryEntry?.({ name: clean, entityType: newDirType });
                    setNewDirName('');
                  }}
                  className="py-2 px-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs cursor-pointer shrink-0"
                >
                  ➕ إضافة وتفعيل
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {managedBankDirectoryEntries
                .filter((entry) => {
                  if (dirFilter === 'active') return !entry.hidden;
                  if (dirFilter === 'hidden') return entry.hidden;
                  if (dirFilter === 'بنك' || dirFilter === 'صراف' || dirFilter === 'محفظة') {
                    return entry.entityType === dirFilter;
                  }
                  return true;
                })
                .map((entry) => {
                  const badge = getBankEntityTypeBadge(entry.entityType);
                  const isEditingThis = editingDirName === entry.name;
                  return (
                    <div
                      key={entry.name}
                      className={`p-3 rounded-2xl border flex flex-col gap-2 text-xs transition ${
                        entry.hidden
                          ? 'bg-slate-950/60 border-amber-500/25 opacity-80'
                          : 'bg-slate-950 border-slate-800'
                      }`}
                    >
                      {isEditingThis ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={editingDirDraft}
                            onChange={(e) => setEditingDirDraft(e.target.value)}
                            className="flex-1 min-w-[160px] bg-slate-900 border border-sky-500 rounded-xl px-2.5 py-1.5 text-white text-xs"
                          />
                          <select
                            value={editingDirType}
                            onChange={(e) => setEditingDirType(e.target.value as BankEntityType)}
                            className="bg-slate-900 border border-slate-700 rounded-xl px-2 py-1.5 text-white text-xs font-bold"
                          >
                            <option value="بنك">🏦 بنك</option>
                            <option value="صراف">💱 صراف</option>
                            <option value="محفظة">📱 محفظة</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              const clean = editingDirDraft.trim();
                              if (!clean) {
                                onShowToast('لا يمكن ترك الاسم فارغاً', 'error');
                                return;
                              }
                              onSaveBankDirectoryEntry?.({
                                previousName: entry.name,
                                name: clean,
                                entityType: editingDirType
                              });
                              setEditingDirName(null);
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                          >
                            ✓ حفظ
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingDirName(null)}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-800 text-slate-300 font-bold cursor-pointer"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="font-bold text-white truncate">{entry.name}</div>
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                              <span className={`px-2 py-0.5 rounded-lg border font-bold ${badge.badgeClass}`}>
                                {badge.icon} {badge.label}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-lg border font-bold ${
                                  entry.hidden
                                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                    : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                                }`}
                              >
                                {entry.hidden ? '🙈 مخفي من القوائم' : '✅ ظاهر بالقوائم'}
                              </span>
                              {entry.linkedAccountsCount > 0 && (
                                <span className="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 font-mono">
                                  {entry.linkedAccountsCount} حساب مرتبط
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingDirName(entry.name);
                                setEditingDirDraft(entry.name);
                                setEditingDirType(entry.entityType);
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold cursor-pointer"
                              title="تعديل الاسم أو النوع"
                            >
                              ✏️ تعديل
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleBankDirectoryHidden?.(entry.name)}
                              className={`px-2.5 py-1.5 rounded-xl font-bold border cursor-pointer transition ${
                                entry.hidden
                                  ? 'bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-200 border-emerald-500/40'
                                  : 'bg-amber-600/20 hover:bg-amber-600/35 text-amber-200 border-amber-500/40'
                              }`}
                            >
                              {entry.hidden ? '👁️ تفعيل' : '🙈 إخفاء'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
        );
      })()}

      {/* ========================================================= */}
      {/* 2.5 CUSTOMER GROUPS & INSURANCE CATEGORIES TAB            */}
      {/* ========================================================= */}
      {activeSubTab === 'customer_groups' && (
        <div className="space-y-5 animate-fade-in">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-lg">👥</span>
                <div>
                  <h3 className="font-bold text-white text-base">مجموعات العملاء وعملاء التأمين</h3>
                  <p className="text-xs text-slate-400">
                    تصنيفات العملاء وفئات التأمين الصحي المرتبطة بالفرع المختار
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
                  setGroupBranchId(selectedSettingsBranchId !== 'all' ? selectedSettingsBranchId : 'all');
                  setGroupIsInsurance(false);
                  setGroupInsuranceCompanyId(insuranceCompanies[0]?.id || '');
                  setShowCustomerGroupModal(true);
                }}
                className="py-1.5 px-3.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs shadow-md transition cursor-pointer"
              >
                <span>➕ إضافة فئة عملاء / تأمين</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {customerGroups
                .filter(
                  (grp) =>
                    selectedSettingsBranchId === 'all' ||
                    grp.branchId === selectedSettingsBranchId ||
                    grp.branchId === 'all' ||
                    !grp.branchId
                )
                .map((grp) => {
                const isInsurance = Boolean(
                  grp.isInsuranceGroup ||
                  grp.name.includes('تأمين') ||
                  grp.name.includes('المتخصصه') ||
                  grp.id === 'grp-insurance' ||
                  grp.id === 'grp-insurance-specialized'
                );
                return (
                  <div
                    key={grp.id}
                    className={`p-4 rounded-2xl bg-slate-950 border transition space-y-2.5 ${
                      isInsurance
                        ? 'border-teal-500/40 hover:border-teal-400/70 shadow-sm shadow-teal-500/10'
                        : 'border-slate-800 hover:border-sky-500/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-white text-sm flex items-center gap-1.5">
                          {isInsurance ? <span>🛡️</span> : <span>👥</span>}
                          <span>{grp.name}</span>
                        </h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">{grp.branchName || 'كافة الفروع'}</p>
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 ${
                        isInsurance
                          ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30'
                          : 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                      }`}>
                        {isInsurance ? 'تأمين الفرع' : 'تجزئة'}
                      </span>
                    </div>

                    <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800/80 space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-400">نسبة الخصم المعتمدة:</span>
                        <span className="font-mono font-bold text-amber-400">
                          {grp.discountPercentage || 0}%
                        </span>
                      </div>
                      {isInsurance && grp.insuranceCompanyName && (
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-400">شركة التأمين:</span>
                          <span className="text-teal-300 font-bold truncate max-w-[140px]">
                            {grp.insuranceCompanyName}
                          </span>
                        </div>
                      )}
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
                            setGroupIsInsurance(isInsurance);
                            setGroupInsuranceCompanyId(grp.insuranceCompanyId || insuranceCompanies[0]?.id || '');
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

          {/* Centralized Insurance Companies Manager */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-lg">🛡️</span>
                <div>
                  <h3 className="font-bold text-white text-base">شركات وهيئات التأمين الطبي المعتمدة ({insuranceCompanies.length})</h3>
                  <p className="text-xs text-slate-400">
                    إدارة مركزية لشركات التأمين ونسب الخصم والتحمّل المتعاقد عليها في كافة الفروع
                  </p>
                </div>
              </div>

              {onAddInsuranceCompany && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingInsCompany(null);
                    setInsCompName('');
                    setInsCompCode('');
                    setInsCompDiscount(15);
                    setInsCompCopay(20);
                    setInsCompPhone('');
                    setInsCompContact('');
                    setShowInsCompanyModal(true);
                  }}
                  className="py-1.5 px-3.5 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ إضافة شركة تأمين</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {insuranceCompanies.map((comp) => (
                <div
                  key={comp.id}
                  className="p-3.5 rounded-2xl bg-slate-950 border border-teal-500/25 hover:border-teal-400/60 transition space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-white text-sm">{comp.name}</h4>
                      <span className="font-mono text-[10px] text-sky-400">{comp.code}</span>
                    </div>
                    <Badge variant="emerald">معتمدة</Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-900/80 p-2 rounded-xl border border-slate-800">
                    <div>
                      <span className="text-slate-400 block">الخصم الافتراضي:</span>
                      <span className="font-mono font-bold text-rose-400">{comp.defaultDiscountPercentage}%</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">تحمّل المريض:</span>
                      <span className="font-mono font-bold text-amber-400">{comp.defaultCopayPercentage}%</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                    <span className="truncate">{comp.contactPerson || comp.phone || 'تعاقد عام'}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {onUpdateInsuranceCompany && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingInsCompany(comp);
                            setInsCompName(comp.name);
                            setInsCompCode(comp.code);
                            setInsCompDiscount(comp.defaultDiscountPercentage);
                            setInsCompCopay(comp.defaultCopayPercentage);
                            setInsCompPhone(comp.phone || '');
                            setInsCompContact(comp.contactPerson || '');
                            setShowInsCompanyModal(true);
                          }}
                          className="p-1 hover:text-amber-400 text-slate-400 cursor-pointer"
                          title="تعديل شركة التأمين"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {onDeleteInsuranceCompany && insuranceCompanies.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({
                              title: 'حذف شركة التأمين',
                              itemName: comp.name,
                              warningText: 'سيتم إزالة الشركة من القوائم المنسدلة للتأمين. هل أنت متأكد؟',
                              onConfirm: () => {
                                onDeleteInsuranceCompany(comp.id);
                                onShowToast('تم حذف شركة التأمين', 'info');
                              }
                            })
                          }
                          className="p-1 hover:text-rose-400 text-slate-400 cursor-pointer"
                          title="حذف الشركة"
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
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. STAFF & SALARIES MANAGEMENT TAB                        */}
      {/* ========================================================= */}
      {activeSubTab === 'staff' && (
        <div className="space-y-5 animate-fade-in">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-lg space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-sky-400" />
                <div>
                  <h3 className="font-bold text-white text-base">إدارة الموظفين والكوادر ورموز الدخول (PIN)</h3>
                  <p className="text-xs text-slate-400">حالة التفعيل (مفعّل / موقوف)، ربط الفرع والصندوق، ونسخ رمز PIN أو رسالة الدخول</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {onOpenAttendanceView && (
                  <button
                    type="button"
                    onClick={onOpenAttendanceView}
                    className="py-1.5 px-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer touch-manipulation"
                  >
                    <span>✍️</span>
                    <span>سجل الحضور والغياب</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const firstBr =
                      (selectedSettingsBranchId !== 'all'
                        ? branches.find((b) => b.id === selectedSettingsBranchId)
                        : branches[0]) || branches[0];
                    setEditingStaff(null);
                    setStaffName('');
                    setStaffProfession('أخصائي بصريات وفاحص نظر');
                    setStaffHireDate(new Date().toISOString().slice(0, 10));
                    setStaffCommissionPercentage(5);
                    setStaffRole('sales');
                    setStaffRoleLabel('مسؤول مبيعات وكاشير');
                    setStaffScope('branch');
                    setStaffGeneralAdminRole('المدير العام');
                    setStaffBranchId(firstBr?.id || 'br-mabarzi-main');
                    setStaffPhone('');
                    setStaffSalary(180000);
                    setStaffPin(String(Math.floor(1000 + Math.random() * 9000)));
                    setStaffActive(true);
                    setStaffCashTillId('');
                    setStaffCustomerGroupId('');
                    setShowStaffModal(true);
                  }}
                  className="py-1.5 px-3.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs shadow-md transition cursor-pointer touch-manipulation"
                >
                  <span>➕ إضافة موظف جديد</span>
                </button>
              </div>
            </div>

            {isStaffStatusDirty && (
              <div className="bg-amber-950/90 border border-amber-500/50 rounded-2xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                <span className="font-bold text-amber-200">
                  ⚠️ يوجد ({Object.keys(draftStaffActiveMap).length}) تغييرات في حالة تفعيل/إيقاف الموظفين بانتظار الحفظ اليدوي.
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setDraftStaffActiveMap({})}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer"
                  >
                    ↩️ إلغاء
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveStaffStatusChanges}
                    className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 text-slate-950 font-black cursor-pointer shadow-md"
                  >
                    💾 حفظ التغييرات
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {staff
                .filter(
                  (s) =>
                    selectedSettingsBranchId === 'all' ||
                    s.branchId === selectedSettingsBranchId ||
                    s.branchId === 'all' ||
                    s.staffScope === 'general_admin'
                )
                .map((s) => {
                const isGenAdmin = s.staffScope === 'general_admin' || s.branchId === 'all';
                const savedActive = s.active !== false;
                const isStaffActive =
                  s.id in draftStaffActiveMap ? draftStaffActiveMap[s.id] : savedActive;
                const hasStatusDraft = s.id in draftStaffActiveMap && draftStaffActiveMap[s.id] !== savedActive;
                const staffPinVal = sanitizePinInput(s.pin || '');
                const hasAssignedPin = staffPinVal.length >= 4;
                const isRevealed = Boolean(revealedStaffPins[s.id]);
                const branchObj = isGenAdmin ? undefined : branches.find((b) => b.id === s.branchId);
                const disbTillObj = !isGenAdmin && s.assignedCashTillId
                  ? cashTills.find((t) => t.id === s.assignedCashTillId)
                  : undefined;
                const directLoginLink =
                  typeof window !== 'undefined'
                    ? `${window.location.origin}${window.location.pathname}?staff=${encodeURIComponent(s.id)}`
                    : '';
                const fullLoginMessage = [
                  `مرحباً ${s.name}،`,
                  `بيانات دخولك إلى نظام (${center.name}):`,
                  `• النطاق: ${isGenAdmin ? 'الطاقم الإداري - عام لجميع الفروع' : branchObj?.name || s.branchName}`,
                  disbTillObj ? `• صندوق الصرف (نثريات فقط): ${disbTillObj.name}` : null,
                  `• رقم الجوال المسجل: ${s.phone || 'يرجى مراجعة الإدارة'}`,
                  `• رمز الدخول (PIN): ${hasAssignedPin ? staffPinVal : 'غير معيّن (يرجى التعيين من التعديل)'}`,
                  directLoginLink ? `• رابط الدخول المباشر من الجوال: ${directLoginLink}` : null
                ]
                  .filter(Boolean)
                  .join('\n');

                return (
                  <div
                    key={s.id}
                    className={`p-4 rounded-2xl bg-slate-950 border transition space-y-2.5 ${
                      isStaffActive
                        ? 'border-slate-800 hover:border-sky-500/40'
                        : 'border-rose-500/45 bg-rose-950/15'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="font-bold text-white text-sm truncate">{s.name}</h4>
                        <p className="text-[11px] text-sky-400 font-semibold truncate">
                          {isGenAdmin ? `🌐 ${s.generalAdminRole || s.roleLabel}` : s.roleLabel}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          isStaffActive
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : 'bg-rose-500/15 text-rose-300 border-rose-500/35'
                        }`}
                      >
                        {isStaffActive ? '🟢 مفعّل' : '🔴 موقوف'}
                      </span>
                    </div>

                    <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800/80 space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-400">النطاق / الفرع:</span>
                        <span className={`font-semibold ${isGenAdmin ? 'text-amber-300' : 'text-slate-200'}`}>
                          {isGenAdmin ? '🌐 عام لجميع الفروع' : branchObj?.name || s.branchName}
                        </span>
                      </div>
                      {!isGenAdmin && (
                        <div className="flex justify-between">
                          <span className="text-slate-400">صندوق الصرف (نثريات فقط):</span>
                          <span className={disbTillObj ? 'text-amber-300 font-semibold' : 'text-slate-500'}>
                            {disbTillObj?.name || 'اختياري (غير مرتبط)'}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-slate-400">الراتب الأساسي / العمولة:</span>
                        <span className="font-mono font-bold text-emerald-400">
                          {(s.baseSalaryYER ?? s.salaryYER).toLocaleString()} ر.ي ·{' '}
                          <span className="text-amber-300">{s.commissionPercentage ?? 0}%</span>
                        </span>
                      </div>
                    </div>

                    {/* Employee PIN & Direct Invite Link Strip */}
                    <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-400 font-bold">🔑 رمز PIN:</span>
                        <span
                          dir="ltr"
                          className={`font-mono font-black text-sm tracking-widest ${
                            hasAssignedPin ? 'text-sky-300' : 'text-rose-400 text-xs tracking-normal'
                          }`}
                        >
                          {isRevealed ? (hasAssignedPin ? staffPinVal : 'غير معيّن') : '••••'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedStaffPins((prev) => ({ ...prev, [s.id]: !prev[s.id] }))
                          }
                          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 font-bold text-[11px] transition cursor-pointer active:scale-95 flex items-center gap-1 touch-manipulation"
                        >
                          <span>{isRevealed ? '🙈' : '👁️'}</span>
                          <span>{isRevealed ? 'إخفاء' : 'إظهار'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (!hasAssignedPin) {
                              onShowToast('لم يتم تعيين رمز PIN لهذا الموظف بعد، يرجى تعديل بطاقته وتعيين الرمز', 'error');
                              return;
                            }
                            copyTextSafe(staffPinVal, 'تم نسخ الرمز', `pin-${s.id}`);
                          }}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/35 font-bold text-[11px] transition cursor-pointer active:scale-95 flex items-center gap-1 touch-manipulation"
                          title="نسخ رمز PIN الرقمي فقط"
                        >
                          <span>{copiedPinKey === `pin-${s.id}` ? '✅' : '📋'}</span>
                          <span>{copiedPinKey === `pin-${s.id}` ? 'تم النسخ' : 'نسخ الرمز PIN'}</span>
                        </button>

                        {directLoginLink && (
                          <button
                            type="button"
                            onClick={() =>
                              copyTextSafe(
                                directLoginLink,
                                'تم نسخ رابط الدخول المباشر للموظف (يفتح شاشته عند إدخال PIN)',
                                `link-${s.id}`
                              )
                            }
                            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/35 font-bold text-[11px] transition cursor-pointer active:scale-95 flex items-center gap-1 touch-manipulation"
                            title="نسخ رابط الدخول المباشر للموظف"
                          >
                            <span>{copiedPinKey === `link-${s.id}` ? '✅' : '🔗'}</span>
                            <span>{copiedPinKey === `link-${s.id}` ? 'تم النسخ' : 'نسخ رابط الدخول'}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            copyTextSafe(fullLoginMessage, 'تم نسخ رسالة الدخول الكاملة للموظف', `msg-${s.id}`)
                          }
                          className="min-h-[34px] flex-1 px-2.5 py-1 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/35 font-bold text-[11px] transition cursor-pointer active:scale-95 flex items-center justify-center gap-1 touch-manipulation"
                          title="نسخ رسالة الدخول الكاملة للموظف"
                        >
                          <span>{copiedPinKey === `msg-${s.id}` ? '✅' : '📨'}</span>
                          <span>{copiedPinKey === `msg-${s.id}` ? 'تم نسخ الرسالة' : 'نسخ رسالة الدخول الكاملة'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 gap-1.5">
                      <span>هاتف: {s.phone}</span>
                      <div className="flex items-center gap-1">
                        {onUpdateStaff && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextActive = !isStaffActive;
                              setDraftStaffActiveMap((prev) => {
                                if (nextActive === savedActive) {
                                  const copy = { ...prev };
                                  delete copy[s.id];
                                  return copy;
                                }
                                return { ...prev, [s.id]: nextActive };
                              });
                            }}
                            className={`px-2 py-1 rounded-lg font-bold text-[10px] border transition cursor-pointer touch-manipulation ${
                              hasStatusDraft ? 'ring-2 ring-amber-400 ' : ''
                            }${
                              isStaffActive
                                ? 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border-rose-500/30'
                                : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/30'
                            }`}
                            title={isStaffActive ? 'تحديد لإيقاف الموظف (يُحفظ بزر حفظ التغييرات)' : 'تحديد لتفعيل الموظف (يُحفظ بزر حفظ التغييرات)'}
                          >
                            {isStaffActive ? '⛔ إيقاف' : '✅ تفعيل'}
                            {hasStatusDraft ? ' *' : ''}
                          </button>
                        )}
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
                            const genAdmin = s.staffScope === 'general_admin' || s.branchId === 'all';
                            setStaffScope(genAdmin ? 'general_admin' : 'branch');
                            setStaffGeneralAdminRole(s.generalAdminRole || s.roleLabel || 'المدير العام');
                            setStaffBranchId(genAdmin ? 'all' : s.branchId);
                            setStaffPhone(s.phone);
                            setStaffSalary(s.baseSalaryYER ?? s.salaryYER);
                            setStaffShift(s.shift);
                            setStaffHours(s.workingHours);
                            setStaffAdvanceLimit(s.maxAdvanceLimitYER);
                            setStaffPin(staffPinVal);
                            setStaffActive(isStaffActive);
                            setStaffCashTillId(s.assignedCashTillId || '');
                            setStaffCustomerGroupId(s.assignedCustomerGroupId || '');
                            setShowStaffModal(true);
                          }}
                          className="p-1.5 hover:text-sky-400 text-slate-400 cursor-pointer touch-manipulation"
                          title="تعديل / نقل فرع الموظف"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        {onDeleteStaff && staff.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                title: 'تأكيد حذف الموظف',
                                itemName: s.name,
                                warningText: 'سيتم إزالة هذا الموظف من الكادر وإنهاء أي جلسة نشطة له فوراً.',
                                onConfirm: () => onDeleteStaff(s.id)
                              })
                            }
                            className="p-1.5 hover:text-rose-400 text-slate-400 cursor-pointer touch-manipulation"
                            title="حذف الموظف"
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
                  setEditingSupplier(null);
                  setSupName('');
                  setSupCompany('');
                  setSupCategory('عدسات طبية ورقمية');
                  setSupPhone('');
                  setSupCity('صنعاء - شارع الزبيري');
                  setSupNotes('');
                  setShowSupplierModal(true);
                }}
                className="py-1.5 px-3.5 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ إضافة مورد جديد</span>
              </button>
            </div>

            {selectedSettingsBranchId === 'all' && (
              <div className="px-3 py-2 rounded-2xl bg-teal-950/35 border border-teal-500/35 text-[11px] text-teal-200 font-bold flex items-center gap-2">
                <span>🌐</span>
                <span>وضع (كافة الفروع) مفعّل — أي مورد يُضاف هنا يظهر مباشرة في قوائم المشتريات والطلبيات لجميع الفروع.</span>
              </div>
            )}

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
                    <div className="flex items-center gap-1">
                      {onUpdateSupplier && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSupplier(sup);
                            setSupName(sup.name);
                            setSupCompany(sup.company);
                            setSupCategory(sup.category);
                            setSupPhone(sup.phone);
                            setSupCity(sup.city);
                            setSupNotes(sup.notes || '');
                            setShowSupplierModal(true);
                          }}
                          className="p-1 hover:text-sky-400 text-slate-400 cursor-pointer touch-manipulation"
                          title="تعديل المورد"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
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

            {selectedSettingsBranchId === 'all' && (
              <div className="px-3 py-2 rounded-2xl bg-teal-950/35 border border-teal-500/35 text-[11px] text-teal-200 font-bold flex items-center gap-2">
                <span>🌐</span>
                <span>وضع (كافة الفروع) مفعّل — أي بند مصروف يُضاف هنا يظهر تلقائياً في شاشة المصروفات لجميع الفروع.</span>
              </div>
            )}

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
      {/* ========================================================= */}
      {/* 6. CENTRAL OPTICAL LISTS & LOCAL THERMAL PRINTER SETTINGS */}
      {/* ========================================================= */}
      {activeSubTab === 'optical_printer' && (
        <div className="space-y-5 animate-fade-in">
          {/* Optical Invoice Dropdown Lists Management (Draft Mode + Manual Save Button) */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-3 gap-2">
              <div>
                <h3 className="font-bold text-white text-base flex items-center gap-2">
                  <span>👓</span>
                  <span>قوائم الفاتورة البصرية (الصنف / النوع / اللون)</span>
                </h3>
                <p className="text-xs text-slate-400">
                  تُحفظ التعديلات مؤقتاً داخل المسودة ولا تُعتمد في النظام إلا بالضغط على زر (حفظ التغييرات)
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {isOpticalCatalogDirty && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpticalCatalogDraft(opticalCatalog);
                      setEditingCatalogEntry(null);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                  >
                    ↩️ تراجع
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSaveOpticalCatalog}
                  disabled={!isOpticalCatalogDirty}
                  className={`px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5 shadow-md ${
                    isOpticalCatalogDirty
                      ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 text-slate-950 ring-2 ring-amber-300/60'
                      : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <span>💾</span>
                  <span>حفظ التغييرات</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
              {(
                [
                  {
                    field: 'items' as const,
                    title: '📦 الأصناف',
                    placeholder: 'إضافة صنف جديد (مثل: عدسات طبية)...',
                    titleColor: 'text-sky-300',
                    btnColor: 'bg-sky-600 hover:bg-sky-500',
                    inputVal: newOpticalItemInput,
                    setInputVal: setNewOpticalItemInput,
                    list: opticalCatalogDraft.items
                  },
                  {
                    field: 'types' as const,
                    title: '🔬 الأنواع والمواصفات',
                    placeholder: 'إضافة نوع (مثل: بلوكات، متعدد البؤر)...',
                    titleColor: 'text-teal-300',
                    btnColor: 'bg-teal-600 hover:bg-teal-500',
                    inputVal: newOpticalTypeInput,
                    setInputVal: setNewOpticalTypeInput,
                    list: opticalCatalogDraft.types
                  },
                  {
                    field: 'colors' as const,
                    title: '🎨 الألوان المعتمدة',
                    placeholder: 'إضافة لون جديد...',
                    titleColor: 'text-amber-300',
                    btnColor: 'bg-amber-600 hover:bg-amber-500',
                    inputVal: newOpticalColorInput,
                    setInputVal: setNewOpticalColorInput,
                    list: opticalCatalogDraft.colors
                  }
                ]
              ).map((col) => {
                const handleAddEntry = (e: React.FormEvent) => {
                  e.preventDefault();
                  const v = col.inputVal.trim();
                  if (!v) {
                    onShowToast('يرجى كتابة الاسم أولاً قبل الإضافة للمسودة', 'error');
                    return;
                  }
                  if (col.list.includes(v)) {
                    onShowToast('هذا البند موجود بالفعل في القائمة', 'info');
                    return;
                  }
                  setOpticalCatalogDraft((prev) => ({
                    ...prev,
                    [col.field]: [...prev[col.field], v]
                  }));
                  col.setInputVal('');
                };

                const handleSaveEdit = () => {
                  if (!editingCatalogEntry || editingCatalogEntry.field !== col.field) return;
                  const nextVal = editingCatalogEntry.draft.trim();
                  if (!nextVal) {
                    onShowToast('لا يمكن حفظ قيمة فارغة', 'error');
                    return;
                  }
                  const duplicateIdx = col.list.findIndex(
                    (x, i) => x === nextVal && i !== editingCatalogEntry.index
                  );
                  if (duplicateIdx !== -1) {
                    onShowToast('هذا الاسم موجود بالفعل في القائمة', 'info');
                    return;
                  }
                  setOpticalCatalogDraft((prev) => ({
                    ...prev,
                    [col.field]: prev[col.field].map((x, i) =>
                      i === editingCatalogEntry.index ? nextVal : x
                    )
                  }));
                  setEditingCatalogEntry(null);
                };

                return (
                  <div
                    key={col.field}
                    className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 flex flex-col"
                  >
                    <div className="flex items-center justify-between">
                      <span className={`font-bold ${col.titleColor}`}>
                        {col.title} ({col.list.length})
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {isOpticalCatalogDirty ? 'مسودة غير محفوظة' : 'مزامنة يدوية'}
                      </span>
                    </div>

                    <form onSubmit={handleAddEntry} className="flex gap-1.5">
                      <input
                        type="text"
                        value={col.inputVal}
                        onChange={(e) => col.setInputVal(e.target.value)}
                        placeholder={col.placeholder}
                        className="flex-1 min-w-0 bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white focus:outline-none focus:border-sky-500"
                      />
                      <button
                        type="submit"
                        className={`px-3 py-2 ${col.btnColor} text-white font-bold rounded-xl cursor-pointer shrink-0 active:scale-95 transition touch-manipulation`}
                      >
                        ➕ إضافة
                      </button>
                    </form>

                    <div
                      className="space-y-1.5 sm:max-h-80 sm:overflow-y-auto pr-0.5"
                      style={{ WebkitOverflowScrolling: 'touch', touchAction: 'auto' }}
                    >
                      {col.list.map((entry, idx) => {
                        const isEditingThis =
                          editingCatalogEntry?.field === col.field &&
                          editingCatalogEntry?.index === idx;

                        return (
                          <div
                            key={`${col.field}-${idx}-${entry}`}
                            className="flex items-center justify-between gap-1.5 bg-slate-900 px-2.5 py-2 rounded-xl border border-slate-800"
                          >
                            {isEditingThis ? (
                              <div className="flex-1 flex items-center gap-1.5 min-w-0">
                                <input
                                  type="text"
                                  autoFocus
                                  value={editingCatalogEntry.draft}
                                  onChange={(e) =>
                                    setEditingCatalogEntry({
                                      ...editingCatalogEntry,
                                      draft: e.target.value
                                    })
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleSaveEdit();
                                    } else if (e.key === 'Escape') {
                                      setEditingCatalogEntry(null);
                                    }
                                  }}
                                  className="flex-1 min-w-0 bg-slate-950 border border-sky-500 rounded-lg px-2 py-1 text-white text-xs font-semibold focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={handleSaveEdit}
                                  className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-[11px] cursor-pointer shrink-0 touch-manipulation"
                                  title="تأكيد التعديل في المسودة"
                                >
                                  ✓
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingCatalogEntry(null)}
                                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-bold text-[11px] cursor-pointer shrink-0 touch-manipulation"
                                  title="إلغاء"
                                >
                                  ×
                                </button>
                              </div>
                            ) : (
                              <>
                                <span className="text-slate-200 font-semibold flex-1 break-words">
                                  {entry}
                                </span>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditingCatalogEntry({
                                        field: col.field,
                                        index: idx,
                                        draft: entry
                                      })
                                    }
                                    className="min-h-[30px] px-2 py-1 rounded-lg bg-slate-800 hover:bg-sky-600/20 text-sky-300 border border-slate-700 cursor-pointer touch-manipulation active:scale-95"
                                    title="تعديل"
                                  >
                                    ✏️
                                  </button>
                                  {col.list.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpticalCatalogDraft((prev) => ({
                                          ...prev,
                                          [col.field]: prev[col.field].filter((_, i) => i !== idx)
                                        }));
                                      }}
                                      className="min-h-[30px] px-2 py-1 rounded-lg bg-slate-800 hover:bg-rose-600/20 text-rose-400 border border-slate-700 cursor-pointer touch-manipulation active:scale-95"
                                      title="حذف من المسودة"
                                    >
                                      🗑️
                                    </button>
                                  )}
                                </div>
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Local Offline Thermal Cashier Printer Settings (Save Once) */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-white text-base flex items-center gap-2">
                  <span>🖨️</span>
                  <span>ضبط وتثبيت طابعة الكاشير الحرارية المحلية (أوفلاين بدون إنترنت)</span>
                </h3>
                <p className="text-xs text-slate-400">
                  تُحفظ هذه الإعدادات محلياً لمرة واحدة وتُطبق مباشرة عند طباعة أي فاتورة دون إعادة ضبط
                </p>
              </div>
              <span className="text-[11px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-2.5 py-1 rounded-full font-bold self-start sm:self-auto">
                🔌 جاهزة للعمل المحلي بدون إنترنت
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onUpdatePrinterSettings?.(printerDraft);
              }}
              className="space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">اسم الطابعة المحلية:</label>
                  <input
                    type="text"
                    value={printerDraft.printerLabel}
                    onChange={(e) => setPrinterDraft({ ...printerDraft, printerLabel: e.target.value })}
                    placeholder="طابعة الكاشير الحرارية (USB / Bluetooth)"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">عرض ورق الرول الحراري:</label>
                  <select
                    value={printerDraft.paperWidth}
                    onChange={(e) =>
                      setPrinterDraft({ ...printerDraft, paperWidth: e.target.value as '80mm' | '58mm' })
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-bold cursor-pointer"
                  >
                    <option value="80mm">80mm (كاشير قياسي عريض)</option>
                    <option value="58mm">58mm (طابعة بلوتوث / محمولة)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">حجم الخط وكثافة السطور:</label>
                  <select
                    value={printerDraft.fontSize}
                    onChange={(e) =>
                      setPrinterDraft({ ...printerDraft, fontSize: e.target.value as 'normal' | 'compact' })
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-bold cursor-pointer"
                  >
                    <option value="normal">عادي واضح (Normal)</option>
                    <option value="compact">مضغوط لتوفير الورق (Compact)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">عدد النسخ عند الطباعة:</label>
                  <NumericInput
                    min={1}
                    max={3}
                    value={printerDraft.copies}
                    onValueChange={(v) => setPrinterDraft({ ...printerDraft, copies: Math.min(3, Math.max(1, v || 1)) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono text-center font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={printerDraft.autoPrintOnIssue}
                    onChange={(e) => setPrinterDraft({ ...printerDraft, autoPrintOnIssue: e.target.checked })}
                    className="rounded border-slate-700 bg-slate-900 text-sky-500"
                  />
                  <span className="font-bold text-slate-200">⚡ طباعة تلقائية فورية عند فتح السند</span>
                </label>

                <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={printerDraft.showRxMeasurements}
                    onChange={(e) => setPrinterDraft({ ...printerDraft, showRxMeasurements: e.target.checked })}
                    className="rounded border-slate-700 bg-slate-900 text-sky-500"
                  />
                  <span className="font-bold text-slate-200">👁️ طباعة جدول القياسات (SPH/CYL/IPD)</span>
                </label>

                <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={printerDraft.showLogo}
                    onChange={(e) => setPrinterDraft({ ...printerDraft, showLogo: e.target.checked })}
                    className="rounded border-slate-700 bg-slate-900 text-sky-500"
                  />
                  <span className="font-bold text-slate-200">🖼️ إظهار شعار المركز في رأس الورقة</span>
                </label>

                <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={printerDraft.showQR}
                    onChange={(e) => setPrinterDraft({ ...printerDraft, showQR: e.target.checked })}
                    className="rounded border-slate-700 bg-slate-900 text-sky-500"
                  />
                  <span className="font-bold text-slate-200">📱 إظهار رمز QR والمتابعة</span>
                </label>
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">عبارة تذييل السند الحراري:</label>
                <input
                  type="text"
                  value={printerDraft.footerNote}
                  onChange={(e) => setPrinterDraft({ ...printerDraft, footerNote: e.target.value })}
                  placeholder="يرجى إبراز الفاتورة عند الاستلام — الضمان سارٍ لمدة سنة"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    onUpdatePrinterSettings?.(printerDraft);
                    if (typeof window !== 'undefined') window.print();
                  }}
                  className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 font-bold rounded-xl text-xs cursor-pointer"
                >
                  🖨️ حفظ واختبار الطباعة الآن (أوفلاين)
                </button>
                <button
                  type="submit"
                  className="py-2.5 px-6 bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-500 text-white font-bold rounded-xl text-xs shadow-md cursor-pointer"
                >
                  💾 تثبيت وحفظ إعدادات الطابعة
                </button>
              </div>
            </form>
          </div>

          {/* Admin Master Products & Services Catalog (إدارة قائمة الأصناف والأسعار المعتمدة) */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-white text-base flex items-center gap-2">
                  <span>📦</span>
                  <span>إدارة كتالوج المنتجات والخدمات المعتمدة ({products.length})</span>
                </h3>
                <p className="text-xs text-slate-400">
                  تظهر هذه الأصناف وأسعارها حصراً في القائمة المنسدلة لفواتير المبيعات دون السماح للموظفين بإضافة أصناف عشوائية
                </p>
              </div>
              <span className="text-[11px] bg-sky-500/15 text-sky-300 border border-sky-500/30 px-2.5 py-1 rounded-full font-bold self-start sm:self-auto">
                🔒 صلاحية المدير / المحاسب فقط
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!prodName.trim()) {
                  onShowToast('يرجى إدخال اسم الصنف أو الخدمة', 'error');
                  return;
                }
                if (editingProdId) {
                  const existing = products.find((p) => p.id === editingProdId);
                  if (existing && onUpdateProduct) {
                    onUpdateProduct({
                      ...existing,
                      name: prodName.trim(),
                      category: prodCategory,
                      brand: prodBrand.trim() || 'المبرزي',
                      sellingPriceYER: Math.max(0, prodSellingPrice),
                      costPriceYER: Math.max(0, prodCostPrice),
                      barcode: prodBarcode.trim() || undefined
                    });
                  }
                  setEditingProdId(null);
                } else if (onAddProduct) {
                  onAddProduct({
                    id: `prod-${Date.now()}`,
                    name: prodName.trim(),
                    category: prodCategory,
                    brand: prodBrand.trim() || 'المبرزي',
                    sellingPriceYER: Math.max(0, prodSellingPrice),
                    costPriceYER: Math.max(0, prodCostPrice),
                    stockQty: 25,
                    description: prodName.trim(),
                    features: [],
                    isHighMargin: prodSellingPrice > prodCostPrice,
                    barcode: prodBarcode.trim() || undefined
                  });
                }
                setProdName('');
                setProdBrand('');
                setProdSellingPrice(0);
                setProdCostPrice(0);
                setProdBarcode('');
              }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs bg-slate-950/70 border border-slate-800 rounded-2xl p-3"
            >
              <div className="lg:col-span-2">
                <label className="block text-slate-300 font-bold mb-1">اسم الصنف / الخدمة:</label>
                <input
                  type="text"
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder="مثال: عدسة بلو كات ألمانية 1.61"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1">التصنيف:</label>
                <select
                  value={prodCategory}
                  onChange={(e) => setProdCategory(e.target.value as ProductCategory)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white font-bold cursor-pointer"
                >
                  <option value="optics">👓 بصريات وعدسات</option>
                  <option value="audiology">👂 سمعيات وقوالب</option>
                  <option value="services">🛠️ خدمات وفحص</option>
                  <option value="accessories">🧴 ملحقات وبطاريات</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1">العلامة / الماركة:</label>
                <input
                  type="text"
                  value={prodBrand}
                  onChange={(e) => setProdBrand(e.target.value)}
                  placeholder="Zeiss / Signia..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1">سعر البيع (ر.ي):</label>
                <NumericInput
                  min={0}
                  value={prodSellingPrice}
                  onValueChange={(v) => setProdSellingPrice(v || 0)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-emerald-300 font-mono font-bold text-center"
                />
              </div>
              <div className="flex flex-col justify-between gap-1">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">التكلفة (ر.ي):</label>
                  <NumericInput
                    min={0}
                    value={prodCostPrice}
                    onValueChange={(v) => setProdCostPrice(v || 0)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 font-mono font-bold text-center"
                  />
                </div>
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <input
                  type="text"
                  value={prodBarcode}
                  onChange={(e) => setProdBarcode(e.target.value)}
                  placeholder="الباركود (اختياري)"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 font-mono"
                />
              </div>
              <div className="sm:col-span-2 flex items-center justify-end gap-2">
                {editingProdId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProdId(null);
                      setProdName('');
                      setProdBrand('');
                      setProdSellingPrice(0);
                      setProdCostPrice(0);
                      setProdBarcode('');
                    }}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold cursor-pointer"
                  >
                    إلغاء
                  </button>
                )}
                <button
                  type="submit"
                  className="w-full sm:w-auto px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer shadow-md"
                >
                  {editingProdId ? '💾 تحديث الصنف' : '➕ إضافة صنف للكتالوج'}
                </button>
              </div>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:max-h-80 sm:overflow-y-auto pr-1">
              {products.map((prod) => (
                <div
                  key={prod.id}
                  className="bg-slate-950/90 border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-white truncate">{prod.name}</p>
                    <p className="text-[11px] text-slate-400">
                      {prod.brand} • بيع:{' '}
                      <span className="text-emerald-300 font-mono font-bold">
                        {prod.sellingPriceYER.toLocaleString()} ر.ي
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProdId(prod.id);
                        setProdName(prod.name);
                        setProdCategory(prod.category);
                        setProdBrand(prod.brand);
                        setProdSellingPrice(prod.sellingPriceYER);
                        setProdCostPrice(prod.costPriceYER);
                        setProdBarcode(prod.barcode || '');
                      }}
                      className="min-h-[30px] px-2 py-1 rounded-lg bg-slate-800 hover:bg-sky-600/20 text-sky-300 border border-slate-700 cursor-pointer"
                      title="تعديل الصنف"
                    >
                      ✏️
                    </button>
                    {onDeleteProduct && (
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            title: 'حذف صنف من الكتالوج',
                            itemName: prod.name,
                            onConfirm: () => onDeleteProduct(prod.id)
                          })
                        }
                        className="min-h-[30px] px-2 py-1 rounded-lg bg-slate-800 hover:bg-rose-600/20 text-rose-400 border border-slate-700 cursor-pointer"
                        title="حذف الصنف"
                      >
                        🗑️
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Admin Master Purchase Reference Items (جدول أصناف المشتريات والعدسات المرجعي) */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-white text-base flex items-center gap-2">
                  <span>🧾</span>
                  <span>جدول أصناف المشتريات والعدسات المرجعي ({purchaseReferenceItems.length})</span>
                </h3>
                <p className="text-xs text-slate-400">
                  تغذّي هذه القائمة المرجعية جدول قياسات العدسات ومشتريات الفروع في تبويب الموردون والمشتريات
                </p>
              </div>
              <span className="text-[11px] bg-amber-500/15 text-amber-300 border border-amber-500/30 px-2.5 py-1 rounded-full font-bold self-start sm:self-auto">
                🔒 إدارة مركزية من الإعدادات فقط
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!refItemName.trim()) {
                  onShowToast('يرجى إدخال اسم الصنف المرجعي', 'error');
                  return;
                }
                if (editingRefId) {
                  const existing = purchaseReferenceItems.find((it) => it.id === editingRefId);
                  if (existing && onUpdatePurchaseRefItem) {
                    onUpdatePurchaseRefItem({
                      ...existing,
                      itemName: refItemName.trim(),
                      itemType: refItemType.trim() || 'عدسة طبية',
                      measurement: refMeasurement.trim() || 'حسب الوصفة R/L',
                      category: refCategory
                    });
                  }
                  setEditingRefId(null);
                } else if (onAddPurchaseRefItem) {
                  onAddPurchaseRefItem({
                    id: `pref-${Date.now()}`,
                    itemName: refItemName.trim(),
                    itemType: refItemType.trim() || 'عدسة طبية',
                    measurement: refMeasurement.trim() || 'حسب الوصفة R/L',
                    category: refCategory,
                    createdAt: new Date().toISOString().split('T')[0]
                  });
                }
                setRefItemName('');
                setRefItemType('');
                setRefMeasurement('');
              }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs bg-slate-950/70 border border-slate-800 rounded-2xl p-3"
            >
              <div>
                <label className="block text-slate-300 font-bold mb-1">اسم الصنف المرجعي:</label>
                <input
                  type="text"
                  required
                  value={refItemName}
                  onChange={(e) => setRefItemName(e.target.value)}
                  placeholder="مثال: عدسة مضغوطة 1.67"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1">النوع:</label>
                <input
                  type="text"
                  value={refItemType}
                  onChange={(e) => setRefItemType(e.target.value)}
                  placeholder="مثال: Blue Cut / Photochromic"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1">القياس / القطر:</label>
                <input
                  type="text"
                  value={refMeasurement}
                  onChange={(e) => setRefMeasurement(e.target.value)}
                  placeholder="مثال: 70mm / حسب R-L"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1">الفئة:</label>
                <select
                  value={showNewRefCatInput ? '__ADD_NEW_SUP_CAT__' : refCategory}
                  onChange={(e) => {
                    if (e.target.value === '__ADD_NEW_SUP_CAT__') {
                      setShowNewRefCatInput(true);
                      setNewRefCatDraft('');
                    } else {
                      setShowNewRefCatInput(false);
                      setRefCategory(e.target.value);
                    }
                  }}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white font-bold cursor-pointer"
                >
                  {mergedSupplierCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value="__ADD_NEW_SUP_CAT__">➕ إضافة فئة جديدة...</option>
                </select>
                {showNewRefCatInput && (
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <input
                      type="text"
                      value={newRefCatDraft}
                      onChange={(e) => setNewRefCatDraft(e.target.value)}
                      placeholder="اسم الفئة الجديدة..."
                      className="flex-1 bg-slate-900 border border-sky-500/60 rounded-xl px-2.5 py-1.5 text-white text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const clean = newRefCatDraft.trim();
                        if (!clean) return;
                        onAddSupplierCategory?.(clean);
                        setRefCategory(clean);
                        setShowNewRefCatInput(false);
                        setNewRefCatDraft('');
                        onShowToast(`تمت إضافة الفئة "${clean}" وتعميمها ✅`, 'success');
                      }}
                      className="px-2.5 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl font-bold text-[11px] cursor-pointer shrink-0"
                    >
                      حفظ
                    </button>
                  </div>
                )}
              </div>
              <div className="flex items-end gap-2">
                {editingRefId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingRefId(null);
                      setRefItemName('');
                      setRefItemType('');
                      setRefMeasurement('');
                    }}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold cursor-pointer"
                  >
                    إلغاء
                  </button>
                )}
                <button
                  type="submit"
                  className="w-full px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer shadow-md"
                >
                  {editingRefId ? '💾 تحديث' : '➕ إضافة للمرجع'}
                </button>
              </div>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:max-h-72 sm:overflow-y-auto pr-1">
              {purchaseReferenceItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-slate-950/90 border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-white truncate">{item.itemName}</p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {item.itemType} • {item.measurement}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingRefId(item.id);
                        setRefItemName(item.itemName);
                        setRefItemType(item.itemType);
                        setRefMeasurement(item.measurement);
                        setRefCategory(item.category || 'عدسات طبية ورقمية');
                      }}
                      className="min-h-[30px] px-2 py-1 rounded-lg bg-slate-800 hover:bg-sky-600/20 text-sky-300 border border-slate-700 cursor-pointer"
                      title="تعديل"
                    >
                      ✏️
                    </button>
                    {onDeletePurchaseRefItem && (
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            title: 'حذف صنف مرجعي',
                            itemName: item.itemName,
                            onConfirm: () => onDeletePurchaseRefItem(item.id)
                          })
                        }
                        className="min-h-[30px] px-2 py-1 rounded-lg bg-slate-800 hover:bg-rose-600/20 text-rose-400 border border-slate-700 cursor-pointer"
                        title="حذف"
                      >
                        🗑️
                      </button>
                    )}
                  </div>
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

      {/* Modal: Add/Edit Branch (with Mandatory 3-Part Linkage on Create) */}
      {showBranchModal && (
        <Modal
          isOpen={showBranchModal}
          onClose={() => {
            setShowBranchModal(false);
            setEditingBranch(null);
          }}
          title={editingBranch ? 'تعديل بيانات الفرع' : 'إضافة فرع جديد (مع الربط الإلزامي)'}
          size="md"
          hasUnsavedChanges={
            editingBranch
              ? branchName !== editingBranch.name ||
                branchAddress !== editingBranch.address ||
                branchPhone !== editingBranch.phone
              : Boolean(branchName.trim())
          }
        >
          <form onSubmit={handleSaveBranch} className="space-y-3.5 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">اسم الفرع:</label>
              <input
                type="text"
                required
                value={branchName}
                onChange={(e) => {
                  const val = e.target.value;
                  setBranchName(val);
                  if (!editingBranch) {
                    if (!linkTillName || linkTillName.startsWith('صندوق كاشير ')) {
                      setLinkTillName(val ? `صندوق كاشير ${val}` : '');
                    }
                    if (!linkGroupName || linkGroupName.startsWith('عملاء ')) {
                      setLinkGroupName(val ? `عملاء ${val}` : '');
                    }
                  }
                }}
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
                <PhoneContactInput
                  value={branchPhone}
                  onChange={setBranchPhone}
                  onToast={onShowToast}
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

            {/* Mandatory 3-Part Linkage Fields when Creating New Branch */}
            {!editingBranch && (
              <div className="space-y-3 pt-2 border-t border-sky-500/30">
                <div className="text-[11px] font-bold text-sky-300 bg-sky-950/50 border border-sky-500/30 rounded-xl px-3 py-2">
                  🔗 الربط الإلزامي عند إنشاء الفرع: (الصندوق المالي + مجموعة العملاء + مدير الفرع)
                </div>

                {/* 1. الصندوق المالي للفرع */}
                <div className="p-3 rounded-2xl bg-slate-950/90 border border-emerald-500/30 space-y-2">
                  <span className="font-bold text-emerald-300 block">1️⃣ الصندوق المالي للفرع (إلزامي)</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-slate-400 mb-1">اسم الصندوق *</label>
                      <input
                        type="text"
                        required
                        value={linkTillName}
                        onChange={(e) => setLinkTillName(e.target.value)}
                        placeholder={`صندوق كاشير ${branchName || 'الفرع'}`}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">أمين الصندوق</label>
                      <input
                        type="text"
                        value={linkTillCustodian}
                        onChange={(e) => setLinkTillCustodian(e.target.value)}
                        placeholder="أمين صندوق الفرع"
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-white"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-slate-400 mb-1">عملة الصندوق</label>
                      <select
                        value={linkTillCurrency}
                        onChange={(e) => setLinkTillCurrency(e.target.value as CurrencyCode)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-white"
                      >
                        <option value="YER">ريال يمني (ر.ي)</option>
                        <option value="SAR">ريال سعودي (ر.س)</option>
                        <option value="USD">دولار أمريكي ($)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">الرصيد الافتتاحي</label>
                      <NumericInput
                        value={linkTillBalance}
                        onValueChange={setLinkTillBalance}
                        min={0}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-emerald-300 font-mono font-bold"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. مجموعة عملاء الفرع */}
                <div className="p-3 rounded-2xl bg-slate-950/90 border border-sky-500/30 space-y-2">
                  <span className="font-bold text-sky-300 block">2️⃣ مجموعة عملاء الفرع (إلزامي)</span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div className="sm:col-span-2">
                      <label className="block text-slate-400 mb-1">اسم المجموعة *</label>
                      <input
                        type="text"
                        required
                        value={linkGroupName}
                        onChange={(e) => setLinkGroupName(e.target.value)}
                        placeholder={`عملاء ${branchName || 'الفرع'}`}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">نسبة الخصم %</label>
                      <NumericInput
                        value={linkGroupDiscount}
                        onValueChange={(v) => setLinkGroupDiscount(Math.max(0, Math.min(100, v)))}
                        min={0}
                        max={100}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-amber-300 font-mono text-center font-bold"
                      />
                    </div>
                  </div>
                </div>

                {/* 3. مدير الفرع */}
                <div className="p-3 rounded-2xl bg-slate-950/90 border border-amber-500/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-300">3️⃣ مدير الفرع (إلزامي)</span>
                    <div className="flex items-center gap-1.5">
                      {staff.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setLinkManagerMode('existing')}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold cursor-pointer ${
                            linkManagerMode === 'existing'
                              ? 'bg-amber-600 text-white'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          من الكادر الحالي
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setLinkManagerMode('new')}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold cursor-pointer ${
                          linkManagerMode === 'new'
                            ? 'bg-amber-600 text-white'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        + تعيين مدير جديد
                      </button>
                    </div>
                  </div>

                  {linkManagerMode === 'existing' && staff.length > 0 ? (
                    <select
                      value={linkManagerStaffId}
                      onChange={(e) => setLinkManagerStaffId(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white font-bold"
                    >
                      {staff.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="sm:col-span-2">
                        <label className="block text-slate-400 mb-1">اسم مدير الفرع *</label>
                        <input
                          type="text"
                          required
                          value={linkManagerNewName}
                          onChange={(e) => setLinkManagerNewName(e.target.value)}
                          placeholder="الاسم الكامل لمدير الفرع"
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">رقم الهاتف</label>
                        <PhoneContactInput
                          value={linkManagerNewPhone}
                          onChange={setLinkManagerNewPhone}
                          onSelectContact={(c) => {
                            if (c.name && !linkManagerNewName.trim()) setLinkManagerNewName(c.name);
                          }}
                          onToast={onShowToast}
                          placeholder="770000000"
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-white font-mono"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-sky-300 font-bold mb-1">
                          🔑 رمز الدخول لمدير الفرع (PIN) *
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            inputMode="numeric"
                            required
                            value={linkManagerPin}
                            onChange={(e) =>
                              setLinkManagerPin(sanitizePinInput(e.target.value).replace(/[^0-9]/g, '').slice(0, 8))
                            }
                            placeholder="4-8 أرقام"
                            className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-sky-300 font-mono font-bold tracking-widest"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setLinkManagerPin(String(Math.floor(1000 + Math.random() * 9000)))
                            }
                            className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-[11px] cursor-pointer touch-manipulation"
                            title="توليد رمز PIN"
                          >
                            🎲 توليد
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {editingBranch && (
              <div className="p-3 rounded-2xl bg-slate-950/90 border border-sky-500/30 space-y-2.5">
                <span className="font-bold text-sky-300 block">🔗 روابط الفرع الأساسية (الصندوق / المجموعة / المدير)</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block text-slate-400 mb-1">الصندوق المالي:</label>
                    <select
                      value={editBranchTillId}
                      onChange={(e) => setEditBranchTillId(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2 py-1.5 text-white"
                    >
                      <option value="">غير محدد</option>
                      {cashTills.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">مجموعة العملاء:</label>
                    <select
                      value={editBranchGroupId}
                      onChange={(e) => setEditBranchGroupId(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2 py-1.5 text-white"
                    >
                      <option value="">كافة العملاء</option>
                      {customerGroups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">مدير الفرع:</label>
                    <select
                      value={editBranchManagerId}
                      onChange={(e) => setEditBranchManagerId(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2 py-1.5 text-white"
                    >
                      <option value="">غير معين</option>
                      {staff.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            <div className="flex gap-2 pt-3 border-t border-slate-800">
              <button
                type="submit"
                className="flex-1 py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                {editingBranch ? 'حفظ تعديلات الفرع' : 'حفظ الفرع والربط الإلزامي'}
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
          hasUnsavedChanges={
            editingTill
              ? tillName !== editingTill.name || tillCustodian !== (editingTill.custodianName || '')
              : Boolean(tillName.trim() || tillBalance > 0)
          }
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

            <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-slate-200 font-bold flex items-center gap-1.5">
                  <span>💱</span>
                  <span>العملة والرصيد الافتتاحي</span>
                </span>
                <button
                  type="button"
                  onClick={() => setTillUseMultiSplit((prev) => !prev)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                    tillUseMultiSplit
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                      : 'bg-slate-900 border-slate-700 text-slate-300'
                  }`}
                >
                  {tillUseMultiSplit ? '💱 متعدد العملات (مفعل)' : '➕ تفعيل تعدد العملات'}
                </button>
              </div>

              {!tillUseMultiSplit ? (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-slate-400 mb-1.5">اختر العملة المستقلة للصندوق:</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {CURRENCY_UI_OPTIONS.map((opt) => (
                        <button
                          key={opt.code}
                          type="button"
                          onClick={() => setTillCurrency(opt.code)}
                          className={`min-h-[40px] px-2 py-1.5 rounded-xl border text-[11px] font-bold transition cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                            tillCurrency === opt.code
                              ? opt.activeClass
                              : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <span className="text-sm leading-none">{opt.icon}</span>
                          <span>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">
                      الرصيد الافتتاحي ({getCurrencyMeta(tillCurrency).icon} {getCurrencyMeta(tillCurrency).symbol}):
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
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="p-2 rounded-xl bg-slate-900/90 border border-emerald-500/30">
                    <label className="block text-[11px] text-emerald-300 font-bold mb-1">🇾🇪 ريال يمني (ر.ي):</label>
                    <NumericInput
                      value={tillBalYER}
                      onValueChange={setTillBalYER}
                      min={0}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-emerald-300 font-mono font-bold"
                    />
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900/90 border border-sky-500/30">
                    <label className="block text-[11px] text-sky-300 font-bold mb-1">🇸🇦 ريال سعودي (ر.س):</label>
                    <NumericInput
                      value={tillBalSAR}
                      onValueChange={setTillBalSAR}
                      min={0}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-sky-300 font-mono font-bold"
                    />
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900/90 border border-amber-500/30">
                    <label className="block text-[11px] text-amber-300 font-bold mb-1">🇺🇸 دولار أمريكي ($):</label>
                    <NumericInput
                      value={tillBalUSD}
                      onValueChange={setTillBalUSD}
                      min={0}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-amber-300 font-mono font-bold"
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
                💾 حفظ الصندوق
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
          hasUnsavedChanges={
            editingBank
              ? bankAccNumber !== editingBank.accountNumber || bankName !== editingBank.bankName
              : Boolean(bankAccNumber.trim() || bankBalance > 0)
          }
        >
          <form onSubmit={handleSaveBank} className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">اسم البنك أو الصراف أو المحفظة:</label>
              <select
                value={showCustomBankInput ? '__ADD_NEW_BANK__' : bankName}
                onChange={(e) => {
                  if (e.target.value === '__ADD_NEW_BANK__') {
                    setShowCustomBankInput(true);
                    setCustomBankNameDraft('');
                  } else {
                    setShowCustomBankInput(false);
                    setBankName(e.target.value);
                    setBankEntityType(inferBankEntityType(e.target.value, opticalCatalog.bankEntityTypes));
                  }
                }}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              >
                {Array.from(
                  new Set([
                    ...mergedBankDirectory,
                    ...(editingBank?.bankName ? [editingBank.bankName] : [])
                  ])
                ).map((bLabel) => (
                  <option key={bLabel} value={bLabel}>
                    {bLabel}
                  </option>
                ))}
                <option value="__ADD_NEW_BANK__">➕ إضافة بنك أو صراف أو محفظة جديدة...</option>
              </select>

              {showCustomBankInput && (
                <div className="mt-2 p-2.5 rounded-xl bg-sky-950/30 border border-sky-500/40 space-y-2">
                  <label className="block text-[11px] font-bold text-sky-300">
                    أدخل اسم البنك أو الصراف أو المحفظة الجديدة (سيُعمّم على جميع الفروع):
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={customBankNameDraft}
                      onChange={(e) => setCustomBankNameDraft(e.target.value)}
                      placeholder="مثال: شركة العمقي للصرافة / بنك القطيبي / محفظة موبايل موني"
                      className="flex-1 bg-slate-950 border border-sky-500/50 rounded-xl px-3 py-2 text-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const clean = customBankNameDraft.trim();
                        if (!clean) {
                          onShowToast('اكتب اسم البنك أو الصراف أولاً', 'error');
                          return;
                        }
                        onAddBankDirectoryName?.(clean, bankEntityType);
                        setBankName(clean);
                        setShowCustomBankInput(false);
                        setCustomBankNameDraft('');
                        onShowToast(`تم اعتماد "${clean}" وتعميمه في قائمة البنوك والمحافظ ✅`, 'success');
                      }}
                      className="min-h-[38px] px-3 bg-sky-600 hover:bg-sky-500 text-white rounded-xl font-bold text-xs cursor-pointer shrink-0"
                    >
                      ✓ إضافة وتعميم
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">تصنيف / نوع الجهة:</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'بنك' as const, icon: '🏦', label: 'بنك / مصرف' },
                    { id: 'صراف' as const, icon: '💱', label: 'شركة صرافة' },
                    { id: 'محفظة' as const, icon: '📱', label: 'محفظة رقمية' }
                  ]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setBankEntityType(opt.id)}
                    className={`min-h-[38px] px-2 py-1.5 rounded-xl border text-[11px] font-bold transition cursor-pointer flex items-center justify-center gap-1 ${
                      bankEntityType === opt.id
                        ? 'bg-sky-600/25 border-sky-400 text-sky-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <span>{opt.icon}</span>
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">نطاق الفرع (تعميم التعريف مع استقلال الأرصدة):</label>
              <select
                value={bankBranchId}
                onChange={(e) => {
                  const val = e.target.value;
                  setBankBranchId(val);
                  const br = branches.find((b) => b.id === val);
                  setBankBranch(br ? br.name : 'معمّم على جميع الفروع');
                }}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              >
                <option value="">🌐 حساب معمّم على جميع الفروع (أرصدة وحركات كل فرع مستقلة)</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    🏢 مخصص لفرع: {b.name}
                  </option>
                ))}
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

            <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-slate-200 font-bold flex items-center gap-1.5">
                  <span>💱</span>
                  <span>أرصدة الحساب بالعملات</span>
                </span>
                <button
                  type="button"
                  onClick={() => setBankUseMultiSplit((prev) => !prev)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                    bankUseMultiSplit
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                      : 'bg-slate-900 border-slate-700 text-slate-300'
                  }`}
                >
                  {bankUseMultiSplit ? '💱 حساب متعدد العملات (مفعل)' : 'عملة واحدة'}
                </button>
              </div>

              {!bankUseMultiSplit ? (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-slate-400 mb-1.5">اختر العملة:</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {CURRENCY_UI_OPTIONS.map((opt) => (
                        <button
                          key={opt.code}
                          type="button"
                          onClick={() => setBankCurrency(opt.code)}
                          className={`min-h-[40px] px-2 py-1.5 rounded-xl border text-[11px] font-bold transition cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                            bankCurrency === opt.code
                              ? opt.activeClass
                              : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <span className="text-sm leading-none">{opt.icon}</span>
                          <span>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">
                      الرصيد الدفتري ({getCurrencyMeta(bankCurrency).icon} {getCurrencyMeta(bankCurrency).symbol}):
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
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="p-2 rounded-xl bg-slate-900/90 border border-emerald-500/30">
                    <label className="block text-[11px] text-emerald-300 font-bold mb-1">🇾🇪 ريال يمني (ر.ي):</label>
                    <NumericInput
                      value={bankBalYER}
                      onValueChange={setBankBalYER}
                      min={0}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-emerald-300 font-mono font-bold"
                    />
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900/90 border border-sky-500/30">
                    <label className="block text-[11px] text-sky-300 font-bold mb-1">🇸🇦 ريال سعودي (ر.س):</label>
                    <NumericInput
                      value={bankBalSAR}
                      onValueChange={setBankBalSAR}
                      min={0}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-sky-300 font-mono font-bold"
                    />
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900/90 border border-amber-500/30">
                    <label className="block text-[11px] text-amber-300 font-bold mb-1">🇺🇸 دولار أمريكي ($):</label>
                    <NumericInput
                      value={bankBalUSD}
                      onValueChange={setBankBalUSD}
                      min={0}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-amber-300 font-mono font-bold"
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
                💾 حفظ الحساب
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
          hasUnsavedChanges={
            editingStaff
              ? staffName !== editingStaff.name ||
                staffPhone !== editingStaff.phone ||
                staffBranchId !== editingStaff.branchId ||
                staffPin !== String(editingStaff.pin || '2026').trim()
              : Boolean(staffName.trim() || staffPhone.trim())
          }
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

            {/* Scope Toggle: Branch Staff vs General Admin Staff (All Branches) */}
            <div className="p-2.5 rounded-2xl bg-slate-950/90 border border-sky-500/30 space-y-2">
              <label className="block text-sky-300 font-bold">نطاق العمل الإداري والفروع:</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setStaffScope('branch');
                    if (staffBranchId === 'all') {
                      setStaffBranchId(branches[0]?.id || 'br-mabarzi-main');
                    }
                  }}
                  className={`py-2 px-3 rounded-xl border font-bold text-xs cursor-pointer transition ${
                    staffScope === 'branch'
                      ? 'bg-sky-600/25 border-sky-400 text-sky-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  🏢 موظف تابع لفرع محدد
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStaffScope('general_admin');
                    setStaffRole('admin');
                    setStaffBranchId('all');
                    setStaffCashTillId('');
                    setStaffCustomerGroupId('');
                    setStaffRoleLabel(staffGeneralAdminRole || 'المدير العام');
                  }}
                  className={`py-2 px-3 rounded-xl border font-bold text-xs cursor-pointer transition ${
                    staffScope === 'general_admin'
                      ? 'bg-amber-600/25 border-amber-400 text-amber-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  🌐 الطاقم الإداري - عام لجميع الفروع
                </button>
              </div>
            </div>

            {staffScope === 'general_admin' ? (
              <div className="p-3 rounded-2xl bg-amber-950/20 border border-amber-500/35 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-amber-300 font-bold mb-1">الصفة الإدارية العامة:</label>
                    <select
                      value={staffGeneralAdminRole}
                      onChange={(e) => {
                        setStaffGeneralAdminRole(e.target.value);
                        setStaffRoleLabel(e.target.value);
                        setStaffProfession(e.target.value);
                      }}
                      className="w-full bg-slate-950 border border-amber-500/40 rounded-xl px-2.5 py-2 text-white font-bold cursor-pointer"
                    >
                      <option value="المدير العام">المدير العام</option>
                      <option value="المحاسب العام">المحاسب العام</option>
                      <option value="أمين المخازن">أمين المخازن</option>
                      <option value="مشرف المعمل والطلبيات">مشرف المعمل والطلبيات</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">الهاتف:</label>
                    <PhoneContactInput
                      value={staffPhone}
                      onChange={setStaffPhone}
                      onSelectContact={(c) => {
                        if (c.name && !staffName.trim()) setStaffName(c.name);
                      }}
                      onToast={onShowToast}
                      placeholder="770000000"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white font-mono"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-amber-200/90">
                  🌐 طاقم إداري عام يعمل على مستوى جميع الفروع دون إلزام بالارتباط بفرع أو صندوق أو مجموعة عملاء محددة.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">نوع الصلاحية:</label>
                    <select
                      value={
                        staffRole === 'admin'
                          ? 'admin'
                          : staffRole === 'branch_manager'
                          ? 'branch_manager'
                          : 'sales'
                      }
                      onChange={(e) => {
                        const val = e.target.value;
                        const r = (
                          val === 'admin'
                            ? 'admin'
                            : val === 'branch_manager'
                            ? 'branch_manager'
                            : 'sales'
                        ) as UserRole;
                        setStaffRole(r);
                        if (r === 'sales') setStaffRoleLabel('موظف المبيعات');
                        if (r === 'branch_manager') setStaffRoleLabel('مدير الفرع');
                        if (r === 'admin') setStaffRoleLabel('المدير / المحاسب');
                      }}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white"
                    >
                      <option value="sales">موظف المبيعات (مبيعات وسندات فقط)</option>
                      <option value="branch_manager">مدير الفرع (مبيعات + مصروفات + مشتريات + طلبيات)</option>
                      <option value="admin">المدير / المحاسب (كامل الفروع)</option>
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">الفرع (نقل / تعيين):</label>
                    <select
                      value={staffBranchId}
                      onChange={(e) => {
                        const nextBrId = e.target.value;
                        if (nextBrId === 'all') {
                          setStaffScope('general_admin');
                          setStaffRole('admin');
                          setStaffBranchId('all');
                          setStaffCashTillId('');
                          setStaffCustomerGroupId('');
                        } else {
                          setStaffBranchId(nextBrId);
                          setStaffCashTillId('');
                          setStaffCustomerGroupId('');
                        }
                      }}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white cursor-pointer"
                    >
                      <option value="all">الطاقم الإداري - عام لجميع الفروع</option>
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">الهاتف:</label>
                    <PhoneContactInput
                      value={staffPhone}
                      onChange={setStaffPhone}
                      onSelectContact={(c) => {
                        if (c.name && !staffName.trim()) setStaffName(c.name);
                      }}
                      onToast={onShowToast}
                      placeholder="770000000"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white font-mono"
                    />
                  </div>
                </div>

                {/* Optional Disbursement-Only Cash Till & Optional Customer Group */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-amber-300 font-semibold mb-1">
                      💸 صندوق الصرف فقط — نثريات وسلف (اختياري):
                    </label>
                    <select
                      value={staffCashTillId}
                      onChange={(e) => setStaffCashTillId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white cursor-pointer"
                    >
                      <option value="">بدون ربط بصندوق</option>
                      {cashTills
                        .filter((t) => t.branchId === staffBranchId)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">
                      👥 مجموعة العملاء المخصصة (اختياري):
                    </label>
                    <select
                      value={staffCustomerGroupId}
                      onChange={(e) => setStaffCustomerGroupId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white cursor-pointer"
                    >
                      <option value="">بدون تخصيص مجموعة</option>
                      {customerGroups
                        .filter((g) => g.branchId === staffBranchId || g.branchId === 'all' || !g.branchId)
                        .map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              </>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2.5 rounded-2xl bg-slate-950/90 border border-slate-800">
              <div>
                <label className="block text-sky-300 font-bold mb-1">🔑 رمز الدخول الشخصي (PIN) *:</label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={staffPin}
                    onChange={(e) => setStaffPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 8))}
                    placeholder="4-8 أرقام"
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-sky-300 font-mono font-bold tracking-widest"
                  />
                  <button
                    type="button"
                    onClick={() => setStaffPin(String(Math.floor(1000 + Math.random() * 9000)))}
                    className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-[11px] cursor-pointer touch-manipulation"
                    title="توليد رمز PIN عشوائي"
                  >
                    🎲 توليد
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">حالة الحساب والصلاحية:</label>
                <select
                  value={staffActive ? 'active' : 'suspended'}
                  onChange={(e) => setStaffActive(e.target.value === 'active')}
                  className={`w-full rounded-xl px-2.5 py-2 font-bold border cursor-pointer ${
                    staffActive
                      ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                      : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
                  }`}
                >
                  <option value="active">🟢 مفعّل — مصرح له بالدخول والعمل</option>
                  <option value="suspended">🔴 موقوف — طرد فوري وحظر الدخول</option>
                </select>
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

      {/* Modal: Add / Edit Supplier */}
      {showSupplierModal && (
        <Modal
          isOpen={showSupplierModal}
          onClose={() => {
            setShowSupplierModal(false);
            setEditingSupplier(null);
          }}
          title={editingSupplier ? 'تعديل بيانات المورد' : 'إضافة مورد جديد للمركز'}
          size="md"
          hasUnsavedChanges={
            editingSupplier
              ? supName !== editingSupplier.name ||
                supCompany !== editingSupplier.company ||
                supPhone !== editingSupplier.phone
              : Boolean(supName.trim() || supCompany.trim() || supPhone.trim())
          }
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
                  value={showNewSupCatInput ? '__ADD_NEW_SUP_CAT__' : supCategory}
                  onChange={(e) => {
                    if (e.target.value === '__ADD_NEW_SUP_CAT__') {
                      setShowNewSupCatInput(true);
                      setNewSupCatDraft('');
                    } else {
                      setShowNewSupCatInput(false);
                      setSupCategory(e.target.value);
                    }
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white"
                >
                  {mergedSupplierCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value="__ADD_NEW_SUP_CAT__">➕ إضافة فئة موردين جديدة...</option>
                </select>
                {showNewSupCatInput && (
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <input
                      type="text"
                      value={newSupCatDraft}
                      onChange={(e) => setNewSupCatDraft(e.target.value)}
                      placeholder="اسم الفئة الجديدة..."
                      className="flex-1 bg-slate-950 border border-teal-500/60 rounded-xl px-2.5 py-1.5 text-white text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const clean = newSupCatDraft.trim();
                        if (!clean) return;
                        onAddSupplierCategory?.(clean);
                        setSupCategory(clean);
                        setShowNewSupCatInput(false);
                        setNewSupCatDraft('');
                        onShowToast(`تمت إضافة فئة "${clean}" وتعميمها على الفروع ✅`, 'success');
                      }}
                      className="px-2.5 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-xl font-bold text-[11px] cursor-pointer shrink-0"
                    >
                      حفظ
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">هاتف التواصل:</label>
                <PhoneContactInput
                  value={supPhone}
                  onChange={setSupPhone}
                  onSelectContact={(c) => {
                    if (c.name && !supName.trim()) setSupName(c.name);
                  }}
                  onToast={onShowToast}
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
                {editingSupplier ? 'حفظ تعديلات المورد' : 'إضافة المورد'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSupplierModal(false);
                  setEditingSupplier(null);
                }}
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
          hasUnsavedChanges={
            editingExpCat
              ? expCatName !== editingExpCat.name || expCatDesc !== (editingExpCat.description || '')
              : Boolean(expCatName.trim() || expCatDesc.trim())
          }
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
                    {t.name}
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
          hasUnsavedChanges={
            editingCustomerGroup
              ? groupName !== editingCustomerGroup.name || groupDesc !== (editingCustomerGroup.description || '')
              : Boolean(groupName.trim() || groupDesc.trim())
          }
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

            <div className="p-3 rounded-2xl bg-slate-950/90 border border-teal-500/30 space-y-2.5">
              <label className="flex items-center gap-2 text-teal-300 font-bold cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={groupIsInsurance}
                  onChange={(e) => setGroupIsInsurance(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-900 text-teal-500"
                />
                <span>🛡️ تفعيل كمجموعة عملاء تأمين مخصصة للفرع</span>
              </label>

              {groupIsInsurance && (
                <div>
                  <label className="block text-slate-400 mb-1">ربط بشركة التأمين المعتمدة:</label>
                  <select
                    value={showNewInsInGroupInput ? '__ADD_NEW_INSURANCE__' : groupInsuranceCompanyId}
                    onChange={(e) => {
                      if (e.target.value === '__ADD_NEW_INSURANCE__') {
                        setShowNewInsInGroupInput(true);
                        setNewInsInGroupName('');
                      } else {
                        setShowNewInsInGroupInput(false);
                        setGroupInsuranceCompanyId(e.target.value);
                      }
                    }}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                  >
                    <option value="">-- اختيار شركة التأمين تلقائياً أو يدوياً --</option>
                    {insuranceCompanies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                    <option value="__ADD_NEW_INSURANCE__">➕ إضافة شركة تأمين جديدة...</option>
                  </select>
                  {showNewInsInGroupInput && (
                    <div className="flex items-center gap-1.5 mt-2">
                      <input
                        type="text"
                        value={newInsInGroupName}
                        onChange={(e) => setNewInsInGroupName(e.target.value)}
                        placeholder="اسم شركة التأمين الجديدة..."
                        className="flex-1 bg-slate-900 border border-teal-500/60 rounded-xl px-2.5 py-1.5 text-white text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const clean = newInsInGroupName.trim();
                          if (!clean) return;
                          const created: InsuranceCompanyItem = {
                            id: `ins-${Date.now()}`,
                            name: clean,
                            code: `INS-${Math.floor(100 + Math.random() * 900)}`,
                            defaultDiscountPercentage: 15,
                            defaultCopayPercentage: 20,
                            address: center.city || 'صنعاء',
                            active: true
                          };
                          onAddInsuranceCompany?.(created);
                          setGroupInsuranceCompanyId(created.id);
                          setShowNewInsInGroupInput(false);
                          setNewInsInGroupName('');
                          onShowToast(`تمت إضافة "${clean}" وتعميمها على الفروع ✅`, 'success');
                        }}
                        className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-xl font-bold text-[11px] cursor-pointer shrink-0"
                      >
                        ✓ إضافة
                      </button>
                    </div>
                  )}
                </div>
              )}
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

      {/* Insurance Company Add/Edit Modal */}
      {showInsCompanyModal && (
        <Modal
          isOpen={showInsCompanyModal}
          onClose={() => {
            setShowInsCompanyModal(false);
            setEditingInsCompany(null);
          }}
          title={editingInsCompany ? 'تعديل شركة التأمين' : 'إضافة شركة تأمين معتمدة'}
          size="md"
          hasUnsavedChanges={
            editingInsCompany
              ? insCompName !== editingInsCompany.name || insCompCode !== editingInsCompany.code
              : Boolean(insCompName.trim() || insCompCode.trim())
          }
        >
          <form onSubmit={handleSaveInsCompany} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">اسم شركة التأمين *:</label>
                <input
                  type="text"
                  required
                  value={insCompName}
                  onChange={(e) => setInsCompName(e.target.value)}
                  placeholder="مثال: المتخصصة للتأمين الصحي"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">رمز / كود الشركة:</label>
                <input
                  type="text"
                  value={insCompCode}
                  onChange={(e) => setInsCompCode(e.target.value)}
                  placeholder="SPEC-INS"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">الخصم الافتراضي (%):</label>
                <NumericInput
                  value={insCompDiscount}
                  onValueChange={(v) => setInsCompDiscount(Math.max(0, Math.min(100, v)))}
                  min={0}
                  max={100}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-rose-400 font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">نسبة تحمّل المريض (%):</label>
                <NumericInput
                  value={insCompCopay}
                  onValueChange={(v) => setInsCompCopay(Math.max(0, Math.min(100, v)))}
                  min={0}
                  max={100}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-amber-400 font-mono font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">هاتف المطالبات:</label>
                <PhoneContactInput
                  value={insCompPhone}
                  onChange={setInsCompPhone}
                  onSelectContact={(c) => {
                    if (c.name && !insCompContact.trim()) setInsCompContact(c.name);
                  }}
                  onToast={onShowToast}
                  placeholder="01-440000"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">مسؤول المطالبات:</label>
                <input
                  type="text"
                  value={insCompContact}
                  onChange={(e) => setInsCompContact(e.target.value)}
                  placeholder="مسؤول القسم الطبي"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-800">
              <button
                type="submit"
                className="flex-1 py-2.5 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                {editingInsCompany ? 'حفظ التعديلات' : 'إضافة شركة التأمين'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowInsCompanyModal(false);
                  setEditingInsCompany(null);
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

      {/* Restore Default Admin PIN Confirmation Modal (Admin Only) */}
      {showRestoreDefaultPinModal && (
        <Modal
          isOpen={showRestoreDefaultPinModal}
          onClose={() => setShowRestoreDefaultPinModal(false)}
          title="استعادة رمز الدخول الإداري الافتراضي"
          size="sm"
        >
          <div className="space-y-4 text-xs text-right">
            <div className="p-3 bg-amber-950/30 border border-amber-500/30 rounded-2xl text-amber-200 leading-relaxed">
              🔄 سيتم إعادة تعيين رمز الدخول الإداري لحساب المدير / المحاسب إلى الرمز الافتراضي المعتمد احتياطياً، وتفعيله فوراً على شاشة تسجيل الدخول (RBAC).
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowRestoreDefaultPinModal(false)}
                className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs cursor-pointer"
              >
                إلغاء وتراجع
              </button>
              <button
                type="button"
                onClick={handleConfirmRestoreDefaultPin}
                className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-black rounded-xl text-xs cursor-pointer shadow-lg"
              >
                تأكيد استعادة الرمز الافتراضي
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
        isManager={currentUserRole === 'admin'}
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
