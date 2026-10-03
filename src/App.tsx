/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AppTab, SystemUserRole, BranchInfo, ShiftCashClearance } from './types';
import { AL_MUBARAZI_KNOWLEDGE } from './services/aiService';
import { Navbar } from './components/Navbar';
import { WhatsAppSimulator } from './components/WhatsAppSimulator';
import { HighMarginProductsHub } from './components/HighMarginProductsHub';
import { MarketingAidaCenter } from './components/MarketingAidaCenter';
import { PermissionsAndBranchesHub } from './components/PermissionsAndBranchesHub';
import { OperationsDashboard } from './components/OperationsDashboard';
import { SmartArchiveHub } from './components/SmartArchiveHub';
import { InsuranceManagementHub } from './components/InsuranceManagementHub';
import { SettingsAndCloudSyncHub } from './components/SettingsAndCloudSyncHub';
import { GitHubAutomationHub } from './components/GitHubAutomationHub';
import { ExecutiveMainPortal } from './components/ExecutiveMainPortal';
import {
  MapPin,
  Clock,
  Phone,
  MessageCircle,
  ShieldCheck,
  Building2,
  ExternalLink,
  Sparkles
} from 'lucide-react';

export default function App() {
  const [currentTab, setCurrentTab] = useState<AppTab>('main');
  const [isMobileView, setIsMobileView] = useState<boolean>(false);
  const [currentUserType, setCurrentUserType] = useState<SystemUserRole>('almubarazi_admin');

  // Dynamic Branches State
  const [branches, setBranches] = useState<BranchInfo[]>(AL_MUBARAZI_KNOWLEDGE.branches);

  // Shift Cash Clearances State
  const [shiftClearances, setShiftClearances] = useState<ShiftCashClearance[]>([
    {
      id: 'clr-01',
      shiftId: 'SHF-8821',
      employeeName: 'أحمد الصنعاني (مشرف - فرع الزبيري)',
      branchName: 'الفرع الرئيسي (شارع الزبيري)',
      date: '2026/09/29',
      shiftType: 'مسائي',
      cashHandedOverYER: 145000,
      posBankCardsYER: 68000,
      invoicesCount: 14,
      expensesPaidOutYER: 3500,
      notes: 'تم تسليم نقدية الصندوق ومطابقة سندات الكريمي للوردية المسائية بدون عجز',
      status: 'تم الإخلاء واستلام العهدة',
      clearanceCode: 'CLR-MUB-771920',
      timestamp: '09:30 م'
    },
    {
      id: 'clr-02',
      shiftId: 'SHF-8819',
      employeeName: 'سامي الحكيمي (مشرف فرع حدة)',
      branchName: 'فرع حدة',
      date: '2026/09/29',
      shiftType: 'صباحي',
      cashHandedOverYER: 85000,
      posBankCardsYER: 42000,
      invoicesCount: 8,
      expensesPaidOutYER: 2000,
      notes: 'تم إيداع النقدية بخزينة الفرع وتسليم الإيصالات للمحاسب',
      status: 'تم الإخلاء واستلام العهدة',
      clearanceCode: 'CLR-MUB-449102',
      timestamp: '01:30 ظ'
    }
  ]);

  const handleAddBranch = (newBranch: BranchInfo) => {
    setBranches((prev) => [...prev, newBranch]);
  };

  const handleUpdateBranch = (updatedBranch: BranchInfo) => {
    setBranches((prev) => prev.map((b) => (b.id === updatedBranch.id ? updatedBranch : b)));
  };

  const handleDeleteBranch = (branchId: string) => {
    setBranches((prev) => prev.filter((b) => b.id !== branchId));
  };

  const handleAddShiftClearance = (newClearance: ShiftCashClearance) => {
    setShiftClearances((prev) => [newClearance, ...prev]);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-teal-500 selection:text-slate-950">
      
      {/* Top Bar Navigation */}
      <Navbar
        currentTab={currentTab}
        onTabChange={setCurrentTab}
        isMobileView={isMobileView}
        onToggleMobileView={() => setIsMobileView((prev) => !prev)}
        currentUserType={currentUserType}
        onUserTypeChange={setCurrentUserType}
      />

      {/* Main Viewport Content */}
      <main className="flex-1">
        {currentTab === 'main' && (
          <ExecutiveMainPortal
            currentUserType={currentUserType}
            branches={branches}
            onAddBranch={handleAddBranch}
            onUpdateBranch={handleUpdateBranch}
            onDeleteBranch={handleDeleteBranch}
            onNavigateToTab={setCurrentTab}
          />
        )}

        {currentTab === 'whatsapp' && (
          <WhatsAppSimulator
            isMobileView={isMobileView}
            onNavigateToOperations={() => setCurrentTab('operations')}
            onNavigateToPermissions={() => setCurrentTab('permissions')}
          />
        )}

        {currentTab === 'products' && (
          <HighMarginProductsHub currentUserType={currentUserType} />
        )}

        {currentTab === 'archive' && (
          <SmartArchiveHub
            currentUserType={currentUserType}
            onNavigateToPOS={() => setCurrentTab('operations')}
          />
        )}

        {currentTab === 'insurance' && (
          <InsuranceManagementHub
            currentUserType={currentUserType}
            branches={branches}
            onNavigateToPOS={() => setCurrentTab('operations')}
          />
        )}

        {currentTab === 'marketing' && (
          currentUserType === 'almubarazi_admin' ? (
            <MarketingAidaCenter />
          ) : (
            <div className="py-16 px-4 max-w-xl mx-auto text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-bold text-white">واجهة التسويق وحملات AIDA و ROI محجوبة ومحمية</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                وفق سياسة الصلاحيات والحوكمة لمركز المبرزي، لا يحق لكادر المبيعات الاطلاع على استراتيجيات التسويق والأرباح التقديرية.
              </p>
              <button
                onClick={() => setCurrentTab('main')}
                className="px-4 py-2 rounded-xl bg-teal-500 text-slate-950 font-bold text-xs hover:bg-teal-400 transition-colors"
              >
                العودة للواجهة الرئيسية
              </button>
            </div>
          )
        )}

        {currentTab === 'permissions' && (
          <PermissionsAndBranchesHub
            currentUserType={currentUserType}
            onUserTypeChange={setCurrentUserType}
            branches={branches}
            onAddBranch={handleAddBranch}
            onUpdateBranch={handleUpdateBranch}
            onDeleteBranch={handleDeleteBranch}
            shiftClearances={shiftClearances}
            onAddShiftClearance={handleAddShiftClearance}
          />
        )}

        {currentTab === 'settings' && (
          currentUserType === 'almubarazi_admin' ? (
            <SettingsAndCloudSyncHub
              currentUserType={currentUserType}
              branches={branches}
              shiftClearances={shiftClearances}
            />
          ) : (
            <div className="py-16 px-4 max-w-xl mx-auto text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/30 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-bold text-white">إعدادات النظام والربط السحابي محصورة بالمبرزي</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                لا يحق للموظفين الوصول لإعدادات الربط بقواعد البيانات أو مفاتيح المزامنة السحابية.
              </p>
              <button
                onClick={() => setCurrentTab('main')}
                className="px-4 py-2 rounded-xl bg-teal-500 text-slate-950 font-bold text-xs hover:bg-teal-400 transition-colors"
              >
                العودة للواجهة الرئيسية
              </button>
            </div>
          )
        )}

        {currentTab === 'operations' && (
          <OperationsDashboard
            currentUserType={currentUserType}
            branches={branches}
            onAddBranch={handleAddBranch}
          />
        )}

        {currentTab === 'github' && (
          currentUserType === 'almubarazi_admin' ? (
            <GitHubAutomationHub />
          ) : (
            <div className="py-16 px-4 max-w-xl mx-auto text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/30 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-bold text-white">الأكواد البرمجية وروابط GitHub سرية ومحمية</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                لا يحق لموظفي المبيعات والفرع الاطلاع على الكود المصدري أو مستودعات GitHub وفق ميثاق سرية معلومات مركز المبرزي.
              </p>
              <button
                onClick={() => setCurrentTab('main')}
                className="px-4 py-2 rounded-xl bg-teal-500 text-slate-950 font-bold text-xs hover:bg-teal-400 transition-colors"
              >
                العودة للواجهة الرئيسية
              </button>
            </div>
          )
        )}
      </main>

      {/* Clean & Precise Footer */}
      <footer className="mt-auto border-t border-slate-900 bg-slate-950 px-4 lg:px-8 py-8 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          
          <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-right">
            <div className="flex items-center gap-2 text-slate-300 font-semibold">
              <span className="w-2 h-2 rounded-full bg-teal-400"></span>
              <span>مركز المبرزي للبصريات والسمعيات</span>
            </div>
            <span className="hidden sm:inline text-slate-700">·</span>
            <div className="flex items-center gap-1.5 text-slate-400">
              <MapPin className="w-3.5 h-3.5 text-teal-400" />
              <span>صنعاء · شارع الزبيري (جوار مستشفى نور اليمن للعيون)</span>
            </div>
            <span className="hidden sm:inline text-slate-700">·</span>
            <div className="flex items-center gap-1.5 text-emerald-400 font-mono-numbers">
              <MessageCircle className="w-3.5 h-3.5" />
              <span>واتس: 770375650</span>
            </div>
            <span className="hidden sm:inline text-slate-700">·</span>
            <div className="flex items-center gap-1.5 text-teal-300 font-mono-numbers">
              <Phone className="w-3.5 h-3.5" />
              <span>تلفون: 733367588</span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-[11px] text-slate-400">
            <button
              onClick={() => setCurrentTab('products')}
              className="hover:text-teal-300 transition-colors"
            >
              المنتجات والأسعار
            </button>
            <span className="text-slate-700">·</span>
            <button
              onClick={() => setCurrentTab('permissions')}
              className="hover:text-teal-300 transition-colors"
            >
              إخلاء العهدة والصلاحيات
            </button>
            {currentUserType === 'almubarazi_admin' && (
              <>
                <span className="text-slate-700">·</span>
                <button
                  onClick={() => setCurrentTab('github')}
                  className="hover:text-teal-300 transition-colors"
                >
                  كود GitHub
                </button>
              </>
            )}
          </div>

        </div>
      </footer>

    </div>
  );
}
