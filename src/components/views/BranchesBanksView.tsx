import React, { useState, useEffect } from 'react';
import {
  Building2,
  Wallet,
  Landmark,
  Plus,
  Phone,
  CheckCircle2,
  MapPin,
  Trash2,
  Edit2,
  Clock,
  AlertTriangle,
  Scale,
  RefreshCw,
  Search,
  Check,
  X,
  Users,
  Tag,
  RotateCcw,
  Coins
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { NumericInput } from '../ui/NumericInput';
import { PhoneContactInput } from '../ui/PhoneContactInput';
import { ConfirmDeleteModal } from '../ConfirmDeleteModal';
import { DocumentCaptureField } from '../ui/DocumentCaptureField';
import {
  BranchItem,
  CashTillItem,
  BankAccountItem,
  BankEntityType,
  BankDepositConfirmation,
  CustomerGroupItem,
  ExpenseCategoryItem,
  UserRole,
  CenterInfo,
  CurrencyCode,
  CurrencyConfig,
  OpticalCatalogSettings,
  DocumentArchiveRecord
} from '../../types';
import { DEFAULT_BANK_DIRECTORY } from '../../data/mockData';
import {
  getBankEntityTypeBadge,
  inferBankEntityType,
  resolveActiveBankDirectoryNames
} from '../../utils/bankDirectoryUtils';

interface BranchesBanksViewProps {
  branches: BranchItem[];
  cashTills: CashTillItem[];
  bankAccounts: BankAccountItem[];
  bankDeposits: BankDepositConfirmation[];
  customerGroups?: CustomerGroupItem[];
  expenseCategories?: ExpenseCategoryItem[];
  currencies?: CurrencyConfig[];
  center: CenterInfo;
  currentUserRole: UserRole;
  onAddBranch: (b: BranchItem) => void;
  onUpdateBranch: (b: BranchItem) => void;
  onDeleteBranch: (id: string) => void;
  onAddCashTill: (t: CashTillItem) => void;
  onUpdateCashTill: (t: CashTillItem) => void;
  onDeleteCashTill?: (id: string) => void;
  onAddBankAccount: (a: BankAccountItem) => void;
  onUpdateBankAccount: (a: BankAccountItem) => void;
  onToggleBankAccountActive?: (id: string) => void;
  onDeleteBankAccount?: (id: string) => void;
  onConfirmDeposit: (id: string) => void;
  onAddBankDeposit: (dep: BankDepositConfirmation) => void;
  onAddCustomerGroup?: (g: CustomerGroupItem) => void;
  onUpdateCustomerGroup?: (g: CustomerGroupItem) => void;
  onDeleteCustomerGroup?: (id: string) => void;
  onAddExpenseCategory?: (c: ExpenseCategoryItem) => void;
  onUpdateExpenseCategory?: (c: ExpenseCategoryItem) => void;
  onDeleteExpenseCategory?: (id: string) => void;
  onResetAllDropdowns?: () => void;
  onRegisterTillVariance?: (tillName: string, expected: number, actual: number, note: string) => void;
  onArchiveDocument?: (doc: Omit<DocumentArchiveRecord, 'id' | 'createdAtIso'>) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onNavigateToSettings?: () => void;
  onOpenBankPaymentVoucher?: () => void;
  bankDirectory?: string[];
  opticalCatalog?: OpticalCatalogSettings;
  onAddBankDirectoryName?: (name: string, entityType?: BankEntityType) => void;
  onSaveBankDirectoryEntry?: (params: { previousName?: string; name: string; entityType: BankEntityType }) => void;
  onToggleBankDirectoryHidden?: (name: string) => void;
}

export const BranchesBanksView: React.FC<BranchesBanksViewProps> = ({
  branches,
  cashTills,
  bankAccounts,
  bankDeposits,
  customerGroups = [],
  expenseCategories = [],
  currencies = [
    { code: 'YER', name: 'ريال يمني', symbol: 'ر.ي', rateToYER: 1, isBase: true },
    { code: 'SAR', name: 'ريال سعودي', symbol: 'ر.س', rateToYER: 140 },
    { code: 'USD', name: 'دولار أمريكي', symbol: '$', rateToYER: 535 }
  ],
  center,
  currentUserRole,
  onAddBranch,
  onUpdateBranch,
  onDeleteBranch,
  onAddCashTill,
  onUpdateCashTill,
  onDeleteCashTill,
  onAddBankAccount,
  onUpdateBankAccount,
  onToggleBankAccountActive,
  bankDirectory = DEFAULT_BANK_DIRECTORY,
  opticalCatalog,
  onAddBankDirectoryName,
  onDeleteBankAccount,
  onConfirmDeposit,
  onAddBankDeposit,
  onAddCustomerGroup,
  onUpdateCustomerGroup,
  onDeleteCustomerGroup,
  onAddExpenseCategory,
  onUpdateExpenseCategory,
  onDeleteExpenseCategory,
  onResetAllDropdowns,
  onRegisterTillVariance,
  onArchiveDocument,
  onShowToast,
  onNavigateToSettings,
  onOpenBankPaymentVoucher
}) => {
  const [activeTab, setActiveTab] = useState<'branches' | 'tills' | 'banks' | 'deposits' | 'groups' | 'expense_cats'>('branches');

  const getCurrencyMeta = (code: CurrencyCode) => {
    const found = currencies.find((c) => c.code === code);
    if (found) return found;
    if (code === 'SAR') return { code: 'SAR' as CurrencyCode, name: 'ريال سعودي', symbol: 'ر.س', rateToYER: 140 };
    if (code === 'USD') return { code: 'USD' as CurrencyCode, name: 'دولار أمريكي', symbol: '$', rateToYER: 535 };
    return { code: 'YER' as CurrencyCode, name: 'ريال يمني', symbol: 'ر.ي', rateToYER: 1 };
  };

  // Expense Categories State (Edit-only; creation strictly in Settings)
  const [editingExpenseCat, setEditingExpenseCat] = useState<ExpenseCategoryItem | null>(null);
  const [expenseCatToDelete, setExpenseCatToDelete] = useState<ExpenseCategoryItem | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // Dropdown Reset Modal State
  const [showResetDropdownsConfirmModal, setShowResetDropdownsConfirmModal] = useState(false);

  // Branch Modals (Edit-only; creation strictly in Settings)
  const [editingBranch, setEditingBranch] = useState<BranchItem | null>(null);
  const [branchToDelete, setBranchToDelete] = useState<BranchItem | null>(null);

  // Till Modals (Edit & Audit only; creation strictly in Settings)
  const [editingTill, setEditingTill] = useState<CashTillItem | null>(null);
  const [tillToDelete, setTillToDelete] = useState<CashTillItem | null>(null);
  const [auditingTill, setAuditingTill] = useState<CashTillItem | null>(null);
  const [actualTillCash, setActualTillCash] = useState<number>(0);
  const [auditNote, setAuditNote] = useState('');

  // Bank Modals (Edit only; creation strictly in Settings)
  const [editingBank, setEditingBank] = useState<BankAccountItem | null>(null);
  const [bankToDelete, setBankToDelete] = useState<BankAccountItem | null>(null);

  // Deposit Confirmation Modal
  const activeDepositBanks = bankAccounts.filter((b) => b.active !== false);
  const [showAddDepositModal, setShowAddDepositModal] = useState(false);
  const [depositBankId, setDepositBankId] = useState(activeDepositBanks[0]?.id || '');

  useEffect(() => {
    const firstActiveId = activeDepositBanks[0]?.id || '';
    if (!activeDepositBanks.some((b) => b.id === depositBankId) && depositBankId !== firstActiveId) {
      setDepositBankId(firstActiveId);
    }
  }, [activeDepositBanks, depositBankId]);
  const [depositRef, setDepositRef] = useState('');
  const [depositAmount, setDepositAmount] = useState<number>(0);
  const [depositorName, setDepositorName] = useState('');
  const [depositInvoiceNum, setDepositInvoiceNum] = useState('');
  const [depositNotes, setDepositNotes] = useState('');
  const [depositAttachmentImage, setDepositAttachmentImage] = useState<string | null>(null);

  // Branch Form Fields
  const [bName, setBName] = useState('');
  const [bCode, setBCode] = useState('');
  const [bCity, setBCity] = useState(center.city || 'صنعاء');
  const [bAddress, setBAddress] = useState('');
  const [bPhone, setBPhone] = useState('');
  const [bIsMain, setBIsMain] = useState(false);

  // Till Form Fields (Multi-currency)
  const [tName, setTName] = useState('');
  const [tBranchId, setTBranchId] = useState(branches[0]?.id || '');
  const [tCustodian, setTCustodian] = useState('');
  const [tCurrency, setTCurrency] = useState<CurrencyCode>('YER');
  const [tBalance, setTBalance] = useState<number>(0);
  const [tUseSplit, setTUseSplit] = useState<boolean>(false);
  const [tBalYER, setTBalYER] = useState<number>(0);
  const [tBalSAR, setTBalSAR] = useState<number>(0);
  const [tBalUSD, setTBalUSD] = useState<number>(0);

  // Bank Form Fields (Multi-currency)
  const [bankName, setBankName] = useState('');
  const [bankEntityType, setBankEntityType] = useState<BankEntityType>('بنك');
  const [bankFilter, setBankFilter] = useState<'all' | 'active' | 'hidden'>('all');
  const [showCustomBankInput, setShowCustomBankInput] = useState(false);
  const [customBankNameDraft, setCustomBankNameDraft] = useState('');
  const [bankBranchId, setBankBranchId] = useState<string>('');
  const [bankAccNum, setBankAccNum] = useState('');
  const [bankHolder, setBankHolder] = useState(center.name);
  const [bankCurrency, setBankCurrency] = useState<CurrencyCode>('YER');
  const [bankBalance, setBankBalance] = useState<number>(0);
  const [bankUseSplit, setBankUseSplit] = useState<boolean>(false);
  const [bankBalYER, setBankBalYER] = useState<number>(0);
  const [bankBalSAR, setBankBalSAR] = useState<number>(0);
  const [bankBalUSD, setBankBalUSD] = useState<number>(0);

  const mergedBankDirectory = Array.from(
    new Set([
      ...resolveActiveBankDirectoryNames(opticalCatalog, bankAccounts),
      ...(bankDirectory || []).map((n) => String(n || '').trim()).filter(Boolean)
    ])
  ).filter(
    (name) => !(opticalCatalog?.hiddenBankDirectoryNames || []).some((h) => h.trim() === name)
  );

  // Filter for deposits screen
  const [depositFilterStatus, setDepositFilterStatus] = useState<'all' | 'مؤكد ومطابق' | 'بانتظار التأكيد' | 'مرفوض/غير مطابق'>('all');
  const [depositSearch, setDepositSearch] = useState('');

  // Customer Group Form & Modals State (Edit only; creation strictly in Settings)
  const [editingGroup, setEditingGroup] = useState<CustomerGroupItem | null>(null);
  const [groupToDelete, setGroupToDelete] = useState<CustomerGroupItem | null>(null);
  const [gName, setGName] = useState('');
  const [gDiscount, setGDiscount] = useState<number>(0);
  const [gBranchId, setGBranchId] = useState('all');
  const [gDescription, setGDescription] = useState('');

  const handleOpenEditGroup = (g: CustomerGroupItem) => {
    setEditingGroup(g);
    setGName(g.name);
    setGDiscount(g.discountPercentage || 0);
    setGBranchId(g.branchId || 'all');
    setGDescription(g.description || '');
  };

  const handleSaveGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gName.trim() || !editingGroup) return;

    const b = branches.find((item) => item.id === gBranchId);
    const branchName = gBranchId === 'all' ? 'كافة الفروع' : b?.name || 'فرع محدد';

    const updated: CustomerGroupItem = {
      ...editingGroup,
      name: gName.trim(),
      discountPercentage: gDiscount,
      branchId: gBranchId,
      branchName,
      description: gDescription.trim()
    };
    if (onUpdateCustomerGroup) onUpdateCustomerGroup(updated);
    setEditingGroup(null);
    onShowToast(`تم تحديث مجموعة العملاء: ${updated.name}`, 'success');
  };

  const handleSaveExpenseCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim() || !editingExpenseCat) return;

    const updated: ExpenseCategoryItem = {
      ...editingExpenseCat,
      name: catName.trim(),
      description: catDesc.trim() || undefined
    };
    if (onUpdateExpenseCategory) onUpdateExpenseCategory(updated);
    setEditingExpenseCat(null);
    onShowToast(`تم تحديث تصنيف المصروفات: ${updated.name}`, 'success');
  };

  // Open Edit Branch
  const handleOpenEditBranch = (b: BranchItem) => {
    setEditingBranch(b);
    setBName(b.name);
    setBCode(b.code);
    setBCity(b.city);
    setBAddress(b.address);
    setBPhone(b.phone);
    setBIsMain(!!b.isMain);
  };

  // Save Branch (Edit-only; creation is strictly from centralized Settings with mandatory linkage)
  const handleSaveBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bName.trim() || !editingBranch) return;

    const updated: BranchItem = {
      ...editingBranch,
      name: bName.trim(),
      code: bCode.trim() || editingBranch.code,
      city: bCity.trim() || 'صنعاء',
      address: bAddress.trim() || editingBranch.address,
      phone: bPhone.trim() || editingBranch.phone,
      isMain: bIsMain
    };
    onUpdateBranch(updated);
    setEditingBranch(null);
    onShowToast(`تم تحديث بيانات الفرع: ${updated.name}`, 'success');
  };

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

  // Save Cash Till (Edit only)
  const handleSaveTill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tName.trim() || !editingTill) return;

    const b = branches.find((item) => item.id === tBranchId) || branches[0];
    const payload = buildCurrencyPayload(tUseSplit, tCurrency, tBalance, tBalYER, tBalSAR, tBalUSD);

    const updated: CashTillItem = {
      ...editingTill,
      name: tName.trim(),
      branchId: b ? b.id : editingTill.branchId,
      branchName: b ? b.name : editingTill.branchName,
      custodianName: tCustodian.trim() || editingTill.custodianName,
      ...payload
    };
    onUpdateCashTill(updated);
    setEditingTill(null);
  };

  // Perform Till Audit & Check Variance
  const handlePerformTillAudit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!auditingTill) return;

    const expected = auditingTill.currentBalanceYER;
    const actual = actualTillCash;
    const diff = actual - expected;

    if (diff === 0) {
      onShowToast(`مطابقة تامة: الرصيد الفعلي للصندوق مطابق للرصيد الدفتري (${expected.toLocaleString()} ر.ي)`, 'success');
    } else if (diff < 0) {
      onShowToast(`⚠️ عجز في الصندوق بمقدار ${Math.abs(diff).toLocaleString()} ر.ي - تم تسجيل حركة الرقابة والتنبيه`, 'error');
      if (onRegisterTillVariance) {
        onRegisterTillVariance(auditingTill.name, expected, actual, auditNote);
      }
    } else {
      onShowToast(`فائض نقدي في الصندوق بمقدار ${diff.toLocaleString()} ر.ي - تم تسجيل حركة الرقابة والتنبيه`, 'info');
      if (onRegisterTillVariance) {
        onRegisterTillVariance(auditingTill.name, expected, actual, auditNote);
      }
    }

    setAuditNote('');
  };

  // Save Bank Account (Edit only)
  const handleSaveBank = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedName = (showCustomBankInput ? customBankNameDraft : bankName).trim();
    if (!resolvedName || !editingBank) return;
    onAddBankDirectoryName?.(resolvedName, bankEntityType);
    const payload = buildCurrencyPayload(bankUseSplit, bankCurrency, bankBalance, bankBalYER, bankBalSAR, bankBalUSD);
    const selectedBr = bankBranchId ? branches.find((b) => b.id === bankBranchId) : undefined;

    const updated: BankAccountItem = {
      ...editingBank,
      bankName: resolvedName,
      entityType: bankEntityType,
      accountNumber: bankAccNum.trim() || editingBank.accountNumber,
      accountHolder: bankHolder.trim() || center.name,
      branchId: selectedBr ? selectedBr.id : undefined,
      branchName: selectedBr ? selectedBr.name : 'معمّم على جميع الفروع',
      ...payload
    };
    onUpdateBankAccount(updated);
    setShowCustomBankInput(false);
    setCustomBankNameDraft('');
    setEditingBank(null);
  };

  // Add Manual Bank Deposit
  const handleCreateDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositorName.trim() || depositAmount <= 0) return;

    const b = activeDepositBanks.find((acc) => acc.id === depositBankId) || activeDepositBanks[0];
    const resolvedRef = depositRef.trim() || `REF-${Math.floor(100000 + Math.random() * 900000)}`;
    const newDep: BankDepositConfirmation = {
      id: `dep-${Date.now()}`,
      date: new Date().toISOString().slice(0, 16).replace('T', ' '),
      bankAccountId: b?.id || 'bank-kuraimi',
      bankName: b?.bankName || 'بنك الكريمي',
      referenceNumber: resolvedRef,
      amountYER: depositAmount,
      depositorName: depositorName.trim(),
      invoiceNumber: depositInvoiceNum.trim() || undefined,
      status: 'بانتظار التأكيد',
      notes: depositNotes.trim() || undefined,
      attachmentImageUrl: depositAttachmentImage || undefined
    };

    onAddBankDeposit(newDep);
    if (depositAttachmentImage && onArchiveDocument) {
      onArchiveDocument({
        docType: 'سند إيداع بنكي',
        title: `إشعار إيداع بنكي - ${b?.bankName || 'بنك'}`,
        referenceNumber: resolvedRef,
        branchId: branches[0]?.id || 'br-main',
        branchName: b?.bankName || center.shortName,
        partyName: depositorName.trim(),
        amountYER: depositAmount,
        date: new Date().toISOString().slice(0, 10),
        imageDataUrl: depositAttachmentImage,
        notes: depositInvoiceNum.trim() ? `فاتورة: ${depositInvoiceNum.trim()}` : depositNotes.trim() || undefined,
        recordedBy: currentUserRole === 'admin' ? 'المدير / المحاسب' : 'موظف الفرع'
      });
    }
    onShowToast(`تم تسجيل إشعار الإيداع للعميل ${newDep.depositorName} بانتظار التأكيد والمطابقة`, 'info');
    setDepositorName('');
    setDepositAmount(0);
    setDepositRef('');
    setDepositInvoiceNum('');
    setDepositNotes('');
    setShowAddDepositModal(false);
    setDepositAttachmentImage(null);
  };

  // Filtered deposits
  const filteredDeposits = bankDeposits.filter((dep) => {
    const matchStatus = depositFilterStatus === 'all' || dep.status === depositFilterStatus;
    const matchSearch =
      dep.depositorName.includes(depositSearch) ||
      dep.bankName.includes(depositSearch) ||
      dep.referenceNumber.includes(depositSearch) ||
      (dep.invoiceNumber && dep.invoiceNumber.includes(depositSearch));
    return matchStatus && matchSearch;
  });

  return (
    <div className="space-y-4 pb-32 sm:pb-14 overflow-visible" style={{ touchAction: 'auto' }}>
      {/* Top Segmented Navigation (Horizontal Scroll on Mobile) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-3 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-lg">
        <div
          className="flex items-center gap-1.5 sm:gap-2 text-xs font-bold w-full sm:w-auto overflow-auto scrollbar-none pb-1 sm:pb-0"
          style={{ touchAction: 'auto', WebkitOverflowScrolling: 'touch' }}
        >
          <button
            onClick={() => setActiveTab('branches')}
            className={`py-2 px-3 rounded-xl transition cursor-pointer text-center shrink-0 whitespace-nowrap ${
              activeTab === 'branches'
                ? 'bg-sky-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white bg-slate-950/60'
            }`}
          >
            <span>الفروع ({branches.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('groups')}
            className={`py-2 px-3 rounded-xl transition cursor-pointer text-center shrink-0 whitespace-nowrap ${
              activeTab === 'groups'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white bg-slate-950/60'
            }`}
          >
            <span>مجموعات العملاء ({customerGroups.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('tills')}
            className={`py-2 px-3 rounded-xl transition cursor-pointer text-center shrink-0 whitespace-nowrap ${
              activeTab === 'tills'
                ? 'bg-teal-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white bg-slate-950/60'
            }`}
          >
            <span>الصناديق النقدية ({cashTills.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('banks')}
            className={`py-2 px-3 rounded-xl transition cursor-pointer text-center shrink-0 whitespace-nowrap ${
              activeTab === 'banks'
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white bg-slate-950/60'
            }`}
          >
            <span>المصارف والمحافظ ({bankAccounts.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('expense_cats')}
            className={`py-2 px-3 rounded-xl transition cursor-pointer text-center shrink-0 whitespace-nowrap ${
              activeTab === 'expense_cats'
                ? 'bg-rose-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white bg-slate-950/60'
            }`}
          >
            <span>تصنيفات المصروفات ({expenseCategories.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('deposits')}
            className={`py-2 px-3 rounded-xl transition cursor-pointer text-center shrink-0 whitespace-nowrap ${
              activeTab === 'deposits'
                ? 'bg-amber-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white bg-slate-950/60'
            }`}
          >
            <span>تأكيد الإيداعات ({bankDeposits.filter((d) => d.status === 'بانتظار التأكيد').length} معلق)</span>
          </button>
        </div>

        {/* Action Controls & Master Dropdown Reset */}
        <div className="flex items-center gap-2 flex-wrap">
          {currentUserRole === 'admin' && onResetAllDropdowns && (
            <button
              onClick={() => setShowResetDropdownsConfirmModal(true)}
              className="py-2 px-3 rounded-xl bg-slate-800/90 hover:bg-rose-950/40 text-slate-300 hover:text-rose-300 border border-slate-700 hover:border-rose-500/40 transition cursor-pointer text-xs flex items-center gap-1.5 font-bold shadow-sm"
              title={`تطهير القوائم القديمة وتهيئتها وفق هوية ${center.name}`}
            >
              <RotateCcw className="w-3.5 h-3.5 text-rose-400" />
              <span className="hidden sm:inline">تهيئة القوائم ({center.shortName || center.name})</span>
              <span className="sm:hidden">تهيئة القوائم</span>
            </button>
          )}
          {activeTab === 'branches' && currentUserRole === 'admin' && onNavigateToSettings && (
            <button
              type="button"
              onClick={onNavigateToSettings}
              className="py-2 px-4 bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-500/30 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95 w-full sm:w-auto"
              title="إضافة الفروع بالربط الإلزامي حصرياً من مركز الإعدادات"
            >
              <span>⚙️</span>
              <span>إضافة فرع (من الإعدادات)</span>
            </button>
          )}

          {activeTab === 'groups' && currentUserRole === 'admin' && onNavigateToSettings && (
            <button
              type="button"
              onClick={onNavigateToSettings}
              className="py-2 px-4 bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-indigo-500/30 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95 w-full sm:w-auto"
              title="إضافة تصنيفات ومجموعات العملاء حصرياً من مركز الإعدادات"
            >
              <span>⚙️</span>
              <span>إضافة تصنيف (من الإعدادات)</span>
            </button>
          )}

          {activeTab === 'tills' && currentUserRole === 'admin' && onNavigateToSettings && (
            <button
              type="button"
              onClick={onNavigateToSettings}
              className="py-2 px-4 bg-slate-800 hover:bg-slate-700 text-teal-300 border border-teal-500/30 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95 w-full sm:w-auto"
              title="إضافة الصناديق النقدية حصرياً من مركز الإعدادات"
            >
              <span>⚙️</span>
              <span>إضافة صندوق (من الإعدادات)</span>
            </button>
          )}

          {activeTab === 'banks' && (
            <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
              {onOpenBankPaymentVoucher && (
                <button
                  type="button"
                  onClick={onOpenBankPaymentVoucher}
                  className="py-2 px-3.5 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md transition cursor-pointer active:scale-95"
                >
                  <span>🏦</span>
                  <span>سند صرف بنكي مصنّف</span>
                </button>
              )}
              {currentUserRole === 'admin' && onNavigateToSettings && (
                <button
                  type="button"
                  onClick={onNavigateToSettings}
                  className="py-2 px-4 bg-slate-800 hover:bg-slate-700 text-purple-300 border border-purple-500/30 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95"
                  title="إضافة الحسابات المصرفية حصرياً من مركز الإعدادات"
                >
                  <span>⚙️</span>
                  <span>إضافة حساب مصرفي (من الإعدادات)</span>
                </button>
              )}
            </div>
          )}

          {activeTab === 'expense_cats' && currentUserRole === 'admin' && onNavigateToSettings && (
            <button
              type="button"
              onClick={onNavigateToSettings}
              className="py-2 px-4 bg-slate-800 hover:bg-slate-700 text-rose-300 border border-rose-500/30 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95 w-full sm:w-auto"
              title="إضافة بنود المصروفات حصرياً من مركز الإعدادات"
            >
              <span>⚙️</span>
              <span>إضافة بند مصروف (من الإعدادات)</span>
            </button>
          )}

          {activeTab === 'deposits' && (
            <button
              onClick={() => setShowAddDepositModal(true)}
              className="py-2 px-4 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md transition cursor-pointer active:scale-95 w-full sm:w-auto"
            >
              <Plus className="w-4 h-4" />
              <span>تسجيل إيداع مصرفي للمطابقة</span>
            </button>
          )}
        </div>
      </div>

      {/* 1. Branches Section */}
      {activeTab === 'branches' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
          {branches.map((b) => {
            const branchTills = cashTills.filter((t) => t.branchId === b.id);
            const totalBranchCash = branchTills.reduce((sum, t) => sum + t.currentBalanceYER, 0);

            return (
              <div
                key={b.id}
                className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md space-y-3 text-right flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-white text-sm">{b.name}</h4>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {b.code} · {center.shortName || center.name} ({b.city || center.city})
                        </span>
                      </div>
                    </div>
                    {b.isMain && <Badge variant="sky">الفرع الرئيسي</Badge>}
                  </div>

                  <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60 text-xs text-slate-400 space-y-1.5">
                    <p className="flex items-center gap-1.5 text-[11px]">
                      <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="text-slate-200">{b.address}</span>
                    </p>
                    <p className="flex items-center gap-1.5 text-[11px] font-mono">
                      <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span>{b.phone}</span>
                    </p>
                  </div>

                  <div className="bg-slate-950/40 p-2.5 rounded-xl border border-slate-800/40 flex items-center justify-between text-xs">
                    <span className="text-slate-400">رصيد الصناديق التابعة:</span>
                    <span className="font-bold text-emerald-400 font-mono">{totalBranchCash.toLocaleString()} ر.ي</span>
                  </div>
                </div>

                {currentUserRole === 'admin' && (
                  <div className="pt-2 border-t border-slate-800/80 flex items-center justify-end gap-2">
                    <button
                      onClick={() => handleOpenEditBranch(b)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 hover:text-sky-300 transition cursor-pointer"
                      title="تعديل بيانات الفرع"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setBranchToDelete(b)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/50 text-slate-400 hover:text-rose-400 transition cursor-pointer"
                      title="حذف الفرع نهائياً من القوائم"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 2. Cash Tills Section */}
      {activeTab === 'tills' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
          {cashTills.map((t) => {
            const curCode = t.currency || 'YER';
            const curMeta = getCurrencyMeta(curCode);
            const nativeBal = t.currentBalanceInCurrency ?? t.currentBalanceYER;
            return (
            <div
              key={t.id}
              className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md space-y-3 text-right flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-teal-500/10 text-teal-400 border border-teal-500/20">
                      <Wallet className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-white text-sm">{t.name}</h4>
                      <span className="text-[10px] text-slate-400">{t.branchName?.split('-')[0]}</span>
                    </div>
                  </div>
                  <Badge variant="emerald">{curCode}</Badge>
                </div>

                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60 flex items-center justify-between font-mono tabular-nums">
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block font-sans">أمين الصندوق:</span>
                    <span className="text-xs text-slate-200 font-sans font-semibold">{t.custodianName}</span>
                  </div>
                  <div className="text-left">
                    <span className="text-[10px] text-slate-400 block font-sans">الرصيد الدفتري:</span>
                    <span className="text-base font-black text-emerald-400 block">
                      {curCode !== 'YER'
                        ? `${nativeBal.toLocaleString()} ${curMeta.symbol}`
                        : `${t.currentBalanceYER.toLocaleString()} ر.ي`}
                    </span>
                    {curCode !== 'YER' && (
                      <span className="text-[10px] text-slate-400">
                        ≈ {t.currentBalanceYER.toLocaleString()} ر.ي
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <button
                  onClick={() => {
                    setAuditingTill(t);
                    setActualTillCash(t.currentBalanceYER);
                  }}
                  className="py-1 px-2.5 rounded-lg bg-teal-600/20 hover:bg-teal-600/30 text-teal-300 font-semibold flex items-center gap-1.5 transition cursor-pointer"
                  title="جرد الصندوق الفعلي وفحص فارق العهدة"
                >
                  <Scale className="w-3.5 h-3.5" />
                  <span>جرد وفحص الفارق</span>
                </button>

                {currentUserRole === 'admin' && (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        setEditingTill(t);
                        setTName(t.name);
                        setTBranchId(t.branchId);
                        setTCustodian(t.custodianName);
                        const c = t.currency || 'YER';
                        setTCurrency(c);
                        setTBalance(t.currentBalanceInCurrency ?? (c === 'YER' ? t.currentBalanceYER : Math.round(t.currentBalanceYER / getCurrencyMeta(c).rateToYER)));
                        const hasSplit = Boolean(t.currencyBalances && Object.keys(t.currencyBalances).length > 1);
                        setTUseSplit(hasSplit);
                        setTBalYER(t.currencyBalances?.YER ?? (c === 'YER' ? t.currentBalanceYER : 0));
                        setTBalSAR(t.currencyBalances?.SAR ?? 0);
                        setTBalUSD(t.currencyBalances?.USD ?? 0);
                      }}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 transition cursor-pointer"
                      title="تعديل بيانات الصندوق"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setTillToDelete(t)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/50 text-slate-400 hover:text-rose-400 transition cursor-pointer"
                      title="حذف الصندوق من القوائم"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
            );
          })}
        </div>
      )}

      {/* 3. Banks & Wallets Section */}
      {activeTab === 'banks' && (
        <div className="space-y-3.5">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 flex-wrap font-bold">
              <button
                type="button"
                onClick={() => setBankFilter('all')}
                className={`px-3 py-1.5 rounded-xl cursor-pointer ${
                  bankFilter === 'all' ? 'bg-sky-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                الكل ({bankAccounts.length})
              </button>
              <button
                type="button"
                onClick={() => setBankFilter('active')}
                className={`px-3 py-1.5 rounded-xl cursor-pointer ${
                  bankFilter === 'active' ? 'bg-emerald-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                ✅ المفعّلة بالقوائم ({bankAccounts.filter((b) => b.active !== false).length})
              </button>
              <button
                type="button"
                onClick={() => setBankFilter('hidden')}
                className={`px-3 py-1.5 rounded-xl cursor-pointer ${
                  bankFilter === 'hidden' ? 'bg-amber-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                🙈 المخفية ({bankAccounts.filter((b) => b.active === false).length})
              </button>
            </div>

            {currentUserRole === 'admin' && onNavigateToSettings && (
              <button
                type="button"
                onClick={onNavigateToSettings}
                className="py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-500/30 font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <span>⚙️</span>
                <span>تعديل وتقليص دليل البنوك من الإعدادات</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
            {bankAccounts
              .filter((b) => {
                if (bankFilter === 'active') return b.active !== false;
                if (bankFilter === 'hidden') return b.active === false;
                return true;
              })
              .map((b) => {
                const curCode = b.currency || 'YER';
                const curMeta = getCurrencyMeta(curCode);
                const nativeBal = b.currentBalanceInCurrency ?? b.currentBalanceYER;
                const isAccountActive = b.active !== false;
                const resolvedType = b.entityType || inferBankEntityType(b.bankName, opticalCatalog?.bankEntityTypes, b.id);
                const typeBadge = getBankEntityTypeBadge(resolvedType);
                return (
                <div
                  key={b.id}
                  className={`bg-slate-900/90 border rounded-2xl p-4 shadow-md space-y-3 text-right flex flex-col justify-between ${
                    isAccountActive ? 'border-slate-800' : 'border-amber-500/35 opacity-80'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
                          <Landmark className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-bold text-white text-sm">{b.bankName}</h4>
                          <span className="text-[11px] text-slate-400 font-mono">رقم الحساب: {b.accountNumber}</span>
                        </div>
                      </div>
                      <Badge variant="sky">
                        {b.currencyBalances && Object.values(b.currencyBalances).filter((v) => (v || 0) > 0).length > 1
                          ? '💱 متعدد العملات'
                          : `${curMeta.symbol} (${curCode})`}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                      <span
                        className={`px-2 py-0.5 rounded-lg border font-bold ${
                          b.branchId
                            ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                            : 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30'
                        }`}
                      >
                        {b.branchId
                          ? `🏢 فرع: ${branches.find((br) => br.id === b.branchId)?.name || b.branchName || 'محدد'}`
                          : '🌐 معمّم على جميع الفروع (أرصدة مستقلة)'}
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

                    <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60 flex items-center justify-between font-mono tabular-nums">
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block font-sans">صاحب الحساب:</span>
                        <span className="text-xs text-slate-200 font-sans font-semibold">{b.accountHolder}</span>
                      </div>
                      <div className="text-left">
                        <span className="text-[10px] text-slate-400 block font-sans">الرصيد المتوفر:</span>
                        {currentUserRole === 'admin' ? (
                          <>
                            <span className="text-base font-black text-sky-400 block">
                              {curCode !== 'YER'
                                ? `${nativeBal.toLocaleString()} ${curMeta.symbol}`
                                : `${b.currentBalanceYER.toLocaleString()} ر.ي`}
                            </span>
                            {curCode !== 'YER' && (
                              <span className="text-[10px] text-slate-400">
                                ≈ {b.currentBalanceYER.toLocaleString()} ر.ي
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="text-xs font-bold text-slate-500">🔒 مخفي عن الفروع</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {currentUserRole === 'admin' && (
                    <div className="pt-2 border-t border-slate-800/80 flex items-center justify-end gap-1.5">
                      {onToggleBankAccountActive && (
                        <button
                          type="button"
                          onClick={() => onToggleBankAccountActive(b.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                            isAccountActive
                              ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border-amber-500/35'
                              : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/35'
                          }`}
                          title={
                            isAccountActive
                              ? 'إخفاء من القوائم المنسدلة دون حذف البيانات السابقة'
                              : 'إعادة تفعيل الحساب في القوائم المنسدلة'
                          }
                        >
                          {isAccountActive ? '🙈 إخفاء' : '👁️ تفعيل'}
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setEditingBank(b);
                          setBankName(b.bankName);
                          setBankEntityType(resolvedType);
                          setShowCustomBankInput(false);
                          setCustomBankNameDraft('');
                          setBankBranchId(b.branchId || '');
                          setBankAccNum(b.accountNumber);
                          setBankHolder(b.accountHolder);
                          const c = b.currency || 'YER';
                          setBankCurrency(c);
                          setBankBalance(b.currentBalanceInCurrency ?? (c === 'YER' ? b.currentBalanceYER : Math.round(b.currentBalanceYER / getCurrencyMeta(c).rateToYER)));
                          const hasSplit = Boolean(b.currencyBalances && Object.keys(b.currencyBalances).length > 1);
                          setBankUseSplit(hasSplit);
                          setBankBalYER(b.currencyBalances?.YER ?? (c === 'YER' ? b.currentBalanceYER : 0));
                          setBankBalSAR(b.currencyBalances?.SAR ?? 0);
                          setBankBalUSD(b.currencyBalances?.USD ?? 0);
                        }}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 transition cursor-pointer"
                        title="تعديل بيانات الحساب المصرفي"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setBankToDelete(b)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/50 text-slate-400 hover:text-rose-400 transition cursor-pointer"
                        title="حذف الحساب المصرفي من القوائم"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
                );
              })}
          </div>
        </div>
      )}

      {/* 4. Bank Deposits & Reconciliation Section */}
      {activeTab === 'deposits' && (
        <div className="space-y-3.5">
          {/* Filters Bar */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              <button
                onClick={() => setDepositFilterStatus('all')}
                className={`py-1.5 px-3 rounded-xl transition cursor-pointer font-bold shrink-0 ${
                  depositFilterStatus === 'all' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                الكل ({bankDeposits.length})
              </button>
              <button
                onClick={() => setDepositFilterStatus('بانتظار التأكيد')}
                className={`py-1.5 px-3 rounded-xl transition cursor-pointer font-bold shrink-0 ${
                  depositFilterStatus === 'بانتظار التأكيد' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                بانتظار التأكيد والمطابقة ({bankDeposits.filter((d) => d.status === 'بانتظار التأكيد').length})
              </button>
              <button
                onClick={() => setDepositFilterStatus('مؤكد ومطابق')}
                className={`py-1.5 px-3 rounded-xl transition cursor-pointer font-bold shrink-0 ${
                  depositFilterStatus === 'مؤكد ومطابق' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                مؤكد ومطابق ({bankDeposits.filter((d) => d.status === 'مؤكد ومطابق').length})
              </button>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={depositSearch}
                onChange={(e) => setDepositSearch(e.target.value)}
                placeholder="بحث برقم الحوالة أو المودع..."
                className="bg-slate-950 border border-slate-800 rounded-xl pr-8 pl-3 py-1 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500 w-full sm:w-56"
              />
            </div>
          </div>

          {/* Deposits Table */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-3">التاريخ والوقت</th>
                    <th className="py-3 px-3">المودع / العميل</th>
                    <th className="py-3 px-3">المصرف / المحفظة</th>
                    <th className="py-3 px-3">رقم الإشعار / المرجع</th>
                    <th className="py-3 px-3">المبلغ المودع</th>
                    <th className="py-3 px-3">الفاتورة المرتبطة</th>
                    <th className="py-3 px-3">حالة المطابقة</th>
                    <th className="py-3 px-3 text-center">الإجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredDeposits.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-500">
                        لا توجد إيداعات مطابقة للشروط المحددة
                      </td>
                    </tr>
                  ) : (
                    filteredDeposits.map((dep) => (
                      <tr key={dep.id} className="hover:bg-slate-800/30 transition">
                        <td className="py-3 px-3 font-mono text-slate-400 whitespace-nowrap">
                          {dep.remittanceDate || dep.date}
                        </td>
                        <td className="py-3 px-3 font-bold text-white whitespace-nowrap">
                          <div>{dep.branchManagerName || dep.depositorName}</div>
                          {(dep.branchName || (dep.branchManagerName && dep.depositorName !== dep.branchManagerName)) && (
                            <div className="text-[10px] text-slate-400 font-normal">
                              {dep.branchName ? `🏢 ${dep.branchName}` : ''}
                              {dep.branchManagerName && dep.depositorName !== dep.branchManagerName
                                ? ` · مودع: ${dep.depositorName}`
                                : ''}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-sky-400 font-semibold whitespace-nowrap">{dep.bankName}</td>
                        <td className="py-3 px-3 font-mono text-slate-300 whitespace-nowrap">{dep.referenceNumber}</td>
                        <td className="py-3 px-3 font-bold font-mono text-emerald-400 whitespace-nowrap">
                          {dep.currency && dep.currency !== 'YER' && typeof dep.amountInCurrency === 'number' ? (
                            <div>
                              <div>{dep.amountInCurrency.toLocaleString()} {dep.currency}</div>
                              <div className="text-[10px] text-slate-400">≈ {dep.amountYER.toLocaleString()} ر.ي</div>
                            </div>
                          ) : (
                            `${dep.amountYER.toLocaleString()} ر.ي`
                          )}
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-400 whitespace-nowrap">
                          {dep.invoiceNumber || '—'}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <Badge variant={dep.status === 'مؤكد ومطابق' ? 'emerald' : dep.status === 'بانتظار التأكيد' ? 'amber' : 'rose'}>
                            {dep.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          {dep.status === 'بانتظار التأكيد' ? (
                            <button
                              onClick={() => onConfirmDeposit(dep.id)}
                              className="py-1 px-3 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold transition cursor-pointer active:scale-95 inline-flex items-center gap-1"
                              title="تأكيد ومطابقة الإيداع في كشف الحساب"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>تأكيد الإيداع</span>
                            </button>
                          ) : (
                            <span className="text-[11px] text-emerald-400 flex items-center justify-center gap-1 font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              تمت المطابقة
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 5. Customer Groups Management Section */}
      {activeTab === 'groups' && (
        <div className="space-y-4">
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div>
              <h4 className="font-bold text-white text-sm flex items-center gap-2">
                <span>إدارة مجموعات وتصنيفات العملاء وسياسات الخصم في القوائم المنسدلة</span>
              </h4>
              <p className="text-slate-400 text-xs mt-1">
                تتيح لك هذه الواجهة إضافة تصنيفات جديدة، تعديل نسب الخصم التلقائي، أو حذف أي تصنيف قديم وغير مطلوب لتختفي فوراً من جميع شاشات النظام وفواتير المبيعات.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="indigo">{customerGroups.length} تصنيفات معتمدة</Badge>
              {onNavigateToSettings && (
                <button
                  type="button"
                  onClick={onNavigateToSettings}
                  className="py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-indigo-500/30 font-bold rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
                >
                  <span>⚙️ إضافة من الإعدادات</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            {customerGroups.map((g) => (
              <div
                key={g.id}
                className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md space-y-3 text-right flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                        <Users className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-white text-sm">{g.name}</h4>
                        <span className="text-[10px] text-slate-400">
                          {g.branchName || (g.branchId === 'all' ? 'شامل لكافة الفروع' : 'فرع محدد')}
                        </span>
                      </div>
                    </div>
                    <Badge variant={g.discountPercentage && g.discountPercentage > 0 ? 'emerald' : 'slate'}>
                      خصم {g.discountPercentage || 0}%
                    </Badge>
                  </div>

                  <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60 text-xs text-slate-400 min-h-[50px]">
                    <p className="line-clamp-2 text-[11px] text-slate-300">
                      {g.description || 'لا يوجد وصف مخصص لهذه المجموعة'}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-end gap-2">
                  <button
                    onClick={() => handleOpenEditGroup(g)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 hover:text-sky-300 transition cursor-pointer"
                    title="تعديل تصنيف المجموعة"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setGroupToDelete(g)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/50 text-slate-400 hover:text-rose-400 transition cursor-pointer"
                    title="حذف المجموعة من القوائم"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. EXPENSE CATEGORIES TAB */}
      {activeTab === 'expense_cats' && (
        <div className="space-y-4">
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md">
            <div>
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Tag className="w-4 h-4 text-rose-400" />
                <span>إدارة تصنيفات المصروفات الحرة والديناميكية</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                جميع التصنيفات مفتوحة بالكامل بدون أي قيود مسبقة. يمكنك إضافة وتعديل وحذف أي تصنيف فوراً ليظهر في شاشة المصروفات وسندات الصرف لكافة الفروع.
              </p>
            </div>
            {onNavigateToSettings && (
              <button
                type="button"
                onClick={onNavigateToSettings}
                className="py-2 px-3.5 bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-500/30 font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer"
              >
                <span>⚙️ إضافة تصنيف من الإعدادات</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            {expenseCategories.map((cat) => (
              <div
                key={cat.id}
                className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md space-y-3 text-right flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
                        <Tag className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-white text-sm">{cat.name}</h4>
                        <span className="text-[10px] text-slate-400">تصنيف تشغيلي ديناميكي</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60 text-xs text-slate-400 min-h-[50px]">
                    <p className="line-clamp-2 text-[11px] text-slate-300">
                      {cat.description || 'تصنيف مصروفات مفتوح ومرن لعمليات المركز'}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-end gap-2">
                  <button
                    onClick={() => {
                      setEditingExpenseCat(cat);
                      setCatName(cat.name);
                      setCatDesc(cat.description || '');
                    }}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 hover:text-sky-300 transition cursor-pointer"
                    title="تعديل التصنيف"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setExpenseCatToDelete(cat)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/50 text-slate-400 hover:text-rose-400 transition cursor-pointer"
                    title="حذف التصنيف"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal: Edit Branch (Adding branches with mandatory linkage is strictly in Settings) */}
      <Modal
        isOpen={!!editingBranch}
        onClose={() => setEditingBranch(null)}
        hasUnsavedChanges={
          editingBranch
            ? bName !== editingBranch.name ||
              bCode !== editingBranch.code ||
              bCity !== editingBranch.city ||
              bAddress !== editingBranch.address ||
              bPhone !== editingBranch.phone ||
              bIsMain !== !!editingBranch.isMain
            : false
        }
        title="تعديل بيانات الفرع"
        maxWidth="sm"
      >
        <form onSubmit={handleSaveBranch} className="space-y-3 text-right text-xs">
          <div>
            <label className="block text-slate-300 mb-1">اسم الفرع:</label>
            <input
              type="text"
              required
              value={bName}
              onChange={(e) => setBName(e.target.value)}
              placeholder="مثال: فرع الحديدة - شارع الميناء"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 mb-1">كود الفرع:</label>
              <input
                type="text"
                value={bCode}
                onChange={(e) => setBCode(e.target.value)}
                placeholder="BR-HOD"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">المدينة:</label>
              <input
                type="text"
                value={bCity}
                onChange={(e) => setBCity(e.target.value)}
                placeholder="صنعاء / الحديدة"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 mb-1">العنوان التفصيلي:</label>
            <input
              type="text"
              value={bAddress}
              onChange={(e) => setBAddress(e.target.value)}
              placeholder="شارع الزبيري - جوار المستشفى الجمهوري"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
            />
          </div>

          <div>
            <label className="block text-slate-300 mb-1">هاتف الفرع:</label>
            <PhoneContactInput
              value={bPhone}
              onChange={setBPhone}
              onToast={onShowToast}
              placeholder="770375650"
              className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono"
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="isMainBranch"
              checked={bIsMain}
              onChange={(e) => setBIsMain(e.target.checked)}
              className="rounded border-slate-700 bg-slate-950 text-sky-600 focus:ring-0 cursor-pointer"
            />
            <label htmlFor="isMainBranch" className="text-slate-300 cursor-pointer select-none">
              تعيين هذا الفرع كفرع رئيسي للمركز
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setEditingBranch(null)}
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

      {/* Modal: Edit Till (Creation strictly in Settings) */}
      <Modal
        isOpen={!!editingTill}
        onClose={() => {
          setEditingTill(null);
        }}
        hasUnsavedChanges={
          editingTill
            ? tName !== editingTill.name ||
              tBranchId !== editingTill.branchId ||
              tCustodian !== (editingTill.custodianName || '')
            : false
        }
        title="تعديل الصندوق النقدي"
        maxWidth="sm"
      >
        <form onSubmit={handleSaveTill} className="space-y-3 text-right text-xs">
          <div>
            <label className="block text-slate-300 mb-1">اسم الصندوق النقدي:</label>
            <input
              type="text"
              required
              value={tName}
              onChange={(e) => setTName(e.target.value)}
              placeholder="صندوق كاشير المبيعات / صندوق الورشة"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
            />
          </div>

          <div>
            <label className="block text-slate-300 mb-1">الفرع المرتبط بالصندوق:</label>
            <select
              value={tBranchId}
              onChange={(e) => setTBranchId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-300 mb-1">اسم أمين الصندوق / العهدة:</label>
            <input
              type="text"
              value={tCustodian}
              onChange={(e) => setTCustodian(e.target.value)}
              placeholder="أمين الصندوق المسؤول"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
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
                  checked={tUseSplit}
                  onChange={(e) => setTUseSplit(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-900 text-sky-500"
                />
                <span>تقسيم متعدد العملات</span>
              </label>
            </div>

            {!tUseSplit ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">العملة:</label>
                  <select
                    value={tCurrency}
                    onChange={(e) => setTCurrency(e.target.value as CurrencyCode)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-white font-bold"
                  >
                    <option value="YER">ريال يمني (ر.ي - YER)</option>
                    <option value="SAR">ريال سعودي (ر.س - SAR)</option>
                    <option value="USD">دولار أمريكي ($ - USD)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">الرصيد ({getCurrencyMeta(tCurrency).symbol}):</label>
                  <NumericInput
                    value={tBalance}
                    onValueChange={setTBalance}
                    min={0}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-emerald-300 font-mono font-bold"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">ر.ي (YER):</label>
                  <NumericInput
                    value={tBalYER}
                    onValueChange={setTBalYER}
                    min={0}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-emerald-300 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">ر.س (SAR):</label>
                  <NumericInput
                    value={tBalSAR}
                    onValueChange={setTBalSAR}
                    min={0}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-sky-300 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">دولار (USD):</label>
                  <NumericInput
                    value={tBalUSD}
                    onValueChange={setTBalUSD}
                    min={0}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-amber-300 font-mono font-bold"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-[11px] bg-slate-900/90 px-2.5 py-1.5 rounded-xl border border-slate-800">
              <span className="text-slate-400">المعادل بالريال اليمني:</span>
              <span className="font-mono font-bold text-emerald-400">
                {buildCurrencyPayload(tUseSplit, tCurrency, tBalance, tBalYER, tBalSAR, tBalUSD).currentBalanceYER.toLocaleString()} ر.ي
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => {
                setEditingTill(null);
              }}
              className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="py-2 px-4 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold cursor-pointer"
            >
              حفظ التعديلات
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Till Audit & Variance */}
      <Modal
        isOpen={!!auditingTill}
        onClose={() => setAuditingTill(null)}
        hasUnsavedChanges={
          auditingTill
            ? actualTillCash !== auditingTill.currentBalanceYER || Boolean(auditNote.trim())
            : false
        }
        title="جرد الصندوق الفعلي وفحص الفارق"
        subtitle={auditingTill ? `مطابقة عهدة: ${auditingTill.name} (${auditingTill.branchName})` : ''}
        maxWidth="sm"
      >
        <form onSubmit={handlePerformTillAudit} className="space-y-3.5 text-right text-xs">
          <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 space-y-1">
            <span className="text-[11px] text-slate-400 block">الرصيد الدفتري المسجل بالنظام:</span>
            <span className="text-lg font-black text-emerald-400 font-mono">
              {auditingTill?.currentBalanceYER.toLocaleString()} ر.ي
            </span>
          </div>

          <div>
            <label className="block text-slate-300 mb-1 font-semibold">المبلغ الفعلي الموجود بالصندوق (عد يدوي):</label>
            <NumericInput
              required
              value={actualTillCash}
              onValueChange={setActualTillCash}
              min={0}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono text-sm font-bold"
            />
          </div>

          {auditingTill && (
            <div className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between ${
              actualTillCash - auditingTill.currentBalanceYER === 0
                ? 'bg-emerald-950/30 border-emerald-800/40 text-emerald-400'
                : actualTillCash - auditingTill.currentBalanceYER < 0
                ? 'bg-rose-950/30 border-rose-800/40 text-rose-400'
                : 'bg-amber-950/30 border-amber-800/40 text-amber-400'
            }`}>
              <span>الفارق (الفعلي - الدفتري):</span>
              <span className="font-mono font-bold">
                {(actualTillCash - auditingTill.currentBalanceYER).toLocaleString()} ر.ي
              </span>
            </div>
          )}

          <div>
            <label className="block text-slate-300 mb-1">ملاحظات الجرد والمطابقة:</label>
            <textarea
              value={auditNote}
              onChange={(e) => setAuditNote(e.target.value)}
              placeholder="مثال: مطابقة وردية المساء / عجز بسبب خطأ فكة"
              rows={2}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setAuditingTill(null)}
              className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="py-2 px-4 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold cursor-pointer"
            >
              اعتماد الجرد والمطابقة
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Edit Bank (Creation strictly in Settings) */}
      <Modal
        isOpen={!!editingBank}
        onClose={() => {
          setEditingBank(null);
        }}
        hasUnsavedChanges={
          editingBank
            ? bankName !== editingBank.bankName ||
              bankAccNum !== editingBank.accountNumber ||
              bankHolder !== editingBank.accountHolder
            : false
        }
        title="تعديل الحساب المصرفي"
        maxWidth="sm"
      >
        <form onSubmit={handleSaveBank} className="space-y-3 text-right text-xs">
          <div>
            <label className="block text-slate-300 mb-1">اسم المصرف أو الصراف أو المحفظة:</label>
            <select
              value={showCustomBankInput ? '__ADD_NEW_BANK__' : bankName}
              onChange={(e) => {
                if (e.target.value === '__ADD_NEW_BANK__') {
                  setShowCustomBankInput(true);
                  setCustomBankNameDraft('');
                } else {
                  setShowCustomBankInput(false);
                  setBankName(e.target.value);
                  setBankEntityType(inferBankEntityType(e.target.value, opticalCatalog?.bankEntityTypes));
                }
              }}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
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
              <div className="flex items-center gap-1.5 mt-2">
                <input
                  type="text"
                  value={customBankNameDraft}
                  onChange={(e) => setCustomBankNameDraft(e.target.value)}
                  placeholder="أدخل اسم البنك أو الصراف أو المحفظة الجديدة..."
                  className="flex-1 bg-slate-950 border border-sky-500/60 rounded-xl p-2 text-white text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = customBankNameDraft.trim();
                    if (!clean) return;
                    onAddBankDirectoryName?.(clean, bankEntityType);
                    setBankName(clean);
                    setShowCustomBankInput(false);
                    setCustomBankNameDraft('');
                    onShowToast(`تمت إضافة "${clean}" وتعميمه في دليل البنوك ✅`, 'success');
                  }}
                  className="px-3 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl font-bold text-xs cursor-pointer shrink-0"
                >
                  ✓ إضافة
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="block text-slate-300 mb-1">تصنيف / نوع الجهة:</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'بنك' as const, icon: '🏦', label: 'بنك / مصرف' },
                  { id: 'صراف' as const, icon: '💱', label: 'صراف' },
                  { id: 'محفظة' as const, icon: '📱', label: 'محفظة' }
                ]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBankEntityType(opt.id)}
                  className={`py-2 px-2 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                    bankEntityType === opt.id
                      ? 'bg-sky-600/25 border-sky-400 text-sky-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.icon} {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-slate-300 mb-1">نطاق الفرع:</label>
            <select
              value={bankBranchId}
              onChange={(e) => setBankBranchId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
            >
              <option value="">🌐 معمّم على جميع الفروع (أرصدة وحركات مستقلة)</option>
              {branches.map((br) => (
                <option key={br.id} value={br.id}>
                  🏢 مخصص لفرع: {br.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-300 mb-1">رقم الحساب / الآيبان / المحفظة:</label>
            <input
              type="text"
              value={bankAccNum}
              onChange={(e) => setBankAccNum(e.target.value)}
              placeholder="770000000 / YE98..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono"
            />
          </div>

          <div>
            <label className="block text-slate-300 mb-1">اسم صاحب الحساب / المستفيد:</label>
            <input
              type="text"
              value={bankHolder}
              onChange={(e) => setBankHolder(e.target.value)}
              placeholder={center.name}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
            />
          </div>

          <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-200 font-bold flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5 text-sky-400" />
                <span>الرصيد المتاح وعملة الحساب</span>
              </span>
              <label className="flex items-center gap-1.5 text-[11px] text-sky-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={bankUseSplit}
                  onChange={(e) => setBankUseSplit(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-900 text-sky-500"
                />
                <span>تقسيم متعدد العملات</span>
              </label>
            </div>

            {!bankUseSplit ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">العملة:</label>
                  <select
                    value={bankCurrency}
                    onChange={(e) => setBankCurrency(e.target.value as CurrencyCode)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-white font-bold"
                  >
                    <option value="YER">ريال يمني (ر.ي - YER)</option>
                    <option value="SAR">ريال سعودي (ر.س - SAR)</option>
                    <option value="USD">دولار أمريكي ($ - USD)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">الرصيد ({getCurrencyMeta(bankCurrency).symbol}):</label>
                  <NumericInput
                    value={bankBalance}
                    onValueChange={setBankBalance}
                    min={0}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-sky-300 font-mono font-bold"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">ر.ي (YER):</label>
                  <NumericInput
                    value={bankBalYER}
                    onValueChange={setBankBalYER}
                    min={0}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-emerald-300 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">ر.س (SAR):</label>
                  <NumericInput
                    value={bankBalSAR}
                    onValueChange={setBankBalSAR}
                    min={0}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-sky-300 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">دولار (USD):</label>
                  <NumericInput
                    value={bankBalUSD}
                    onValueChange={setBankBalUSD}
                    min={0}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-amber-300 font-mono font-bold"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-[11px] bg-slate-900/90 px-2.5 py-1.5 rounded-xl border border-slate-800">
              <span className="text-slate-400">المعادل بالريال اليمني:</span>
              <span className="font-mono font-bold text-sky-400">
                {buildCurrencyPayload(bankUseSplit, bankCurrency, bankBalance, bankBalYER, bankBalSAR, bankBalUSD).currentBalanceYER.toLocaleString()} ر.ي
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => {
                setEditingBank(null);
              }}
              className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="py-2 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold cursor-pointer"
            >
              حفظ التعديلات
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Add Manual Bank Deposit for Matching */}
      <Modal
        isOpen={showAddDepositModal}
        onClose={() => setShowAddDepositModal(false)}
        hasUnsavedChanges={Boolean(
          depositorName.trim() ||
            depositAmount > 0 ||
            depositRef.trim() ||
            depositInvoiceNum.trim() ||
            depositNotes.trim() ||
            depositAttachmentImage
        )}
        title="تسجيل إشعار إيداع بنكي للمطابقة"
        subtitle="إدخال بيانات الحوالة المصرفية من كشف الحساب لمطابقتها مع مبيعات المركز"
        maxWidth="sm"
      >
        <form onSubmit={handleCreateDeposit} className="space-y-3 text-right text-xs">
          <div>
            <label className="block text-slate-300 mb-1">المصرف المودع فيه:</label>
            <select
              value={depositBankId}
              onChange={(e) => setDepositBankId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
            >
              {bankAccounts
                .filter((b) => b.active !== false)
                .map((b) => {
                const cCode = b.currency || 'YER';
                const cSym = getCurrencyMeta(cCode).symbol;
                return (
                  <option key={b.id} value={b.id}>
                    {b.bankName} ({cSym} - {cCode})
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="block text-slate-300 mb-1">اسم المودع / العميل المحول:</label>
            <input
              type="text"
              required
              value={depositorName}
              onChange={(e) => setDepositorName(e.target.value)}
              placeholder="اسم العميل كما يظهر في الإشعار"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 mb-1">المبلغ المودع (ر.ي):</label>
              <NumericInput
                required
                min={1}
                value={depositAmount}
                onValueChange={setDepositAmount}
                placeholder="50000"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">رقم المرجع / الإشعار:</label>
              <input
                type="text"
                value={depositRef}
                onChange={(e) => setDepositRef(e.target.value)}
                placeholder="KUR-12345"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 mb-1">رقم الفاتورة المرتبطة (اختياري):</label>
            <input
              type="text"
              value={depositInvoiceNum}
              onChange={(e) => setDepositInvoiceNum(e.target.value)}
              placeholder="INV-2026-089"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono"
            />
          </div>

          <div>
            <label className="block text-slate-300 mb-1">ملاحظات التحويل:</label>
            <input
              type="text"
              value={depositNotes}
              onChange={(e) => setDepositNotes(e.target.value)}
              placeholder="دفعة عن نظارة طبية / سماعة"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
            />
          </div>

          <DocumentCaptureField
            label="📷 تصوير إشعار الإيداع / التحويل البنكي (اختياري)"
            imageUrl={depositAttachmentImage}
            onImageChange={(url) => setDepositAttachmentImage(url)}
            compact
          />

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setShowAddDepositModal(false)}
              className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="py-2 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer"
            >
              تسجيل الإيداع للمطابقة
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Branch Confirm Modal */}
      {branchToDelete && (
        <ConfirmDeleteModal
          isOpen={!!branchToDelete}
          onClose={() => setBranchToDelete(null)}
          onConfirm={() => {
            onDeleteBranch(branchToDelete.id);
            onShowToast(`تم حذف الفرع: ${branchToDelete.name}`, 'info');
            setBranchToDelete(null);
          }}
          title="حذف الفرع"
          itemName={branchToDelete.name}
          warningText="هل أنت متأكد من حذف هذا الفرع؟ سيتم حذفه من كافة القوائم المنسدلة وشاشات النظام فوراً."
        />
      )}

      {/* Modal: Edit Customer Group (Creation strictly in Settings) */}
      <Modal
        isOpen={!!editingGroup}
        onClose={() => {
          setEditingGroup(null);
        }}
        hasUnsavedChanges={
          editingGroup
            ? gName !== editingGroup.name ||
              gDiscount !== (editingGroup.discountPercentage || 0) ||
              gBranchId !== (editingGroup.branchId || 'all') ||
              gDescription !== (editingGroup.description || '')
            : false
        }
        title="تعديل مجموعة العملاء"
        subtitle="تظهر التعديلات تلقائياً في جميع القوائم المنسدلة وشاشات الفواتير"
        maxWidth="sm"
      >
        <form onSubmit={handleSaveGroup} className="space-y-3 text-right text-xs">
          <div>
            <label className="block text-slate-300 mb-1">اسم المجموعة / التصنيف:</label>
            <input
              type="text"
              required
              value={gName}
              onChange={(e) => setGName(e.target.value)}
              placeholder="مثال: عملاء تأمين صحي، عملاء VIP، عملاء كبار السن..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-indigo-500 font-bold"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 mb-1">نسبة الخصم التلقائي (%):</label>
              <NumericInput
                min={0}
                max={100}
                value={gDiscount}
                onValueChange={(v) => setGDiscount(Math.max(0, Math.min(100, v)))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">الفرع المتاح فيه:</label>
              <select
                value={gBranchId}
                onChange={(e) => setGBranchId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
              >
                <option value="all">كافة الفروع</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 mb-1">الوصف والشروط (اختياري):</label>
            <textarea
              rows={2}
              value={gDescription}
              onChange={(e) => setGDescription(e.target.value)}
              placeholder="مثال: خصم خاص لمنتسبي النقابة، أو الشركاء المتعاقدين..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => {
                setEditingGroup(null);
              }}
              className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold cursor-pointer"
            >
              حفظ التعديلات
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Customer Group Confirm Modal */}
      {groupToDelete && (
        <ConfirmDeleteModal
          isOpen={!!groupToDelete}
          onClose={() => setGroupToDelete(null)}
          onConfirm={() => {
            if (onDeleteCustomerGroup) {
              onDeleteCustomerGroup(groupToDelete.id);
            }
            onShowToast(`تم حذف مجموعة العملاء: ${groupToDelete.name}`, 'info');
            setGroupToDelete(null);
          }}
          title="حذف تصنيف مجموعة العملاء"
          itemName={groupToDelete.name}
          warningText="هل أنت متأكد من حذف هذه المجموعة؟ سيتم حذفها نهائياً وإزالتها من جميع القوائم المنسدلة في الفواتير وشاشات النظام."
        />
      )}

      {/* Delete Cash Till Confirm Modal */}
      {tillToDelete && (
        <ConfirmDeleteModal
          isOpen={!!tillToDelete}
          onClose={() => setTillToDelete(null)}
          onConfirm={() => {
            if (onDeleteCashTill) {
              onDeleteCashTill(tillToDelete.id);
            }
            onShowToast(`تم حذف الصندوق النقدي: ${tillToDelete.name}`, 'info');
            setTillToDelete(null);
          }}
          title="حذف الصندوق النقدي"
          itemName={tillToDelete.name}
          warningText="هل أنت متأكد من حذف هذا الصندوق؟ سيتم إزالته من جميع القوائم المنسدلة في فواتير المبيعات وسندات القبض والصرف."
        />
      )}

      {/* Delete Bank Account Confirm Modal */}
      {bankToDelete && (
        <ConfirmDeleteModal
          isOpen={!!bankToDelete}
          onClose={() => setBankToDelete(null)}
          onConfirm={() => {
            if (onDeleteBankAccount) {
              onDeleteBankAccount(bankToDelete.id);
            }
            onShowToast(`تم حذف الحساب المصرفي: ${bankToDelete.bankName}`, 'info');
            setBankToDelete(null);
          }}
          title="حذف الحساب المصرفي"
          itemName={bankToDelete.bankName}
          warningText="هل أنت متأكد من حذف هذا الحساب المصرفي؟ سيتم إزالته من جميع القوائم المنسدلة للتحصيلات البنكية وسندات القبض."
        />
      )}

      {/* Modal: Edit Expense Category (Creation is strictly in centralized Settings) */}
      <Modal
        isOpen={!!editingExpenseCat}
        onClose={() => setEditingExpenseCat(null)}
        hasUnsavedChanges={
          editingExpenseCat
            ? catName !== editingExpenseCat.name || catDesc !== (editingExpenseCat.description || '')
            : false
        }
        title="تعديل تصنيف المصروفات"
        subtitle="إدارة وتعديل بيانات بند المصروف"
        maxWidth="sm"
      >
        <form onSubmit={handleSaveExpenseCategory} className="space-y-3 text-right text-xs">
          <div>
            <label className="block text-slate-300 mb-1">اسم تصنيف المصروف:</label>
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="مثال: إيجار المقرات، فواتير كهرباء وطاقة، أدوات ورشة..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-rose-500 font-bold"
            />
          </div>

          <div>
            <label className="block text-slate-300 mb-1">وصف التصنيف (اختياري):</label>
            <textarea
              rows={2}
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="وصف طبيعة البنود المندرجة تحت هذا التصنيف..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setEditingExpenseCat(null)}
              className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="py-2 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
            >
              حفظ التعديلات
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Expense Category Confirm Modal */}
      {expenseCatToDelete && (
        <ConfirmDeleteModal
          isOpen={!!expenseCatToDelete}
          onClose={() => setExpenseCatToDelete(null)}
          onConfirm={() => {
            if (onDeleteExpenseCategory) {
              onDeleteExpenseCategory(expenseCatToDelete.id);
            }
            onShowToast(`تم حذف تصنيف المصروفات: ${expenseCatToDelete.name}`, 'info');
            setExpenseCatToDelete(null);
          }}
          title="حذف تصنيف المصروفات"
          itemName={expenseCatToDelete.name}
          warningText="هل أنت متأكد من حذف هذا التصنيف؟ سيتم إزالته من القائمة المنسدلة للمصروفات، ويمكنك كتابته يدوياً في أي وقت."
        />
      )}

      {/* Reset All Dropdowns Confirmation Modal */}
      {showResetDropdownsConfirmModal && (
        <ConfirmDeleteModal
          isOpen={showResetDropdownsConfirmModal}
          onClose={() => setShowResetDropdownsConfirmModal(false)}
          onConfirm={() => {
            if (onResetAllDropdowns) {
              onResetAllDropdowns();
            }
            setShowResetDropdownsConfirmModal(false);
          }}
          title={`تطهير وتهيئة القوائم المنسدلة (${center.name})`}
          itemName="جميع القوائم المنسدلة"
          warningText={`سيتم مسح أي بقايا للقوائم القديمة المقيدة وإعادة ضبط خيارات الفروع والمجموعات والصناديق والمصارف وتصنيفات المصروفات بهوية نقية ومرنة تابعة لـ (${center.name}). لن يتم حذف أي فواتير أو سندات مسجلة.`}
        />
      )}
    </div>
  );
};
