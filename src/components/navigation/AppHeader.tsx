import React, { useRef, useEffect } from 'react';
import {
  Menu,
  Building2,
  Wifi,
  WifiOff,
  Download,
  Plus,
  Search,
  Bell,
  Coins,
  FileSpreadsheet,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';
import { AppNavTab, BranchItem, CenterInfo, UserRole, CurrencyCode, AuthUserSession } from '../../types';
import { CloudSyncState } from '../../services/firestoreSyncService';
import { normalizeRole } from '../../services/securityService';
import brandLogoUrl from '../../assets/brandLogo';

const ADMIN_CORE_TABS: Array<{ id: AppNavTab; label: string; shortLabel: string; icon: string }> = [
  { id: 'sales', label: 'المبيعات والفواتير', shortLabel: 'المبيعات', icon: '🧾' },
  { id: 'expenses', label: 'المصروفات', shortLabel: 'المصروفات', icon: '💸' },
  { id: 'suppliers', label: 'الموردون والمشتريات', shortLabel: 'الموردون', icon: '🚚' },
  { id: 'dashboard', label: 'لوحة التحكم', shortLabel: 'اللوحة', icon: '📊' },
  { id: 'settings', label: 'الإعدادات', shortLabel: 'الإعدادات', icon: '⚙️' }
];

const SALES_CORE_TABS: Array<{ id: AppNavTab; label: string; shortLabel: string; icon: string }> = [
  { id: 'sales', label: 'المبيعات والفواتير', shortLabel: 'المبيعات', icon: '🧾' },
  { id: 'expenses', label: 'المصروفات التشغيلية', shortLabel: 'المصروفات', icon: '💸' },
  { id: 'suppliers', label: 'مشتريات عدسات وإطارات', shortLabel: 'مشتريات', icon: '🚚' },
  { id: 'staff', label: 'سلف الموظفين', shortLabel: 'السلف', icon: '💵' }
];

interface AppHeaderProps {
  currentTab: AppNavTab;
  center: CenterInfo;
  branches: BranchItem[];
  selectedBranchId: string;
  onSelectBranch: (branchId: string) => void;
  currentUserRole: UserRole;
  isOnline: boolean;
  isInstallable: boolean;
  isInstalled?: boolean;
  cloudSyncState?: CloudSyncState;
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
  onOpenDailyExportHub?: () => void;
  labOrdersOverdueCount?: number;
  onOpenLabOrdersModal?: () => void;
  onQuickLock?: () => void;
  onRequestSupervisor?: () => void;
  onReturnToAdmin?: () => void;
  onQuickToggleRole?: () => void;
  authSession?: AuthUserSession;
  onOpenAuthModal?: () => void;
  onOpenEndOfDayModal?: () => void;
  onOpenStaffChat?: () => void;
  staffChatCount?: number;
  onSelectTab: (tab: AppNavTab) => void;
  isReceiptModalOpen?: boolean;
  onOpenBankVoucher?: () => void;
  onOpenDocumentArchive?: () => void;
  documentArchiveCount?: number;
  onOpenBackupModal?: () => void;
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
  isInstalled = false,
  cloudSyncState = 'local',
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
  onOpenDailyExportHub,
  labOrdersOverdueCount = 0,
  onOpenLabOrdersModal,
  onRequestSupervisor,
  onReturnToAdmin,
  onQuickToggleRole,
  authSession,
  onOpenAuthModal,
  onOpenEndOfDayModal,
  onOpenStaffChat,
  staffChatCount = 0,
  onSelectTab,
  isReceiptModalOpen = false,
  onOpenBankVoucher,
  onOpenDocumentArchive,
  documentArchiveCount = 0,
  onOpenBackupModal
}) => {
  const effectiveRole = normalizeRole(currentUserRole);
  const isAdmin = effectiveRole === 'admin';
  const isBranchLocked = !isAdmin;
  const visibleCoreTabs = isAdmin ? ADMIN_CORE_TABS : SALES_CORE_TABS;
  const coreNavScrollRef = useRef<HTMLDivElement>(null);
  const toolsScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const activeBtn = document.getElementById(`nav-${currentTab}`);
    if (activeBtn) {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [currentTab]);

  const activeCoreIndex = visibleCoreTabs.findIndex((t) => t.id === currentTab);

  const handleStepCoreTab = (delta: -1 | 1) => {
    const currentIdx = activeCoreIndex === -1 ? 0 : activeCoreIndex;
    const nextIdx = currentIdx + delta;
    if (nextIdx >= 0 && nextIdx < visibleCoreTabs.length) {
      onSelectTab(visibleCoreTabs[nextIdx].id);
    }
  };

  const scrollToolsStrip = (direction: 'right' | 'left') => {
    const el = toolsScrollRef.current;
    if (!el) return;
    // In RTL containers scrollBy positive scrolls right (towards start), negative scrolls left (towards end)
    el.scrollBy({ left: direction === 'right' ? 180 : -180, behavior: 'smooth' });
  };

  const tabTitles: Record<AppNavTab, { title: string; subtitle: string }> = {
    sales: {
      title: isAdmin ? 'المبيعات والفواتير (نقداً • آجل • تأمين)' : 'المبيعات والفواتير للوردية الحالية',
      subtitle: isAdmin
        ? 'مخصصة بالكامل لإنشاء وإدارة فواتير المبيعات وسندات القبض ومطالبات التأمين'
        : 'إدخال فواتير المبيعات وسندات القبض للوردية الحالية فقط'
    },
    suppliers: {
      title: isAdmin ? 'الموردون والمشتريات' : 'مشتريات العدسات والإطارات',
      subtitle: isAdmin
        ? 'إدارة الموردين وعمليات التوريد والمشتريات وتتبع الأرصدة وسندات الصرف'
        : 'تسجيل فواتير مشتريات العدسات والإطارات للوردية الحالية'
    },
    expenses: {
      title: 'المصروفات التشغيلية البحتة',
      subtitle: 'مخصصة للمصروفات التشغيلية اليومية وخالية تماماً من فواتير المبيعات'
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
      title: isAdmin ? 'الموظفون والرواتب والسلف' : 'سلف الموظفين الشخصية',
      subtitle: isAdmin ? 'سجلات العاملين والورديات والسلف' : 'تسجيل السلف الشخصية اليومية للوردية الحالية'
    }
  };

  const currentMeta = tabTitles[currentTab];

  return (
    <header className="relative md:sticky md:top-0 z-30 bg-slate-900/95 md:backdrop-blur-md border-b border-slate-800 px-3 sm:px-6 py-2.5 sm:py-3 space-y-2 shadow-lg">
      {/* Row 1: Brand, Title, Desktop Search & Key Compact Controls */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition cursor-pointer shrink-0 active:scale-95"
            aria-label="فتح القائمة الرئيسية"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-tr from-sky-500 via-teal-400 to-emerald-400 p-0.5 shrink-0 shadow-md shadow-sky-900/30 overflow-hidden">
            <img
              src={brandLogoUrl}
              alt={center.name || 'المبرزي للبصريات والسمعيات'}
              className="w-full h-full object-cover rounded-[14px] bg-slate-950"
              referrerPolicy="no-referrer"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 min-w-0">
              <span className="hidden md:inline-block px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-500/30 text-sky-300 text-[10px] font-black shrink-0">
                {center.shortName || center.name || 'المبرزي للبصريات'}
              </span>
              <h2 className="text-xs sm:text-base font-black text-white truncate flex items-center gap-1.5">
                <span className="sm:hidden text-sky-300 shrink-0">{center.shortName || center.name || 'المبرزي'} ·</span>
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

        {/* Always-visible end-edge quick status & action icons (uniform across all tabs) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ms-1">
          {isAdmin && onOpenBackupModal && (
            <button
              type="button"
              onClick={onOpenBackupModal}
              title="تصدير أو استعادة النسخة الاحتياطية الكاملة (JSON)"
              className="h-9 min-w-[36px] px-2 sm:px-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-[10px] sm:text-xs font-bold flex items-center justify-center gap-1 transition shrink-0 cursor-pointer active:scale-95"
            >
              <span className="leading-none">💾</span>
              <span className="hidden sm:inline">نسخ احتياطي</span>
            </button>
          )}

          {onOpenAuditModal && (
            <button
              type="button"
              onClick={onOpenAuditModal}
              title={
                labOrdersOverdueCount > 0
                  ? `${isAdmin ? 'الإشعارات والتنبيهات' : 'إشعارات وتذكيرات الفرع'} (${labOrdersOverdueCount} طلبيات معامل متأخرة)`
                  : isAdmin
                  ? 'الإشعارات والتنبيهات الرقابية'
                  : 'إشعارات وتذكيرات الفرع'
              }
              className={`h-9 min-w-[36px] px-2 sm:px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 transition shrink-0 cursor-pointer active:scale-95 ${
                alertsCount > 0
                  ? 'border-amber-500/45 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200'
                  : 'border-slate-800 bg-slate-950/90 hover:border-amber-500/40 hover:bg-slate-900 text-slate-200'
              }`}
              aria-label="عرض قائمة الإشعارات"
            >
              <span className="leading-none">🔔</span>
              {alertsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-500/25 border border-amber-400/50 text-amber-100 font-mono text-[10px] font-bold leading-tight">
                  {alertsCount}
                </span>
              )}
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={onOpenDailyExportHub}
              title={
                cloudSyncState === 'synced'
                  ? 'قاعدة البيانات السحابية متصلة ومتزامنة لحظياً'
                  : 'انقر لإدارة التصدير والمزامنة السحابية'
              }
              className={`hidden sm:flex h-9 px-2.5 rounded-xl border text-[10px] font-bold items-center justify-center gap-1 transition shrink-0 cursor-pointer ${
                cloudSyncState === 'synced'
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                  : cloudSyncState === 'syncing' || cloudSyncState === 'connecting'
                  ? 'bg-sky-500/15 border-sky-500/30 text-sky-300'
                  : 'bg-slate-950 border-slate-800 text-slate-300'
              }`}
            >
              <span className="leading-none">{cloudSyncState === 'synced' ? '☁️' : cloudSyncState === 'syncing' ? '🔄' : '🖥️'}</span>
              <span className="hidden sm:inline">
                {cloudSyncState === 'synced' ? 'متزامن' : cloudSyncState === 'syncing' ? 'يزامن' : 'محلي'}
              </span>
            </button>
          )}

          <div
            title={isOnline ? 'النظام متصل بالإنترنت' : 'وضع غير متصل (أوفلاين)'}
            className={`h-9 min-w-[36px] px-2 rounded-xl border text-[11px] flex items-center justify-center gap-1 transition shrink-0 ${
              isOnline
                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
                : 'bg-amber-500/10 border-amber-500/25 text-amber-400'
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5 animate-pulse" />}
          </div>

          {onPrimaryAction && primaryActionLabel && (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="hidden md:flex h-9 px-3 bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-500 hover:to-teal-400 text-white font-bold rounded-xl text-xs items-center justify-center gap-1 shadow-md shadow-sky-600/20 transition cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>{primaryActionLabel}</span>
            </button>
          )}
        </div>
      </div>

      {/* Row 2: Role-Aware Core Navigation Tabs (Clean full-fit Grid on mobile, 5-tab/4-tab alignment) */}
      <div className="flex items-center gap-1 sm:gap-1.5 bg-slate-950/80 border border-slate-800/90 rounded-2xl p-1">
        <button
          type="button"
          onClick={() => handleStepCoreTab(-1)}
          disabled={activeCoreIndex <= 0}
          className="hidden sm:flex h-10 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-35 text-sky-300 border border-slate-800 transition cursor-pointer active:scale-95"
          aria-label="التبويب السابق (يمين)"
          title="السابق"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <div
          ref={coreNavScrollRef}
          className={`flex-1 grid ${
            isAdmin ? 'grid-cols-5' : 'grid-cols-4'
          } items-center gap-1 sm:gap-1.5`}
        >
          {visibleCoreTabs.map((item) => {
            const isActive = currentTab === item.id && !isReceiptModalOpen;
            return (
              <button
                key={item.id}
                id={`nav-${item.id}`}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`min-h-[44px] sm:h-10 min-w-0 px-1 sm:px-3 py-1 sm:py-0 rounded-xl font-bold transition flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 cursor-pointer active:scale-95 ${
                  isActive
                    ? 'bg-gradient-to-r from-sky-600 to-teal-500 text-white shadow-md shadow-sky-600/30 ring-1 ring-sky-300/40'
                    : 'bg-slate-900/90 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800/80'
                }`}
                title={item.label}
              >
                <span className="text-sm sm:text-base shrink-0 leading-none">{item.icon}</span>
                <span className="text-[11px] sm:text-xs hidden sm:inline truncate">{item.label}</span>
                <span className="text-[10px] sm:hidden truncate max-w-full leading-tight">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => handleStepCoreTab(1)}
          disabled={activeCoreIndex >= visibleCoreTabs.length - 1}
          className="hidden sm:flex h-10 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-35 text-sky-300 border border-slate-800 transition cursor-pointer active:scale-95"
          aria-label="التبويب التالي (يسار)"
          title="التالي"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Row 3: Branch Selector (Full-width clean row on mobile) + Quick Tools Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-1.5">
        {/* Multi-Branch Filter Dropdown (Admin) or Strictly Isolated Active Branch Badge (Branch Employee) */}
        <div className="relative flex items-center shrink-0 w-full sm:w-auto sm:min-w-[185px]">
          {isBranchLocked ? (
            <div
              className="w-full h-9 bg-slate-950 border border-amber-500/35 rounded-xl px-3 text-xs text-amber-200 font-bold flex items-center justify-between gap-2 select-none"
              title="الفرع مقيد تلقائياً بحساب الموظف لمنع تقاطع البيانات"
            >
              <span className="flex items-center gap-1.5 truncate">
                <span>🏢</span>
                <span className="truncate">{branches.find((b) => b.id === selectedBranchId)?.name || branches[0]?.name || 'الفرع المخصص'}</span>
              </span>
              <span className="text-[10px] text-amber-300 shrink-0">🔒</span>
            </div>
          ) : (
            <>
              <Building2 className="w-3.5 h-3.5 text-sky-400 absolute right-2.5 pointer-events-none" />
              <select
                value={selectedBranchId}
                onChange={(e) => onSelectBranch(e.target.value)}
                className="w-full h-9 bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-xl pr-8 pl-3 text-xs text-slate-200 font-semibold focus:outline-none focus:border-sky-500 transition cursor-pointer appearance-none text-right truncate"
                title="تصفية حسب فرع المركز"
              >
                <option value="all">🏢 جميع فروع {center.shortName || center.city || 'المركز'}</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 flex-1 min-w-0">
          <button
            type="button"
            onClick={() => scrollToolsStrip('right')}
            className="h-9 w-7 shrink-0 flex items-center justify-center rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition cursor-pointer active:scale-95"
            aria-label="تمرير الأدوات لليمين"
            title="تمرير لليمين"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          <div
            ref={toolsScrollRef}
            className="flex-1 flex items-center gap-1.5 sm:gap-2 overflow-x-auto scrollbar-none horizontal-scroll-bar pb-0.5"
          >

        {/* 1-Click Daily Branch Export & WhatsApp Hub (Admin Only) */}
        {isAdmin && onOpenDailyExportHub && (
          <button
            type="button"
            onClick={onOpenDailyExportHub}
            className="h-9 px-3 rounded-xl bg-gradient-to-r from-emerald-600/20 to-teal-500/20 border border-emerald-500/40 hover:border-emerald-400 text-emerald-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap active:scale-95"
            title="تصدير حركة اليوم الكاملة للفرع إلى Excel أو Google Sheets أو مشاركة واتساب"
          >
            <span>📤</span>
            <span>حركة اليوم (Excel / واتساب)</span>
          </button>
        )}

        {/* Google Sheets & Offline Sync Button (Admin Only) */}
        {isAdmin && onOpenGoogleSheetsModal && (
          <button
            type="button"
            onClick={onOpenGoogleSheetsModal}
            className="h-9 px-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-emerald-500/50 hover:bg-slate-900 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer text-emerald-400 shrink-0 whitespace-nowrap active:scale-95"
            title="مزامنة جدول بيانات جوجل المركزي (Offline-First Sync)"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>جدول جوجل</span>
            {pendingSyncCount > 0 && (
              <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.2 rounded-full font-mono font-bold animate-pulse">
                {pendingSyncCount}
              </span>
            )}
          </button>
        )}

        {/* Staff Internal Chat & Smart Bot Button */}
        {onOpenStaffChat && (
          <button
            type="button"
            onClick={onOpenStaffChat}
            className="h-9 relative px-2.5 rounded-xl bg-slate-950 border border-sky-500/35 hover:border-sky-400 text-sky-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap active:scale-95"
            title={`دردشة الموظفين، استفسار توفر الإطارات بالصور، وبوت ${center.shortName || 'المبرزي'} التفاعلي`}
          >
            <span>💬</span>
            <span>دردشة الفريق</span>
            {staffChatCount > 0 && (
              <span className="text-[10px] bg-sky-500 text-white px-1.5 rounded-full font-mono font-bold">
                {staffChatCount}
              </span>
            )}
          </button>
        )}

        {/* Instant Document Archive Button */}
        {onOpenDocumentArchive && (
          <button
            type="button"
            onClick={onOpenDocumentArchive}
            className="h-9 px-2.5 rounded-xl bg-slate-950 border border-teal-500/35 hover:border-teal-400 text-teal-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap active:scale-95"
            title="الأرشيف المصور للفواتير وسندات الإيداع والمصروفات"
          >
            <span>🗄️</span>
            <span>الأرشيف المصور</span>
            {documentArchiveCount > 0 && (
              <span className="text-[10px] bg-teal-500/25 text-teal-200 border border-teal-500/40 px-1.5 rounded-full font-mono font-bold">
                {documentArchiveCount}
              </span>
            )}
          </button>
        )}

        {/* External Rx Lab Orders Button (Admin Only) */}
        {isAdmin && onOpenLabOrdersModal && (
          <button
            type="button"
            onClick={onOpenLabOrdersModal}
            className="h-9 px-2.5 rounded-xl border border-slate-800 bg-slate-950 hover:border-teal-500/50 hover:bg-slate-900 text-teal-400 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap active:scale-95"
            title="طلبيات تصنيع العدسات بالمعامل الخارجية ومتابعة مواعيد التسليم"
          >
            <span>🔬</span>
            <span>المعامل</span>
          </button>
        )}

        {/* Currency Switcher & Rates Button (Admin Only) */}
        {isAdmin && onOpenCurrencyModal && (
          <button
            type="button"
            onClick={onOpenCurrencyModal}
            className="h-9 px-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-500/50 hover:bg-slate-900 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer text-amber-400 shrink-0 whitespace-nowrap active:scale-95"
            title="إدارة العملات (ر.ي / ر.س / $) وتعديل أسعار الصرف يدوياً"
          >
            <Coins className="w-3.5 h-3.5" />
            <span className="font-mono">{activeCurrency === 'YER' ? 'ر.ي' : activeCurrency === 'SAR' ? 'ر.س' : '$'}</span>
          </button>
        )}

        {/* End-of-Day Shift Close & Sync Button */}
        {onOpenEndOfDayModal && (
          <button
            type="button"
            onClick={onOpenEndOfDayModal}
            className="h-9 px-2.5 rounded-xl bg-amber-600/15 border border-amber-500/35 hover:bg-amber-600/25 text-amber-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap active:scale-95"
            title="إغلاق وترحيل نهاية الدوام اليومي ومطابقة الصندوق مع Google Sheets"
          >
            <span>🌙</span>
            <span>إغلاق الدوام</span>
          </button>
        )}

        {/* Smart Branch & Audit Alerts Bell */}
        {onOpenAuditModal && (
          <button
            type="button"
            onClick={onOpenAuditModal}
            className={`h-9 relative px-2.5 rounded-xl border text-xs font-bold transition cursor-pointer shrink-0 whitespace-nowrap flex items-center gap-1.5 active:scale-95 ${
              alertsCount > 0
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-200 hover:bg-amber-500/20'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
            }`}
            title={
              labOrdersOverdueCount > 0
                ? `إشعارات الفرع والتنبيهات (${labOrdersOverdueCount} طلبيات معامل متأخرة)`
                : isAdmin
                ? 'الآلية الرقابية الذكية وقائمة الإشعارات'
                : 'إشعارات طلبيات الفرع والتذكيرات المهمة'
            }
          >
            <Bell className="w-3.5 h-3.5" />
            <span>{isAdmin ? 'التنبيهات' : 'إشعارات الفرع'}</span>
            {alertsCount > 0 && (
              <span className="bg-amber-500/25 text-amber-200 border border-amber-400/40 font-mono text-[10px] px-1.5 rounded-full font-bold">
                {alertsCount}
              </span>
            )}
          </button>
        )}

        {/* User Account & 1-Click Role Switcher */}
        {isAdmin && onQuickToggleRole && (
          <button
            type="button"
            onClick={onQuickToggleRole}
            className="h-9 px-2.5 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap active:scale-95 bg-amber-500/15 border-amber-500/35 text-amber-300 hover:bg-amber-500/25"
            title="التبديل بضغطة زر إلى واجهة موظف المبيعات / الفرع"
          >
            <span>💼</span>
            <span>وضع المبيعات</span>
          </button>
        )}

        {isAdmin && onOpenAuthModal && (
          <button
            type="button"
            onClick={onOpenAuthModal}
            className="h-9 px-2.5 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap active:scale-95 bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25"
            title="إدارة الحسابات وتبديل الموظفين"
          >
            <span>🛡️</span>
            <span className="max-w-[100px] truncate">
              {authSession?.name.split(' ')[0] || 'المدير'}
            </span>
          </button>
        )}

        {!isAdmin && (onOpenAuthModal || onRequestSupervisor) && (
          <button
            type="button"
            onClick={onOpenAuthModal || onRequestSupervisor}
            className="h-9 px-2.5 rounded-xl border border-rose-500/35 bg-rose-950/30 text-rose-200 hover:bg-rose-900/40 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0 whitespace-nowrap active:scale-95"
            title="تسجيل الخروج أو تبديل المستخدم"
          >
            <span>🚪</span>
            <span>خروج / تبديل</span>
          </button>
        )}

        {/* Install PWA Button (hidden when already installed in standalone mode) */}
        {!isInstalled && (
          <button
            type="button"
            onClick={onOpenPWAInstall}
            className={`h-9 px-2.5 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap active:scale-95 ${
              isInstallable
                ? 'bg-gradient-to-r from-sky-600/30 to-teal-500/30 border-sky-400/60 text-sky-200 shadow-sm'
                : 'bg-sky-600/15 hover:bg-sky-600/25 text-sky-300 border-sky-500/30'
            }`}
            title="تثبيت النظام كتطبيق مستقل على شاشة الهاتف (PWA)"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تثبيت 📲</span>
          </button>
        )}
        </div>

        <button
          type="button"
          onClick={() => scrollToolsStrip('left')}
          className="h-9 w-7 shrink-0 flex items-center justify-center rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition cursor-pointer active:scale-95"
          aria-label="تمرير الأدوات لليسار"
          title="تمرير لليسار"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        </div>
      </div>


      {/* Mobile Search Bar Row */}
      <div className="md:hidden relative">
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
