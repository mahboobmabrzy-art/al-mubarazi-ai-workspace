import React, { useState } from 'react';
import {
  Truck,
  Plus,
  Search,
  Phone,
  DollarSign,
  Building2,
  Tag,
  CheckCircle2,
  Trash2,
  FileText,
  CreditCard
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { SupplierItem, CenterInfo, UserRole } from '../../types';

interface SuppliersViewProps {
  suppliers: SupplierItem[];
  center: CenterInfo;
  currentUserRole: UserRole;
  onAddSupplier: (sup: SupplierItem) => void;
  onDeleteSupplier: (id: string) => void;
  onRecordSupplierPayment: (id: string, amount: number) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const SuppliersView: React.FC<SuppliersViewProps> = ({
  suppliers,
  center,
  currentUserRole,
  onAddSupplier,
  onDeleteSupplier,
  onRecordSupplierPayment,
  onShowToast
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Modals
  const [showAddSupplierModal, setShowAddSupplierModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<SupplierItem | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);

  // Form State
  const [supName, setSupName] = useState('');
  const [supCompany, setSupCompany] = useState('');
  const [supCategory, setSupCategory] = useState<SupplierItem['category']>('عدسات طبية ورقمية');
  const [supPhone, setSupPhone] = useState('');
  const [supCity, setSupCity] = useState('صنعاء');
  const [supBalance, setSupBalance] = useState<number>(0);
  const [supNotes, setSupNotes] = useState('');

  // Total balance due to all suppliers
  const totalBalanceDue = suppliers.reduce((acc, s) => acc + s.balanceDueYER, 0);

  const filteredSuppliers = suppliers.filter((s) => {
    const matchCategory = categoryFilter === 'all' || s.category === categoryFilter;
    const matchSearch =
      s.name.includes(searchTerm) ||
      s.company.includes(searchTerm) ||
      s.phone.includes(searchTerm);
    return matchCategory && matchSearch;
  });

  const handleCreateSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName.trim() || !supCompany.trim()) return;

    const newSup: SupplierItem = {
      id: `sup-${Date.now()}`,
      name: supName.trim(),
      company: supCompany.trim(),
      category: supCategory,
      phone: supPhone.trim() || center.phone,
      city: supCity.trim() || 'صنعاء',
      balanceDueYER: supBalance,
      notes: supNotes.trim() || undefined
    };

    onAddSupplier(newSup);
    onShowToast(`تمت إضافة المورد ${newSup.name} بنجاح`, 'success');
    setShowAddSupplierModal(false);

    // Reset Form
    setSupName('');
    setSupCompany('');
    setSupPhone('');
    setSupBalance(0);
    setSupNotes('');
  };

  const handlePaySupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplier || paymentAmount <= 0) return;

    onRecordSupplierPayment(selectedSupplier.id, paymentAmount);
    onShowToast(`تم تسجيل سداد ${paymentAmount.toLocaleString()} ر.ي للمورد ${selectedSupplier.name}`, 'success');
    setShowPaymentModal(false);
    setSelectedSupplier(null);
    setPaymentAmount(0);
  };

  return (
    <div className="space-y-4">
      {/* Top Bar with Total Balance & Actions */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-lg">
        <div>
          <span className="text-xs text-slate-400 block font-semibold">إجمالي المستحقات للموردين:</span>
          <div className="flex items-baseline gap-1 font-mono tabular-nums">
            <span className="text-xl sm:text-2xl font-black text-rose-400">
              {totalBalanceDue.toLocaleString()}
            </span>
            <span className="text-xs text-slate-400 font-sans">ر.ي</span>
          </div>
        </div>

        <button
          onClick={() => setShowAddSupplierModal(true)}
          className="py-2 px-4 bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md shadow-sky-600/20 transition cursor-pointer active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>إضافة مورد جديد</span>
        </button>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-bold scrollbar-none pb-1 sm:pb-0">
        {(
          [
            'all',
            'عدسات طبية ورقمية',
            'إطارات ونظارات شمسية',
            'سماعات رقمية وملحقات',
            'أجهزة فحص ومعدات ورشة'
          ] as const
        ).map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`py-1.5 px-3 rounded-xl transition cursor-pointer whitespace-nowrap shrink-0 ${
              categoryFilter === cat
                ? 'bg-sky-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white bg-slate-900/80 border border-slate-800'
            }`}
          >
            {cat === 'all' ? 'كافة الأصناف' : cat}
          </button>
        ))}
      </div>

      {/* Suppliers Grid */}
      {filteredSuppliers.length === 0 ? (
        <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-12 text-center text-slate-400 space-y-3">
          <Truck className="w-12 h-12 text-slate-600 mx-auto" />
          <h4 className="text-sm font-bold text-white">لا يوجد موردون مسجلون في هذا التصنيف</h4>
          <p className="text-xs text-slate-500">
            أضف موردي العدسات والإطارات والسماعات لتتبع المشتريات والأرصدة المستحقة.
          </p>
          <button
            onClick={() => setShowAddSupplierModal(true)}
            className="mt-2 py-2 px-4 rounded-xl bg-sky-600 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة مورد الآن</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
          {filteredSuppliers.map((sup) => (
            <div
              key={sup.id}
              className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-4 hover:border-sky-500/30 transition shadow-md flex flex-col justify-between space-y-3 text-right"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="min-w-0">
                    <h4 className="font-bold text-white text-sm sm:text-base truncate">
                      {sup.name}
                    </h4>
                    <p className="text-xs text-sky-400 font-medium truncate mt-0.5">
                      {sup.company}
                    </p>
                  </div>
                  <Badge variant="sky">{sup.category}</Badge>
                </div>

                <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">الهاتف والعنوان:</span>
                    <span className="text-slate-200 font-mono text-[11px]">
                      {sup.phone} · {sup.city}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-800/60">
                    <span className="text-slate-400">الرصيد المستحق للمورد:</span>
                    <span
                      className={`font-mono tabular-nums font-black text-sm ${
                        sup.balanceDueYER > 0 ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    >
                      {sup.balanceDueYER.toLocaleString()} ر.ي
                    </span>
                  </div>

                  {sup.notes && (
                    <p className="text-[11px] text-slate-400 pt-1 border-t border-slate-800/60">
                      {sup.notes}
                    </p>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                <button
                  onClick={() => {
                    setSelectedSupplier(sup);
                    setPaymentAmount(sup.balanceDueYER > 0 ? sup.balanceDueYER : 50000);
                    setShowPaymentModal(true);
                  }}
                  className="flex-1 py-1.5 px-3 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 rounded-xl font-bold text-xs transition flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>تسجيل دفعة سداد</span>
                </button>

                <a
                  href={`tel:${sup.phone}`}
                  className="p-2 bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700 rounded-xl transition cursor-pointer"
                  title="اتصال بالمورد"
                >
                  <Phone className="w-4 h-4" />
                </a>

                {currentUserRole === 'admin' && (
                  <button
                    onClick={() => {
                      if (window.confirm(`هل أنت متأكد من حذف المورد ${sup.name}؟`)) {
                        onDeleteSupplier(sup.id);
                        onShowToast(`تم حذف المورد ${sup.name}`, 'info');
                      }
                    }}
                    className="p-2 text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 rounded-xl transition cursor-pointer"
                    title="حذف المورد"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal 1: Add Supplier Modal */}
      <Modal
        isOpen={showAddSupplierModal}
        onClose={() => setShowAddSupplierModal(false)}
        title="إضافة مورد / معمل جديد"
        subtitle="تسجيل بيانات مورد العدسات أو الإطارات أو السماعات"
        icon={<Truck className="w-4 h-4 text-sky-400" />}
        maxWidth="md"
      >
        <form onSubmit={handleCreateSupplier} className="space-y-3 text-right text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">اسم المسؤول / المندوب:</label>
            <input
              type="text"
              required
              value={supName}
              onChange={(e) => setSupName(e.target.value)}
              placeholder="مثال: فؤاد الشامي"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">اسم المؤسسة أو الشركة أو المعمل:</label>
            <input
              type="text"
              required
              value={supCompany}
              onChange={(e) => setSupCompany(e.target.value)}
              placeholder="مثال: معمل صنعاء الرقمي لقص وتصليب العدسات"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">صنف البضاعة / التوريد:</label>
              <select
                value={supCategory}
                onChange={(e) => setSupCategory(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white cursor-pointer"
              >
                <option value="عدسات طبية ورقمية">عدسات طبية ورقمية</option>
                <option value="إطارات ونظارات شمسية">إطارات ونظارات شمسية</option>
                <option value="سماعات رقمية وملحقات">سماعات رقمية وملحقات</option>
                <option value="أجهزة فحص ومعدات ورشة">أجهزة فحص ومعدات ورشة</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">رقم الهاتف:</label>
              <input
                type="tel"
                value={supPhone}
                onChange={(e) => setSupPhone(e.target.value)}
                placeholder="770000000"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">المدينة / المقر:</label>
              <input
                type="text"
                value={supCity}
                onChange={(e) => setSupCity(e.target.value)}
                placeholder="صنعاء - التحرير"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">الرصيد الافتتاحي المستحق (ر.ي):</label>
              <input
                type="number"
                value={supBalance || ''}
                onChange={(e) => setSupBalance(Number(e.target.value) || 0)}
                placeholder="0"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">ملاحظات وشروط الدفع:</label>
            <textarea
              rows={2}
              value={supNotes}
              onChange={(e) => setSupNotes(e.target.value)}
              placeholder="شروط السداد، مدة التسليم، كفالة البضاعة..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
            />
          </div>

          <div className="flex gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setShowAddSupplierModal(false)}
              className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-2xl transition cursor-pointer text-xs"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 bg-gradient-to-r from-sky-600 to-teal-500 text-white font-bold rounded-2xl shadow-lg transition hover:from-sky-500 cursor-pointer text-xs active:scale-98"
            >
              حفظ المورد
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Record Supplier Payment */}
      {selectedSupplier && (
        <Modal
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          title={`تسجيل سداد دفعة للمورد: ${selectedSupplier.name}`}
          subtitle={selectedSupplier.company}
          icon={<DollarSign className="w-4 h-4 text-emerald-400" />}
          maxWidth="sm"
        >
          <form onSubmit={handlePaySupplier} className="space-y-3.5 text-right text-xs">
            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 text-center font-mono">
              <span className="text-[10px] text-slate-400 block font-sans">الرصيد المستحق حالياً:</span>
              <span className="text-base font-black text-rose-400">
                {selectedSupplier.balanceDueYER.toLocaleString()} ر.ي
              </span>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">مبلغ السداد المدفوع (ر.ي):</label>
              <input
                type="number"
                required
                min="1"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(Number(e.target.value) || 0)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-2xl text-xs cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-2xl shadow-lg transition cursor-pointer text-xs active:scale-98"
              >
                تأكيد سداد المبلغ
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
