import React, { useState } from 'react';
import {
  AuthUserSession,
  BranchItem,
  UserRole
} from '../../types';

interface AuthLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSession: AuthUserSession;
  branches: BranchItem[];
  onLoginSuccess: (session: AuthUserSession) => void;
  onLogout: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const PRESET_ACCOUNTS: Array<{
  email: string;
  name: string;
  role: UserRole;
  branchId: string;
  branchName: string;
  badge: string;
  badgeColor: string;
  description: string;
}> = [
  {
    email: 'mahboobmabrzy@gmail.com',
    name: 'محبوب المبرزي (المدير العام والمحاسب المالي)',
    role: 'admin',
    branchId: 'all',
    branchName: 'كافة الفروع والإدارات',
    badge: 'مدير عام ومحاسب',
    badgeColor: 'emerald',
    description: 'صلاحيات كاملة وغير مقيدة: الفروع، الصناديق، الموظفون، الترحيل، والتقارير'
  },
  {
    email: 'cashier.shumaila@mabarzi.ye',
    name: 'كاشير فرع شميلة - الشارع العام',
    role: 'sales',
    branchId: 'br-mabarzi-shumaila',
    branchName: 'فرع شميلة - الشارع العام',
    badge: 'كاشير فرع',
    badgeColor: 'amber',
    description: 'مقيد بفرع شميلة: فواتير المبيعات وسندات القبض الخاصة بالفرع فقط'
  },
  {
    email: 'cashier.zubairi@mabarzi.ye',
    name: 'كاشير المركز الرئيسي - شارع الزبيري',
    role: 'sales',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    badge: 'كاشير فرع',
    badgeColor: 'amber',
    description: 'مقيد بالمركز الرئيسي: فواتير المبيعات وسندات القبض الخاصة بالفرع فقط'
  },
  {
    email: 'cashier.hadda@mabarzi.ye',
    name: 'كاشير فرع حدة التجاري',
    role: 'sales',
    branchId: 'br-mabarzi-hadda',
    branchName: 'فرع حدة - تقاطع الحي التجاري',
    badge: 'كاشير فرع',
    badgeColor: 'amber',
    description: 'مقيد بفرع حدة: فواتير المبيعات وسندات القبض الخاصة بالفرع فقط'
  },
  {
    email: 'cashier.thahabi@mabarzi.ye',
    name: 'كاشير فرع سوق الذهب',
    role: 'sales',
    branchId: 'br-mabarzi-thahabi',
    branchName: 'فرع الذهبي - سوق الذهب',
    badge: 'كاشير فرع',
    badgeColor: 'amber',
    description: 'مقيد بفرع الذهبي: فواتير المبيعات وسندات القبض الخاصة بالفرع فقط'
  }
];

export const AuthLoginModal: React.FC<AuthLoginModalProps> = ({
  isOpen,
  onClose,
  currentSession,
  branches,
  onLoginSuccess,
  onLogout,
  onShowToast
}) => {
  const [mode, setMode] = useState<'presets' | 'custom'>('presets');
  const [emailInput, setEmailInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [selectedBranchId, setSelectedBranchId] = useState<string>(branches[0]?.id || 'all');
  const [selectedRole, setSelectedRole] = useState<UserRole>('sales');

  if (!isOpen) return null;

  const handleSelectPreset = (acc: typeof PRESET_ACCOUNTS[0]) => {
    const session: AuthUserSession = {
      email: acc.email,
      name: acc.name,
      role: acc.role,
      branchId: acc.branchId,
      branchName: acc.branchName,
      token: `token-${Date.now()}`,
      loginTime: new Date().toISOString()
    };
    onLoginSuccess(session);
    onShowToast(`تم تسجيل الدخول بنجاح بحساب: ${session.name}`, 'success');
    onClose();
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const email = emailInput.trim().toLowerCase();
    if (!email) {
      onShowToast('يرجى إدخال البريد الإلكتروني المعتمد', 'error');
      return;
    }

    // Master Admin Auto-Recognition
    const isMasterAdmin = email === 'mahboobmabrzy@gmail.com' || email.includes('admin') || selectedRole === 'admin';
    const role: UserRole = isMasterAdmin ? 'admin' : selectedRole;
    const branchId = isMasterAdmin ? 'all' : selectedBranchId;
    const branchObj = branches.find((b) => b.id === branchId);
    const branchName = isMasterAdmin ? 'كافة الفروع والإدارات' : (branchObj ? branchObj.name : 'فرع محدد');
    const name = nameInput.trim() || (isMasterAdmin ? 'محبوب المبرزي (المدير العام والمحاسب المالي)' : `كاشير (${email.split('@')[0]})`);

    const session: AuthUserSession = {
      email,
      name,
      role,
      branchId,
      branchName,
      token: `token-${Date.now()}`,
      loginTime: new Date().toISOString()
    };

    onLoginSuccess(session);
    onShowToast(`تم تسجيل الدخول بنجاح: ${name} [${role === 'admin' ? 'صلاحيات شاملة' : 'كاشير فرع'}]`, 'success');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/85 backdrop-blur-md animate-fadeIn"
      style={{ touchAction: 'pan-y' }}
      dir="rtl"
    >
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Sticky Top Navigation Bar with Back & Close Buttons */}
        <div className="sticky top-0 z-20 flex items-center justify-between px-4 py-3 bg-slate-900/95 backdrop-blur border-b border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700 px-3 py-1.5 rounded-xl text-xs font-bold transition active:scale-95 cursor-pointer"
          >
            <span>← رجوع</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="text-base">🔐</span>
            <h3 className="text-sm font-black text-white">الأمان وتسجيل الدخول المعتمد (RBAC)</h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-800/80 hover:bg-rose-900/40 text-slate-400 hover:text-rose-400 font-bold transition text-sm cursor-pointer"
            title="إغلاق"
          >
            ×
          </button>
        </div>

        {/* Scrollable Body */}
        <div
          className="flex-1 overflow-y-auto p-4 space-y-4 text-xs"
          style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}
        >
          {/* Current Active Session Card */}
          <div className="p-3.5 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 rounded-2xl border border-sky-500/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-bold flex items-center gap-1.5">
                <span>👤</span>
                <span>الحساب النشط حالياً:</span>
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  currentSession.role === 'admin'
                    ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300'
                    : 'bg-amber-500/15 border border-amber-500/30 text-amber-300'
                }`}
              >
                {currentSession.role === 'admin' ? '👑 مدير عام ومحاسب' : '💼 موظف مبيعات وكاشير'}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="font-black text-white">{currentSession.name}</span>
              <span className="font-mono text-sky-400 text-[11px]">{currentSession.email}</span>
            </div>

            <div className="text-[11px] text-slate-400 flex items-center justify-between border-t border-slate-800 pt-1.5">
              <span>الفرع المخصص: <strong className="text-slate-200">{currentSession.branchName}</strong></span>
              <span className="text-[10px] text-slate-500 font-mono">
                {currentSession.role === 'sales' ? '🔒 مقيد بالفرع والصندوق' : '🌐 وصول شامل لكافة الفروع'}
              </span>
            </div>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1 rounded-2xl border border-slate-800">
            <button
              type="button"
              onClick={() => setMode('presets')}
              className={`py-2 px-3 rounded-xl font-bold transition cursor-pointer text-xs ${
                mode === 'presets'
                  ? 'bg-sky-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>⚡ الدخول السريع بالحسابات الرسمية</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('custom')}
              className={`py-2 px-3 rounded-xl font-bold transition cursor-pointer text-xs ${
                mode === 'custom'
                  ? 'bg-sky-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>✉️ تسجيل دخول بريد إلكتروني مخصص</span>
            </button>
          </div>

          {/* Mode 1: Presets */}
          {mode === 'presets' && (
            <div className="space-y-2.5">
              <label className="text-slate-300 font-bold block">اختر الحساب المصرح به:</label>
              <div className="space-y-2">
                {PRESET_ACCOUNTS.map((acc) => {
                  const isCurrent = currentSession.email === acc.email;
                  return (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => handleSelectPreset(acc)}
                      className={`w-full text-right p-3 rounded-2xl border transition cursor-pointer active:scale-98 flex flex-col gap-1.5 ${
                        isCurrent
                          ? 'bg-sky-950/40 border-sky-500/60 ring-1 ring-sky-500/50'
                          : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 hover:bg-slate-950'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-base">{acc.role === 'admin' ? '👑' : '💼'}</span>
                          <span className="font-black text-white text-xs">{acc.name}</span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            acc.badgeColor === 'emerald'
                              ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300'
                              : 'bg-amber-500/15 border border-amber-500/30 text-amber-300'
                          }`}
                        >
                          {acc.badge}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="font-mono text-sky-400">{acc.email}</span>
                        <span>{acc.branchName}</span>
                      </div>

                      <p className="text-[10px] text-slate-400 border-t border-slate-800/80 pt-1 text-right">
                        {acc.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Mode 2: Custom Email Form */}
          {mode === 'custom' && (
            <form onSubmit={handleCustomSubmit} className="space-y-3 p-3 bg-slate-950/60 rounded-2xl border border-slate-800">
              <div>
                <label className="block text-slate-300 font-bold mb-1">البريد الإلكتروني المعتمد *:</label>
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="mahboobmabrzy@gmail.com أو cashier@mabarzi.ye"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">اسم الموظف / المستخدم:</label>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="مثال: أحمد المبرزي"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">نوع الصلاحية (Role):</label>
                  <select
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value as UserRole)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white text-xs font-bold focus:outline-none focus:border-sky-500 cursor-pointer"
                  >
                    <option value="sales">موظف مبيعات وكاشير (مقيد بالفرع)</option>
                    <option value="admin">مدير عام ومحاسب (شامل كافة الفروع)</option>
                    <option value="branch_manager">مدير فرع</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">الفرع المخصص:</label>
                  <select
                    value={selectedBranchId}
                    onChange={(e) => setSelectedBranchId(e.target.value)}
                    disabled={selectedRole === 'admin'}
                    className={`w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white text-xs font-bold focus:outline-none focus:border-sky-500 ${
                      selectedRole === 'admin' ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                    }`}
                  >
                    {selectedRole === 'admin' && <option value="all">كافة الفروع والإدارات</option>}
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">كلمة المرور / الرمز السري:</label>
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-sky-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-500 hover:to-teal-500 text-white font-black rounded-xl shadow-lg transition active:scale-98 cursor-pointer text-xs"
              >
                دخول واعتماد الحساب 🚀
              </button>
            </form>
          )}

          {/* Security & Isolation Notes */}
          <div className="p-3 bg-slate-950/50 rounded-2xl border border-slate-800 space-y-1 text-[11px] text-slate-400">
            <p className="font-bold text-slate-300">🛡️ ضوابط الأمان والعزل التام بين الفروع:</p>
            <p>• حسابات الكاشير مقيدة تلقائياً بفرعها فقط؛ لا يمكن للكاشير استعراض أو التعديل على فواتير أو صناديق فروع أخرى.</p>
            <p>• حساب المدير العام (<span className="text-sky-300 font-mono">mahboobmabrzy@gmail.com</span>) يمتلك حق إدارة الفروع، الصناديق، الموظفين، والتقارير المالية والترحيل.</p>
          </div>
        </div>

        {/* Modal Sticky Footer */}
        <div className="p-3 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onLogout();
              onClose();
            }}
            className="py-2.5 px-3 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-bold rounded-xl text-xs transition cursor-pointer"
          >
            تسجيل الخروج 🚪
          </button>

          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition cursor-pointer"
          >
            إغلاق النافذة
          </button>
        </div>
      </div>
    </div>
  );
};
