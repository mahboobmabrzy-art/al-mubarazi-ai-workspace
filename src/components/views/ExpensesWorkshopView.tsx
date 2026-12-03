import React, { useState, useEffect, useMemo } from 'react';
import {
  Wrench,
  DollarSign,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  Printer,
  Trash2,
  Calendar,
  Wallet,
  Landmark,
  FileText,
  AlertCircle,
  Tag,
  Building2,
  Layers,
  Sparkles
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { NumericInput } from '../ui/NumericInput';
import { PhoneContactInput } from '../ui/PhoneContactInput';
import { ConfirmDeleteModal } from '../ConfirmDeleteModal';
import { ExportAccountingDataModal } from '../modals/ExportAccountingDataModal';
import { DocumentCaptureField } from '../ui/DocumentCaptureField';
import { exportImmediateToGoogleSheets } from '../../services/googleSheetsService';
import {
  resolveEffectiveBranchId,
  resolveBranchCashTill,
  resolveBranchTills
} from '../../utils/branchIsolation';
import {
  MaintenanceTicket,
  ExpenseItem,
  BranchItem,
  CashTillItem,
  BankAccountItem,
  ExpenseCategoryItem,
  CenterInfo,
  UserRole,
  InvoiceRecord,
  DocumentArchiveRecord
} from '../../types';

interface ExpensesWorkshopViewProps {
  tickets: MaintenanceTicket[];
  expenses: ExpenseItem[];
  invoices?: InvoiceRecord[];
  branches: BranchItem[];
  cashTills: CashTillItem[];
  bankAccounts: BankAccountItem[];
  expenseCategories?: ExpenseCategoryItem[];
  selectedBranchId: string;
  center: CenterInfo;
  currentUserRole: UserRole;
  onAddTicket: (ticket: MaintenanceTicket) => void;
  onDeleteTicket: (id: string) => void;
  onUpdateTicketStatus: (id: string, status: MaintenanceTicket['status']) => void;
  onAddExpense: (exp: ExpenseItem) => void;
  onDeleteExpense: (id: string) => void;
  onAddExpenseCategory?: (cat: ExpenseCategoryItem) => void;
  onArchiveDocument?: (doc: Omit<DocumentArchiveRecord, 'id' | 'createdAtIso'>) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onNavigateToSettings?: () => void;
  onDirtyChange?: (isDirty: boolean) => void;
}

export const ExpensesWorkshopView: React.FC<ExpensesWorkshopViewProps> = ({
  tickets,
  expenses,
  invoices = [],
  branches,
  cashTills,
  bankAccounts,
  expenseCategories = [],
  selectedBranchId,
  center,
  currentUserRole,
  onAddTicket,
  onDeleteTicket,
  onUpdateTicketStatus,
  onAddExpense,
  onDeleteExpense,
  onAddExpenseCategory,
  onArchiveDocument,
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
    undefined,
    currentUserRole
  );
  const allowedBranches = isBranchRestricted
    ? branches.filter((b) => b.id === effectiveBranchId)
    : branches;
  const [activeSubTab, setActiveSubTab] = useState<'expenses' | 'workshop'>('expenses');
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  useEffect(() => {
    if (!isAdmin && activeSubTab !== 'expenses') {
      setActiveSubTab('expenses');
    }
  }, [isAdmin, activeSubTab]);

  // Quick Expense Form State (قسم المصروفات التشغيلية الصافي)
  const [quickExpTitle, setQuickExpTitle] = useState('');
  const [quickExpAmount, setQuickExpAmount] = useState('');
  const [quickExpCategory, setQuickExpCategory] = useState(() => expenseCategories[0]?.name || 'الكهرباء');
  const [showQuickAddExpCatInline, setShowQuickAddExpCatInline] = useState(false);
  const [quickAddExpCatDraft, setQuickAddExpCatDraft] = useState('');
  const [showModalAddExpCatInline, setShowModalAddExpCatInline] = useState(false);
  const [modalAddExpCatDraft, setModalAddExpCatDraft] = useState('');
  const [quickExpAttachment, setQuickExpAttachment] = useState<string | null>(null);

  const isQuickExpenseDirty = Boolean(
    quickExpTitle.trim() || quickExpAmount.trim() || quickExpAttachment
  );

  useEffect(() => {
    onDirtyChange?.(isQuickExpenseDirty);
  }, [isQuickExpenseDirty, onDirtyChange]);

  useEffect(() => {
    return () => {
      onDirtyChange?.(false);
    };
  }, [onDirtyChange]);

  // Modals
  const [showAddTicketModal, setShowAddTicketModal] = useState(false);
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [ticketToDelete, setTicketToDelete] = useState<MaintenanceTicket | null>(null);
  const [expenseToDelete, setExpenseToDelete] = useState<ExpenseItem | null>(null);

  // New Ticket Form State with direct manual entry support
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [itemType, setItemType] = useState<string>('نظارة طبية');
  const [isCustomItemType, setIsCustomItemType] = useState(false);
  const [customItemType, setCustomItemType] = useState('');
  const [issueDesc, setIssueDesc] = useState('');
  const [techNotes, setTechNotes] = useState('');
  const [costEstimate, setCostEstimate] = useState<number>(3000);
  const [advancePaid, setAdvancePaid] = useState<number>(0);
  const [urgency, setUrgency] = useState<'عادي' | 'عاجل ومستعجل'>('عادي');
  const [warrantyStatus, setWarrantyStatus] = useState<'تحت الضمان المجاني' | 'خارج الضمان (مدفوع)'>('خارج الضمان (مدفوع)');

  // Expense categories strictly governed by Settings
  const mergedExpenseCategories = Array.from(
    new Set(expenseCategories.map((c) => c.name).filter(Boolean))
  );

  // New Expense Form State with editable date and centralized category binding
  const [expDate, setExpDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [quickExpDate, setQuickExpDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState<string>(mergedExpenseCategories[0] || 'إيجار ومرافق المقر');
  const [expAmount, setExpAmount] = useState<number>(5000);
  const [expBranchId, setExpBranchId] = useState(effectiveBranchId || branches[0]?.id || '');
  const initialExpTill = resolveBranchCashTill(effectiveBranchId || branches[0]?.id || '', branches, cashTills);
  const [expChannel, setExpChannel] = useState(
    initialExpTill?.name || cashTills[0]?.name || 'صندوق كاشير المبيعات الرئيسي'
  );
  const [expNotes, setExpNotes] = useState('');
  const [expAttachment, setExpAttachment] = useState<string | null>(null);

  const activeExpBranchId = isBranchRestricted ? effectiveBranchId : (expBranchId || effectiveBranchId);
  const allowedExpTills = resolveBranchTills(activeExpBranchId, branches, cashTills, isBranchRestricted);
  const activeBankAccounts = useMemo(
    () => bankAccounts.filter((b) => b.active !== false),
    [bankAccounts]
  );

  useEffect(() => {
    if (isBranchRestricted && effectiveBranchId) {
      setExpBranchId(effectiveBranchId);
      const branchTill = resolveBranchCashTill(effectiveBranchId, branches, cashTills);
      if (branchTill) {
        setExpChannel(branchTill.name);
      }
      return;
    }
    const validChannels = new Set([
      ...allowedExpTills.map((t) => t.name),
      ...activeBankAccounts.map((b) => b.bankName)
    ]);
    if (validChannels.size > 0 && !validChannels.has(expChannel)) {
      const fallback = allowedExpTills[0]?.name || activeBankAccounts[0]?.bankName || '';
      if (fallback) setExpChannel(fallback);
    }
  }, [isBranchRestricted, effectiveBranchId, branches, cashTills, allowedExpTills, activeBankAccounts, expChannel]);

  // Quick Expense Submit
  const handleQuickExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickExpTitle.trim()) {
      onShowToast('يرجى كتابة بيان المصروف (مثال: إيجار، أدوات نظافة)', 'error');
      return;
    }
    const parsedAmount = Number(quickExpAmount) > 0 ? Number(quickExpAmount) : 5000;
    const b = branches.find((item) => item.id === activeExpBranchId) || branches[0];
    const branchTill = resolveBranchCashTill(b?.id || activeExpBranchId, branches, cashTills);

    const newExpDate = isAdmin ? (quickExpDate || new Date().toISOString().slice(0, 10)) : new Date().toISOString().slice(0, 10);
    const newExp: ExpenseItem = {
      id: `exp-${Date.now()}`,
      date: newExpDate,
      createdAtIso: new Date().toISOString(),
      title: quickExpTitle.trim(),
      category: quickExpCategory,
      amountYER: parsedAmount,
      branchId: b?.id || 'br-mabarzi-main',
      branchName: b?.name || 'المركز الرئيسي - شارع الزبيري',
      paidFromChannel: branchTill?.name || (b?.name ? `صندوق ${b.name}` : 'صندوق الفرع'),
      recordedBy: isAdmin ? 'المدير / المحاسب' : 'موظف المبيعات',
      notes: 'قيد سريع من قسم المصروفات التشغيلية الصافية',
      attachmentImageUrl: quickExpAttachment || undefined
    };

    onAddExpense(newExp);
    if (quickExpAttachment && onArchiveDocument) {
      onArchiveDocument({
        docType: 'مصروف تشغيلي',
        title: `${newExp.title} (${newExp.category})`,
        referenceNumber: newExp.id,
        branchId: newExp.branchId,
        branchName: newExp.branchName,
        amountYER: newExp.amountYER,
        date: newExpDate,
        imageDataUrl: quickExpAttachment,
        notes: newExp.paidFromChannel,
        recordedBy: newExp.recordedBy
      });
    }
    onShowToast(`تم تسجيل المصروف: ${newExp.title} بمبلغ ${newExp.amountYER.toLocaleString()} ر.ي بنجاح`, 'success');
    setQuickExpTitle('');
    setQuickExpAmount('');
    setQuickExpAttachment(null);
  };

  const handleExportExpenseToSheets = async (exp: ExpenseItem) => {
    try {
      const res = await exportImmediateToGoogleSheets('expense', exp);
      onShowToast(res.message, 'success');
    } catch {
      onShowToast('تم نسخ بيانات المصروف إلى الحافظة لترحيلها لجدول جوجل', 'info');
    }
  };

  // Financial totals (branch-scoped when restricted or filtered)
  const branchScopedExpenses = expenses.filter((e) => {
    if (isBranchRestricted && effectiveBranchId) {
      return e.branchId === effectiveBranchId;
    }
    return selectedBranchId === 'all' || e.branchId === selectedBranchId;
  });
  const totalExpensesYER = branchScopedExpenses.reduce((acc, e) => acc + e.amountYER, 0);
  const activeJobsCount = tickets.filter(
    (t) => t.status === 'قيد الفحص بالورشة' || t.status === 'بانتظار قطع الغيار'
  ).length;

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!custName.trim() || !issueDesc.trim()) return;

    const finalItemType = (isCustomItemType && customItemType.trim() ? customItemType.trim() : itemType) as any;

    const newTicket: MaintenanceTicket = {
      id: `maint-${Date.now()}`,
      ticketNumber: `MNT-2026-${Math.floor(100 + Math.random() * 900)}`,
      customerName: custName.trim(),
      customerPhone: custPhone.trim() || center.phone,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      itemType: finalItemType,
      issueDescription: issueDesc.trim(),
      technicianNotes: techNotes.trim() || undefined,
      costEstimateYER: costEstimate,
      paidYER: advancePaid,
      status: 'قيد الفحص بالورشة',
      urgency,
      warrantyStatus
    };

    onAddTicket(newTicket);
    onShowToast(`تم تسجيل أمر الصيانة رقم ${newTicket.ticketNumber} بنجاح`, 'success');

    setCustName('');
    setCustPhone('');
    setIssueDesc('');
    setTechNotes('');
    setCostEstimate(3000);
    setAdvancePaid(0);
    setIsCustomItemType(false);
    setCustomItemType('');
    setShowAddTicketModal(false);
  };

  const handleCreateExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expTitle.trim() || expAmount <= 0) return;

    const b = branches.find((item) => item.id === activeExpBranchId) || branches[0];
    const finalBranchName = b?.name || 'المركز الرئيسي - شارع الزبيري';
    const finalBranchId = b?.id || 'br-mabarzi-main';
    const finalCategory = expCategory;
    const lockedTill = allowedExpTills[0] || resolveBranchCashTill(finalBranchId, branches, cashTills);
    const finalChannel = isBranchRestricted
      ? (lockedTill?.name || expChannel)
      : expChannel;

    const finalExpDate = isAdmin ? (expDate || new Date().toISOString().slice(0, 10)) : new Date().toISOString().slice(0, 10);
    const newExp: ExpenseItem = {
      id: `exp-${Date.now()}`,
      date: finalExpDate,
      createdAtIso: new Date().toISOString(),
      title: expTitle.trim(),
      category: finalCategory,
      amountYER: expAmount,
      branchId: finalBranchId,
      branchName: finalBranchName,
      paidFromChannel: finalChannel,
      recordedBy: isAdmin ? 'المدير / المحاسب' : 'موظف المبيعات',
      notes: expNotes.trim() || undefined,
      attachmentImageUrl: expAttachment || undefined
    };

    onAddExpense(newExp);
    if (expAttachment && onArchiveDocument) {
      onArchiveDocument({
        docType: 'مصروف تشغيلي',
        title: `${newExp.title} (${newExp.category})`,
        referenceNumber: newExp.id,
        branchId: newExp.branchId,
        branchName: newExp.branchName,
        amountYER: newExp.amountYER,
        date: finalExpDate,
        imageDataUrl: expAttachment,
        notes: newExp.paidFromChannel,
        recordedBy: newExp.recordedBy
      });
    }
    onShowToast(`تم قيد المصروف: ${newExp.title} بمبلغ ${newExp.amountYER.toLocaleString()} ر.ي بنجاح`, 'success');

    setExpTitle('');
    setExpAmount(5000);
    setExpNotes('');
    setExpAttachment(null);
    setShowAddExpenseModal(false);
  };

  return (
    <div className="space-y-4 pb-32 sm:pb-14 overflow-visible" style={{ touchAction: 'auto' }}>
      {/* Dual Tab Switcher & Quick Counters (Sales restricted strictly to Daily Operational Expenses) */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900/95 to-slate-950 border border-slate-800 rounded-3xl p-4 sm:p-5 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5 shadow-xl">
        <div className={`grid ${!isAdmin ? 'grid-cols-1' : 'grid-cols-2'} gap-2 text-xs font-bold w-full lg:w-auto`}>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setActiveSubTab('workshop')}
              className={`min-h-[44px] py-2 px-3.5 rounded-2xl transition cursor-pointer flex items-center justify-center gap-1.5 active:scale-95 ${
                activeSubTab === 'workshop'
                  ? 'bg-gradient-to-r from-amber-600 to-orange-500 text-white shadow-md ring-1 ring-amber-300/40'
                  : 'text-slate-300 hover:text-white bg-slate-950/70 border border-slate-800'
              }`}
            >
              <span>🔧</span>
              <span className="truncate">ورشة الصيانة ({tickets.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveSubTab('expenses')}
            className={`min-h-[44px] py-2 px-3.5 rounded-2xl transition cursor-pointer flex items-center justify-center gap-1.5 active:scale-95 ${
              activeSubTab === 'expenses'
                ? 'bg-gradient-to-r from-sky-600 to-teal-500 text-white shadow-md ring-1 ring-sky-300/40'
                : 'text-slate-300 hover:text-white bg-slate-950/70 border border-slate-800'
            }`}
          >
            <span>💸</span>
            <span className="truncate">
              {!isAdmin
                ? `المصروفات النثرية للوردية (${branchScopedExpenses.length})`
                : `المصروفات التشغيلية (${branchScopedExpenses.length})`}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto">
          {isAdmin && activeSubTab === 'workshop' ? (
            <button
              type="button"
              onClick={() => setShowAddTicketModal(true)}
              className="col-span-2 sm:col-span-1 min-h-[44px] py-2 px-4 bg-gradient-to-r from-amber-600 to-teal-500 hover:from-amber-500 text-white font-bold rounded-2xl text-xs flex items-center justify-center gap-1.5 shadow-md transition cursor-pointer active:scale-95"
            >
              <span>➕</span>
              <span>أمر صيانة جديد</span>
            </button>
          ) : (
            <>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setShowExportModal(true)}
                  className="min-h-[44px] py-2 px-3.5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 font-bold rounded-2xl text-xs flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95"
                  title="تصدير بيانات المصروفات إلى ملف Excel (CSV)"
                >
                  <span>📊</span>
                  <span className="hidden sm:inline">تصدير Excel (CSV)</span>
                  <span className="sm:hidden">تصدير Excel</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowAddExpenseModal(true)}
                className={`${isAdmin ? '' : 'col-span-2 sm:col-span-1 '}min-h-[44px] py-2 px-4 bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-500 text-white font-bold rounded-2xl text-xs flex items-center justify-center gap-1.5 shadow-md transition cursor-pointer active:scale-95`}
              >
                <span>➕</span>
                <span>تسجيل مصروف جديد</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Sub-tab 1: Workshop Tickets (Admin Only) */}
      {isAdmin && activeSubTab === 'workshop' && (
        <div className="space-y-3">
          {tickets.length === 0 ? (
            <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-12 text-center text-slate-400 space-y-3">
              <Wrench className="w-12 h-12 text-slate-600 mx-auto" />
              <h4 className="text-sm font-bold text-white">لا توجد أوامر صيانة نشطة بالورشة حالياً</h4>
              <p className="text-xs text-slate-500">
                يمكنك استقبال نظارات العملاء وسماعاتهم وإصدار سند استلام ومتابعة حالتها.
              </p>
            </div>
          ) : (
            tickets.map((t) => (
              <div
                key={t.id}
                className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-4 hover:border-amber-500/30 transition shadow-md space-y-3 text-right"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-bold text-white text-sm sm:text-base">{t.customerName}</h4>
                    <span className="text-slate-500 text-xs">·</span>
                    <span className="font-mono text-slate-400 text-xs">{t.ticketNumber}</span>
                    <span className="text-slate-500 text-xs">·</span>
                    <Badge variant={t.itemType.includes('سماعة') ? 'purple' : 'sky'}>
                      {t.itemType}
                    </Badge>
                    {t.urgency === 'عاجل ومستعجل' && (
                      <Badge variant="rose">مستعجل 🔥</Badge>
                    )}
                  </div>

                  {/* Status update buttons (Admin only) */}
                  {isAdmin ? (
                    <div className="flex items-center gap-1 overflow-x-auto">
                      {(
                        [
                          'قيد الفحص بالورشة',
                          'بانتظار قطع الغيار',
                          'تمت الصيانة وجاهز للتسليم',
                          'تم التسليم للعميل'
                        ] as const
                      ).map((st) => (
                        <button
                          key={st}
                          onClick={() => {
                            onUpdateTicketStatus(t.id, st);
                            onShowToast(`تم تحديث حالة الصيانة ${t.ticketNumber} إلى: ${st}`, 'success');
                          }}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer border whitespace-nowrap ${
                            t.status === st
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-sm'
                              : 'bg-slate-950 text-slate-500 border-slate-800 hover:text-slate-300'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <Badge variant="amber">{t.status}</Badge>
                  )}
                </div>

                {/* Details */}
                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60 space-y-1.5 text-xs">
                  <div>
                    <span className="text-slate-400 font-semibold">العطل المسجل: </span>
                    <span className="text-slate-200">{t.issueDescription}</span>
                  </div>
                  {t.technicianNotes && (
                    <div>
                      <span className="text-amber-400 font-semibold">تقرير الفني: </span>
                      <span className="text-slate-300">{t.technicianNotes}</span>
                    </div>
                  )}
                </div>

                {/* Financial strip & delete */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs font-mono tabular-nums">
                  <div className="flex items-center gap-4 text-slate-300 font-sans">
                    <div>
                      <span className="text-slate-400">التكلفة التقديرية: </span>
                      <span className="font-bold text-white font-mono">
                        {t.costEstimateYER.toLocaleString()} ر.ي
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">الواصل (عربون): </span>
                      <span className="font-bold text-emerald-400 font-mono">
                        {t.paidYER.toLocaleString()} ر.ي
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">الضمان: </span>
                      <span className="text-sky-400 font-semibold">{t.warrantyStatus}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const remaining = Math.max(0, t.costEstimateYER - t.paidYER);
                        const ticketBranchName = (t.branchId && branches.find((b) => b.id === t.branchId)?.name) || t.branchName || 'المركز الرئيسي';
                        const msg = `مرحباً أستاذ/ة ${t.customerName} الكريم،
بخصوص طلب صيانة ${t.itemType} رقم: ${t.ticketNumber} لدى ${center.name} (${ticketBranchName}):
الحالة الحالية: *${t.status}*
التكلفة: ${t.costEstimateYER.toLocaleString()} ر.ي | المتبقي: ${remaining.toLocaleString()} ر.ي
لأي استفسار: ${center.phone} أو واتساب ${center.whatsapp || center.phone}.`;
                        const target = t.customerPhone.startsWith('967') ? t.customerPhone : `967${t.customerPhone}`;
                        window.open(`https://wa.me/${target}?text=${encodeURIComponent(msg)}`, '_blank');
                      }}
                      className="py-1 px-2.5 bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 rounded-xl font-bold text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>إشعار واتساب</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTicketToDelete(t)}
                      className="p-1.5 text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 rounded-xl transition cursor-pointer"
                      title="حذف أمر الصيانة"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Sub-tab 2: Operating Expenses (قسم المصروفات التشغيلية فقط - مفصول تماماً عن المبيعات) */}
      {activeSubTab === 'expenses' && (
        <div className="space-y-4">
          {/* قسم المصروفات الصافي (بدون فواتير مبيعات نهائياً) */}
          <div className="bg-[#1e293b] p-4 sm:p-5 rounded-2xl border border-[#334155] shadow-xl space-y-3">
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="m-0 text-[#f43f5e] font-black text-sm sm:text-base flex items-center gap-2">
                  <span>💸</span>
                  <span>المصروفات التشغيلية فقط</span>
                </h3>
                <span className="text-[11px] font-bold text-rose-300 bg-rose-950/60 px-2.5 py-0.5 rounded-full border border-rose-800/60 font-mono">
                  إجمالي المصروفات: {totalExpensesYER.toLocaleString()} ر.ي
                </span>
              </div>
              <p className="text-xs text-[#94a3b8] mt-1 mb-0">
                (مخصص للإيجارات، النثريات، والرواتب - تم فصل الفواتير تماماً)
              </p>
            </div>

            {/* Quick Expense Form Matching User Interface */}
            <form onSubmit={handleQuickExpenseSubmit} className="space-y-2.5 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-2">
                <div className="md:col-span-4">
                  <input
                    type="text"
                    required
                    value={quickExpTitle}
                    onChange={(e) => setQuickExpTitle(e.target.value)}
                    placeholder="بيان المصروف (مثال: إيجار، أدوات نظافة)..."
                    className="w-full min-h-[46px] p-2.5 px-3.5 bg-[#0f172a] border border-[#475569] text-white text-xs sm:text-sm rounded-xl box-border focus:outline-none focus:border-rose-500 placeholder-slate-500"
                  />
                </div>

                <div className="md:col-span-3">
                  <NumericInput
                    min={1}
                    emptyValue={0}
                    value={Number(quickExpAmount) || 0}
                    onValueChange={(v) => setQuickExpAmount(v > 0 ? String(v) : '')}
                    placeholder="المبلغ (ر.ي)..."
                    className="w-full min-h-[46px] p-2.5 px-3.5 bg-[#0f172a] border border-[#475569] text-rose-300 font-mono font-bold text-xs sm:text-sm rounded-xl box-border focus:outline-none focus:border-rose-500 placeholder-slate-500 text-center"
                  />
                </div>

                <div className="md:col-span-3 space-y-1.5">
                  <select
                    value={showQuickAddExpCatInline ? '__ADD_NEW_EXP_CAT__' : quickExpCategory}
                    onChange={(e) => {
                      if (e.target.value === '__ADD_NEW_EXP_CAT__') {
                        setShowQuickAddExpCatInline(true);
                        setQuickAddExpCatDraft('');
                      } else {
                        setShowQuickAddExpCatInline(false);
                        setQuickExpCategory(e.target.value);
                      }
                    }}
                    className="w-full min-h-[46px] p-2.5 px-3 bg-[#0f172a] border border-[#475569] text-slate-200 text-xs rounded-xl box-border focus:outline-none focus:border-rose-500 cursor-pointer"
                  >
                    {mergedExpenseCategories.map((catName) => (
                      <option key={catName} value={catName}>
                        {catName}
                      </option>
                    ))}
                    <option value="__ADD_NEW_EXP_CAT__">➕ إضافة بند مصروف جديد...</option>
                  </select>
                  {showQuickAddExpCatInline && (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={quickAddExpCatDraft}
                        onChange={(e) => setQuickAddExpCatDraft(e.target.value)}
                        placeholder="اسم البند الجديد..."
                        className="flex-1 bg-[#0f172a] border border-rose-500/60 rounded-xl px-2.5 py-1.5 text-white text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const clean = quickAddExpCatDraft.trim();
                          if (!clean) return;
                          onAddExpenseCategory?.({
                            id: `exp-cat-${Date.now()}`,
                            name: clean,
                            description: 'بند مصروفات مضاف ومعمّم على جميع الفروع'
                          });
                          setQuickExpCategory(clean);
                          setShowQuickAddExpCatInline(false);
                          setQuickAddExpCatDraft('');
                          onShowToast(`تمت إضافة البند "${clean}" وتعميمه ✅`, 'success');
                        }}
                        className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-bold text-[11px] cursor-pointer shrink-0"
                      >
                        ✓ إضافة
                      </button>
                    </div>
                  )}
                </div>

                <div className="md:col-span-2">
                  <input
                    type="date"
                    value={quickExpDate}
                    disabled={!isAdmin}
                    onChange={(e) => setQuickExpDate(e.target.value)}
                    title="تاريخ سند المصروف (افتراضي اليوم)"
                    className="w-full min-h-[46px] p-2.5 px-2 bg-[#0f172a] border border-[#475569] text-slate-200 text-xs rounded-xl box-border focus:outline-none focus:border-rose-500 cursor-pointer font-mono text-center disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                </div>
              </div>

              <DocumentCaptureField
                label="📷 تصوير فاتورة / سند المصروف (اختياري)"
                imageUrl={quickExpAttachment}
                onImageChange={(url) => setQuickExpAttachment(url)}
                compact
              />

              <div className="flex flex-col sm:flex-row items-center gap-2">
                <button
                  type="submit"
                  className="w-full sm:flex-1 min-h-[46px] bg-[#e11d48] hover:bg-rose-600 text-white border-none py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm cursor-pointer shadow-lg shadow-rose-950 transition active:scale-98 flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>تسجيل مصروف جديد</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowAddExpenseModal(true)}
                  className="w-full sm:w-auto min-h-[46px] py-2 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                  title="تسجيل مصروف بتفاصيل كاملة (اختيار صندوق أو حساب بنكي)"
                >
                  <FileText className="w-4 h-4" />
                  <span>قيد مفصل مع تحديد الحساب</span>
                </button>
              </div>
            </form>
          </div>

          {/* Category Filter Pills and Search */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-md">
            <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-bold scrollbar-none pb-1 sm:pb-0">
              {[
                { id: 'all', label: 'كافة المصروفات' },
                ...mergedExpenseCategories.map((name) => ({ id: name, label: name }))
              ].map((c) => (
                <button
                  key={c.id}
                  onClick={() => setCategoryFilter(c.id)}
                  className={`min-h-[38px] py-1 px-3 rounded-xl transition cursor-pointer whitespace-nowrap shrink-0 ${
                    categoryFilter === c.id
                      ? 'bg-rose-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-white bg-slate-950/80 border border-slate-800'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="بحث في بيان المصروف أو جهة الصرف..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-3 pr-8 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500"
              />
              <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-3" />
            </div>
          </div>

          {/* Clean Operating Expenses Table (خالٍ تماماً من فواتير المبيعات) */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-x-auto shadow-md">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                  <th className="py-2.5 px-3 font-semibold">التاريخ</th>
                  <th className="py-2.5 px-3 font-semibold">بيان المصروف</th>
                  <th className="py-2.5 px-3 font-semibold">التصنيف</th>
                  <th className="py-2.5 px-3 font-semibold">الفرع</th>
                  <th className="py-2.5 px-3 font-semibold">جهة الصرف</th>
                  <th className="py-2.5 px-3 font-semibold">المبلغ</th>
                  <th className="py-2.5 px-3 font-semibold">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {branchScopedExpenses
                  .filter((e) => {
                    const matchCategory =
                      categoryFilter === 'all' ||
                      e.category.includes(categoryFilter) ||
                      categoryFilter.includes(e.category);
                    const matchSearch =
                      e.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                      e.paidFromChannel.toLowerCase().includes(searchTerm.toLowerCase()) ||
                      e.branchName.toLowerCase().includes(searchTerm.toLowerCase());
                    return matchCategory && matchSearch;
                  })
                  .map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-2.5 px-3 font-mono text-slate-400">{exp.date}</td>
                      <td className="py-2.5 px-3 font-semibold text-white">{exp.title}</td>
                      <td className="py-2.5 px-3">
                        <Badge variant="rose">{exp.category}</Badge>
                      </td>
                      <td className="py-2.5 px-3 text-slate-400">{exp.branchName}</td>
                      <td className="py-2.5 px-3 text-slate-400 font-mono text-[11px]">
                        {exp.paidFromChannel}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums font-black text-rose-400">
                        {exp.amountYER.toLocaleString()} ر.ي
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1">
                          {isAdmin ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleExportExpenseToSheets(exp)}
                                className="p-1.5 text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition cursor-pointer text-xs"
                                title="📊 تصدير فوري إلى Google Sheets"
                              >
                                📊
                              </button>
                              <button
                                type="button"
                                onClick={() => setExpenseToDelete(exp)}
                                className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-lg transition cursor-pointer"
                                title="حذف المصروف"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <span className="text-[10px] text-slate-500 font-mono">مسجل بالوردية</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal 1: Add Maintenance Ticket */}
      <Modal
        isOpen={showAddTicketModal}
        onClose={() => setShowAddTicketModal(false)}
        hasUnsavedChanges={Boolean(
          custName.trim() ||
            custPhone.trim() ||
            issueDesc.trim() ||
            techNotes.trim() ||
            customItemType.trim()
        )}
        title="فتح أمر صيانة وتجهيز جديد"
        subtitle={`${center.name} - الورشة الفنية والتجهيز`}
        icon={<Wrench className="w-4 h-4 text-amber-400" />}
        maxWidth="md"
      >
        <form onSubmit={handleCreateTicket} className="space-y-3.5 text-right text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">اسم العميل:</label>
            <input
              type="text"
              required
              value={custName}
              onChange={(e) => setCustName(e.target.value)}
              placeholder="مثال: يحيى صالح الحيمي"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">رقم هاتف العميل:</label>
              <PhoneContactInput
                value={custPhone}
                onChange={setCustPhone}
                onSelectContact={(c) => {
                  setCustPhone(c.phone);
                  if (!custName.trim() && c.name) {
                    setCustName(c.name);
                  }
                }}
                onToast={onShowToast}
                placeholder="770000000"
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-slate-300 font-semibold">نوع الجهاز المستلم:</label>
                <button
                  type="button"
                  onClick={() => setIsCustomItemType(!isCustomItemType)}
                  className="text-[10px] text-amber-400 hover:text-amber-300 font-bold cursor-pointer"
                >
                  {isCustomItemType ? '📋 من القائمة' : '✏️ كتابة يدوية'}
                </button>
              </div>

              {isCustomItemType ? (
                <input
                  type="text"
                  value={customItemType}
                  onChange={(e) => setCustomItemType(e.target.value)}
                  placeholder="اكتب نوع الجهاز أو القطعة يدوياً..."
                  className="w-full bg-slate-950 border border-amber-500/40 rounded-xl px-2.5 py-2 text-white"
                />
              ) : (
                <select
                  value={itemType}
                  onChange={(e) => setItemType(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white cursor-pointer"
                >
                  <option value="نظارة طبية">نظارة طبية</option>
                  <option value="نظارة شمسية">نظارة شمسية</option>
                  <option value="سماعة رقمية">سماعة رقمية</option>
                  <option value="قالب أذن/ملحقات">قالب أذن / ملحقات</option>
                  <option value="عدسات خاصة">عدسات خاصة</option>
                  <option value="أخرى">أخرى</option>
                </select>
              )}
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">وصف العطل / الخدمة المطلوبة:</label>
            <textarea
              rows={2}
              required
              value={issueDesc}
              onChange={(e) => setIssueDesc(e.target.value)}
              placeholder="مثال: انكسار ذراع الإطار، أو انسداد فلتر السماعة وضعف الصوت..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">التكلفة التقديرية (ر.ي):</label>
              <NumericInput
                min={0}
                value={costEstimate}
                onValueChange={setCostEstimate}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">العربون المدفوع (ر.ي):</label>
              <NumericInput
                min={0}
                value={advancePaid}
                onValueChange={setAdvancePaid}
                placeholder="0"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">درجة الاستعجال:</label>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white cursor-pointer"
              >
                <option value="عادي">عادي (تسليم قياسي)</option>
                <option value="عاجل ومستعجل">عاجل ومستعجل (خلال ساعات)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">حالة الضمان:</label>
              <select
                value={warrantyStatus}
                onChange={(e) => setWarrantyStatus(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white cursor-pointer"
              >
                <option value="تحت الضمان المجاني">تحت الضمان المجاني</option>
                <option value="خارج الضمان (مدفوع)">خارج الضمان (مدفوع)</option>
              </select>
            </div>
          </div>

          <div className="flex gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setShowAddTicketModal(false)}
              className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-2xl transition cursor-pointer text-xs"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-2xl shadow-lg transition cursor-pointer text-xs active:scale-98"
            >
              حفظ واستلام أمر الصيانة
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Add Operating Expense */}
      <Modal
        isOpen={showAddExpenseModal}
        onClose={() => setShowAddExpenseModal(false)}
        hasUnsavedChanges={Boolean(expTitle.trim() || expNotes.trim() || expAttachment)}
        title="تسجيل مصروف تشغيلي جديد"
        subtitle={`${center.name} - النظام المحاسبي الموحد`}
        icon={<DollarSign className="w-4 h-4 text-sky-400" />}
        maxWidth="md"
      >
        <form onSubmit={handleCreateExpense} className="space-y-3.5 text-right text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="sm:col-span-2">
              <label className="block text-slate-300 font-semibold mb-1">بيان وتفاصيل المصروف:</label>
              <input
                type="text"
                required
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                placeholder="مثال: أجور قص وتصليب 20 إطار طبية بالمعمل"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">تاريخ سند الصرف:</label>
              <input
                type="date"
                required
                value={expDate}
                disabled={!isAdmin}
                onChange={(e) => setExpDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-sky-500 disabled:opacity-60 disabled:cursor-not-allowed"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-slate-300 font-semibold">تصنيف وبند المصروف:</label>
                {onNavigateToSettings && currentUserRole === 'admin' && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddExpenseModal(false);
                      onNavigateToSettings();
                    }}
                    className="text-[10px] text-sky-400 hover:text-sky-300 font-bold cursor-pointer"
                  >
                    ⚙️ إضافة بند من الإعدادات
                  </button>
                )}
              </div>

              <select
                value={showModalAddExpCatInline ? '__ADD_NEW_EXP_CAT__' : expCategory}
                onChange={(e) => {
                  if (e.target.value === '__ADD_NEW_EXP_CAT__') {
                    setShowModalAddExpCatInline(true);
                    setModalAddExpCatDraft('');
                  } else {
                    setShowModalAddExpCatInline(false);
                    setExpCategory(e.target.value);
                  }
                }}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white cursor-pointer"
              >
                {mergedExpenseCategories.map((catName) => (
                  <option key={catName} value={catName}>
                    {catName}
                  </option>
                ))}
                <option value="__ADD_NEW_EXP_CAT__">➕ إضافة بند مصروف جديد...</option>
              </select>
              {showModalAddExpCatInline && (
                <div className="flex items-center gap-1.5 mt-1.5">
                  <input
                    type="text"
                    value={modalAddExpCatDraft}
                    onChange={(e) => setModalAddExpCatDraft(e.target.value)}
                    placeholder="اسم بند المصروف الجديد..."
                    className="flex-1 bg-slate-950 border border-rose-500/60 rounded-xl px-2.5 py-1.5 text-white text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = modalAddExpCatDraft.trim();
                      if (!clean) return;
                      onAddExpenseCategory?.({
                        id: `exp-cat-${Date.now()}`,
                        name: clean,
                        description: 'بند مصروفات مضاف ومعمّم على جميع الفروع'
                      });
                      setExpCategory(clean);
                      setShowModalAddExpCatInline(false);
                      setModalAddExpCatDraft('');
                      onShowToast(`تمت إضافة البند "${clean}" وتعميمه ✅`, 'success');
                    }}
                    className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-bold text-[11px] cursor-pointer shrink-0"
                  >
                    ✓ إضافة
                  </button>
                </div>
              )}
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">المبلغ المصروف (ر.ي):</label>
              <NumericInput
                required
                min={1}
                value={expAmount}
                onValueChange={setExpAmount}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-slate-300 font-semibold">
                  الفرع الصادر منه:
                  {isBranchRestricted && <span className="text-amber-400 mr-1">(مقيد 🔒)</span>}
                </label>
              </div>

              <select
                value={activeExpBranchId}
                disabled={isBranchRestricted}
                onChange={(e) => {
                  const nextBrId = e.target.value;
                  setExpBranchId(nextBrId);
                  const nextTill = resolveBranchCashTill(nextBrId, branches, cashTills);
                  if (nextTill) setExpChannel(nextTill.name);
                }}
                className={`w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white ${
                  isBranchRestricted ? 'opacity-85 cursor-not-allowed border-amber-500/40' : 'cursor-pointer'
                }`}
              >
                {allowedBranches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-slate-300 font-semibold">
                  جهة الصرف:
                  {isBranchRestricted && <span className="text-amber-400 mr-1">(صندوق الفرع تلقائياً 🔒)</span>}
                </label>
              </div>

              <select
                value={expChannel}
                disabled={isBranchRestricted}
                onChange={(e) => setExpChannel(e.target.value)}
                className={`w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white ${
                  isBranchRestricted ? 'opacity-85 cursor-not-allowed border-amber-500/40' : 'cursor-pointer'
                }`}
              >
                {allowedExpTills.map((t) => (
                  <option key={t.id} value={t.name}>
                    صندوق: {t.name}
                  </option>
                ))}
                {isAdmin &&
                  activeBankAccounts.map((b) => (
                    <option key={b.id} value={b.bankName}>
                      مصرف: {b.bankName}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <DocumentCaptureField
            label="📷 تصوير سند الصرف / فاتورة المصروف (اختياري)"
            imageUrl={expAttachment}
            onImageChange={(url) => setExpAttachment(url)}
            compact
          />

          <div className="flex gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setShowAddExpenseModal(false)}
              className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-2xl transition cursor-pointer text-xs"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 bg-gradient-to-r from-sky-600 to-teal-500 text-white font-bold rounded-2xl shadow-lg transition hover:from-sky-500 cursor-pointer text-xs active:scale-98"
            >
              تسجيل وقيد المصروف
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Maintenance Confirmation */}
      <ConfirmDeleteModal
        isOpen={!!ticketToDelete}
        title="تأكيد حذف أمر الصيانة"
        itemName={ticketToDelete ? `${ticketToDelete.ticketNumber} (${ticketToDelete.customerName})` : ''}
        warningText="سيتم حذف سجل الصيانة بصورة نهائية من سجلات الورشة."
        onConfirm={() => {
          if (ticketToDelete) {
            onDeleteTicket(ticketToDelete.id);
            onShowToast(`تم حذف أمر الصيانة ${ticketToDelete.ticketNumber}`, 'info');
            setTicketToDelete(null);
          }
        }}
        onClose={() => setTicketToDelete(null)}
      />

      {/* Delete Expense Confirmation */}
      <ConfirmDeleteModal
        isOpen={!!expenseToDelete}
        title="تأكيد حذف قيد المصروف"
        itemName={expenseToDelete ? `${expenseToDelete.title} (${expenseToDelete.amountYER.toLocaleString()} ر.ي)` : ''}
        warningText="سيتم حذف قيد المصروف من السجلات المالية نهائياً."
        onConfirm={() => {
          if (expenseToDelete) {
            onDeleteExpense(expenseToDelete.id);
            onShowToast('تم حذف قيد المصروف', 'info');
            setExpenseToDelete(null);
          }
        }}
        onClose={() => setExpenseToDelete(null)}
      />

      {/* Export Accounting Data Modal (Excel / CSV) */}
      <ExportAccountingDataModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        invoices={invoices}
        expenses={expenses}
        branches={branches}
        currentBranchId={selectedBranchId}
        currentUserRole={currentUserRole}
        initialExportType="expenses"
        onShowToast={onShowToast}
      />
    </div>
  );
};
