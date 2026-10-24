import React, { useState } from 'react';
import {
  Settings,
  ShieldCheck,
  Building2,
  Phone,
  MessageCircle,
  RotateCcw,
  CheckCircle2,
  Lock,
  UserCheck,
  HelpCircle,
  Sparkles,
  DollarSign
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { CenterInfo, UserRole } from '../../types';
import {
  SalesPermissionsModal,
  SalesStaffPermissions,
  DEFAULT_SALES_PERMISSIONS
} from '../modals/SalesPermissionsModal';

interface SettingsRolesViewProps {
  center: CenterInfo;
  currentUserRole: UserRole;
  onChangeUserRole: (role: UserRole) => void;
  onUpdateCenterInfo: (info: CenterInfo) => void;
  onResetDefaults: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const SettingsRolesView: React.FC<SettingsRolesViewProps> = ({
  center,
  currentUserRole,
  onChangeUserRole,
  onUpdateCenterInfo,
  onResetDefaults,
  onShowToast
}) => {
  const [centerName, setCenterName] = useState(center.name);
  const [centerAddress, setCenterAddress] = useState(center.address);
  const [centerPhone, setCenterPhone] = useState(center.phone);
  const [centerWhatsapp, setCenterWhatsapp] = useState(center.whatsapp);
  const [workingHours, setWorkingHours] = useState(center.workingHours);

  const [showResetConfirmModal, setShowResetConfirmModal] = useState(false);
  const [showSalesPermsModal, setShowSalesPermsModal] = useState(false);
  const [salesPermissions, setSalesPermissions] = useState<SalesStaffPermissions>(() => {
    try {
      const saved = localStorage.getItem('sada_sales_permissions');
      return saved ? JSON.parse(saved) : DEFAULT_SALES_PERMISSIONS;
    } catch {
      return DEFAULT_SALES_PERMISSIONS;
    }
  });

  // Role Matrix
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
      name: centerName,
      address: centerAddress,
      phone: centerPhone,
      whatsapp: centerWhatsapp,
      workingHours
    };
    onUpdateCenterInfo(updated);
    onShowToast('تم تحديث بيانات المركز بنجاح', 'success');
  };

  return (
    <div className="space-y-6 text-right">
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
            className="py-2 px-3.5 bg-gradient-to-r from-amber-600 to-teal-500 hover:from-amber-500 hover:to-teal-400 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-2 transition cursor-pointer active:scale-95 self-start sm:self-auto"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>إدارة صلاحيات موظفي المبيعات الحية (المبرزي)</span>
          </button>
        </div>

        <p className="text-xs text-slate-400">
          اختر الصلاحية أدناه لمعاينة وتجربة واجهة النظام كما تظهر لكل فئة من موظفي المركز (مدير عام، مدير فرع، مبيعات، فني ورشة):
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {ROLES_INFO.map((r) => {
            const isSelected = currentUserRole === r.role;
            return (
              <div
                key={r.role}
                onClick={() => {
                  onChangeUserRole(r.role);
                  onShowToast(`تم تبديل الصلاحية النشطة إلى: ${r.name}`, 'info');
                }}
                className={`p-4 rounded-2xl border transition cursor-pointer flex flex-col justify-between space-y-3 ${
                  isSelected
                    ? 'bg-sky-950/30 border-sky-500 shadow-md shadow-sky-600/10'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-white text-sm flex items-center gap-1.5">
                      {isSelected && <CheckCircle2 className="w-4 h-4 text-sky-400" />}
                      <span>{r.name}</span>
                    </span>
                    <Badge variant={r.badgeColor as any}>
                      {isSelected ? 'الصلاحية النشطة حالياً' : 'انقر للتبديل'}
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
              </div>
            );
          })}
        </div>
      </div>

      {/* Center Details & WhatsApp Setup */}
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
              <label className="block text-slate-300 font-semibold mb-1">اسم المركز الرسمي:</label>
              <input
                type="text"
                value={centerName}
                onChange={(e) => setCenterName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-bold"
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
              <label className="block text-slate-300 font-semibold mb-1">رقم الواتساب الرسمي (967770375650):</label>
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
              حفظ التعديلات
            </button>
          </div>
        </form>
      </div>

      {/* System Defaults & Reset */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-4 sm:p-5 flex items-center justify-between gap-4">
        <div>
          <h4 className="font-bold text-white text-sm">استعادة البيانات الافتراضية للنظام</h4>
          <p className="text-xs text-slate-500 mt-0.5">
            إعادة تهيئة نماذج الفواتير التجريبية والفروع ومجموعات العملاء لنظام المبرزي للبصريات والسمعيات.
          </p>
        </div>

        <button
          onClick={() => {
            if (currentUserRole !== 'admin') {
              onShowToast('عذراً: استعادة ضبط النظام محصورة حصرياً بالمدير العام والمحاسب المالي منعاً لفقدان البيانات', 'error');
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

      {/* Confirmation Modal */}
      {showResetConfirmModal && (
        <Modal
          isOpen={showResetConfirmModal}
          onClose={() => setShowResetConfirmModal(false)}
          title="تأكيد استعادة الضبط الافتراضي"
          maxWidth="sm"
        >
          <div className="space-y-4 text-xs text-right">
            <p className="text-slate-300">
              سيتم إعادة تعيين قاعدة البيانات المحلية لـ (المبرزي للبصريات والسمعيات) إلى حالتها الأولية المعتمدة. هل ترغب بالاستمرار؟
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
        staffName="موظف المبيعات (المبرزي للبصريات والسمعيات)"
        isManager={currentUserRole === 'admin' || currentUserRole === 'branch_manager'}
      />
    </div>
  );
};
