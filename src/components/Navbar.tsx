import React from 'react';
import { AppTab, SystemUserRole, ROLE_PERMISSIONS_CONFIG } from '../types';
import {
  MessageSquare,
  Sparkles,
  Activity,
  GitBranch,
  Smartphone,
  ShieldCheck,
  ShoppingBag,
  Phone,
  MessageCircle,
  Building2,
  Lock,
  UserCheck,
  User,
  FolderArchive,
  Settings,
  HeartPulse,
  LayoutDashboard
} from 'lucide-react';

interface NavbarProps {
  currentTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  isMobileView: boolean;
  onToggleMobileView: () => void;
  currentUserType: SystemUserRole;
  onUserTypeChange: (type: SystemUserRole) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onTabChange,
  isMobileView,
  onToggleMobileView,
  currentUserType,
  onUserTypeChange
}) => {
  const currentRoleConfig = ROLE_PERMISSIONS_CONFIG[currentUserType];

  return (
    <header className="sticky top-0 z-50 bg-slate-950/95 backdrop-blur-md border-b border-slate-800/80 px-3 lg:px-6 py-2.5">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        
        {/* Zone 1: Brand Wordmark (Single text element + location snippet) */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-teal-500 to-emerald-400 flex items-center justify-center text-slate-950 font-black text-sm shadow-sm">
            مـ
          </div>
          <div>
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                onTabChange('main');
              }}
              className="font-display font-bold text-base tracking-tight text-white hover:text-teal-400 transition-colors block leading-tight"
            >
              المبرزي للبصريات والسمعيات
            </a>
            <span className="text-[10px] text-slate-400 block font-normal">
              صنعاء · شارع الزبيري (جوار مستشفى نور اليمن للعيون)
            </span>
          </div>
        </div>

        {/* Zone 2: Navigation Links (Clean single-line text links based on granular RBAC) */}
        <nav className="hidden xl:flex items-center gap-1 bg-slate-900/60 p-1 rounded-xl border border-slate-800/60 text-xs">
          <button
            onClick={() => onTabChange('main')}
            className={`px-3 py-1.5 font-bold rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${
              currentTab === 'main'
                ? 'bg-gradient-to-r from-teal-500 to-emerald-400 text-slate-950 font-black shadow-md'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>الرئيسية الشاملة</span>
          </button>

          <button
            onClick={() => onTabChange('operations')}
            className={`px-3 py-1.5 font-medium rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${
              currentTab === 'operations'
                ? 'bg-teal-500 text-slate-950 font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>نقطة البيع والعمليات</span>
          </button>

          <button
            onClick={() => onTabChange('insurance')}
            className={`px-3 py-1.5 font-medium rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${
              currentTab === 'insurance'
                ? 'bg-teal-500 text-slate-950 font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <HeartPulse className="w-3.5 h-3.5 text-teal-400" />
            <span>التأمين والسجلات الطبية</span>
          </button>

          <button
            onClick={() => onTabChange('whatsapp')}
            className={`px-3 py-1.5 font-medium rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${
              currentTab === 'whatsapp'
                ? 'bg-teal-500 text-slate-950 font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>وكيل واتساب</span>
          </button>

          <button
            onClick={() => onTabChange('permissions')}
            className={`px-3 py-1.5 font-medium rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${
              currentTab === 'permissions'
                ? 'bg-teal-500 text-slate-950 font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>الصلاحيات والعهدة</span>
          </button>

          {/* Supervisor & Admin Only Tabs */}
          {(currentUserType === 'almubarazi_admin' || currentUserType === 'branch_supervisor') && (
            <>
              <button
                onClick={() => onTabChange('archive')}
                className={`px-3 py-1.5 font-medium rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  currentTab === 'archive'
                    ? 'bg-teal-500 text-slate-950 font-semibold shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <FolderArchive className="w-3.5 h-3.5 text-teal-400" />
                <span>الأرشفة والموردين</span>
              </button>

              <button
                onClick={() => onTabChange('products')}
                className={`px-3 py-1.5 font-medium rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  currentTab === 'products'
                    ? 'bg-teal-500 text-slate-950 font-semibold shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5 text-teal-400" />
                <span>المنتجات والأسعار</span>
              </button>
            </>
          )}

          {/* Master Admin ONLY Tabs (Hidden from Sales & Staff) */}
          {currentUserType === 'almubarazi_admin' && (
            <>
              <button
                onClick={() => onTabChange('marketing')}
                className={`px-3 py-1.5 font-medium rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  currentTab === 'marketing'
                    ? 'bg-teal-500 text-slate-950 font-semibold shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>حملات AIDA و ROI</span>
              </button>

              <button
                onClick={() => onTabChange('settings')}
                className={`px-3 py-1.5 font-medium rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  currentTab === 'settings'
                    ? 'bg-teal-500 text-slate-950 font-semibold shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Settings className="w-3.5 h-3.5 text-teal-400" />
                <span>الإعدادات والربط السحابي</span>
              </button>

              <button
                onClick={() => onTabChange('github')}
                className={`px-3 py-1.5 font-medium rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  currentTab === 'github'
                    ? 'bg-teal-500 text-slate-950 font-semibold shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span>GitHub والأكواد</span>
              </button>
            </>
          )}
        </nav>

        {/* Zone 3: Direct Contact + 3-Way Role Selector + Mobile Toggle */}
        <div className="flex items-center gap-2">
          
          {/* Quick WhatsApp & Call Badges */}
          <a
            href="https://wa.me/967770375650?text=استفسار_من_موقع_المبرزي"
            target="_blank"
            rel="noreferrer"
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-950/80 border border-emerald-800 text-emerald-300 text-xs font-mono-numbers hover:bg-emerald-900 transition-colors"
            title="محادثة واتساب المركز: 770375650"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>770375650</span>
          </a>

          <a
            href="tel:+967733367588"
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 text-xs font-mono-numbers hover:text-white transition-colors"
            title="هاتف المركز: 733367588"
          >
            <Phone className="w-3.5 h-3.5 text-teal-400" />
            <span>733367588</span>
          </a>

          {/* 3-Way Granular Role Selector */}
          <div className="relative inline-flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5 text-[11px]">
            <select
              value={currentUserType}
              onChange={(e) => onUserTypeChange(e.target.value as SystemUserRole)}
              className={`px-2 py-1 rounded-md font-bold focus:outline-none cursor-pointer bg-transparent ${
                currentUserType === 'almubarazi_admin'
                  ? 'text-teal-300'
                  : currentUserType === 'branch_supervisor'
                  ? 'text-indigo-300'
                  : 'text-amber-300'
              }`}
            >
              <option value="almubarazi_admin" className="bg-slate-900 text-teal-300">👑 المبرزي (مدير كامل)</option>
              <option value="branch_supervisor" className="bg-slate-900 text-indigo-300">👔 مشرف فرع (عهدة)</option>
              <option value="sales_cashier" className="bg-slate-900 text-amber-300">👤 بائع (مبيعات فقط)</option>
            </select>
          </div>

          <button
            onClick={onToggleMobileView}
            className={`p-1.5 text-xs rounded-lg border transition-colors ${
              isMobileView
                ? 'border-teal-500 bg-teal-500/10 text-teal-300'
                : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
            }`}
            title="تبديل معاينة شاشة الجوال"
          >
            <Smartphone className="w-4 h-4" />
          </button>
        </div>

      </div>

      {/* Sub-nav for medium and small screens (strictly respecting role security) */}
      <div className="flex xl:hidden items-center justify-around gap-1 mt-2 pt-2 border-t border-slate-800/60 overflow-x-auto text-[11px] whitespace-nowrap">
        <button
          onClick={() => onTabChange('main')}
          className={`px-2.5 py-1 rounded-md ${currentTab === 'main' ? 'text-teal-400 font-black bg-slate-900 border border-teal-500/30' : 'text-slate-400'}`}
        >
          الرئيسية
        </button>
        <button
          onClick={() => onTabChange('operations')}
          className={`px-2 py-1 rounded-md ${currentTab === 'operations' ? 'text-teal-400 font-bold bg-slate-900' : 'text-slate-400'}`}
        >
          نقطة البيع
        </button>
        <button
          onClick={() => onTabChange('insurance')}
          className={`px-2 py-1 rounded-md ${currentTab === 'insurance' ? 'text-teal-400 font-bold bg-slate-900' : 'text-slate-400'}`}
        >
          التأمين
        </button>
        <button
          onClick={() => onTabChange('whatsapp')}
          className={`px-2 py-1 rounded-md ${currentTab === 'whatsapp' ? 'text-teal-400 font-bold bg-slate-900' : 'text-slate-400'}`}
        >
          واتساب
        </button>
        <button
          onClick={() => onTabChange('permissions')}
          className={`px-2 py-1 rounded-md ${currentTab === 'permissions' ? 'text-teal-400 font-bold bg-slate-900' : 'text-slate-400'}`}
        >
          الصلاحيات والعهدة
        </button>

        {(currentUserType === 'almubarazi_admin' || currentUserType === 'branch_supervisor') && (
          <>
            <button
              onClick={() => onTabChange('archive')}
              className={`px-2 py-1 rounded-md ${currentTab === 'archive' ? 'text-teal-400 font-bold bg-slate-900' : 'text-slate-400'}`}
            >
              الأرشفة
            </button>
            <button
              onClick={() => onTabChange('products')}
              className={`px-2 py-1 rounded-md ${currentTab === 'products' ? 'text-teal-400 font-bold bg-slate-900' : 'text-slate-400'}`}
            >
              المنتجات
            </button>
          </>
        )}

        {currentUserType === 'almubarazi_admin' && (
          <>
            <button
              onClick={() => onTabChange('marketing')}
              className={`px-2 py-1 rounded-md ${currentTab === 'marketing' ? 'text-teal-400 font-bold bg-slate-900' : 'text-slate-400'}`}
            >
              حملات AIDA
            </button>
            <button
              onClick={() => onTabChange('settings')}
              className={`px-2 py-1 rounded-md ${currentTab === 'settings' ? 'text-teal-400 font-bold bg-slate-900' : 'text-slate-400'}`}
            >
              الإعدادات
            </button>
            <button
              onClick={() => onTabChange('github')}
              className={`px-2 py-1 rounded-md ${currentTab === 'github' ? 'text-teal-400 font-bold bg-slate-900' : 'text-slate-400'}`}
            >
              GitHub
            </button>
          </>
        )}
      </div>
    </header>
  );
};
