import {
  Menu,
  Building2,
  Wifi,
  WifiOff,
  Download,
  Plus,
  ShieldCheck,
  Search,
  Bell,
  ShieldAlert,
  Coins,
  FileSpreadsheet,
  Lock,
  KeyRound
} from 'lucide-react';
import { AppNavTab, BranchItem, CenterInfo, UserRole, CurrencyCode, AuthUserSession } from '../../types';

interface AppHeaderProps {
  currentTab: AppNavTab;
  center: CenterInfo;
  branches: BranchItem[];
  selectedBranchId: string;
  onSelectBranch: (branchId: string) => void;
  currentUserRole: UserRole;
  isOnline: boolean;
  isInstallable: boolean;
  onOpenPWAInstall: () => void;
  onOpenMobileMenu: () => void;
  onPrimaryAction?: () => void;
  primaryActionLabel?: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchPlaceholder?: string;
  alertsCount?: number;
  onOpenAuditModal?: () => void;
  activeCurrency?: CurrencyCode;
  onOpenCurrencyModal?: () => void;
  pendingSyncCount?: number;
  onOpenGoogleSheetsModal?: () => void;
  labOrdersOverdueCount?: number;
  onOpenLabOrdersModal?: () => void;
  onQuickLock?: () => void;
  onRequestSupervisor?: () => void;
  authSession?: AuthUserSession;
  onOpenAuthModal?: () => void;
  onOpenEndOfDayModal?: () => void;
  onOpenStaffChat?: () => void;
  staffChatCount?: number;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  currentTab,
  center,
  branches,
  selectedBranchId,
  onSelectBranch,
  currentUserRole,
  isOnline,
  isInstallable,
  onOpenPWAInstall,
  onOpenMobileMenu,
  onPrimaryAction,
  primaryActionLabel,
  searchQuery,
  onSearchChange,
  searchPlaceholder = 'بحث سريع...',
  alertsCount = 0,
  onOpenAuditModal,
  activeCurrency = 'YER',
  onOpenCurrencyModal,
  pendingSyncCount = 0,
  onOpenGoogleSheetsModal,
  labOrdersOverdueCount = 0,
  onOpenLabOrdersModal,
  onQuickLock,
  onRequestSupervisor,
  authSession,
  onOpenAuthModal,
  onOpenEndOfDayModal,
  onOpenStaffChat,
  staffChatCount = 0
}) => {
  const isBranchLocked = currentUserRole === 'sales' || authSession?.role === 'sales';

  const tabTitles: Record<AppNavTab, { title: string; subtitle: string }> = {
    sales: {
      title: 'المبيعات والفواتير (نقداً • آجل • تأمين)',
      subtitle: 'مخصصة بالكامل لإنشاء وإدارة فواتير المبيعات وسندات القبض ومطالبات التأمين'
    },
    suppliers: {
      title: 'الموردون والمشتريات',
      subtitle: 'إدارة الموردين وعمليات التوريد والمشتريات وتتبع الأرصدة وسندات الصرف'
    },
    expenses: {
      title: 'المصروفات التشغيلية البحتة',
      subtitle: 'مخصصة للمصروفات التشغيلية (إيجارات، رواتب، ونثريات ورشة) وخالية تماماً من فواتير المبيعات'
    },
    dashboard: {
      title: 'لوحة التحكم والملخصات المالية',
      subtitle: 'عرض مؤشرات الأداء والملخصات المالية السريعة وحركة الصناديق'
    },
    settings: {
      title: 'الإعدادات والصلاحيات وإدارة الصناديق',
      subtitle: 'مصفوفة الصلاحيات، إدارة الصناديق/البنوك، وإضافة الموردين والموظفين وبنود المصروفات'
    },
    insurance: {
      title: 'التأمين الطبي والمطالبات',
      subtitle: 'كشوفات المطالبات المعتمدة وأرقام الموافقات'
    },
    customers: {
      title: 'العملاء والفحوصات الطبية',
      subtitle: 'سجلات المرضى وفحوصات النظر والسمع'
    },
    branches: {
      title: 'الفروع والصناديق والبنوك',
      subtitle: 'إدارة الصناديق النقدية والحسابات المصرفية'
    },
    staff: {
      title: 'الموظفون والرواتب والسلف',
      subtitle: 'سجلات العاملين والورديات والسلف'
    }
  };

  const currentMeta = tabTitles[currentTab];

  return (
    <header className="sticky top-0 z-30 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-3 sm:px-6 py-3 select-none">
      <div className="flex items-center justify-between gap-3">
        {/* Right Section: Mobile Hamburger, Logo Box & Page Title */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition cursor-pointer shrink-0"
            aria-label="فتح القائمة الرئيسية"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-tr from-sky-500 via-teal-400 to-emerald-400 p-0.5 shrink-0 shadow-md shadow-sky-900/30 overflow-hidden">
            <img
              src="/src/assets/images/sada_optics_logo_1794865816235.jpg"
              alt={center.name || 'صدى للبصريات والسمعيات'}
              className="w-full h-full object-cover rounded-[14px] bg-slate-950"
              referrerPolicy="no-referrer"
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="hidden md:inline-block px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-500/30 text-sky-300 text-[10px] font-black shrink-0">
                {center.shortName || 'صدى للبصريات'}
              </span>
              <h2 className="text-xs sm:text-base font-black text-white truncate flex items-center gap-1.5">
                <span className="sm:hidden text-sky-300">{center.shortName || 'صدى للبصريات'} ·</span>
                <span className="truncate">{currentMeta.title}</span>
              </h2>
            </div>
            <p className="text-[11px] text-slate-400 truncate hidden sm:block">
              {currentMeta.subtitle} • {center.phone}{center.whatsapp ? ` / ${center.whatsapp}` : ''}
            </p>
          </div>
        </div>

        {/* Center / Search Input (Desktop) */}
        <div className="hidden md:flex items-center flex-1 max-w-xs relative mx-2">
          <Search className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pr-9 pl-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500 transition"
          />
        </div>

        {/* Left Section: Multi-Branch Selector & Action Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Multi-Branch Filter Dropdown with Branch Isolation for Cashiers */}
          <div className="relative flex items-center">
            <Building2 className="w-3.5 h-3.5 text-sky-400 absolute right-2.5 pointer-events-none" />
            <select
              value={selectedBranchId}
              disabled={isBranchLocked}
              onChange={(e) => onSelectBranch(e.target.value)}
              className={`bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-xl pr-8 pl-3 py-1.5 text-xs text-slate-200 font-semibold focus:outline-none focus:border-sky-500 transition cursor-pointer appearance-none text-right max-w-[140px] sm:max-w-none ${
                isBranchLocked ? 'opacity-70 cursor-not-allowed border-amber-500/30' : ''
              }`}
              title={isBranchLocked ? '🔒 الفرع مقيد بحساب الكاشير لمنع تقاطع البيانات' : 'تصفية حسب فرع المركز'}
            >
              {!isBranchLocked && <option value="all">جميع فروع صنعاء (الكل)</option>}
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {/* Currency Switcher & Rates Button */}
          {onOpenCurrencyModal && (
            <button
              onClick={onOpenCurrencyModal}
              className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-500/50 hover:bg-slate-900 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer text-amber-400 shrink-0"
              title="إدارة العملات (ر.ي / ر.س / $) وتعديل أسعار الصرف يدوياً"
            >
              <Coins className="w-3.5 h-3.5" />
              <span className="font-mono">{activeCurrency === 'YER' ? 'ر.ي' : activeCurrency === 'SAR' ? 'ر.س' : '$'}</span>
              <span className="hidden xl:inline text-[10px] text-slate-400 font-normal">سعر الصرف</span>
            </button>
          )}

          {/* Google Sheets & Offline Sync Button */}
          {onOpenGoogleSheetsModal && (
            <button
              onClick={onOpenGoogleSheetsModal}
              className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-emerald-500/50 hover:bg-slate-900 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer text-emerald-400 shrink-0"
              title="مزامنة جدول بيانات جوجل المركزي (Offline-First Sync)"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden xl:inline">جدول جوجل</span>
              {pendingSyncCount > 0 && (
                <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.2 rounded-full font-mono font-bold animate-pulse">
                  {pendingSyncCount}
                </span>
              )}
            </button>
          )}

          {/* External Rx Lab Orders Button with Overdue Alert Badge */}
          {onOpenLabOrdersModal && (
            <button
              onClick={onOpenLabOrdersModal}
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 ${
                labOrdersOverdueCount > 0
                  ? 'bg-rose-500/15 border-rose-500/40 text-rose-300 hover:bg-rose-500/25 animate-pulse'
                  : 'bg-slate-950 border-slate-800 hover:border-teal-500/50 hover:bg-slate-900 text-teal-400'
              }`}
              title="طلبيات تصنيع العدسات بالمعامل الخارجية ومتابعة مواعيد التسليم"
            >
              <span>🔬</span>
              <span className="hidden lg:inline">طلبيات المعامل</span>
              {labOrdersOverdueCount > 0 && (
                <span className="text-[10px] bg-rose-600 text-white px-1.5 py-0.2 rounded-full font-mono font-black">
                  {labOrdersOverdueCount} متأخر
                </span>
              )}
            </button>
          )}

          {/* Staff Internal Chat & Smart Bot Button */}
          {onOpenStaffChat && (
            <button
              type="button"
              onClick={onOpenStaffChat}
              className="relative px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-sky-600/20 to-teal-500/20 border border-sky-500/40 hover:border-sky-400 text-sky-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 active:scale-95"
              title="دردشة الموظفين، استفسار توفر الإطارات بالصور، وبوت صدى التفاعلي"
            >
              <span>💬</span>
              <span className="hidden xl:inline">دردشة الفريق والـ Bot</span>
              {staffChatCount > 0 && (
                <span className="text-[10px] bg-sky-500 text-white px-1.5 py-0.2 rounded-full font-mono font-bold">
                  {staffChatCount}
                </span>
              )}
            </button>
          )}

          {/* Smart Control & Audit Alerts Bell */}
          {onOpenAuditModal && (
            <button
              onClick={onOpenAuditModal}
              className={`relative p-2 rounded-xl border text-xs font-bold transition cursor-pointer shrink-0 ${
                alertsCount > 0
                  ? 'bg-amber-500/15 border-amber-500/30 text-amber-300 hover:bg-amber-500/25'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
              }`}
              title="الآلية الرقابية الذكية ونظام التنبيهات"
            >
              <Bell className="w-4 h-4" />
              {alertsCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-rose-500 text-white font-mono text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold animate-pulse">
                  {alertsCount}
                </span>
              )}
            </button>
          )}

          {/* End-of-Day Shift Close & Sync Button */}
          {onOpenEndOfDayModal && (
            <button
              type="button"
              onClick={onOpenEndOfDayModal}
              className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-600/20 to-orange-600/20 border border-amber-500/40 hover:bg-amber-600/30 text-amber-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 active:scale-95 shadow-sm"
              title="إغلاق وترحيل نهاية الدوام اليومي ومطابقة الصندوق مع Google Sheets"
            >
              <span>🌙</span>
              <span className="hidden md:inline">إغلاق وترحيل الدوام</span>
            </button>
          )}

          {/* User Account / RBAC Status Badge & Switcher */}
          {onOpenAuthModal && (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 active:scale-95 ${
                authSession?.role === 'admin'
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25'
                  : 'bg-amber-500/15 border-amber-500/30 text-amber-300 hover:bg-amber-500/25'
              }`}
              title="إدارة الحساب وتسجيل الدخول المعتمد وتحديد الصلاحيات"
            >
              <span>{authSession?.role === 'admin' ? '👑' : '💼'}</span>
              <span className="hidden xl:inline max-w-[120px] truncate">
                {authSession?.name.split(' ')[0] || 'الحساب'}
              </span>
              <span className="text-[10px] bg-slate-900/80 px-1 py-0.2 rounded font-mono font-normal hidden lg:inline">
                {authSession?.role === 'admin' ? 'مدير عام' : 'كاشير'}
              </span>
            </button>
          )}

          {/* Network Indicator */}
          <div
            title={isOnline ? 'النظام متصل بالإنترنت' : 'وضع غير متصل (أوفلاين)'}
            className={`p-1.5 rounded-xl border text-[11px] hidden sm:flex items-center gap-1 transition ${
              isOnline
                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
                : 'bg-amber-500/10 border-amber-500/25 text-amber-400'
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5 animate-pulse" />}
          </div>

          {/* Install PWA Button if available */}
          {isInstallable && (
            <button
              onClick={onOpenPWAInstall}
              className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 text-sky-400 border border-sky-500/30 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0"
              title="تثبيت التطبيق على الجهاز"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">تثبيت التطبيق</span>
            </button>
          )}

          {/* Primary View Action Button */}
          {onPrimaryAction && primaryActionLabel && (
            <button
              onClick={onPrimaryAction}
              className="py-1.5 px-3 sm:px-4 bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-500 hover:to-teal-400 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md shadow-sky-600/20 transition cursor-pointer active:scale-95 shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>{primaryActionLabel}</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Search Bar Row */}
      <div className="md:hidden mt-2 relative">
        <Search className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pr-9 pl-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500 transition"
        />
      </div>
    </header>
  );
};
