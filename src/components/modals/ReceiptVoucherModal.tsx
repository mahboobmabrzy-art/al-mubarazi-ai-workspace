import React, { useState, useMemo } from 'react';
import {
  Receipt,
  Printer,
  Search,
  X
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { NumericInput } from '../ui/NumericInput';
import {
  ReceiptVoucher,
  BranchItem,
  CashTillItem,
  BankAccountItem,
  CurrencyConfig,
  CurrencyCode,
  CenterInfo,
  InvoiceRecord,
  UserRole,
  ExpenseCategoryItem,
  SupplierItem,
  StaffMember
} from '../../types';
import { exportImmediateToGoogleSheets } from '../../services/googleSheetsService';
import { whatsappTemplates, openWhatsAppSafe } from '../../services/whatsappService';
import { normalizeRole } from '../../services/securityService';
import { getTodayIsoDate } from '../../utils/shiftFilter';
import {
  resolveEffectiveBranchId,
  resolveBranchTills,
  resolveBranchCashTill
} from '../../utils/branchIsolation';

interface ReceiptVoucherModalProps {
  isOpen: boolean;
  onClose: () => void;
  receipts: ReceiptVoucher[];
  invoices?: InvoiceRecord[];
  branches: BranchItem[];
  cashTills: CashTillItem[];
  bankAccounts: BankAccountItem[];
  currencyConfigs: CurrencyConfig[];
  activeCurrency: CurrencyCode;
  center: CenterInfo;
  initialVoucher?: ReceiptVoucher | null;
  currentUserRole?: UserRole;
  lockedBranchId?: string;
  expenseCategories?: ExpenseCategoryItem[];
  suppliers?: SupplierItem[];
  staff?: StaffMember[];
  initialVoucherType?: 'قبض' | 'صرف';
  initialChannelType?: 'till' | 'bank';
  onAddReceipt: (voucher: ReceiptVoucher) => void;
  onAddExpenseCategory?: (cat: ExpenseCategoryItem) => void;
  onNavigateToSettings?: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  preferredCashTillId?: string;
}

const CORE_PAYMENT_DISBURSEMENT_ITEMS = [
  'إيجارات فرع',
  'قسط للمورد',
  'مسحوبات شخصية',
  'رواتب ومستحقات الكادر',
  'صيانة وقطع غيار الورشة'
];

export const ReceiptVoucherModal: React.FC<ReceiptVoucherModalProps> = ({
  isOpen,
  onClose,
  receipts,
  invoices = [],
  branches,
  cashTills,
  bankAccounts,
  currencyConfigs,
  activeCurrency,
  center,
  initialVoucher = null,
  currentUserRole = 'admin',
  lockedBranchId = 'all',
  expenseCategories = [],
  suppliers = [],
  staff = [],
  initialVoucherType,
  initialChannelType,
  onAddReceipt,
  onAddExpenseCategory,
  onNavigateToSettings,
  onShowToast,
  preferredCashTillId
}) => {
  const isSalesRole = normalizeRole(currentUserRole) !== 'admin';
  const effectiveLockedBranchId = isSalesRole
    ? resolveEffectiveBranchId(true, lockedBranchId, lockedBranchId, branches, staff, currentUserRole)
    : lockedBranchId;
  const isCashierRestricted = isSalesRole && Boolean(effectiveLockedBranchId);
  const allowedBranches = isCashierRestricted
    ? branches.filter((b) => b.id === effectiveLockedBranchId)
    : branches;
  const lockedBranchName = allowedBranches[0]?.name || '';
  const allowedCashTills = isCashierRestricted
    ? resolveBranchTills(effectiveLockedBranchId, branches, cashTills, true, preferredCashTillId)
    : cashTills;

  const openInvoices = useMemo(
    () =>
      invoices.filter(
        (i) =>
          i.remainingYER > 0 &&
          (!isCashierRestricted || !effectiveLockedBranchId || i.branchId === effectiveLockedBranchId)
      ),
    [invoices, isCashierRestricted, effectiveLockedBranchId]
  );

  const [activeSubTab, setActiveSubTab] = useState<'create' | 'list'>('create');
  const [listTypeFilter, setListTypeFilter] = useState<'all' | 'قبض' | 'صرف' | 'bank_disbursement'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [printableVoucher, setPrintableVoucher] = useState<ReceiptVoucher | null>(null);

  // Sync initial voucher when provided (e.g. after paying an installment)
  React.useEffect(() => {
    if (initialVoucher) {
      setPrintableVoucher(initialVoucher);
      setActiveSubTab('list');
    }
  }, [initialVoucher, isOpen]);

  // Form State for New Receipt / Payment Voucher
  const [voucherType, setVoucherType] = useState<'قبض' | 'صرف'>(isSalesRole ? 'قبض' : (initialVoucherType || 'قبض'));
  const [voucherDate, setVoucherDate] = useState(() => getTodayIsoDate());
  const [partyName, setPartyName] = useState('');
  const [amount, setAmount] = useState<number>(0);
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>(activeCurrency);
  const [voucherCategory, setVoucherCategory] = useState<string>('مبيعات نظارات');
  const [selectedBranchId, setSelectedBranchId] = useState(
    isCashierRestricted ? effectiveLockedBranchId : (branches[0]?.id || '')
  );
  const activeBankAccounts = useMemo(
    () => bankAccounts.filter((b) => b.active !== false),
    [bankAccounts]
  );

  const [channelType, setChannelType] = useState<'till' | 'bank'>(initialChannelType || 'till');
  const [selectedTillId, setSelectedTillId] = useState(allowedCashTills[0]?.id || cashTills[0]?.id || '');
  const [selectedBankId, setSelectedBankId] = useState(activeBankAccounts[0]?.id || '');
  const [linkedSupplierId, setLinkedSupplierId] = useState('');
  const [linkedStaffId, setLinkedStaffId] = useState('');
  const [postToExpenses, setPostToExpenses] = useState<boolean>(true);
  const [receivedBy, setReceivedBy] = useState(`أمين الصندوق - ${center.shortName || center.name}`);
  const [referenceInv, setReferenceInv] = useState('');
  const [notes, setNotes] = useState('');
  const [showQuickAddExpCat, setShowQuickAddExpCat] = useState(false);
  const [quickAddExpCatDraft, setQuickAddExpCatDraft] = useState('');

  React.useEffect(() => {
    if (!isOpen) return;
    if (isSalesRole) {
      setVoucherType('قبض');
      setVoucherDate(getTodayIsoDate());
      setVoucherCategory('مبيعات نظارات');
      setListTypeFilter('قبض');
      if (isCashierRestricted && effectiveLockedBranchId) {
        setSelectedBranchId(effectiveLockedBranchId);
        const branchTill = resolveBranchCashTill(effectiveLockedBranchId, branches, cashTills);
        if (branchTill) setSelectedTillId(branchTill.id);
      }
    } else if (initialVoucherType) {
      setVoucherType(initialVoucherType);
      setVoucherCategory(initialVoucherType === 'صرف' ? 'إيجارات فرع' : 'مبيعات نظارات');
      if (initialChannelType) setChannelType(initialChannelType);
    }
    setReceivedBy(`أمين الصندوق - ${center.shortName || center.name}`);
  }, [isSalesRole, isCashierRestricted, effectiveLockedBranchId, branches, cashTills, isOpen, initialVoucherType, initialChannelType, center.shortName, center.name]);

  React.useEffect(() => {
    const firstActiveBankId = activeBankAccounts[0]?.id || '';
    if (!activeBankAccounts.some((b) => b.id === selectedBankId) && selectedBankId !== firstActiveBankId) {
      setSelectedBankId(firstActiveBankId);
    }
  }, [activeBankAccounts, selectedBankId]);
  const settingsExpenseCategoryNames = useMemo(() => {
    const coreSet = new Set(CORE_PAYMENT_DISBURSEMENT_ITEMS);
    return expenseCategories.filter((c) => !coreSet.has(c.name));
  }, [expenseCategories]);

  const handleVoucherTypeChange = (nextType: 'قبض' | 'صرف') => {
    setVoucherType(nextType);
    setLinkedSupplierId('');
    setLinkedStaffId('');
    if (nextType === 'صرف') {
      setVoucherCategory('إيجارات فرع');
      setPostToExpenses(true);
    } else {
      setVoucherCategory('مبيعات نظارات');
    }
  };

  const handleCategoryChange = (nextCat: string) => {
    setVoucherCategory(nextCat);
    if (nextCat !== 'قسط للمورد') setLinkedSupplierId('');
    if (nextCat !== 'مسحوبات شخصية') setLinkedStaffId('');
    // By default, auto-post to operational expenses for rent or settings expense categories (not supplier debt installment or personal drawing)
    setPostToExpenses(nextCat !== 'قسط للمورد' && nextCat !== 'مسحوبات شخصية');
  };

  const handleExportVoucherToSheets = async (v: ReceiptVoucher) => {
    try {
      const res = await exportImmediateToGoogleSheets('receipt', v);
      onShowToast(res.message, 'success');
    } catch {
      onShowToast('تم نسخ بيانات السند لترحيلها لجدول جوجل بنجاح', 'info');
    }
  };

  if (!isOpen) return null;

  const currentRate = currencyConfigs.find((c) => c.code === selectedCurrency)?.rateToYER || 1;
  const amountInYER = selectedCurrency === 'YER' ? amount : Math.round(amount * currentRate);

  const handleCreateVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partyName.trim()) {
      onShowToast('يرجى إدخال اسم المستلم منه / الطرف المستفيد', 'error');
      return;
    }
    if (amount <= 0) {
      onShowToast('يرجى تحديد مبلغ صحيح للسند', 'error');
      return;
    }

    const targetBranchId = isCashierRestricted ? effectiveLockedBranchId : selectedBranchId;
    const branch = branches.find((b) => b.id === targetBranchId) || allowedBranches[0] || branches[0];
    const till =
      allowedCashTills.find((t) => t.id === selectedTillId) ||
      resolveBranchCashTill(branch?.id || targetBranchId, branches, cashTills);
    const bank = activeBankAccounts.find((b) => b.id === selectedBankId) || activeBankAccounts[0];
    const destination =
      channelType === 'till'
        ? (till?.name || (branch?.name ? `صندوق ${branch.name}` : 'صندوق الفرع'))
        : (bank ? `${bank.bankName} (${bank.accountNumber})` : 'حساب بنكي');

    const matchedExpCat = expenseCategories.find((c) => c.name === voucherCategory);

    const effectiveType: 'قبض' | 'صرف' = isSalesRole ? 'قبض' : voucherType;
    const effectiveDate = isSalesRole ? getTodayIsoDate() : (voucherDate || getTodayIsoDate());
    const nowIso = new Date().toISOString();

    const newVoucher: ReceiptVoucher = {
      id: `rcv-${Date.now()}`,
      voucherNumber: `${effectiveType === 'قبض' ? 'RCV' : 'PAY'}-2026-${Math.floor(100 + Math.random() * 900)}`,
      date: effectiveDate,
      createdAtIso: nowIso,
      type: effectiveType,
      partyName: partyName.trim(),
      amountYER: amountInYER,
      category: voucherCategory,
      referenceInvoiceId: referenceInv.trim() || undefined,
      branchName: branch ? branch.name : 'المركز الرئيسي - الزبيري',
      channelType,
      channelDestination: destination,
      expenseCategoryId: matchedExpCat?.id,
      linkedSupplierId: effectiveType === 'صرف' && linkedSupplierId ? linkedSupplierId : undefined,
      linkedStaffId: effectiveType === 'صرف' && linkedStaffId ? linkedStaffId : undefined,
      postedToExpenses:
        effectiveType === 'صرف' &&
        voucherCategory !== 'قسط للمورد' &&
        voucherCategory !== 'مسحوبات شخصية' &&
        postToExpenses,
      receivedBy: receivedBy.trim() || 'أمين الصندوق',
      notes: notes.trim()
    };

    onAddReceipt(newVoucher);
    onShowToast(
      `تم إصدار سند ${effectiveType} (${voucherCategory}) رقم ${newVoucher.voucherNumber} بنجاح`,
      'success'
    );
    setPrintableVoucher(newVoucher);

    // Reset Form (keep current sub-tab open until user switches or closes explicitly)
    setPartyName('');
    setAmount(0);
    setReferenceInv('');
    setLinkedSupplierId('');
    setLinkedStaffId('');
    setNotes('');
  };

  const handlePrint = () => {
    window.print();
  };

  const isBankDisbursement = (r: ReceiptVoucher) => {
    if (r.type !== 'صرف') return false;
    if (r.channelType === 'bank') return true;
    const dest = r.channelDestination || '';
    return bankAccounts.some((b) => dest.includes(b.bankName));
  };

  const filteredReceipts = receipts.filter((r) => {
    if (isCashierRestricted && lockedBranchName && r.branchName && r.branchName !== lockedBranchName) {
      return false;
    }
    if (listTypeFilter === 'قبض' && r.type !== 'قبض') return false;
    if (listTypeFilter === 'صرف' && r.type !== 'صرف') return false;
    if (listTypeFilter === 'bank_disbursement' && !isBankDisbursement(r)) return false;

    const q = searchQuery.toLowerCase();
    return (
      r.voucherNumber.toLowerCase().includes(q) ||
      r.partyName.toLowerCase().includes(q) ||
      r.category.toLowerCase().includes(q) ||
      (r.channelDestination && r.channelDestination.toLowerCase().includes(q)) ||
      (r.branchName && r.branchName.toLowerCase().includes(q)) ||
      (r.notes && r.notes.toLowerCase().includes(q))
    );
  });

  const receiptCount = receipts.filter((r) => r.type === 'قبض').length;
  const paymentCount = receipts.filter((r) => r.type === 'صرف').length;
  const bankDisbursementCount = receipts.filter(isBankDisbursement).length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`سندات القبض والصرف المصنفة (${center.shortName || center.name})`}
      subtitle="سندات قبض العملاء وسندات الصرف البنكية والنقدية المربوطة ببنود الإعدادات والموردين"
      icon={<Receipt className="w-4 h-4" />}
      size="xl"
    >
      <div className="space-y-4 text-right" dir="rtl">
        {/* Sub-Tabs with smooth horizontal scrolling */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2 overflow-auto scrollbar-none pb-0.5">
            <button
              type="button"
              onClick={() => setActiveSubTab('create')}
              className={`py-1.5 px-3 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 whitespace-nowrap ${
                activeSubTab === 'create'
                  ? 'bg-sky-600 text-white shadow-md shadow-sky-600/20'
                  : 'bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              + تحرير سند جديد
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('list')}
              className={`py-1.5 px-3 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 whitespace-nowrap ${
                activeSubTab === 'list'
                  ? 'bg-sky-600 text-white shadow-md shadow-sky-600/20'
                  : 'bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              سجل السندات ({receipts.length})
            </button>
          </div>

          {activeSubTab === 'list' && (
            <div className="relative w-full sm:max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث في السندات أو البند أو البنك..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-8 pl-3 py-1.5 text-xs text-white"
              />
            </div>
          )}
        </div>

        {/* 1. Create Voucher Form */}
        {activeSubTab === 'create' && (
          <form onSubmit={handleCreateVoucher} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">نوع السند:</label>
                <select
                  value={isSalesRole ? 'قبض' : voucherType}
                  disabled={isSalesRole}
                  onChange={(e) => {
                    if (isSalesRole) return;
                    handleVoucherTypeChange(e.target.value as 'قبض' | 'صرف');
                  }}
                  className={`w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-bold ${
                    isSalesRole ? 'opacity-80 cursor-not-allowed' : ''
                  }`}
                >
                  <option value="قبض">💵 سند قبض (استلام نقدية/تحويل)</option>
                  {!isSalesRole && <option value="صرف">💸 سند صرف (صرف بنكي / نقدي مصنّف)</option>}
                </select>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">
                  تاريخ السند: {isSalesRole && <span className="text-amber-400">(اليوم فقط 🔒)</span>}
                </label>
                <input
                  type="date"
                  required
                  disabled={isSalesRole}
                  value={isSalesRole ? getTodayIsoDate() : voucherDate}
                  onChange={(e) => setVoucherDate(e.target.value)}
                  className={`w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono focus:border-sky-500 ${
                    isSalesRole ? 'opacity-80 cursor-not-allowed' : ''
                  }`}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-[11px] text-slate-400 font-bold block mb-1">
                  {voucherType === 'قبض' ? 'استلمنا من الأخ / العميل:' : 'صُرف إلى الأخ / الجهة المستفيدة:'}
                </label>
                <input
                  type="text"
                  required
                  value={partyName}
                  onChange={(e) => setPartyName(e.target.value)}
                  placeholder={
                    voucherType === 'صرف'
                      ? 'مثال: مؤجر المقر / شركة عدسات التميز / اسم الشريك'
                      : 'مثال: عبدالرحمن محمد الشامي'
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">المبلغ:</label>
                <NumericInput
                  required
                  min={1}
                  value={amount}
                  onValueChange={setAmount}
                  placeholder="0"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-emerald-400 font-mono font-black text-left"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">العملة:</label>
                <select
                  value={selectedCurrency}
                  onChange={(e) => setSelectedCurrency(e.target.value as CurrencyCode)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-bold"
                >
                  <option value="YER">ريال يمني (ر.ي)</option>
                  <option value="SAR">ريال سعودي (ر.س)</option>
                  <option value="USD">دولار أمريكي ($)</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">
                  الفرع المنفذ: {isCashierRestricted && <span className="text-amber-400">(مقيد بالفرع 🔒)</span>}
                </label>
                <select
                  value={selectedBranchId}
                  disabled={isCashierRestricted}
                  onChange={(e) => setSelectedBranchId(e.target.value)}
                  className={`w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-bold ${
                    isCashierRestricted ? 'opacity-80 cursor-not-allowed border-amber-500/40' : ''
                  }`}
                >
                  {allowedBranches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {selectedCurrency !== 'YER' && (
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-center justify-between">
                <span>المعادل بالريال اليمني بسعر الصرف ({currentRate}):</span>
                <span className="font-mono font-bold">{amountInYER.toLocaleString()} ر.ي</span>
              </div>
            )}

            {/* Channel & Classification Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">
                  {voucherType === 'قبض' ? 'البيان / التصنيف:' : 'تصنيف وبند الصرف:'}
                </label>
                {voucherType === 'قبض' ? (
                  <select
                    value={voucherCategory}
                    onChange={(e) => setVoucherCategory(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-bold"
                  >
                    <option value="مبيعات نظارات">مبيعات نظارات طبية وشمسية</option>
                    <option value="مبيعات سماعات">مبيعات سماعات وبرمجة رقمية</option>
                    <option value="فحص كمبيوتري">فحص نظر كمبيوتري / تخطيط سمع</option>
                    <option value="صيانة وقطع غيار">صيانة وورشة</option>
                  </select>
                ) : (
                  <>
                    <select
                      value={showQuickAddExpCat ? '__ADD_NEW_EXP_CAT__' : voucherCategory}
                      onChange={(e) => {
                        if (e.target.value === '__ADD_NEW_EXP_CAT__') {
                          setShowQuickAddExpCat(true);
                          setQuickAddExpCatDraft('');
                        } else {
                          setShowQuickAddExpCat(false);
                          handleCategoryChange(e.target.value);
                        }
                      }}
                      className="w-full bg-slate-950 border border-rose-500/40 rounded-xl p-2.5 text-xs text-white font-bold focus:border-rose-400"
                    >
                      <optgroup label="🏦 تصنيفات الصرف الأساسية">
                        <option value="إيجارات فرع">🏢 إيجارات فرع</option>
                        <option value="قسط للمورد">🚚 قسط للمورد</option>
                        <option value="مسحوبات شخصية">👤 مسحوبات شخصية</option>
                        <option value="رواتب ومستحقات الكادر">💵 رواتب ومستحقات الكادر</option>
                        <option value="صيانة وقطع غيار الورشة">🔧 صيانة وقطع غيار الورشة</option>
                      </optgroup>
                      {settingsExpenseCategoryNames.length > 0 && (
                        <optgroup label="⚙️ بنود المصروفات المحددة من الإعدادات">
                          {settingsExpenseCategoryNames.map((cat) => (
                            <option key={cat.id} value={cat.name}>
                              📋 {cat.name}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      <option value="__ADD_NEW_EXP_CAT__">➕ إضافة بند صرف / مصروف جديد...</option>
                    </select>
                    {showQuickAddExpCat && (
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <input
                          type="text"
                          value={quickAddExpCatDraft}
                          onChange={(e) => setQuickAddExpCatDraft(e.target.value)}
                          placeholder="اسم البند الجديد..."
                          className="flex-1 bg-slate-950 border border-rose-500/60 rounded-xl px-2.5 py-1.5 text-white text-[11px]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const clean = quickAddExpCatDraft.trim();
                            if (!clean) return;
                            onAddExpenseCategory?.({
                              id: `exp-cat-${Date.now()}`,
                              name: clean,
                              description: 'بند صرف مضاف ومعمّم على جميع الفروع'
                            });
                            handleCategoryChange(clean);
                            setShowQuickAddExpCat(false);
                            setQuickAddExpCatDraft('');
                            onShowToast(`تمت إضافة بند "${clean}" وتعميمه ✅`, 'success');
                          }}
                          className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-bold text-[11px] cursor-pointer shrink-0"
                        >
                          ✓ إضافة
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">
                  {voucherType === 'قبض' ? 'جهة الإيداع:' : 'جهة الخصم والصرف:'}
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setChannelType('till')}
                    className={`flex-1 py-2 px-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      channelType === 'till'
                        ? 'bg-sky-600/20 border-sky-500 text-sky-400'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    💰 صندوق كاش
                  </button>
                  <button
                    type="button"
                    onClick={() => setChannelType('bank')}
                    className={`flex-1 py-2 px-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      channelType === 'bank'
                        ? 'bg-purple-600/20 border-purple-500 text-purple-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    🏦 مصرف / بنك
                  </button>
                </div>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">
                  {channelType === 'till' ? 'الصندوق المحدد:' : 'الحساب المصرفي / البنك:'}
                  {channelType === 'till' && isCashierRestricted && (
                    <span className="text-amber-400 mr-1">(صندوق الفرع تلقائياً 🔒)</span>
                  )}
                </label>
                {channelType === 'till' ? (
                  <select
                    value={selectedTillId}
                    disabled={isCashierRestricted}
                    onChange={(e) => setSelectedTillId(e.target.value)}
                    className={`w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-bold ${
                      isCashierRestricted ? 'opacity-85 cursor-not-allowed border-amber-500/40' : ''
                    }`}
                  >
                    {allowedCashTills.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={selectedBankId}
                    onChange={(e) => setSelectedBankId(e.target.value)}
                    className="w-full bg-slate-950 border border-purple-500/40 rounded-xl p-2.5 text-xs text-white font-bold"
                  >
                    {activeBankAccounts.length === 0 ? (
                      <option value="">لا توجد حسابات مصرفية مفعّلة حالياً</option>
                    ) : (
                      activeBankAccounts.map((b) => {
                        const splitCount = b.currencyBalances
                          ? Object.values(b.currencyBalances).filter((v) => (v || 0) > 0).length
                          : 0;
                        const cTag =
                          splitCount > 1
                            ? '💱 متعدد العملات'
                            : b.currency === 'SAR'
                            ? '🇸🇦 ر.س'
                            : b.currency === 'USD'
                            ? '🇺🇸 $'
                            : '🇾🇪 ر.ي';
                        return (
                          <option key={b.id} value={b.id}>
                            {isSalesRole ? b.bankName : `${b.bankName} (${cTag})`}
                          </option>
                        );
                      })
                    )}
                  </select>
                )}
              </div>
            </div>

            {/* Structured Bank/Cash Payment Voucher Classification Panel */}
            {voucherType === 'صرف' && (
              <div className="p-3 rounded-2xl bg-purple-950/20 border border-purple-500/30 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-purple-200 flex items-center gap-1.5">
                    <span>{channelType === 'bank' ? '🏦' : '💸'}</span>
                    <span>
                      {channelType === 'bank'
                        ? 'سند صرف بنكي مصنّف — مربوط ببنود الإعدادات والموردين'
                        : 'سند صرف نقدي مصنّف'}
                    </span>
                  </div>
                  {onNavigateToSettings && (
                    <button
                      type="button"
                      onClick={onNavigateToSettings}
                      className="text-[11px] px-2.5 py-1 rounded-xl bg-slate-900 hover:bg-slate-800 text-sky-300 border border-sky-500/30 font-bold cursor-pointer"
                    >
                      ⚙️ إضافة/تعديل بنود الصرف من الإعدادات
                    </button>
                  )}
                </div>

                {/* Quick Link to Supplier when "قسط للمورد" is chosen */}
                {voucherCategory === 'قسط للمورد' && suppliers.length > 0 && (
                  <div className="space-y-1">
                    <label className="text-[11px] text-amber-300 font-bold block">
                      🚚 ربط السداد بمورد معتمد (يُخصم من مديونية المورد آلياً):
                    </label>
                    <select
                      value={linkedSupplierId}
                      onChange={(e) => {
                        const supId = e.target.value;
                        setLinkedSupplierId(supId);
                        const sup = suppliers.find((s) => s.id === supId);
                        if (sup) {
                          setPartyName(`${sup.name} (${sup.company})`);
                          if (!notes.trim()) {
                            setNotes(`سداد قسط للمورد ${sup.name} - ${sup.company}`);
                          }
                        }
                      }}
                      className="w-full bg-slate-950 border border-amber-500/30 rounded-xl p-2 text-xs text-white font-bold"
                    >
                      <option value="">-- اختر المورد المستفيد (اختياري) --</option>
                      {suppliers.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Quick Link to Staff/Partner when "مسحوبات شخصية" is chosen */}
                {voucherCategory === 'مسحوبات شخصية' && staff.length > 0 && (
                  <div className="space-y-1">
                    <label className="text-[11px] text-sky-300 font-bold block">
                      👤 اختيار الشريك أو الموظف (اختياري):
                    </label>
                    <select
                      value={linkedStaffId}
                      onChange={(e) => {
                        const stId = e.target.value;
                        setLinkedStaffId(stId);
                        const st = staff.find((m) => m.id === stId);
                        if (st) {
                          setPartyName(st.name);
                          if (!notes.trim()) {
                            setNotes(`مسحوبات شخصية - ${st.name}`);
                          }
                        }
                      }}
                      className="w-full bg-slate-950 border border-sky-500/30 rounded-xl p-2 text-xs text-white font-bold"
                    >
                      <option value="">-- اختر من الكادر أو اكتب الاسم يدوياً بالأعلى --</option>
                      {staff.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Auto-post to Operational Expenses for Rent / Settings Categories */}
                {voucherCategory !== 'قسط للمورد' && voucherCategory !== 'مسحوبات شخصية' && (
                  <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer select-none pt-1">
                    <input
                      type="checkbox"
                      checked={postToExpenses}
                      onChange={(e) => setPostToExpenses(e.target.checked)}
                      className="rounded border-slate-700 bg-slate-950 text-sky-500"
                    />
                    <span>
                      📋 ترحيل نسخة تلقائياً إلى سجل المصروفات التشغيلية تحت بند ({voucherCategory})
                    </span>
                  </label>
                )}
              </div>
            )}

            {/* Smart Invoice Linkage Picker for Receipts */}
            {voucherType === 'قبض' && openInvoices.length > 0 && (
              <div className="p-2.5 rounded-xl bg-sky-950/40 border border-sky-500/30 space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-sky-300 flex items-center gap-1">
                    <span>⚡</span>
                    <span>ربط مالي مباشر بفاتورة غير مسددة بالكامل:</span>
                  </span>
                  <span className="text-[10px] text-sky-400">تعبئة وخصم آلي</span>
                </div>
                <select
                  onChange={(e) => {
                    const invId = e.target.value;
                    const selected = openInvoices.find((i) => i.id === invId || i.invoiceNumber === invId);
                    if (selected) {
                      setReferenceInv(selected.invoiceNumber);
                      setPartyName(selected.customerName);
                      setAmount(selected.remainingYER);
                      setVoucherCategory(selected.isAudiologyOrder ? 'مبيعات سماعات' : 'مبيعات نظارات');
                      setNotes(`سداد دفعة عن الفاتورة الأصلية (${selected.invoiceNumber})`);
                      onShowToast(`تم ربط بيانات الفاتورة ${selected.invoiceNumber} للعميل ${selected.customerName}`, 'info');
                    }
                  }}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-xs text-white cursor-pointer font-bold"
                  defaultValue=""
                >
                  <option value="" disabled>
                    -- اختر فاتورة العميل لإسقاط المبلغ المحصل وتحديث الحسابات آلياً --
                  </option>
                  {openInvoices.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.invoiceNumber}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-emerald-400 font-medium">
                  ✓ سيتم إسقاط المبلغ المحصل من الفاتورة وتحديث رصيد الصندوق أو البنك آلياً بدون أي تضارب.
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">
                  {voucherType === 'قبض' ? 'رقم الفاتورة الأصلية المرجعية:' : 'مرجع الفاتورة / العقد (اختياري):'}
                </label>
                <input
                  type="text"
                  value={referenceInv}
                  onChange={(e) => setReferenceInv(e.target.value)}
                  placeholder={voucherType === 'قبض' ? 'مثال: INV-2026-881' : 'مثال: رقم عقد الإيجار أو فاتورة التوريد'}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">
                  {voucherType === 'قبض' ? 'المستلم / أمين الصندوق:' : 'المُصرِّف / المحاسب المعتمد:'}
                </label>
                <input
                  type="text"
                  value={receivedBy}
                  onChange={(e) => setReceivedBy(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-bold"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] text-slate-400 font-bold block mb-1">ملاحظات وتفاصيل إضافية:</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  voucherType === 'صرف'
                    ? 'تفاصيل الحوالة البنكية أو سند الصرف...'
                    : 'دفعة أولى لحساب نظارة / سند قبض نقدي مباشر'
                }
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className={`py-2 px-6 rounded-xl text-white font-bold text-xs shadow-md cursor-pointer ${
                  voucherType === 'صرف'
                    ? 'bg-gradient-to-r from-rose-600 to-purple-600 hover:from-rose-500 hover:to-purple-500 shadow-rose-600/20'
                    : 'bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 shadow-emerald-600/20'
                }`}
              >
                حفظ وإصدار سند {voucherType} فوراً
              </button>
            </div>
          </form>
        )}

        {/* 2. List of Receipt & Payment Vouchers */}
        {activeSubTab === 'list' && (
          <div className="space-y-3">
            {/* Horizontal-Scrollable Filter Chips */}
            <div className="flex items-center gap-1.5 overflow-auto scrollbar-none pb-1">
              {(isSalesRole
                ? [{ id: 'قبض', label: `💵 سندات القبض (${receiptCount})` }]
                : [
                    { id: 'all', label: `🌐 الكل (${receipts.length})` },
                    { id: 'قبض', label: `💵 سندات القبض (${receiptCount})` },
                    { id: 'صرف', label: `💸 سندات الصرف (${paymentCount})` },
                    { id: 'bank_disbursement', label: `🏦 الصرف البنكي المصنّف (${bankDisbursementCount})` }
                  ]
              ).map((flt) => (
                <button
                  key={flt.id}
                  type="button"
                  onClick={() => setListTypeFilter(flt.id as typeof listTypeFilter)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${
                    listTypeFilter === flt.id
                      ? 'bg-sky-600 text-white shadow'
                      : 'bg-slate-950 border border-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  {flt.label}
                </button>
              ))}
            </div>

            {filteredReceipts.length === 0 ? (
              <div className="py-12 text-center text-slate-500 space-y-2">
                <Receipt className="w-10 h-10 text-slate-600 mx-auto" />
                <p className="text-xs font-bold text-white">لا توجد سندات مطابقة للفلتر الحالي</p>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('create')}
                  className="py-1.5 px-3 rounded-xl bg-sky-600 text-white text-xs font-bold cursor-pointer"
                >
                  إصدار سند جديد
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto max-h-[360px] scrollbar-thin">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-950/80 text-sky-400 border-b border-slate-800 font-bold sticky top-0">
                    <tr>
                      <th className="p-2.5 whitespace-nowrap">رقم السند</th>
                      <th className="p-2.5 whitespace-nowrap">التاريخ</th>
                      <th className="p-2.5 whitespace-nowrap">النوع</th>
                      <th className="p-2.5 whitespace-nowrap">الطرف المستفيد / العميل</th>
                      <th className="p-2.5 whitespace-nowrap">المبلغ</th>
                      <th className="p-2.5 whitespace-nowrap">التصنيف / البند</th>
                      <th className="p-2.5 whitespace-nowrap">الحساب / الصندوق</th>
                      <th className="p-2.5 text-center whitespace-nowrap">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredReceipts.map((rcv) => (
                      <tr key={rcv.id} className="hover:bg-slate-800/40 transition">
                        <td className="p-2.5 font-mono font-bold text-sky-400 whitespace-nowrap">{rcv.voucherNumber}</td>
                        <td className="p-2.5 font-mono text-slate-400 whitespace-nowrap">{rcv.date}</td>
                        <td className="p-2.5 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                              rcv.type === 'قبض'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : isBankDisbursement(rcv)
                                ? 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                                : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            }`}
                          >
                            {isBankDisbursement(rcv) ? '🏦 صرف بنكي' : `سند ${rcv.type}`}
                          </span>
                        </td>
                        <td className="p-2.5 font-bold text-white">{rcv.partyName}</td>
                        <td
                          className={`p-2.5 font-mono font-bold whitespace-nowrap ${
                            rcv.type === 'قبض' ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {rcv.amountYER.toLocaleString()} ر.ي
                        </td>
                        <td className="p-2.5">
                          <span className="px-2 py-0.5 rounded-lg bg-slate-800 text-amber-300 border border-slate-700 font-bold text-[10px] whitespace-nowrap">
                            {rcv.category}
                          </span>
                        </td>
                        <td className="p-2.5 text-slate-300 text-[11px]">
                          {rcv.channelDestination || rcv.branchName || 'صندوق الفرع'}
                        </td>
                        <td className="p-2.5 text-center">
                          <div className="flex items-center justify-center gap-1">
                            {!isSalesRole && (
                              <button
                                type="button"
                                onClick={() => {
                                  const msg = whatsappTemplates.voucherShare({
                                    voucherNumber: rcv.voucherNumber,
                                    date: rcv.date,
                                    type: rcv.type,
                                    partyName: rcv.partyName,
                                    amountYER: rcv.amountYER,
                                    category: rcv.category,
                                    channelDestination: rcv.channelDestination,
                                    branchName: rcv.branchName,
                                    notes: rcv.notes,
                                    center
                                  });
                                  openWhatsAppSafe(center.whatsapp || center.phone, msg);
                                  onShowToast('تم فتح واتساب لمشاركة السند بنجاح', 'success');
                                }}
                                className="p-1.5 rounded-lg bg-emerald-600/15 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/25 transition cursor-pointer text-xs"
                                title="📲 مشاركة السند عبر واتساب"
                              >
                                📲
                              </button>
                            )}
                            {!isSalesRole && (
                              <button
                                type="button"
                                onClick={() => handleExportVoucherToSheets(rcv)}
                                className="p-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 transition cursor-pointer text-xs"
                                title="📊 تصدير فوري إلى Google Sheets"
                              >
                                📊
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setPrintableVoucher(rcv)}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 transition cursor-pointer"
                              title="معاينة وطباعة السند"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* 3. Printable Voucher Overlay if selected */}
        {printableVoucher && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/90 backdrop-blur-sm"
            style={{ touchAction: 'auto' }}
          >
            <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-md w-full flex flex-col max-h-[92vh] overflow-hidden shadow-2xl">
              <div className="shrink-0 sticky top-0 z-30 bg-slate-900/98 backdrop-blur-md px-4 sm:px-5 py-3.5 flex items-center justify-between border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPrintableVoucher(null)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition cursor-pointer active:scale-95 shadow-sm"
                  >
                    ← رجوع
                  </button>
                  <span className="font-bold text-white text-sm">معاينة سند رسمي للطباعة</span>
                </div>
                <button
                  type="button"
                  onClick={() => setPrintableVoucher(null)}
                  className="w-8 h-8 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 flex items-center justify-center transition cursor-pointer active:scale-95"
                  title="إغلاق"
                >
                  <X className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
              <div
                className="flex-1 overflow-auto p-4 sm:p-5 space-y-4"
                style={{ touchAction: 'auto', WebkitOverflowScrolling: 'touch' }}
              >
                {/* Printable Paper Box */}
                <div
                  id="thermal-receipt-printable"
                  className="bg-white text-slate-900 p-4 rounded-xl border border-slate-300 font-mono text-xs space-y-2"
                >
                  <div className="text-center pb-2 border-b-2 border-dashed border-slate-400 space-y-0.5">
                    <h3 className="font-black text-sm text-slate-900">{center.name}</h3>
                    <p className="text-[10px] text-sky-800 font-bold">النظام المؤسسي VIP - النظام المحاسبي المركزي</p>
                    <p className="text-[10px] text-slate-600">
                      هاتف: {center.phone}
                      {center.whatsapp && center.whatsapp !== center.phone ? ` / ${center.whatsapp}` : ''}
                    </p>
                    <h4 className="font-black text-xs pt-1 text-slate-900">
                      [ {isBankDisbursement(printableVoucher) ? 'سند صرف بنكي مصنّف' : `سند ${printableVoucher.type} نقدية`} ]
                    </h4>
                  </div>

                  <div className="space-y-1 text-[11px] pt-1">
                    <div className="flex justify-between">
                      <span className="text-slate-600">رقم السند:</span>
                      <span className="font-bold text-slate-900">{printableVoucher.voucherNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">التاريخ:</span>
                      <span>{printableVoucher.date}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">الفرع:</span>
                      <span>{printableVoucher.branchName}</span>
                    </div>
                    {printableVoucher.channelDestination && (
                      <div className="flex justify-between">
                        <span className="text-slate-600">الصندوق / المصرف:</span>
                        <span className="font-bold text-slate-900">{printableVoucher.channelDestination}</span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-slate-200 pt-1">
                      <span className="text-slate-600">
                        {printableVoucher.type === 'قبض' ? 'استلمنا من:' : 'صُرف إلى:'}
                      </span>
                      <span className="font-bold text-slate-900">{printableVoucher.partyName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">المبلغ:</span>
                      <span className="font-bold text-emerald-700">
                        {printableVoucher.amountYER.toLocaleString()} ر.ي
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">التصنيف / البند:</span>
                      <span className="font-bold text-slate-900">{printableVoucher.category}</span>
                    </div>

                    {printableVoucher.referenceInvoiceId && (
                      <div className="flex justify-between items-center bg-sky-50 border-2 border-sky-400 p-2 rounded-lg text-slate-900 my-1 shadow-sm">
                        <span className="font-black text-sky-950 font-sans">المرجع / رقم الفاتورة:</span>
                        <span className="font-mono text-sm font-black text-sky-950 dir-ltr">
                          {printableVoucher.referenceInvoiceId}
                        </span>
                      </div>
                    )}

                    {printableVoucher.notes && (
                      <div className="text-[11px] text-slate-800 bg-amber-50/70 p-1.5 rounded border border-amber-200/70 pt-1">
                        <span className="font-bold">البيان والتفاصيل: </span>
                        <span>{printableVoucher.notes}</span>
                      </div>
                    )}
                    <div className="border-t border-dashed border-slate-300 pt-3 flex justify-between text-[10px] text-slate-600">
                      <span>توقيع المستلم: ____________</span>
                      <span>الختم الرسمي</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-800">
                  {!isSalesRole && (
                    <button
                      type="button"
                      onClick={() => {
                        const msg = whatsappTemplates.voucherShare({
                          voucherNumber: printableVoucher.voucherNumber,
                          date: printableVoucher.date,
                          type: printableVoucher.type,
                          partyName: printableVoucher.partyName,
                          amountYER: printableVoucher.amountYER,
                          category: printableVoucher.category,
                          channelDestination: printableVoucher.channelDestination,
                          branchName: printableVoucher.branchName,
                          notes: printableVoucher.notes,
                          center
                        });
                        openWhatsAppSafe(center.whatsapp || center.phone, msg);
                        onShowToast('تم فتح واتساب لمشاركة السند', 'success');
                      }}
                      className="py-1.5 px-3 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-200 border border-emerald-500/35 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>📲</span>
                      <span>واتساب</span>
                    </button>
                  )}
                  {!isSalesRole && (
                    <button
                      type="button"
                      onClick={() => handleExportVoucherToSheets(printableVoucher)}
                      className="py-1.5 px-3 rounded-xl bg-emerald-700/30 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      title="تصدير فوري إلى Google Sheets"
                    >
                      <span>📊</span>
                      <span>Google Sheets</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPrintableVoucher(null)}
                    className="py-1.5 px-4 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
                  >
                    إغلاق
                  </button>
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="py-1.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>طباعة السند</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
