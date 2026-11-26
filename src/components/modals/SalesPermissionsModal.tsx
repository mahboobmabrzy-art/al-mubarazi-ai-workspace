import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  X,
  FileText,
  Camera,
  Receipt,
  TrendingUp,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Save,
  Users,
  Building2,
  FolderTree
} from 'lucide-react';
import { storageService } from '../../services/storageService';

export interface SalesStaffPermissions {
  // Tab 1: إدخال الفواتير
  canEnterInvoiceData: boolean;
  canAttachInvoicePhoto: boolean;
  canViewOnlyAssignedInvoices: boolean;

  // Tab 2: السندات
  canIssueReceiptVouchers: boolean;
  canPrintThermalVoucher: boolean;
  canShareVoucherWhatsapp: boolean;

  // Tab 3: الحركة اليومية
  canRecordDailyIncome: boolean;
  canRecordDailyExpenses: boolean;
  canCloseCashShift: boolean;
}

export const DEFAULT_SALES_PERMISSIONS: SalesStaffPermissions = {
  canEnterInvoiceData: true,
  canAttachInvoicePhoto: true,
  canViewOnlyAssignedInvoices: true,
  canIssueReceiptVouchers: true,
  canPrintThermalVoucher: true,
  canShareVoucherWhatsapp: false,
  canRecordDailyIncome: true,
  canRecordDailyExpenses: true,
  canCloseCashShift: false
};

interface SalesPermissionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPermissions?: SalesStaffPermissions;
  onSavePermissions: (updated: SalesStaffPermissions) => void;
  staffName?: string;
  isManager: boolean;
}

export const SalesPermissionsModal: React.FC<SalesPermissionsModalProps> = ({
  isOpen,
  onClose,
  currentPermissions = DEFAULT_SALES_PERMISSIONS,
  onSavePermissions,
  staffName = 'موظف المبيعات',
  isManager
}) => {
  const liveCenter = storageService.getCenterInfo();
  const [activeTab, setActiveTab] = useState<'invoices' | 'vouchers' | 'daily_movement'>('invoices');
  const [perms, setPerms] = useState<SalesStaffPermissions>(currentPermissions);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [showUnsavedConfirm, setShowUnsavedConfirm] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPerms(currentPermissions);
      setSaveSuccess(false);
      setShowUnsavedConfirm(false);
    }
  }, [isOpen, currentPermissions]);

  if (!isOpen) return null;

  const isDirty = JSON.stringify(perms) !== JSON.stringify(currentPermissions);

  const handleToggle = (key: keyof SalesStaffPermissions) => {
    if (!isManager) return;
    setSaveSuccess(false);
    setPerms((prev) => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handleSave = () => {
    onSavePermissions(perms);
    setSaveSuccess(true);
    setShowUnsavedConfirm(false);
  };

  const handleRequestClose = () => {
    if (isDirty) {
      setShowUnsavedConfirm(true);
      return;
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200"
      style={{ touchAction: 'auto' }}
    >
      <div
        className="bg-slate-900 border border-slate-700/80 rounded-3xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden text-right"
        dir="rtl"
      >
        {/* Pinned Sticky Top Bar with (← رجوع) & (×) Close Button */}
        <div className="shrink-0 sticky top-0 z-30 flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-slate-900/98 backdrop-blur-md gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={handleRequestClose}
              className="py-1.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold transition cursor-pointer flex items-center gap-1 active:scale-95 border border-slate-700/60 shrink-0 touch-manipulation"
              title="رجوع / إغلاق"
            >
              <span>← رجوع</span>
            </button>
            <div className="p-2 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/30 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2 truncate">
                <span>إدارة صلاحيات موظفي المبيعات الحية</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                تخصيص صلاحيات العمليات لـ: <span className="text-amber-300 font-bold">{staffName}</span>
              </p>
            </div>
          </div>

          {/* Top Close Button (X) */}
          <button
            type="button"
            onClick={handleRequestClose}
            className="w-8 h-8 flex items-center justify-center rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-bold transition cursor-pointer text-sm shrink-0 touch-manipulation"
            title="إغلاق النافذة"
            aria-label="إغلاق"
          >
            ×
          </button>
        </div>

        {/* Unsaved Changes Confirmation Banner */}
        {showUnsavedConfirm && (
          <div className="shrink-0 px-4 sm:px-5 py-3 bg-amber-950/95 border-b border-amber-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="font-bold text-amber-200">
              ⚠️ يوجد تعديلات غير محفوظة في الصلاحيات. هل تريد تجاهلها والخروج؟
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowUnsavedConfirm(false)}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
              >
                ↩️ البقاء للحفظ
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowUnsavedConfirm(false);
                  onClose();
                }}
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
              >
                🗑️ تجاهل والخروج
              </button>
            </div>
          </div>
        )}

        {/* Manager Exclusive Safeguard Notice */}
        <div className="shrink-0 px-4 sm:px-5 py-2.5 bg-sky-950/40 border-b border-sky-800/30 flex items-center justify-between text-xs text-sky-200">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-sky-400 shrink-0" />
            <span>
              <strong>تنبيه رقابي:</strong> صلاحيات إضافة/تعديل المستخدمين، الفروع ومجموعات العملاء حصرية للمدير فقط.
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Users className="w-3.5 h-3.5" />
            <Building2 className="w-3.5 h-3.5" />
            <FolderTree className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Tabs Navigation */}
        <div className="shrink-0 flex items-center border-b border-slate-800 bg-slate-950/50 px-4 sm:px-5 pt-2 gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('invoices')}
            className={`py-3 px-4 font-bold text-xs rounded-t-2xl border-b-2 flex items-center gap-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'invoices'
                ? 'border-sky-500 text-sky-400 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>1. إدخال الفواتير وتصويرها</span>
          </button>

          <button
            onClick={() => setActiveTab('vouchers')}
            className={`py-3 px-4 font-bold text-xs rounded-t-2xl border-b-2 flex items-center gap-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'vouchers'
                ? 'border-teal-500 text-teal-400 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>2. سندات القبض والتحصيل</span>
          </button>

          <button
            onClick={() => setActiveTab('daily_movement')}
            className={`py-3 px-4 font-bold text-xs rounded-t-2xl border-b-2 flex items-center gap-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'daily_movement'
                ? 'border-amber-500 text-amber-400 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>3. الحركة اليومية والصندوق</span>
          </button>
        </div>

        {/* Tabs Content Area */}
        <div
          className="p-4 sm:p-6 overflow-auto flex-1 space-y-4"
          style={{ touchAction: 'auto', WebkitOverflowScrolling: 'touch' }}
        >
          {/* TAB 1: إدخال الفواتير */}
          {activeTab === 'invoices' && (
            <div className="space-y-3 animate-in fade-in">
              <div className="text-xs text-slate-400 mb-2">
                تحديد نطاق تدفق عمل فواتير المبيعات الخاصة بموظف المبيعات لـ {liveCenter.shortName || liveCenter.name}:
              </div>

              {/* Perm 1: إدخال بيانات الفاتورة فقط */}
              <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 hover:border-slate-700 transition cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={perms.canEnterInvoiceData}
                  disabled={!isManager}
                  onChange={() => handleToggle('canEnterInvoiceData')}
                  className="mt-1 w-4 h-4 rounded text-sky-600 focus:ring-sky-500 bg-slate-900 border-slate-700 cursor-pointer"
                />
                <div className="flex-1">
                  <div className="font-bold text-white text-xs sm:text-sm flex items-center justify-between">
                    <span>إدخال بيانات الفاتورة فقط (إنشاء وحفظ)</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full ${perms.canEnterInvoiceData ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                      {perms.canEnterInvoiceData ? 'مفعل' : 'معطل'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    يتيح للموظف إدخال أصناف النظارات أو السماعات الطبية واحتساب المجموع دون صلاحية حذف الفواتير المعتمدة.
                  </p>
                </div>
              </label>

              {/* Perm 2: إرفاق وتصوير صورة الفاتورة للعميل */}
              <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 hover:border-slate-700 transition cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={perms.canAttachInvoicePhoto}
                  disabled={!isManager}
                  onChange={() => handleToggle('canAttachInvoicePhoto')}
                  className="mt-1 w-4 h-4 rounded text-sky-600 focus:ring-sky-500 bg-slate-900 border-slate-700 cursor-pointer"
                />
                <div className="flex-1">
                  <div className="font-bold text-white text-xs sm:text-sm flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-sky-400" />
                      <span>إرفاق وتصوير صورة الفاتورة للعميل</span>
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full ${perms.canAttachInvoicePhoto ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                      {perms.canAttachInvoicePhoto ? 'مفعل' : 'معطل'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    السماح بالتقاط صورة عبر كاميرا الجهاز أو رفع ملف الفاتورة الموقعة أو كرت الضمان وأرشفتها بسجل العميل.
                  </p>
                </div>
              </label>

              {/* Perm 3: حصر المعاينة في فواتير الفرع الحالي */}
              <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 hover:border-slate-700 transition cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={perms.canViewOnlyAssignedInvoices}
                  disabled={!isManager}
                  onChange={() => handleToggle('canViewOnlyAssignedInvoices')}
                  className="mt-1 w-4 h-4 rounded text-sky-600 focus:ring-sky-500 bg-slate-900 border-slate-700 cursor-pointer"
                />
                <div className="flex-1">
                  <div className="font-bold text-white text-xs sm:text-sm flex items-center justify-between">
                    <span>تقييد العرض بفواتير الفرع المسند إليه فقط</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full ${perms.canViewOnlyAssignedInvoices ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                      {perms.canViewOnlyAssignedInvoices ? 'مفعل' : 'معطل'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    منع تصفح فواتير الفروع الأخرى أو الفروع الإدارية للحفاظ على سرية البيانات.
                  </p>
                </div>
              </label>
            </div>
          )}

          {/* TAB 2: السندات */}
          {activeTab === 'vouchers' && (
            <div className="space-y-3 animate-in fade-in">
              <div className="text-xs text-slate-400 mb-2">
                صلاحيات تحصيل المبالغ وإصدار سندات القبض النقدية والبنكية:
              </div>

              {/* Perm 1: توصيل وإصدار سندات القبض */}
              <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 hover:border-slate-700 transition cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={perms.canIssueReceiptVouchers}
                  disabled={!isManager}
                  onChange={() => handleToggle('canIssueReceiptVouchers')}
                  className="mt-1 w-4 h-4 rounded text-teal-600 focus:ring-teal-500 bg-slate-900 border-slate-700 cursor-pointer"
                />
                <div className="flex-1">
                  <div className="font-bold text-white text-xs sm:text-sm flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Receipt className="w-4 h-4 text-teal-400" />
                      <span>توصيل وإصدار سندات القبض المباشرة</span>
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full ${perms.canIssueReceiptVouchers ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                      {perms.canIssueReceiptVouchers ? 'مفعل' : 'معطل'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    إصدار سند قبض للمبالغ الواصلة نقداً بصندوق الفرع أو عبر الإيداع البنكي مع خصم المتبقي من الفاتورة.
                  </p>
                </div>
              </label>

              {/* Perm 2: طباعة السند الحراري */}
              <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 hover:border-slate-700 transition cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={perms.canPrintThermalVoucher}
                  disabled={!isManager}
                  onChange={() => handleToggle('canPrintThermalVoucher')}
                  className="mt-1 w-4 h-4 rounded text-teal-600 focus:ring-teal-500 bg-slate-900 border-slate-700 cursor-pointer"
                />
                <div className="flex-1">
                  <div className="font-bold text-white text-xs sm:text-sm flex items-center justify-between">
                    <span>طباعة السند والفاتورة على الطابعة الحرارية (80mm)</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full ${perms.canPrintThermalVoucher ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                      {perms.canPrintThermalVoucher ? 'مفعل' : 'معطل'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    طباعة إيصال التسليم الفوري للعميل موضحاً المبلغ الكلي، الواصل، والمتبقي.
                  </p>
                </div>
              </label>

              {/* Perm 3: إشعارات الواتساب (محظورة على موظف المبيعات بموجب سياسة المركز) */}
              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-950/60 border border-rose-500/30 opacity-85 select-none">
                <input
                  type="checkbox"
                  checked={false}
                  disabled
                  readOnly
                  className="mt-1 w-4 h-4 rounded bg-slate-900 border-slate-700 cursor-not-allowed"
                />
                <div className="flex-1">
                  <div className="font-bold text-white text-xs sm:text-sm flex items-center justify-between">
                    <span>🚫 إرسال إشعارات وتقارير الواتساب ({liveCenter.whatsapp || liveCenter.phone})</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold">
                      ممنوع على المبيعات
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    تم إيقاف كافة إشعارات الواتساب التلقائية واليدوية لموظف المبيعات حصراً حسب سياسة الصلاحيات الصارمة.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: الحركة اليومية */}
          {activeTab === 'daily_movement' && (
            <div className="space-y-3 animate-in fade-in">
              <div className="text-xs text-slate-400 mb-2">
                صلاحيات قيد حركات الصندوق اليومية والإيرادات والمصروفات:
              </div>

              {/* Perm 1: تسجيل الإيرادات والدخل */}
              <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 hover:border-slate-700 transition cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={perms.canRecordDailyIncome}
                  disabled={!isManager}
                  onChange={() => handleToggle('canRecordDailyIncome')}
                  className="mt-1 w-4 h-4 rounded text-amber-600 focus:ring-amber-500 bg-slate-900 border-slate-700 cursor-pointer"
                />
                <div className="flex-1">
                  <div className="font-bold text-white text-xs sm:text-sm flex items-center justify-between">
                    <span>تسجيل الحركة اليومية (الإيرادات والدخل اليومي)</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full ${perms.canRecordDailyIncome ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                      {perms.canRecordDailyIncome ? 'مفعل' : 'معطل'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    قيد المقبوضات المباشرة والإيرادات المتنوعة بصندوق الفرع مع التوريد اليومي.
                  </p>
                </div>
              </label>

              {/* Perm 2: تسجيل المصروفات */}
              <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 hover:border-slate-700 transition cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={perms.canRecordDailyExpenses}
                  disabled={!isManager}
                  onChange={() => handleToggle('canRecordDailyExpenses')}
                  className="mt-1 w-4 h-4 rounded text-amber-600 focus:ring-amber-500 bg-slate-900 border-slate-700 cursor-pointer"
                />
                <div className="flex-1">
                  <div className="font-bold text-white text-xs sm:text-sm flex items-center justify-between">
                    <span>تسجيل المصروفات النثرية اليومية للفرع</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full ${perms.canRecordDailyExpenses ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                      {perms.canRecordDailyExpenses ? 'مفعل' : 'معطل'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    قيد فواتير النثريات والمشتريات التشغيلية الصغيرة من صندوق الفرع مع بيان السبب.
                  </p>
                </div>
              </label>

              {/* Perm 3: إغلاق الوردية */}
              <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 hover:border-slate-700 transition cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={perms.canCloseCashShift}
                  disabled={!isManager}
                  onChange={() => handleToggle('canCloseCashShift')}
                  className="mt-1 w-4 h-4 rounded text-amber-600 focus:ring-amber-500 bg-slate-900 border-slate-700 cursor-pointer"
                />
                <div className="flex-1">
                  <div className="font-bold text-white text-xs sm:text-sm flex items-center justify-between">
                    <span>إغلاق وردية الكاشير وتوريد العهدة</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full ${perms.canCloseCashShift ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                      {perms.canCloseCashShift ? 'مفعل' : 'معطل'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    مطابقة النقد الفعلي بالصندوق مع حركة النظام ورفع تقرير الإغلاق لمدير المركز.
                  </p>
                </div>
              </label>
            </div>
          )}
        </div>

        {/* Modal Footer with Live Save Action */}
        <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-950/80 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-400 text-center sm:text-right">
            {!isManager ? (
              <span className="text-rose-400 flex items-center gap-1">
                <Lock className="w-3.5 h-3.5" />
                وضع القراءة فقط: يلزم دخول المدير لحفظ تعديل الصلاحيات
              </span>
            ) : (
              <span className="text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                يتم تحديث حالة الدخول فوراً عند حفظ المدير
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={handleRequestClose}
              className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer border border-slate-700 flex items-center gap-1.5 active:scale-95"
            >
              <span>← إغلاق أو رجوع</span>
            </button>

            {isManager && (
              <button
                type="button"
                onClick={handleSave}
                disabled={!isDirty && saveSuccess}
                className="py-2.5 px-6 rounded-xl bg-gradient-to-r from-amber-600 via-amber-500 to-teal-500 hover:from-amber-500 hover:to-teal-400 text-white text-xs font-black shadow-lg shadow-amber-600/20 transition cursor-pointer flex items-center gap-2 active:scale-95 disabled:opacity-70"
              >
                {saveSuccess && !isDirty ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>تم الحفظ بنجاح!</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>حفظ التغييرات</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
