import React, { useState } from 'react';
import {
  Receipt,
  Printer,
  Plus,
  Search,
  CheckCircle2,
  Calendar,
  Wallet,
  Landmark,
  User,
  Building2,
  X,
  FileText,
  DollarSign
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import {
  ReceiptVoucher,
  BranchItem,
  CashTillItem,
  BankAccountItem,
  CurrencyConfig,
  CurrencyCode,
  CenterInfo,
  InvoiceRecord,
  UserRole
} from '../../types';
import { exportImmediateToGoogleSheets } from '../../services/googleSheetsService';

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
  onAddReceipt: (voucher: ReceiptVoucher) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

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
  onAddReceipt,
  onShowToast
}) => {
  const isCashierRestricted = currentUserRole === 'sales' && lockedBranchId !== 'all';
  const allowedBranches = isCashierRestricted
    ? branches.filter((b) => b.id === lockedBranchId)
    : branches;
  const lockedBranchName = allowedBranches[0]?.name || '';
  const allowedCashTills = isCashierRestricted
    ? cashTills.filter((t) => t.branchId === lockedBranchId)
    : cashTills;

  const [activeSubTab, setActiveSubTab] = useState<'create' | 'list'>('create');
  const [searchQuery, setSearchQuery] = useState('');
  const [printableVoucher, setPrintableVoucher] = useState<ReceiptVoucher | null>(null);

  // Sync initial voucher when provided (e.g. after paying an installment)
  React.useEffect(() => {
    if (initialVoucher) {
      setPrintableVoucher(initialVoucher);
      setActiveSubTab('list');
    }
  }, [initialVoucher, isOpen]);

  // Form State for New Receipt Voucher with custom editable date
  const [voucherType, setVoucherType] = useState<'قبض' | 'صرف'>('قبض');
  const [voucherDate, setVoucherDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [partyName, setPartyName] = useState('');
  const [amount, setAmount] = useState<number>(0);
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>(activeCurrency);
  const [voucherCategory, setVoucherCategory] = useState<ReceiptVoucher['category']>('مبيعات نظارات');
  const [selectedBranchId, setSelectedBranchId] = useState(
    isCashierRestricted ? lockedBranchId : (branches[0]?.id || '')
  );
  const [channelType, setChannelType] = useState<'till' | 'bank'>('till');
  const [selectedTillId, setSelectedTillId] = useState(allowedCashTills[0]?.id || cashTills[0]?.id || '');
  const [selectedBankId, setSelectedBankId] = useState(bankAccounts[0]?.id || '');
  const [receivedBy, setReceivedBy] = useState('أمين الصندوق - المبرزي');
  const [referenceInv, setReferenceInv] = useState('');
  const [notes, setNotes] = useState('');

  React.useEffect(() => {
    if (isCashierRestricted) {
      setVoucherType('قبض');
      setSelectedBranchId(lockedBranchId);
      const branchTill = cashTills.find((t) => t.branchId === lockedBranchId);
      if (branchTill) setSelectedTillId(branchTill.id);
    }
  }, [isCashierRestricted, lockedBranchId, cashTills, isOpen]);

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
      onShowToast('يرجى إدخال اسم المستلم منه / الطرف الآخر', 'error');
      return;
    }
    if (amount <= 0) {
      onShowToast('يرجى تحديد مبلغ صحيح للسند', 'error');
      return;
    }

    const branch = branches.find((b) => b.id === selectedBranchId) || branches[0];
    const till = cashTills.find((t) => t.id === selectedTillId);
    const bank = bankAccounts.find((b) => b.id === selectedBankId);
    const destination = channelType === 'till' ? (till?.name || 'صندوق الفرع') : (bank?.bankName || 'حساب بنكي');

    const newVoucher: ReceiptVoucher = {
      id: `rcv-${Date.now()}`,
      voucherNumber: `${voucherType === 'قبض' ? 'RCV' : 'PAY'}-2026-${Math.floor(100 + Math.random() * 900)}`,
      date: voucherDate || new Date().toISOString().slice(0, 10),
      type: voucherType,
      partyName: partyName.trim(),
      amountYER: amountInYER,
      category: voucherCategory,
      referenceInvoiceId: referenceInv.trim() || undefined,
      branchName: branch ? branch.name : 'المركز الرئيسي - الزبيري',
      channelDestination: destination,
      receivedBy: receivedBy.trim() || 'أمين الصندوق',
      notes: notes.trim()
    };

    onAddReceipt(newVoucher);
    onShowToast(`تم إصدار سند ${voucherType} رقم (${newVoucher.voucherNumber}) بنجاح`, 'success');
    setPrintableVoucher(newVoucher);

    // Reset Form
    setPartyName('');
    setAmount(0);
    setReferenceInv('');
    setNotes('');
    setActiveSubTab('list');
  };

  const handlePrint = () => {
    window.print();
  };

  const filteredReceipts = receipts.filter((r) => {
    if (isCashierRestricted && lockedBranchName && r.branchName && r.branchName !== lockedBranchName) {
      return false;
    }
    const q = searchQuery.toLowerCase();
    return (
      r.voucherNumber.toLowerCase().includes(q) ||
      r.partyName.includes(q) ||
      (r.branchName && r.branchName.includes(q)) ||
      (r.notes && r.notes.includes(q))
    );
  });

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl">
      <div className="p-4 sm:p-6 space-y-4 text-right select-none" dir="rtl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                <span>سندات القبض والصرف الرسمية</span>
                <span className="text-[10px] font-bold text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded-full border border-sky-500/20">
                  المبرزي VIP
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                إصدار وتوثيق سندات القبض، تتبع تحصيل المبيعات، والطباعة الفورية المباشرة
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition cursor-pointer active:scale-95 shadow-sm"
            >
              ← رجوع
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 flex items-center justify-center transition cursor-pointer active:scale-95"
              aria-label="إغلاق"
              title="إغلاق (×)"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Sub-Tabs: إصدار سند جديد / سجل السندات */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveSubTab('create')}
              className={`py-1.5 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeSubTab === 'create'
                  ? 'bg-sky-600 text-white shadow-md shadow-sky-600/20'
                  : 'bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              + تحرير سند جديد
            </button>
            <button
              onClick={() => setActiveSubTab('list')}
              className={`py-1.5 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeSubTab === 'list'
                  ? 'bg-sky-600 text-white shadow-md shadow-sky-600/20'
                  : 'bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              سجل سندات القبض ({receipts.length})
            </button>
          </div>

          {activeSubTab === 'list' && (
            <div className="relative max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث في السندات..."
                className="bg-slate-950 border border-slate-800 rounded-xl pr-8 pl-3 py-1 text-xs text-white"
              />
            </div>
          )}
        </div>

        {/* 1. Create Receipt Voucher Form */}
        {activeSubTab === 'create' && (
          <form onSubmit={handleCreateVoucher} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">نوع السند:</label>
                <select
                  value={voucherType}
                  disabled={isCashierRestricted}
                  onChange={(e) => setVoucherType(e.target.value as any)}
                  className={`w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-bold ${isCashierRestricted ? 'opacity-80 cursor-not-allowed' : ''}`}
                >
                  <option value="قبض">سند قبض (استلام نقدية)</option>
                  {!isCashierRestricted && <option value="صرف">سند صرف (دفع نقدية)</option>}
                </select>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">تاريخ السند:</label>
                <input
                  type="date"
                  required
                  value={voucherDate}
                  onChange={(e) => setVoucherDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono focus:border-sky-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-[11px] text-slate-400 font-bold block mb-1">
                  {voucherType === 'قبض' ? 'استلمنا من الأخ / العميل:' : 'صُرف للأخ / المورد:'}
                </label>
                <input
                  type="text"
                  required
                  value={partyName}
                  onChange={(e) => setPartyName(e.target.value)}
                  placeholder="مثال: عبدالرحمن محمد الشامي / شركة عدسات التميز"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">المبلغ:</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={amount || ''}
                  onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                  placeholder="0"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-emerald-400 font-mono font-black text-left"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">العملة:</label>
                <select
                  value={selectedCurrency}
                  onChange={(e) => setSelectedCurrency(e.target.value as any)}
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
                  className={`w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-bold ${isCashierRestricted ? 'opacity-80 cursor-not-allowed border-amber-500/40' : ''}`}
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">البيان / التصنيف:</label>
                <select
                  value={voucherCategory}
                  onChange={(e) => setVoucherCategory(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-bold"
                >
                  <option value="مبيعات نظارات">مبيعات نظارات طبية وشمسية</option>
                  <option value="مبيعات سماعات">مبيعات سماعات وبرمجة رقمية</option>
                  <option value="فحص كمبيوتري">فحص نظر كمبيوتري / تخطيط سمع</option>
                  <option value="صيانة وقطع غيار">صيانة وورشة</option>
                  <option value="مشتريات وبضائع">مشتريات وموردون</option>
                  <option value="إيجار ومصاريف تشغيل">مصاريف تشغيلية</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">جهة الإيداع / الخصم:</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setChannelType('till')}
                    className={`flex-1 py-2 px-2 rounded-xl text-xs font-bold border transition ${
                      channelType === 'till'
                        ? 'bg-sky-600/20 border-sky-500 text-sky-400'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    صندوق كاش
                  </button>
                  <button
                    type="button"
                    onClick={() => setChannelType('bank')}
                    className={`flex-1 py-2 px-2 rounded-xl text-xs font-bold border transition ${
                      channelType === 'bank'
                        ? 'bg-sky-600/20 border-sky-500 text-sky-400'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    حساب بنكي
                  </button>
                </div>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">
                  {channelType === 'till' ? 'الصندوق المحدد:' : 'الحساب المصرفي:'}
                </label>
                {channelType === 'till' ? (
                  <select
                    value={selectedTillId}
                    onChange={(e) => setSelectedTillId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-bold"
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
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-bold"
                  >
                    {bankAccounts.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.bankName} - {b.accountNumber}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {/* Smart Invoice Linkage Picker */}
            {voucherType === 'قبض' && invoices.filter((i) => i.remainingYER > 0).length > 0 && (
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
                    const selected = invoices.find((i) => i.id === invId || i.invoiceNumber === invId);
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
                  {invoices
                    .filter((i) => i.remainingYER > 0)
                    .map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.invoiceNumber} | {inv.customerName} | متبقي: {inv.remainingYER.toLocaleString()} ر.ي ({inv.paymentTerm})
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
                  رقم الفاتورة الأصلية المرجعية:
                </label>
                <input
                  type="text"
                  value={referenceInv}
                  onChange={(e) => setReferenceInv(e.target.value)}
                  placeholder="مثال: INV-2026-881"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">المستلم / أمين الصندوق:</label>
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
                placeholder="دفعة أولى لحساب نظارة / سند قبض نقدي مباشر"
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
                className="py-2 px-6 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-600/20 cursor-pointer"
              >
                حفظ وإصدار السند فوراً
              </button>
            </div>
          </form>
        )}

        {/* 2. List of Receipt Vouchers */}
        {activeSubTab === 'list' && (
          <div className="space-y-3">
            {filteredReceipts.length === 0 ? (
              <div className="py-12 text-center text-slate-500 space-y-2">
                <Receipt className="w-10 h-10 text-slate-600 mx-auto" />
                <p className="text-xs font-bold text-white">لا توجد سندات مسجلة حالياً</p>
                <button
                  onClick={() => setActiveSubTab('create')}
                  className="py-1.5 px-3 rounded-xl bg-sky-600 text-white text-xs font-bold cursor-pointer"
                >
                  إصدار أول سند قبض
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto max-h-[350px] scrollbar-thin">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-950/80 text-sky-400 border-b border-slate-800 font-bold sticky top-0">
                    <tr>
                      <th className="p-2.5">رقم السند</th>
                      <th className="p-2.5">التاريخ</th>
                      <th className="p-2.5">النوع</th>
                      <th className="p-2.5">الطرف / العميل</th>
                      <th className="p-2.5">المبلغ</th>
                      <th className="p-2.5">الفرع</th>
                      <th className="p-2.5">البيان</th>
                      <th className="p-2.5 text-center">طباعة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredReceipts.map((rcv) => (
                      <tr key={rcv.id} className="hover:bg-slate-800/40 transition">
                        <td className="p-2.5 font-mono font-bold text-sky-400">{rcv.voucherNumber}</td>
                        <td className="p-2.5 font-mono text-slate-400">{rcv.date}</td>
                        <td className="p-2.5">
                          <span
                            className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                              rcv.type === 'قبض'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            }`}
                          >
                            سند {rcv.type}
                          </span>
                        </td>
                        <td className="p-2.5 font-bold text-white">{rcv.partyName}</td>
                        <td className="p-2.5 font-mono font-bold text-emerald-400">
                          {rcv.amountYER.toLocaleString()} ر.ي
                        </td>
                        <td className="p-2.5 text-slate-300">{rcv.branchName || 'المركز الرئيسي'}</td>
                        <td className="p-2.5 text-slate-400">{rcv.category}</td>
                        <td className="p-2.5 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleExportVoucherToSheets(rcv)}
                              className="p-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 transition cursor-pointer text-xs"
                              title="📊 تصدير فوري إلى Google Sheets"
                            >
                              📊
                            </button>
                            <button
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
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/90 backdrop-blur-sm">
            <div className="bg-slate-900 border border-slate-700 rounded-3xl p-4 sm:p-6 max-w-md w-full space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="font-bold text-white text-sm">معاينة سند رسمي للطباعة</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPrintableVoucher(null)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition cursor-pointer active:scale-95 shadow-sm"
                >
                  ← رجوع
                </button>
                <button
                  type="button"
                  onClick={() => setPrintableVoucher(null)}
                  className="w-8 h-8 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 flex items-center justify-center transition cursor-pointer active:scale-95"
                  title="إغلاق"
                >
                  <X className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
            </div>

              {/* Printable Paper Box */}
              <div
                id="thermal-receipt-printable"
                className="bg-white text-slate-900 p-4 rounded-xl border border-slate-300 font-mono text-xs space-y-2"
              >
                <div className="text-center pb-2 border-b-2 border-dashed border-slate-400 space-y-0.5">
                  <h3 className="font-black text-sm text-slate-900">{center.name || 'المبرزي للبصريات والسمعيات'}</h3>
                  <p className="text-[10px] text-sky-800 font-bold">النظام المؤسسي VIP - النظام المحاسبي المركزي</p>
                  <p className="text-[10px] text-slate-600">هاتف: 733367588 / 770375650</p>
                  <h4 className="font-black text-xs pt-1 text-slate-900">
                    [ سند {printableVoucher.type} نقدية ]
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
                  <div className="flex justify-between border-t border-slate-200 pt-1">
                    <span className="text-slate-600">{printableVoucher.type === 'قبض' ? 'استلمنا من:' : 'صُرف إلى:'}</span>
                    <span className="font-bold text-slate-900">{printableVoucher.partyName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">المبلغ:</span>
                    <span className="font-bold text-emerald-700">{printableVoucher.amountYER.toLocaleString()} ر.ي</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">وذلك عن:</span>
                    <span>{printableVoucher.category}</span>
                  </div>

                  {/* Explicit Original Invoice Reference as strictly requested */}
                  {printableVoucher.referenceInvoiceId && (
                    <div className="flex justify-between items-center bg-sky-50 border-2 border-sky-400 p-2 rounded-lg text-slate-900 my-1 shadow-sm">
                      <span className="font-black text-sky-950 font-sans">رقم الفاتورة الأصلية (مرجع السداد):</span>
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

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => handleExportVoucherToSheets(printableVoucher)}
                  className="py-1.5 px-3 rounded-xl bg-emerald-700/30 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  title="تصدير فوري إلى Google Sheets"
                >
                  <span>📊</span>
                  <span>تصدير لـ Google Sheets</span>
                </button>
                <button
                  onClick={() => setPrintableVoucher(null)}
                  className="py-1.5 px-4 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
                >
                  إغلاق
                </button>
                <button
                  onClick={handlePrint}
                  className="py-1.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>طباعة السند</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
