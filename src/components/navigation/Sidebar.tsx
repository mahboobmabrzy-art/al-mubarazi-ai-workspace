import React from 'react';
import {
  LayoutDashboard,
  Receipt,
  Users,
  Truck,
  Wrench,
  Building2,
  Settings,
  ChevronRight,
  ChevronLeft,
  X,
  Phone,
  MessageCircle,
  ShieldCheck,
  UserCheck,
  ShieldAlert
} from 'lucide-react';
import { AppNavTab, UserRole, CenterInfo, AuthUserSession } from '../../types';
import { normalizeRole } from '../../services/securityService';

interface SidebarProps {
  currentTab: AppNavTab;
  onSelectTab: (tab: AppNavTab) => void;
  currentUserRole: UserRole;
  onChangeUserRole: (role: UserRole) => void;
  center: CenterInfo;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  alertsCount?: number;
  onOpenAuditModal?: () => void;
  authSession?: AuthUserSession;
  onOpenAuthModal?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  currentUserRole,
  onChangeUserRole,
  center,
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
  alertsCount = 0,
  onOpenAuditModal,
  authSession,
  onOpenAuthModal
}) => {
  const effectiveRole = normalizeRole(currentUserRole);
  const isAdmin = effectiveRole === 'admin';

  // Navigation tabs definitions strictly scoped for admin vs sales
  const NAV_ITEMS: {
    id: AppNavTab;
    label: string;
    englishKey: string;
    icon: React.ReactNode;
    roles: ('admin' | 'sales')[];
    badge?: string;
  }[] = [
    {
      id: 'sales',
      label: 'المبيعات والفواتير',
      englishKey: 'Invoices & Sales',
      icon: <Receipt className="w-5 h-5 shrink-0" />,
      roles: ['admin', 'sales']
    },
    {
      id: 'suppliers',
      label: isAdmin ? 'الموردون والمشتريات' : 'مشتريات عدسات وإطارات',
      englishKey: 'Suppliers & Purchases',
      icon: <Truck className="w-5 h-5 shrink-0" />,
      roles: ['admin', 'sales']
    },
    {
      id: 'expenses',
      label: isAdmin ? 'المصروفات' : 'المصروفات التشغيلية',
      englishKey: 'Expenses',
      icon: <Wrench className="w-5 h-5 shrink-0" />,
      roles: ['admin', 'sales']
    },
    {
      id: 'dashboard',
      label: 'لوحة التحكم',
      englishKey: 'Control Dashboard',
      icon: <LayoutDashboard className="w-5 h-5 shrink-0" />,
      roles: ['admin']
    },
    {
      id: 'staff',
      label: isAdmin ? 'الموظفون والحضور والغياب' : 'سلف الموظفين',
      englishKey: 'Staff & Advances',
      icon: <Users className="w-5 h-5 shrink-0" />,
      roles: ['admin', 'sales']
    },
    {
      id: 'settings',
      label: 'الإعدادات',
      englishKey: 'Settings',
      icon: <Settings className="w-5 h-5 shrink-0" />,
      roles: ['admin']
    }
  ];

  const filteredNavItems = NAV_ITEMS.filter((item) =>
    item.roles.includes(effectiveRole)
  );

  const roleLabels: Record<'admin' | 'sales', { title: string; color: string }> = {
    admin: { title: 'المدير / المحاسب', color: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
    sales: { title: 'موظف المبيعات', color: 'bg-amber-500/15 text-amber-400 border-amber-500/30' }
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={onCloseMobile}
        />
      )}

      {/* Main Sidebar Element */}
      <aside
        aria-hidden={!isMobileOpen ? true : undefined}
        className={`fixed lg:sticky top-0 right-0 z-40 h-dvh lg:h-screen bg-slate-900 border-l border-slate-800 transition-all duration-300 ease-in-out flex flex-col justify-between select-none ${
          /* Mobile Drawer - force pointer-events-none & invisible when closed */
          isMobileOpen
            ? 'translate-x-0 w-72 shadow-2xl pointer-events-auto visible opacity-100'
            : 'translate-x-full pointer-events-none invisible opacity-0 lg:translate-x-0 lg:pointer-events-auto lg:visible lg:opacity-100'
        } ${
          /* Desktop Collapsed vs Expanded */
          isCollapsed ? 'lg:w-20' : 'lg:w-64'
        }`}
      >
        {/* Top Header & Brand Zone */}
        <div>
          <div className="p-4 border-b border-slate-800/80 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-500 via-teal-400 to-emerald-400 p-0.5 shrink-0 shadow-lg shadow-sky-900/30 overflow-hidden">
                <img
                  src="/src/assets/images/sada_optics_logo_1794865816235.jpg"
                  alt={center.name || 'صدى للبصريات والسمعيات'}
                  className="w-full h-full object-cover rounded-[14px] bg-slate-950"
                  referrerPolicy="no-referrer"
                />
              </div>

              {(!isCollapsed || isMobileOpen) && (
                <div className="min-w-0">
                  <h1 className="text-sm font-black text-white truncate leading-tight">
                    {center.name || 'صدى للبصريات والسمعيات'}
                  </h1>
                  <p className="text-[10px] text-sky-400/90 truncate font-semibold">
                    النظام الموحد: {center.phone}{center.whatsapp ? ` / ${center.whatsapp}` : ''}
                  </p>
                </div>
              )}
            </div>

            {/* Mobile Close Button */}
            <button
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              aria-label="إغلاق القائمة"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Desktop Collapse Toggle */}
            <button
              onClick={onToggleCollapse}
              className="hidden lg:flex p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer shrink-0"
              title={isCollapsed ? 'توسيع القائمة' : 'طي القائمة'}
              aria-label="تبديل حجم القائمة"
            >
              {isCollapsed ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>

          {/* Active User Role Indicator */}
          {(!isCollapsed || isMobileOpen) && (
            <div className="p-3 mx-3 mt-3 rounded-2xl bg-slate-950/70 border border-slate-800/80 text-right space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-slate-400 flex items-center gap-1 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
                  الصلاحية الحالية:
                </span>
                <span
                  className={`text-[9.5px] px-2 py-0.5 rounded-md font-bold border ${roleLabels[effectiveRole].color}`}
                >
                  {isAdmin ? '🛡️ ' : '💼 '}
                  {roleLabels[effectiveRole].title}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-300">
                <span className="truncate font-bold">{authSession?.name || (isAdmin ? 'المدير / المحاسب' : 'موظف المبيعات')}</span>
                <span className="text-[10px] text-emerald-400 font-mono">متصل</span>
              </div>
              {authSession?.email && (
                <div className="text-[10px] font-mono text-sky-400 truncate">
                  {authSession.email}
                </div>
              )}
              {onOpenAuthModal && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenAuthModal();
                    onCloseMobile();
                  }}
                  className="w-full mt-1 py-1 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-200 transition cursor-pointer"
                >
                  🔐 تبديل الحساب / إدارة الدخول
                </button>
              )}
            </div>
          )}

          {/* Nav Items List */}
          <nav className="p-2 sm:p-3 space-y-1 flex-1 overflow-y-auto touch-pan-y mt-2">
            {filteredNavItems.map((item) => {
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onSelectTab(item.id);
                    onCloseMobile();
                  }}
                  title={item.label}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer text-right ${
                    isActive
                      ? 'bg-gradient-to-r from-sky-600 to-teal-500 text-white shadow-lg shadow-sky-600/20'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                  } ${isCollapsed && !isMobileOpen ? 'justify-center px-2' : ''}`}
                >
                  <span className={isActive ? 'text-white' : 'text-slate-400 group-hover:text-white'}>
                    {item.icon}
                  </span>

                  {(!isCollapsed || isMobileOpen) && (
                    <div className="min-w-0 flex-1 flex items-center justify-between">
                      <span className="truncate">{item.label}</span>
                      {item.badge && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-white/20 text-white font-mono">
                          {item.badge}
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer Area: Role Switcher (Admin Only) & Support Links */}
        <div className="p-3 border-t border-slate-800/80 bg-slate-950/40">
          {(!isCollapsed || isMobileOpen) ? (
            <div className="space-y-2.5">
              {/* 1-Click Return to Manager/Accountant + Quick Role Toggle */}
              {!isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    onChangeUserRole('admin');
                    onCloseMobile();
                  }}
                  className="w-full py-2 px-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-md transition cursor-pointer active:scale-95"
                >
                  <span>🛡️</span>
                  <span>العودة إلى لوحة المدير / المحاسب</span>
                </button>
              )}

              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 block font-semibold">
                  التبديل السريع بضغطة زر:
                </label>
                <div className="grid grid-cols-2 gap-1 text-[10px]">
                  {(['admin', 'sales'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        onChangeUserRole(r);
                        onCloseMobile();
                      }}
                      className={`py-1.5 px-1.5 rounded-lg border text-center transition cursor-pointer font-semibold truncate ${
                        effectiveRole === r
                          ? 'bg-sky-600 border-sky-500 text-white shadow-sm'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {r === 'admin' ? '🛡️ المدير / المحاسب' : '💼 موظف المبيعات'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Smart Audit Alerts Button - Admin Only */}
              {isAdmin && onOpenAuditModal && (
                <button
                  onClick={onOpenAuditModal}
                  className="w-full py-1.5 px-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-amber-300 text-xs font-bold flex items-center justify-between transition cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                    <span>الرقابة الذكية والتنبيهات</span>
                  </span>
                  {alertsCount > 0 && (
                    <span className="bg-amber-500 text-slate-950 font-black text-[10px] px-1.5 py-0.2 rounded-full font-mono animate-pulse">
                      {alertsCount}
                    </span>
                  )}
                </button>
              )}

              {/* Contact links */}
              <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-slate-400">
                <a
                  href={`tel:${center.phone}`}
                  className="flex items-center gap-1 hover:text-sky-400 transition"
                  title="اتصال بالمركز"
                >
                  <Phone className="w-3 h-3 text-sky-400" />
                  <span className="font-mono text-[10px]">{center.phone}</span>
                </a>
                {isAdmin && (
                  <a
                    href={`https://wa.me/${(center.whatsapp || '967770375650').replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 hover:text-emerald-400 transition"
                    title="واتساب المركز"
                  >
                    <MessageCircle className="w-3 h-3 text-emerald-400" />
                    <span className="font-mono text-[10px]">{center.whatsapp || '967770375650'}</span>
                  </a>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              {isAdmin && (
                <button
                  onClick={() => onSelectTab('settings')}
                  className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
                  title="الإعدادات والصلاحيات"
                >
                  <UserCheck className="w-4 h-4 text-sky-400" />
                </button>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
