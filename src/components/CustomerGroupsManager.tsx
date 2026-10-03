import React, { useState } from 'react';
import { CustomerGroupEntity, CustomerGroupType, InsuranceCompany } from '../types';
import {
  Layers,
  Plus,
  ShieldCheck,
  DollarSign,
  Clock,
  FileText,
  Percent,
  CheckCircle2,
  X,
  CreditCard,
  Building2,
  Lock,
  ArrowUpRight,
  Filter,
  Search,
  BookOpen
} from 'lucide-react';

interface CustomerGroupsManagerProps {
  insuranceCompanies: InsuranceCompany[];
  onAddGroup?: (group: CustomerGroupEntity) => void;
}

export const CustomerGroupsManager: React.FC<CustomerGroupsManagerProps> = ({
  insuranceCompanies,
  onAddGroup
}) => {
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('الكل');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // Initial Customer Groups List with Accounting Codes
  const [groups, setGroups] = useState<CustomerGroupEntity[]>([
    {
      id: 'grp-01',
      name: 'عملاء التأمين الصحي - الشركة المتحدة (UIC)',
      category: 'تأمين صحي',
      code: 'GRP-INS-UIC',
      description: 'فئة حاملي بطاقات الشركة المتحدة للتأمين مع خصم 15% وتحمل 20% وموافقة مسبقة',
      accountNumber: '110301-UIC',
      accountName: 'حـ/ ذمم الشركة المتحدة للتأمين الصحي',
      insuranceCompanyLinked: 'الشركة المتحدة للتأمين (United Insurance)',
      defaultDiscountPercent: 15,
      defaultCopayPercent: 20,
      discountCode: 'UIC-DISC15',
      requiresApprovalNumber: true,
      requiresInsuranceCardNo: true,
      requiresProcedureCode: true,
      activeCustomersCount: 42,
      totalTransactionsYER: 1450000,
      status: 'نشط'
    },
    {
      id: 'grp-02',
      name: 'عملاء التأمين الصحي - كاك للتأمين (CAC)',
      category: 'تأمين صحي',
      code: 'GRP-INS-CAC',
      description: 'فئة موظفي الشركات والبنوك المؤمنين عبر كاك للتأمين بخصم 20% وتحمل 15%',
      accountNumber: '110302-CAC',
      accountName: 'حـ/ ذمم شركة كاك للتأمين',
      insuranceCompanyLinked: 'شركة كاك للتأمين (CAC Insurance)',
      defaultDiscountPercent: 20,
      defaultCopayPercent: 15,
      discountCode: 'CAC-DISC20',
      requiresApprovalNumber: true,
      requiresInsuranceCardNo: true,
      requiresProcedureCode: true,
      activeCustomersCount: 38,
      totalTransactionsYER: 2180000,
      status: 'نشط'
    },
    {
      id: 'grp-03',
      name: 'عملاء السداد النقدي المباشر (Cash POS)',
      category: 'نقداً',
      code: 'GRP-CASH-GEN',
      description: 'مبيعات الكاش المباشرة عبر صناديق الفروع ونقاط البيع',
      accountNumber: '110101-CASH',
      accountName: 'حـ/ الصندوق النقدي العام - المركز الرئيسي',
      defaultDiscountPercent: 0,
      discountCode: 'CASH-STD',
      activeCustomersCount: 185,
      totalTransactionsYER: 5400000,
      status: 'نشط'
    },
    {
      id: 'grp-04',
      name: 'عملاء الدفعات والأقساط الميسرة (Installments)',
      category: 'دفعات وأقساط',
      code: 'GRP-INST-EASY',
      description: 'عملاء باقات السمعيات والنظارات بالأقساط مع دفعة مقدمة 40% وسداد خلال 3 أشهر',
      accountNumber: '110405-INST',
      accountName: 'حـ/ أوراق القبض وأقساط مبيعات البصريات والسمعيات',
      defaultDiscountPercent: 0,
      maxInstallmentMonths: 3,
      downPaymentMinPercent: 40,
      activeCustomersCount: 16,
      totalTransactionsYER: 980000,
      status: 'نشط'
    },
    {
      id: 'grp-05',
      name: 'عملاء الحسابات الآجلة المعتمدة (Credit Receivables)',
      category: 'آجل / حسابات مدينة',
      code: 'GRP-CRED-CORP',
      description: 'حسابات آجلة للجهات الطبية والمستشفيات الشريكة وسداد بنهاية الشهر',
      accountNumber: '110201-AR',
      accountName: 'حـ/ المدينون التجاريون - حسابات آجلة معتمدة',
      defaultDiscountPercent: 5,
      maxCreditLimitYER: 500000,
      activeCustomersCount: 9,
      totalTransactionsYER: 850000,
      status: 'نشط'
    }
  ]);

  // Form State for Adding New Group
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupCategory, setNewGroupCategory] = useState<CustomerGroupType>('تأمين صحي');
  const [newGroupCode, setNewGroupCode] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [newGroupAccountNum, setNewGroupAccountNum] = useState('110303-INS');
  const [newGroupAccountName, setNewGroupAccountName] = useState('حـ/ ذمم شركة التأمين');
  const [newGroupDiscountCode, setNewGroupDiscountCode] = useState('');
  const [newGroupDiscountPercent, setNewGroupDiscountPercent] = useState<number>(15);
  const [newGroupCopayPercent, setNewGroupCopayPercent] = useState<number>(20);
  const [newGroupInsCoLinked, setNewGroupInsCoLinked] = useState(insuranceCompanies[0]?.name || 'شركة تأمين');
  const [newGroupReqApproval, setNewGroupReqApproval] = useState(true);
  const [newGroupReqCardNo, setNewGroupReqCardNo] = useState(true);
  const [newGroupReqProcCode, setNewGroupReqProcCode] = useState(true);
  const [newGroupCreditLimit, setNewGroupCreditLimit] = useState<number>(300000);
  const [newGroupMaxMonths, setNewGroupMaxMonths] = useState<number>(3);
  const [newGroupDownPayment, setNewGroupDownPayment] = useState<number>(35);

  const handleCategoryChange = (cat: CustomerGroupType) => {
    setNewGroupCategory(cat);
    if (cat === 'تأمين صحي') {
      setNewGroupAccountNum('110303-INS');
      setNewGroupAccountName('حـ/ ذمم شركة التأمين الصحي');
      setNewGroupDiscountPercent(15);
    } else if (cat === 'نقداً') {
      setNewGroupAccountNum('110102-CASH');
      setNewGroupAccountName('حـ/ الصندوق النقدي - فئة مخصصة');
      setNewGroupDiscountPercent(0);
    } else if (cat === 'دفعات وأقساط') {
      setNewGroupAccountNum('110406-INST');
      setNewGroupAccountName('حـ/ أقساط مبيعات البصريات والسمعيات');
      setNewGroupDiscountPercent(0);
    } else {
      setNewGroupAccountNum('110202-AR');
      setNewGroupAccountName('حـ/ المدينون التجاريون - آجل');
      setNewGroupDiscountPercent(5);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim() || !newGroupCode.trim()) return;

    const newGroup: CustomerGroupEntity = {
      id: `grp-${Date.now()}`,
      name: newGroupName.trim(),
      category: newGroupCategory,
      code: newGroupCode.trim().toUpperCase(),
      description: newGroupDesc.trim() || `مجموعة عملاء ${newGroupCategory} لمركز المبرزي للبصريات والسمعيات`,
      accountNumber: newGroupAccountNum.trim(),
      accountName: newGroupAccountName.trim(),
      discountCode: newGroupDiscountCode.trim() || undefined,
      defaultDiscountPercent: Number(newGroupDiscountPercent) || 0,
      insuranceCompanyLinked: newGroupCategory === 'تأمين صحي' ? newGroupInsCoLinked : undefined,
      defaultCopayPercent: newGroupCategory === 'تأمين صحي' ? Number(newGroupCopayPercent) : undefined,
      requiresApprovalNumber: newGroupCategory === 'تأمين صحي' ? newGroupReqApproval : undefined,
      requiresInsuranceCardNo: newGroupCategory === 'تأمين صحي' ? newGroupReqCardNo : undefined,
      requiresProcedureCode: newGroupCategory === 'تأمين صحي' ? newGroupReqProcCode : undefined,
      maxCreditLimitYER: newGroupCategory === 'آجل / حسابات مدينة' ? Number(newGroupCreditLimit) : undefined,
      maxInstallmentMonths: newGroupCategory === 'دفعات وأقساط' ? Number(newGroupMaxMonths) : undefined,
      downPaymentMinPercent: newGroupCategory === 'دفعات وأقساط' ? Number(newGroupDownPayment) : undefined,
      activeCustomersCount: 0,
      totalTransactionsYER: 0,
      status: 'نشط'
    };

    setGroups((prev) => [newGroup, ...prev]);
    if (onAddGroup) onAddGroup(newGroup);

    setShowAddModal(false);
    // Reset Form
    setNewGroupName('');
    setNewGroupCode('');
    setNewGroupDesc('');
    setNewGroupDiscountCode('');
  };

  const filteredGroups = groups.filter((g) => {
    const matchCat = selectedCategoryFilter === 'الكل' || g.category === selectedCategoryFilter;
    const matchSearch =
      g.name.includes(searchQuery) ||
      g.code.includes(searchQuery) ||
      g.accountName.includes(searchQuery) ||
      g.accountNumber.includes(searchQuery);
    return matchCat && matchSearch;
  });

  return (
    <div className="space-y-6 animate-fadeIn">
      
      {/* Top Header Card */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-3xl bg-slate-900 border border-slate-800">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2 font-display">
            <Layers className="w-5 h-5 text-teal-400" />
            <span>إدارة مجموعات العملاء والربط المحاسبي</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            تعريف وتكوين مجموعات العملاء (تأمين، نقداً، دفعات، آجل) مع الحسابات المحاسبية ونسب التحمل والخصم
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2.5 rounded-2xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-teal-500/20 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة مجموعة عملاء جديدة</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex-wrap text-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-4 h-4 text-teal-400" />
          <span className="font-bold text-slate-300">التصنيف:</span>
          {['الكل', 'تأمين صحي', 'نقداً', 'دفعات وأقساط', 'آجل / حسابات مدينة'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl font-semibold transition-all ${
                selectedCategoryFilter === cat
                  ? 'bg-teal-500 text-slate-950 font-bold'
                  : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <input
            type="text"
            placeholder="بحث بالمجموعة أو الحساب المحاسبي..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 outline-none focus:border-teal-400 text-xs"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
        </div>
      </div>

      {/* Groups Grid Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredGroups.map((grp) => (
          <div
            key={grp.id}
            className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between relative overflow-hidden shadow-lg"
          >
            <div>
              {/* Header Badge */}
              <div className="flex items-center justify-between mb-3">
                <span
                  className={`text-[10.5px] px-2.5 py-1 rounded-lg font-bold border ${
                    grp.category === 'تأمين صحي'
                      ? 'bg-teal-500/10 text-teal-300 border-teal-500/30'
                      : grp.category === 'دفعات وأقساط'
                      ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                      : grp.category === 'آجل / حسابات مدينة'
                      ? 'bg-blue-500/10 text-blue-300 border-blue-500/30'
                      : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                  }`}
                >
                  {grp.category}
                </span>

                <span className="text-[10px] font-mono text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                  {grp.code}
                </span>
              </div>

              {/* Group Name & Description */}
              <h3 className="text-sm font-bold text-white mb-1">{grp.name}</h3>
              <p className="text-[11px] text-slate-400 leading-relaxed mb-4">{grp.description}</p>

              {/* Accounting Integration Box */}
              <div className="p-3 rounded-2xl bg-slate-950/90 border border-slate-800/80 mb-4 space-y-1 text-xs">
                <div className="flex items-center gap-1.5 text-amber-300 font-semibold text-[11px]">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>الربط بدليل الحسابات المحاسبي:</span>
                </div>
                <div className="text-slate-300 font-medium">{grp.accountName}</div>
                <div className="text-[10.5px] font-mono text-teal-400">{grp.accountNumber}</div>
              </div>

              {/* Type Specific Fields Config Breakdown */}
              <div className="space-y-1.5 text-xs text-slate-300 pt-2 border-t border-slate-800/60">
                {grp.category === 'تأمين صحي' && (
                  <>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400">الشركة المرتبطة:</span>
                      <span className="font-semibold text-white">{grp.insuranceCompanyLinked || 'عام'}</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400">نسبة التحمل على المريض:</span>
                      <span className="font-bold text-teal-400 font-mono-numbers">%{grp.defaultCopayPercent || 20}</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400">نسبة الخصم المتفق عليها:</span>
                      <span className="font-bold text-amber-400 font-mono-numbers">%{grp.defaultDiscountPercent || 15}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-slate-400 pt-1">
                      {grp.requiresApprovalNumber && <span className="bg-slate-800 px-1.5 py-0.5 rounded">موافقة إلزامية ✓</span>}
                      {grp.requiresInsuranceCardNo && <span className="bg-slate-800 px-1.5 py-0.5 rounded">بطاقة إلزامية ✓</span>}
                    </div>
                  </>
                )}

                {grp.category === 'دفعات وأقساط' && (
                  <>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400">أقصى مدة للتقسيط:</span>
                      <span className="font-bold text-white font-mono-numbers">{grp.maxInstallmentMonths || 3} أشهر</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400">الدفعة الأولى الأدنى:</span>
                      <span className="font-bold text-amber-400 font-mono-numbers">%{grp.downPaymentMinPercent || 40}</span>
                    </div>
                  </>
                )}

                {grp.category === 'آجل / حسابات مدينة' && (
                  <>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400">سقف الائتمان المالي:</span>
                      <span className="font-bold text-blue-400 font-mono-numbers">
                        {(grp.maxCreditLimitYER || 500000).toLocaleString()} ريال
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400">فترة الاستحقاق:</span>
                      <span className="font-semibold text-white">نهاية الشهر المالي</span>
                    </div>
                  </>
                )}

                {grp.category === 'نقداً' && (
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">كود الخصم الفوري:</span>
                    <span className="font-mono text-emerald-400">{grp.discountCode || 'CASH-STD'}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Transactions Metric */}
            <div className="mt-5 pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
              <div className="text-slate-400 text-[11px]">
                العملاء: <span className="text-white font-bold font-mono-numbers">{grp.activeCustomersCount}</span>
              </div>
              <div className="font-mono-numbers font-bold text-amber-400">
                {grp.totalTransactionsYER.toLocaleString()} <span className="text-[10px] text-slate-400 font-normal">ريال</span>
              </div>
            </div>

          </div>
        ))}
      </div>

      {/* MODAL: ADD NEW CUSTOMER GROUP */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 lg:p-8 max-w-lg w-full shadow-2xl animate-scaleUp my-8">
            
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">إضافة مجموعة عملاء وتكوين الحقول</h3>
                  <p className="text-[11px] text-slate-400">تخصيص البيانات وربطها بالدليل المحاسبي</p>
                </div>
              </div>

              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
              
              {/* Category Choice */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">نوع المجموعة الأساسي <span className="text-rose-400">*</span></label>
                <div className="grid grid-cols-2 gap-2">
                  {(['تأمين صحي', 'نقداً', 'دفعات وأقساط', 'آجل / حسابات مدينة'] as CustomerGroupType[]).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleCategoryChange(cat)}
                      className={`p-2 rounded-xl font-bold border transition-all text-xs ${
                        newGroupCategory === cat
                          ? 'bg-teal-500 text-slate-950 border-teal-400 shadow-sm'
                          : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Name and Code */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">اسم المجموعة <span className="text-rose-400">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: تأمين موظفي بنك التضامن"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">رمز المجموعة (Code) <span className="text-rose-400">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="GRP-INS-TAD"
                    value={newGroupCode}
                    onChange={(e) => setNewGroupCode(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400 font-mono"
                  />
                </div>
              </div>

              {/* Accounting Account Link */}
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center gap-1.5 text-amber-300 font-semibold text-xs">
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>الربط مع دليل الحسابات في النظام المحاسبي</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 text-[11px] mb-1">رقم الحساب المحاسبي</label>
                    <input
                      type="text"
                      required
                      value={newGroupAccountNum}
                      onChange={(e) => setNewGroupAccountNum(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white outline-none focus:border-teal-400 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 text-[11px] mb-1">اسم الحساب المحاسبي</label>
                    <input
                      type="text"
                      required
                      value={newGroupAccountName}
                      onChange={(e) => setNewGroupAccountName(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white outline-none focus:border-teal-400"
                    />
                  </div>
                </div>
              </div>

              {/* DYNAMIC FIELDS PER CATEGORY */}
              {newGroupCategory === 'تأمين صحي' && (
                <div className="p-3.5 rounded-2xl bg-teal-950/40 border border-teal-500/30 space-y-3">
                  <div className="text-teal-300 font-bold flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>تخصيص حقول وثيقة التأمين الصحي</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-300 text-[11px] mb-1">الشركة المؤمنة</label>
                      <select
                        value={newGroupInsCoLinked}
                        onChange={(e) => setNewGroupInsCoLinked(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400"
                      >
                        {insuranceCompanies.map((co) => (
                          <option key={co.id} value={co.name}>{co.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-300 text-[11px] mb-1">كود الخصم (Discount Code)</label>
                      <input
                        type="text"
                        placeholder="DISC-TAD-20"
                        value={newGroupDiscountCode}
                        onChange={(e) => setNewGroupDiscountCode(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400 font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-300 text-[11px] mb-1">نسبة الخصم المعتمدة (%)</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={newGroupDiscountPercent}
                        onChange={(e) => setNewGroupDiscountPercent(Number(e.target.value))}
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white outline-none font-mono-numbers"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 text-[11px] mb-1">نسبة التحمل على المريض (%)</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={newGroupCopayPercent}
                        onChange={(e) => setNewGroupCopayPercent(Number(e.target.value))}
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white outline-none font-mono-numbers"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <label className="flex items-center gap-2 cursor-pointer text-slate-300 text-[11px]">
                      <input
                        type="checkbox"
                        checked={newGroupReqApproval}
                        onChange={(e) => setNewGroupReqApproval(e.target.checked)}
                        className="rounded bg-slate-950 border-slate-700 text-teal-500"
                      />
                      <span>إلزامية إدخال رقم وتاريخ الموافقة الطبية عند البيع</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer text-slate-300 text-[11px]">
                      <input
                        type="checkbox"
                        checked={newGroupReqCardNo}
                        onChange={(e) => setNewGroupReqCardNo(e.target.checked)}
                        className="rounded bg-slate-950 border-slate-700 text-teal-500"
                      />
                      <span>إلزامية إدخال الرقم التأميني للبطاقة (Insurance ID)</span>
                    </label>
                  </div>
                </div>
              )}

              {newGroupCategory === 'دفعات وأقساط' && (
                <div className="p-3.5 rounded-2xl bg-amber-950/30 border border-amber-500/30 space-y-3">
                  <div className="text-amber-300 font-bold flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    <span>تخصيص سياسة الأقساط والدفعات</span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-300 text-[11px] mb-1">الحد الأقصى للأشهر</label>
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={newGroupMaxMonths}
                        onChange={(e) => setNewGroupMaxMonths(Number(e.target.value))}
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white outline-none font-mono-numbers"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 text-[11px] mb-1">الدفعة الأولى الأدنى (%)</label>
                      <input
                        type="number"
                        min={10}
                        max={90}
                        value={newGroupDownPayment}
                        onChange={(e) => setNewGroupDownPayment(Number(e.target.value))}
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white outline-none font-mono-numbers"
                      />
                    </div>
                  </div>
                </div>
              )}

              {newGroupCategory === 'آجل / حسابات مدينة' && (
                <div className="p-3.5 rounded-2xl bg-blue-950/30 border border-blue-500/30 space-y-3">
                  <div className="text-blue-300 font-bold flex items-center gap-1.5">
                    <FileText className="w-4 h-4" />
                    <span>تخصيص سقف الائتمان للحسابات الآجلة</span>
                  </div>

                  <div>
                    <label className="block text-slate-300 text-[11px] mb-1">سقف الائتمان المالي (ريال يمني)</label>
                    <input
                      type="number"
                      min={10000}
                      step={10000}
                      value={newGroupCreditLimit}
                      onChange={(e) => setNewGroupCreditLimit(Number(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white outline-none font-mono-numbers"
                    />
                  </div>
                </div>
              )}

              {/* Description */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">وصف المجموعة وملاحظاتها</label>
                <input
                  type="text"
                  placeholder="ملاحظات توضيحية حول فئة العملاء وسياسة الصرف..."
                  value={newGroupDesc}
                  onChange={(e) => setNewGroupDesc(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-semibold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-500 text-slate-950 font-bold hover:bg-teal-400 transition-all shadow-md"
                >
                  حفظ مجموعة العملاء
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
};
